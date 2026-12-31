import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { loadDataInNode } from '../src/data-store.js';
import {
  initGameData, createInitialState, buildFloor, buildRoom, buildStairs, acceptApplicant, refreshApplicants, resolveArcChoice, tickWeek,
  getSecretCase, getSecretLeftovers, lookForSecretClue, accuseSecretSuspect, pickUpSecretItem, sootheSecretFeud, formatRoomNumber,
} from '../src/engine.js';
import { normalizeState, exportSaveCode, importSaveCode, serializeSaveJson } from '../src/save.js';
import {
  buildSecretEvent, createSecretsState, describeSecretChoice, getClueText, getFlirtAnswer, getStageBonus, getSuspectFacts, isFlirt, isKnownFlirt,
  isSecretsUntouched, isSecretCastValid, listEndings, normalizeSecretsState, pickSecretStory, roomOfPerson, secretHash, SOOTHE_COST,
} from '../src/secrets.js';
import { getActorX, getListenPose, getSpeakPose, planThrows, readingMs, STAGE_W } from '../src/core/quarrel-stage.js';
import { PROP_IDS, SHOW_IDS } from '../src/theme/quarrel-props.js';
import { HALL_SPOTS } from '../src/theme/quarrel-backdrops.js';
import { POSE_IDS, REST_ARMS } from '../src/theme/quarrel-poses.js';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const gameData = await loadDataInNode();
initGameData(gameData);
const data = gameData.secrets;

function mustOk(res) {
  assert.ok(res.ok, `expected ok, got ${res.error || res.reason}`);
  return res.state;
}

const LIVES = [
  { age: 27, vehicleType: 'scooter', shift: 'morning' },
  { age: 34, vehicleType: 'sedan', shift: 'evening' },
  { age: 55, vehicleType: null, shift: 'night' },
  { age: 41, vehicleType: 'scooter', shift: 'night' },
  { age: 24, vehicleType: null, shift: 'evening' },
  { age: 62, vehicleType: 'sedan', shift: 'morning' },
];

/** Six single adults, one per room, all different. */
function makeTown(seed = 7) {
  let s = createInitialState(seed);
  s.cash = 500000;
  while (s.floors.length < 4) s = mustOk(buildFloor(s));
  for (const f of [2, 3]) if (!s.floors.find((x) => x.floor === f).hasStairs) s = mustOk(buildStairs(s, f));
  const places = [2, 3].flatMap((f) => [0, 1, 2].map((slot) => [f, slot]));
  for (const [i, [f, slot]] of places.entries()) {
    const at = () => Object.values(s.rooms).find((r) => r.floor === f && r.slot === slot);
    if (!at()) s = mustOk(buildRoom(s, f, slot));
    if (!at().householdId) {
      s.applicants = [];
      s = mustOk(refreshApplicants(s));
      s = mustOk(acceptApplicant(s, s.applicants[0].id, at().id));
    }
    const members = s.households[at().householdId].memberIds;
    members.forEach((id, k) => Object.assign(s.persons[id], { partnerId: null, parentIds: [], mood: 60 }, k === 0 ? LIVES[i] : { age: 8 }));
  }
  s.applicants = [];
  s.pendingEvent = null;
  s.activeArc = null;
  s.week = 40;
  return s;
}

const heads = (s) => [2, 3].flatMap((f) => [0, 1, 2].map((slot) => s.persons[s.households[Object.values(s.rooms).find((r) => r.floor === f && r.slot === slot).householdId].memberIds[0]]));
const storyOf = (sceneId) => data.stories.find((t) => [t.scene, t.solved, t.leak].includes(sceneId) || data.scenes.find((x) => x.id === t.solved)?.choices.some((c) => c.goto === sceneId));

function openScene(s, sceneId, step = null) {
  const [a, b, c] = heads(s);
  s.pendingEvent = buildSecretEvent(s, data, { storyId: storyOf(sceneId).id, sceneId, cast: { aId: a.id, bId: b.id, cId: c.id }, step }, formatRoomNumber);
  return s;
}

function openCase(s, found = []) {
  const [a, b, ...rest] = heads(s);
  s.secrets.case = {
    id: 'cry', cast: { aId: a.id, bId: b.id }, suspects: [rest[0].id, a.id, rest[1].id, rest[2].id], found, cleared: [], looks: 2, startWeek: s.week, leakWeek: s.week + 3,
  };
  return s;
}

