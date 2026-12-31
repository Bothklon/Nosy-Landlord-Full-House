import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadDataInNode } from '../src/data-store.js';
import {
  initGameData, createInitialState, buildFloor, buildRoom, buildStairs, acceptApplicant, rejectApplicant, refreshApplicants,
  resolveArcChoice, tickWeek, buyFurniture, getGuestCollection, getMilestonesStatus, getLegendCatalog,
  formatRoomNumber, FURN_SLOTS,
} from '../src/engine.js';
import { normalizeState, exportSaveCode, importSaveCode } from '../src/save.js';
import { buildGuestApplicant, buildSoiEpisode, isGuestId, listStartableSoiArcs, pickNextGuest } from '../src/soi.js';
import { clampCamera, getWorldBounds, DIM, floorTopY } from '../src/art.js';
import { AVATAR_SIGNATURE_KEYS } from '../src/core/avatar-signature.js';
import { getSheetViewKey } from '../src/ui.js';

const rootDir = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const data = await loadDataInNode();
initGameData(data);
const soi = data.soi;

function mustOk(res) {
  assert.ok(res.ok, `expected ok, got ${res.error || res.reason}`);
  return res.state;
}

/** 4 floors, two neighbouring rooms on floor 2 + one on floor 3, three households. */
function makeTown(seed = 7) {
  let s = createInitialState(seed);
  s.cash = 200000;
  s = mustOk(buildFloor(s));
  s = mustOk(buildFloor(s));
  for (const f of [2, 3]) if (!s.floors.find((x) => x.floor === f).hasStairs) s = mustOk(buildStairs(s, f));
  for (const [f, slot] of [[2, 0], [2, 1], [3, 0], [3, 1]]) {
    if (!Object.values(s.rooms).some((r) => r.floor === f && r.slot === slot)) s = mustOk(buildRoom(s, f, slot));
  }
  for (const [f, slot] of [[2, 0], [2, 1], [3, 0]]) {
    const room = Object.values(s.rooms).find((r) => r.floor === f && r.slot === slot);
    if (room.householdId) continue;
    s.applicants = [];
    s = mustOk(refreshApplicants(s));
    s = mustOk(acceptApplicant(s, s.applicants[0].id, room.id));
  }
  s.applicants = [];
  return s;
}

const roomAt = (s, floor, slot) => Object.values(s.rooms).find((r) => r.floor === floor && r.slot === slot);
const headAt = (s, floor, slot) => s.persons[s.households[roomAt(s, floor, slot).householdId].memberIds[0]];

/** Adds a partner to the 2-0 household so the affair cast is possible. */
function addPartner(s) {
  const a = headAt(s, 2, 0);
  const c = { ...structuredClone(a), id: 'p_partner_test', name: 'คู่ ทดสอบ', partnerId: a.id, relationToHead: 'partner' };
  a.partnerId = c.id;
  s.persons[c.id] = c;
  s.households[a.householdId].memberIds.push(c.id);
  return s;
}

function openArc(s, arcId) {
  const arc = soi.arcs.find((a) => a.id === arcId);
  const cast = arc.cast
    ? listStartableSoiArcs({ ...s, week: 60 }, { arcs: [arc] }, { hash: 0, isRainy: true })[0]?.cast
    : {};
  assert.ok(cast, `${arcId} must find a cast`);
  s.pendingEvent = {
    type: 'arc', soi: true, arcId, arcTitle: arc.title, epIndex: 0, epId: arc.episodes[0].id, cast,
    episode: buildSoiEpisode(s, arc, arc.episodes[0].id, cast, formatRoomNumber), targetRoomId: null,
  };
  return s;
}

function assertHealthy(s, where) {
  for (const key of ['cash', 'heat', 'pageRisk', 'mapRating']) assert.ok(Number.isFinite(s[key]), `${where}: ${key}`);
  for (const p of Object.values(s.persons)) {
    assert.ok(Number.isFinite(p.mood), `${where}: mood of ${p.name}`);
    if (p.status === 'active' && p.partnerId) assert.equal(s.persons[p.partnerId]?.status, 'active', `${where}: ${p.name} has a partner who left`);
  }
  for (const h of Object.values(s.households)) {
    assert.ok(h.memberIds.length > 0, `${where}: empty household`);
    for (const id of h.memberIds) assert.equal(s.persons[id]?.status, 'active', `${where}: ghost member`);
  }
}

test('soi data: ids, links, lengths, placeholders and wording', () => {
  assert.equal(soi.guests.length, 6);
  assert.equal(soi.arcs.length, 4);
  const raw = readFileSync(resolve(rootDir, 'data/soi.json'), 'utf8');
  assert.ok(!raw.includes('TODO'), 'unfinished text');
  assert.doesNotMatch(raw, /[\u{1F300}-\u{1FAFF}\u2600-\u27BF]/u);
  const jobs = new Set(data.catalog.JOBS.map((j) => j.id));
  const traits = new Set(data.traits.traits.map((t) => t.id));
  const texts = [];
  for (const g of soi.guests) {
    assert.ok(isGuestId(g.id) && jobs.has(g.jobId), g.id);
    assert.ok(g.traits.every((t) => traits.has(t)), g.id);
    if (g.look.sig) assert.ok(AVATAR_SIGNATURE_KEYS.includes(g.look.sig), g.id);
    assert.equal(g.text.chat.length, 4);
    for (const line of [g.text.firstImpression, g.text.apply, g.text.accepted, g.text.rejected, ...g.text.chat]) {
      assert.ok(line && line.length <= 90, `${g.id}: ${line}`);
      texts.push(line);
    }
  }
  for (const arc of soi.arcs) {
    const ids = new Set(arc.episodes.map((e) => e.id));
    const allowed = { affair: ['a', 'b', 'c', 'roomA', 'roomB'], wallwar: ['a', 'b', 'roomA', 'roomB'], crash: ['a', 'b', 'roomA', 'roomB'] }[arc.cast] || [];
    assert.ok(arc.title.length <= 40, arc.title);
    texts.push(arc.title);
    for (const ep of arc.episodes) {
      assert.ok(ep.title.length <= 40 && ep.text.length <= 170, `${arc.id}/${ep.id}`);
      texts.push(ep.title, ep.text);
      for (const c of ep.choices) {
        assert.ok(c.label.length <= 38, c.label);
        assert.ok(c.end ? !c.goto : ids.has(c.goto), `${arc.id}/${ep.id} link`);
        texts.push(c.label);
      }
      for (const m of JSON.stringify(ep).matchAll(/\{([A-Za-z]+)\}/g)) assert.ok(allowed.includes(m[1]), `${arc.id}/${ep.id} {${m[1]}}`);
    }
  }
  for (const t of texts) assert.doesNotMatch(t, /Heat|Risk|Clean|Dirty|Swap|Buff|Cooldown|Synergy|ครับ|ค่ะ|คะ|โยม/, t);
});

test('guests: one at a time, reject then return, unique, and kept through save', () => {
  let s = makeTown();
  s.week = 20;
  s.nextGuestWeek = 20;
  s = mustOk(refreshApplicants(s));
  let guests = s.applicants.filter((a) => isGuestId(a.vipId));
  assert.equal(guests.length, 1);
  const first = guests[0].vipId;
  const rejected = rejectApplicant(s, guests[0].id);
  assert.ok(rejected.farewell);
  s = rejected.state;
  assert.equal(pickNextGuest(s, soi, 0), null, 'must wait before the next guest');
  assert.ok([0, 1, 2, 3, 4, 5].every((h) => pickNextGuest({ ...s, week: 60 }, soi, h).id !== first), 'the next knock is someone else');

  const room = roomAt(s, 3, 1);
  const khem = soi.guests.find((g) => g.id === 'guest_ja_khem');
  s.applicants = [buildGuestApplicant(khem, s.week)];
  s = mustOk(acceptApplicant(s, s.applicants[0].id, room.id));
  assert.equal(s.guestsMet.guest_ja_khem, 20);
  for (let h = 0; h < 12; h += 1) assert.notEqual(pickNextGuest({ ...s, week: 90 }, soi, h)?.id, 'guest_ja_khem');

  const back = importSaveCode(exportSaveCode(s));
  assert.ok(back.ok);
  const p = Object.values(back.state.persons).find((x) => x.vipId === 'guest_ja_khem');
  assert.equal(p.look.sig, 'khem');
  const col = getGuestCollection(back.state);
  assert.equal(col.metCount, 1);
  assert.equal(col.items.find((i) => i.met).room.id, room.id);
  assert.equal(getMilestonesStatus(back.state).items.find((i) => i.id === 'guest_1').claimable, true);
  for (const key of ['tenants', 'events', 'titles', 'relics']) assert.ok(!getLegendCatalog()[key].some((i) => isGuestId(i.id)));
});

test('guests: an old save without the new fields loads and gets a guest later', () => {
  const s = makeTown();
  s.week = 40;
  for (const k of ['guestsMet', 'nextGuestWeek', 'lastGuestId', 'soiArcWeeks']) delete s[k];
  const n = normalizeState(JSON.parse(JSON.stringify(s)));
  assert.deepEqual(n.guestsMet, {});
  assert.deepEqual(n.soiArcWeeks, {});
  assert.equal(n.nextGuestWeek, 42);
});