function assertHealthy(s, where) {
  for (const key of ['cash', 'heat', 'pageRisk', 'mapRating']) assert.ok(Number.isFinite(s[key]), `${where}: ${key}`);
  assert.ok(s.cash >= 0, `${where}: cash below zero`);
  for (const p of Object.values(s.persons)) assert.ok(Number.isFinite(p.mood) && p.mood >= 0 && p.mood <= 100, `${where}: mood of ${p.name}`);
  for (const h of Object.values(s.households)) for (const id of h.memberIds) assert.equal(s.persons[id]?.status, 'active', `${where}: ghost member`);
}

test('v0.3.38 secrets: every id in the data points at something that exists', () => {
  const sceneIds = data.scenes.map((x) => x.id);
  assert.equal(new Set(sceneIds).size, sceneIds.length);
  for (const t of data.stories) {
    for (const id of [t.scene, t.solved, t.leak].filter(Boolean)) assert.ok(sceneIds.includes(id), `${t.id} -> ${id}`);
    assert.ok(t.scene || (t.solved && t.leak && t.rumor && t.ask && t.heart), `${t.id}: a case needs its texts`);
  }
  for (const scene of data.scenes) {
    assert.ok(storyOf(scene.id), `${scene.id} is never opened`);
    for (const c of scene.choices) {
      if (c.goto) assert.ok(sceneIds.includes(c.goto), c.goto);
      for (const e of c.next || []) assert.ok(e.label && e.result, `${scene.id}.${c.id}.${e.id}`);
      assert.ok(c.label && c.result, `${scene.id}.${c.id}`);
    }
    for (const id of scene.props || []) assert.ok(data.props[id], `${scene.id}: name of ${id}`);
    if (scene.show) assert.ok(SHOW_IDS.includes(scene.show), `${scene.id}: picture ${scene.show}`);
  }
  assert.deepEqual(Object.keys(data.props).filter((id) => !PROP_IDS.includes(id)), []);
  assert.deepEqual(data.spots.map((x) => x.id).filter((id) => !HALL_SPOTS[id]), []);
  const keys = listEndings(data).map((e) => e.key);
  assert.equal(new Set(keys).size, keys.length);
});

test('v0.3.38 secrets: texts keep the landlord voice and leave no placeholder', () => {
  const texts = JSON.stringify(data);
  assert.equal(/\b(Heat|Risk|Clean|Dirty|Swap|Buff|Debuff|Cooldown|Synergy)\b|ซองเทา|ครับ|ค่ะ|นะคะ/.test(texts), false);
  assert.equal(/\p{Extended_Pictographic}/u.test(texts), false);
  for (const scene of data.scenes) {
    const ev = openScene(makeTown(), scene.id).pendingEvent;
    assert.equal(/[{}]|undefined|NaN/.test(JSON.stringify([ev.episode.title, ev.episode.text, ev.episode.choices.map((c) => c.label + c.subLabel)])), false, scene.id);
  }
});

test('v0.3.38 secrets: every choice of every scene resolves, also with no money', () => {
  for (const scene of data.scenes) {
    scene.choices.forEach((choice, i) => {
      for (const cash of [500000, 0]) {
        const s = openScene(makeTown(), scene.id);
        s.cash = cash;
        const res = resolveArcChoice(s, i);
        const where = `${scene.id}.${choice.id} cash ${cash}`;
        let next = mustOk(res);
        assertHealthy(next, where);
        assert.equal(/[{}]|undefined|NaN/.test(res.result.text + res.result.summary), false, where);
        if (choice.goto) {
          assert.equal(next.pendingEvent.sceneId, choice.goto, where);
          continue;
        }
        if (choice.next) {
          assert.equal(next.pendingEvent.step, choice.id, where);
          choice.next.forEach((end, k) => {
            const done = mustOk(resolveArcChoice(next, k));
            assertHealthy(done, `${where} > ${end.id}`);
            assert.equal(done.pendingEvent, null);
            assert.equal(done.secrets.endings[`${scene.id}.${end.id}`], 40);
          });
          continue;
        }
        assert.equal(next.pendingEvent, null, where);
        assert.equal(next.secrets.endings[`${scene.id}.${choice.id}`], 40, where);
        assert.ok(next.secrets.nextWeek > 40, where);
        next = mustOk(tickWeek(next));
        assertHealthy(next, `${where} next week`);
      }
    });
  }
});

test('v0.3.38 secrets: clues point at one suspect only', () => {
  let cases = 0;
  for (let seed = 1; seed <= 12; seed += 1) {
    const s = makeTown(seed);
    for (let hash = 0; hash < 60; hash += 1) {
      const due = pickSecretStory(s, data, secretHash(`${seed}:${hash}`));
      if (!due?.suspects) continue;
      cases += 1;
      const fact = (id) => JSON.stringify(getSuspectFacts(s, id));
      assert.equal(due.suspects.filter((id) => fact(id) === fact(due.cast.aId)).length, 1);
      assert.ok(due.suspects.length >= 3 && isSecretCastValid(s, due.story, due.cast));
    }
  }
  assert.ok(cases > 50, `only ${cases} cases`);
});

test('v0.3.38 secrets: looking costs a look, two a week, and every spot says something', () => {
  let s = openCase(makeTown());
  for (const spot of data.spots) assert.ok(getClueText(s, data, spot.id, formatRoomNumber).length > 8, spot.id);
  s = mustOk(lookForSecretClue(s, 'shoes'));
  assert.equal(lookForSecretClue(s, 'shoes').error, 'ALREADY_FOUND');
  s = mustOk(lookForSecretClue(s, 'camera'));
  assert.equal(lookForSecretClue(s, 'mail').error, 'NO_LOOKS_LEFT');
  assert.equal(lookForSecretClue(s, 'nowhere').error, 'NO_CASE');
  assert.equal(getSecretCase(s).clues.length, 2);
  s = mustOk(tickWeek(s));
  assert.equal(getSecretCase(s).looks, 2, 'a new week gives new looks');
});

test('v0.3.38 secrets: the right person talks, the wrong one sulks and the story leaks sooner', () => {
  const s = openCase(makeTown());
  const { cast, suspects } = s.secrets.case;
  const right = accuseSecretSuspect(s, cast.aId);
  assert.ok(right.ok && right.isRight);
  assert.equal(right.state.pendingEvent.sceneId, 'talk_cry');
  assert.equal(right.state.secrets.solved, 1);
  assert.equal(accuseSecretSuspect(right.state, cast.aId).error, 'EVENT_PENDING');

  let t = s;
  const wrong = suspects.filter((id) => id !== cast.aId);
  for (const [i, id] of wrong.entries()) {
    const before = t.persons[id].mood;
    const res = accuseSecretSuspect(t, id);
    assert.ok(res.ok && !res.isRight && res.text && !/[{}]/.test(res.text));
    assert.ok(res.state.persons[id].mood < before);
    assert.equal(accuseSecretSuspect(res.state, id).ok, false);
    t = res.state;
    assert.equal(Boolean(t.pendingEvent), i === 2, 'the third mistake lets it out');
  }
  assert.equal(t.pendingEvent.sceneId, 'leak_cry');
  assert.equal(accuseSecretSuspect(s, 'nobody').error, 'NOT_A_SUSPECT');
});

test('v0.3.38 secrets: an unsolved case leaks by itself and never locks the game', () => {
  let s = openCase(makeTown());
  let leaked = false;
  for (let i = 0; i < 12 && !leaked; i += 1) {
    if (s.pendingEvent) s.pendingEvent = null;
    s = mustOk(tickWeek(s));
    leaked = s.pendingEvent?.sceneId === 'leak_cry' || !s.secrets.case;
  }
  assert.ok(leaked);
});

test('v0.3.38 secrets: catching things and sending watchers home changes the fight', () => {
  assert.deepEqual(getStageBonus({ watchers: 3, caught: 4 }), { pageRisk: 1, moodCast: 2 });
  assert.deepEqual(getStageBonus(null), { pageRisk: 0, moodCast: 0 });
  assert.deepEqual(getStageBonus({ watchers: 1e9, caught: -4 }), { pageRisk: 3, moodCast: 0 });
  const s = openScene(makeTown(), 'fight_flirt');
  const id = heads(s)[0].id;
  const plain = resolveArcChoice(s, 0);
  const good = resolveArcChoice(s, 0, { watchers: 0, caught: 4 });
  const crowd = resolveArcChoice(s, 0, { watchers: 4, caught: 0 });
  assert.equal(good.state.persons[id].mood - plain.state.persons[id].mood, 2);
  assert.equal(crowd.state.pageRisk - plain.state.pageRisk, 2);
});