test('soi arcs: every path ends cleanly with no broken numbers, couples or households', () => {
  let endings = 0;
  for (const arc of soi.arcs) {
    const walk = (s, depth) => {
      assert.ok(depth <= arc.episodes.length, `${arc.id} must not loop`);
      s.pendingEvent.episode.choices.forEach((choice, i) => {
        assert.ok(choice.title && choice.subLabel);
        assert.doesNotMatch(s.pendingEvent.episode.text + choice.title, /[{}]|undefined/);
        const next = mustOk(resolveArcChoice(s, i));
        assertHealthy(next, `${arc.id} ${s.pendingEvent.epId}[${i}]`);
        if (!next.activeArc) {
          endings += 1;
          assert.equal(next.soiArcWeeks[arc.id], next.week);
          assertHealthy(mustOk(importSaveCode(exportSaveCode(next))), `${arc.id} after save`);
          return;
        }
        const back = mustOk(importSaveCode(exportSaveCode(next)));
        assert.deepEqual(back.activeArc, next.activeArc, 'a running story survives save and load');
        const active = next.activeArc;
        const epState = structuredClone(next);
        epState.activeArc = active;
        epState.pendingEvent = {
          ...s.pendingEvent, epId: active.step, epIndex: active.epIndex,
          episode: buildSoiEpisode(next, arc, active.step, active.cast, formatRoomNumber),
        };
        walk(epState, depth + 1);
      });
    };
    walk(openArc(addPartner(makeTown()), arc.id), 1);
  }
  assert.ok(endings >= 20, `${endings} endings`);
});

test('soi storm: preparing protects the top floor through the real weekly flow', () => {
  const run = (pick) => {
    let s = openArc(makeTown(), 'arc_soi_storm');
    s = mustOk(resolveArcChoice(s, pick));
    for (let i = 0; i < 6 && !(s.pendingEvent?.soi); i += 1) {
      s.pendingEvent = null;
      const res = tickWeek(s);
      s = res.state || res;
    }
    assert.ok(s.pendingEvent?.soi, 'the storm arrives');
    const top = Math.max(...Object.values(s.rooms).map((r) => r.floor));
    return { epId: s.pendingEvent.epId, ready: s.stats.stormReady || 0, wear: Object.values(s.rooms).filter((r) => r.floor === top).reduce((n, r) => n + r.wearScore, 0) };
  };
  const ready = run(0);
  const bare = run(2);
  assert.equal(ready.epId, 'hit_ready');
  assert.equal(ready.ready, 1);
  assert.equal(bare.epId, 'hit_bare');
  assert.ok(bare.wear > ready.wear + 2, `${bare.wear} vs ${ready.wear}`);
});

test('soi arcs: a story ends quietly when its cast has left', () => {
  let s = openArc(makeTown(), 'arc_soi_wallwar');
  s = mustOk(resolveArcChoice(s, 0));
  s.activeArc.cast.bId = 'p_gone';
  for (let i = 0; i < 6 && s.activeArc?.soi; i += 1) {
    s.pendingEvent = null;
    const res = tickWeek(s);
    s = res.state || res;
  }
  assert.ok(!s.activeArc?.soi);
  assert.ok(s.soiArcWeeks.arc_soi_wallwar);
});

test('v0.3.37 fixes: replacing keeps one item per slot, tall buildings can scroll below the HUD, confirm sheets have view keys', () => {
  let s = makeTown();
  const slot = FURN_SLOTS.find((k) => data.catalog.FURNITURE.filter((f) => f.slot === k).length > 1);
  const [x, y] = data.catalog.FURNITURE.filter((f) => f.slot === slot);
  const id = roomAt(s, 2, 0).id;
  s = mustOk(buyFurniture(s, id, x.id));
  s = mustOk(buyFurniture(s, id, y.id));
  assert.equal(s.rooms[id].furniture[slot], y.id);
  const main = readFileSync(resolve(rootDir, 'src/main.js'), 'utf8');
  const fromTitle = main.slice(main.indexOf("act === 'newGameFromTitle'"), main.indexOf("act === 'randomDormName'"));
  assert.ok(fromTitle.includes('confirmNewGame') && !fromTitle.includes('clearLocal'), 'title must ask before wiping a save');
  assert.notEqual(
    getSheetViewKey('replaceFurnConfirm', s, { modal: { roomId: id, furnId: x.id } }),
    getSheetViewKey('replaceFurnConfirm', s, { modal: { roomId: id, furnId: y.id } })
  );

  while (s.floors.length < 8) { s.cash = 900000; s = mustOk(buildFloor(s)); }
  const bounds = getWorldBounds(s);
  const topFloor = Math.max(...s.floors.map((f) => f.floor));
  for (const k of [0.4, 0.8, 1.4]) {
    const cam = clampCamera({ x: 0, y: 99999, k, minK: 0.3, maxK: 1.8 }, 390, 760, bounds);
    assert.ok(cam.y + floorTopY(s, topFloor) * k >= 126, `top floor clears the HUD at zoom ${k}`);
  }
  assert.ok(DIM.slot > 0);
});

test('offline cache lists every new file', () => {
  const sw = readFileSync(resolve(rootDir, 'sw.js'), 'utf8');
  for (const f of ['data/soi.json', 'src/soi.js', 'src/core/avatar-signature.js']) assert.ok(sw.includes(`./${f}`), f);
});