test('v0.3.38 secrets: after a fight there are things to return and a feud to end', () => {
  const s = openScene(makeTown(), 'fight_flirt');
  const i = data.scenes.find((x) => x.id === 'fight_flirt').choices.findIndex((c) => c.id === 'breaker');
  let t = mustOk(resolveArcChoice(s, i));
  const left = getSecretLeftovers(t);
  assert.equal(left.pickup.items.length, 3);
  assert.equal(left.feuds.length, 1);
  const picked = pickUpSecretItem(t, 'slipper');
  assert.ok(picked.ok && picked.isNew);
  assert.equal(pickUpSecretItem(picked.state, 'slipper').error, 'NOT_HERE');
  t = picked.state;
  assert.equal(sootheSecretFeud({ ...t, cash: SOOTHE_COST - 1 }, 0).error, 'NOT_ENOUGH_CASH');
  const cash = t.cash;
  t = mustOk(sootheSecretFeud(t, 0));
  assert.equal(cash - t.cash, SOOTHE_COST);
  assert.equal(getSecretLeftovers(t).feuds.length, 0);
  assert.equal(sootheSecretFeud(t, 0).error, 'NO_FEUD');
});

test('v0.3.38 secrets: flirts keep their nature from form to room, and the interview gives them away', () => {
  const s = makeTown();
  const names = Array.from({ length: 400 }, (_, i) => ({ id: `x${i}`, name: `ชื่อ${i}`, age: 30 }));
  const flirts = names.filter((p) => isFlirt(s, p));
  assert.ok(flirts.length > 25 && flirts.length < 80, `${flirts.length} of 400`);
  const p = flirts[0];
  assert.equal(isFlirt(s, { ...p, id: 'other' }), true);
  assert.equal(isFlirt(s, { ...p, age: 17 }), false);
  assert.equal(isFlirt(s, { ...p, vipId: 'vip' }), false);
  assert.equal(isKnownFlirt(s, p, data), false);
  const answer = getFlirtAnswer(s, p, 'occupants_pets', data);
  assert.equal(answer.text, data.flirt.answer);
  assert.equal(isKnownFlirt(s, { ...p, interviewNotes: [answer.note] }, data), true);
  assert.equal(getFlirtAnswer(s, { ...p, secretTrait: 'gambler' }, 'occupants_pets', data), null);
});

test('v0.3.38 secrets: a flirt never has a married or related partner, or a minor', () => {
  const s = makeTown();
  const [a, b, c] = heads(s);
  for (let i = 0; !isFlirt(s, a); i += 1) a.name = `ลอง${i}`;
  const story = data.stories.find((t) => t.cast === 'flirt');
  const cast = { aId: a.id, bId: b.id, cId: c.id };
  assert.equal(isSecretCastValid(s, story, cast), true);
  for (const change of [{ partnerId: a.id }, { parentIds: [a.id] }, { age: 19 }, { status: 'moved' }]) {
    const t = structuredClone(s);
    Object.assign(t.persons[c.id], change);
    assert.equal(isSecretCastValid(t, story, cast), false, JSON.stringify(change));
  }
});

test('v0.3.38 secrets: old saves open, new ones survive a round trip, junk is dropped', () => {
  const old = JSON.parse(serializeSaveJson(createInitialState(3)));
  assert.equal('secrets' in old, false, 'an untouched book costs no bytes');
  assert.ok(isSecretsUntouched(normalizeState(old).secrets));
  const s = openCase(makeTown(), ['mail']);
  s.secrets.endings['fight_flirt.block'] = 30;
  s.secrets.lost.teddy = 2;
  const back = importSaveCode(exportSaveCode(s));
  assert.deepEqual((back.state || back).secrets, s.secrets);
  for (const junk of [null, 5, [], 'x', { case: { id: '<b>' }, feuds: 'no', pickup: { items: [{}] }, endings: { '__proto__ x': 4 }, flirts: 7, solved: 'NaN' }]) {
    assert.deepEqual(normalizeSecretsState(junk), createSecretsState());
  }
});

test('v0.3.38 secrets: a scene that no longer exists lets the player go on', () => {
  const s = openScene(makeTown(), 'fight_egg');
  s.pendingEvent.sceneId = 'removed_scene';
  const res = resolveArcChoice(s, 0);
  assert.ok(res.ok);
  assert.equal(res.state.pendingEvent, null);
  const t = openCase(makeTown());
  t.secrets.case.id = 'removed_story';
  assert.equal(getSecretCase(t), null);
  assert.equal(mustOk(tickWeek(t)).secrets.case, null);
});

test('v0.3.38 secrets: the saved random streams do not move', () => {
  const s = openCase(makeTown());
  const streams = (x) => [x.rngState, x.hrRngState];
  const id = s.secrets.case.cast.aId;
  let t = mustOk(lookForSecretClue(s, 'shoes'));
  t = mustOk(accuseSecretSuspect(t, id));
  t = mustOk(resolveArcChoice(t, 0));
  assert.deepEqual(streams(t), streams(s));
  for (const file of ['src/secrets.js', 'src/secrets-ui.js', 'src/core/quarrel-stage.js', 'src/theme/quarrel-props.js', 'src/theme/quarrel-backdrops.js', 'src/theme/quarrel-poses.js']) {
    assert.equal(/Math\.random|innerHTML|<filter|backdrop-filter|\bconfirm\(|\balert\(/.test(read(file)), false, file);
  }
  assert.equal(/engine\.js|secrets/.test(read('src/core/quarrel-stage.js')), false, 'the stage stays reusable');
});

test('v0.3.38 quarrel stage: things fly after different lines and actors stay inside', () => {
  for (let lines = 2; lines <= 9; lines += 1) {
    const plan = planThrows(lines, 4);
    assert.equal(plan.has(0), false);
    assert.equal(plan.size, Math.min(4, lines - 1), `${lines} lines`);
    assert.equal(new Set(plan.values()).size, plan.size);
    assert.ok([...plan.keys()].every((k) => k < lines));
  }
  for (let n = 1; n <= 3; n += 1) for (let i = 0; i < n; i += 1) assert.ok(getActorX(i, n) > 40 && getActorX(i, n) < STAGE_W - 40);
  assert.ok(readingMs('ก็นอนแล้ว') >= 1500 && readingMs('ก'.repeat(500)) === 4200);
});

test('v0.3.38 quarrel poses: every way of saying a line has arms, and the resting arms are still the ones of the figure', () => {
  const base = read('src/core/avatar-base.js');
  for (const d of Object.values(REST_ARMS)) assert.ok(base.includes(d), 'avatar-base.js changed its arms: update REST_ARMS');
  assert.ok(base.includes('circle(25, 119, 6') && base.includes('circle(76, 122, 6'));
  const anims = new Set(data.scenes.flatMap((s) => (s.lines || []).map((line) => line.juice?.anim)));
  for (const anim of [...anims, undefined]) for (let i = 0; i < 6; i += 1) assert.ok(POSE_IDS.includes(getSpeakPose(anim, i)), `${anim} ${i}`);
  assert.ok(POSE_IDS.includes(getListenPose('angry', false)) && POSE_IDS.includes(getListenPose('main', true)));
  assert.equal(getListenPose('main', false), '');
});

test('v0.3.38 secrets: works offline and the summary shows the real numbers', () => {
  const sw = read('sw.js');
  for (const file of ['src/secrets.js', 'src/secrets-ui.js', 'src/core/quarrel-stage.js', 'src/core/quarrel-stage.css', 'src/theme/quarrel-props.js', 'src/theme/quarrel-backdrops.js', 'src/theme/quarrel-poses.js', 'data/secrets.json']) assert.ok(sw.includes(`'./${file}'`), file);
  const s = makeTown();
  const [a, b] = heads(s);
  const text = describeSecretChoice(s, { effects: { cash: -700, moodCast: 3, pageRisk: 2, castEnd: 'evictA' } }, { aId: a.id, bId: b.id });
  for (const part of ['-700 บาท', 'อารมณ์คนในเรื่อง +3', 'เพจแฉ +2%', 'ย้ายออก']) assert.ok(text.includes(part), part);
  assert.ok(roomOfPerson(s, a.id));
});

test('v0.3.38 secrets: a clue and the tag of the suspect use the same words', () => {
  const ui = read('src/secrets-ui.js');
  for (const [shift, clue] of Object.entries(data.clues.shift)) {
    const word = clue.match(/กะ(เช้า|เย็น|ดึก)/)?.[0];
    assert.ok(word && ui.includes(`${shift}: 'ทำงาน${word}'`), shift);
  }
});
