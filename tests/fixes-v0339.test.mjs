import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  GAME_VERSION, createInitialState, computeMonthlyPreview, getCommunalWeeklyIncome, getSeasonInfo, tickWeek,
} from '../src/engine.js';
import {
  SAVE_KEY, SAVE_BAK_KEY, SAVE_NEWER_KEY, exportPackedSaveCode, exportSaveCode, importSaveCode, isNewerVersion,
  loadLocalWithRecovery, saveLocal, serializeSaveJson,
} from '../src/save.js';
import { fnv1aHex } from '../src/rng.js';
import { packText, unpackText } from '../src/core/text-pack.js';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const makeStore = (init = {}) => {
  const m = new Map(Object.entries(init));
  return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) };
};
const asVersion = (state, savedVersion, extra = {}) => JSON.stringify({ ...JSON.parse(serializeSaveJson(state)), savedVersion, ...extra });

test('forecast: karaoke on B1, B2 and B3 at any level gives the month the weekly tick really pays', () => {
  for (const quietHours of [false, true]) {
    for (const week of [1, 13, 25, 37]) {
      let s = createInitialState(77);
      s.week = week;
      s.cash = 5e6;
      s.basementDepth = 3;
      s.dormRules = { ...s.dormRules, quietHours };
      s.communal = {
        B1: [1, 2, 3].map((level) => ({ id: 'karaoke_lounge', startSlot: 0, slots: 2, level, ...(level > 1 ? { depth: level } : {}) })),
        R: [{ id: 'mookata_deck', startSlot: 0, slots: 2, level: 2 }],
      };
      const season = getSeasonInfo(week, s.mutator);
      const perWeek = [...s.communal.B1.map((it) => ['B1', it]), ['R', s.communal.R[0]]]
        .reduce((sum, [z, it]) => sum + getCommunalWeeklyIncome(z, it, season, quietHours), 0);
      const forecast = computeMonthlyPreview(s).f1Monthly;
      assert.equal(forecast, perWeek * 4);
      s = tickWeek(s).state;
      if (getSeasonInfo(s.week, s.mutator).id === season.id && s.week % 4 !== 1) assert.equal(s.monthlyF1Income * 4, forecast, `week ${week} quiet ${quietHours}`);
    }
  }
});

test('packed text comes back letter for letter, damaged text is refused', () => {
  const noise = Array.from({ length: 4000 }, (_, i) => String.fromCharCode(33 + ((i * 7919) % 90))).join('');
  for (const t of ['', 'a', 'x'.repeat(255), 'x'.repeat(256), 'หอนี้มีเรื่อง '.repeat(900), noise, noise + noise]) assert.equal(unpackText(packText(t)), t);
  assert.throws(() => unpackText(packText('หอนี้มีเรื่อง '.repeat(90)).slice(0, 40)));
  assert.throws(() => unpackText(packText('a'.repeat(5000)), 1000));
});

test('packed save code: the same dorm, checked by the same hash', () => {
  const s = createInitialState(5);
  const plain = importSaveCode(exportSaveCode(s));
  const packed = importSaveCode(exportPackedSaveCode(s));
  assert.equal(packed.ok, true);
  assert.deepEqual(packed.state, plain.state);
  const code = exportPackedSaveCode(s);
  assert.equal(importSaveCode(`${code.slice(0, 40)}A${code.slice(42)}`).ok, false);
});

test('version guard compares numbers', () => {
  assert.equal(isNewerVersion('0.3.40', '0.3.39'), true);
  assert.equal(isNewerVersion('0.10.0', '0.9.9'), true);
  assert.equal(isNewerVersion('0.3.4', '0.3.39'), false);
  assert.equal(isNewerVersion(GAME_VERSION), false);
  for (const v of [undefined, null, '', 'abc', {}]) assert.equal(isNewerVersion(v), false);
});

test('a code from a newer game is refused with a reason; codes without a version still open', () => {
  const s = createInitialState(5);
  const encode = (json) => `NLFH1.${fnv1aHex(json)}.${Buffer.from(json, 'utf8').toString('base64')}`;
  const refused = importSaveCode(encode(asVersion(s, '9.0.0')));
  assert.equal(refused.ok, false);
  assert.equal(refused.code, 'NEWER_VERSION');
  assert.match(refused.error, /9\.0\.0/);
  const { savedVersion, ...unstamped } = JSON.parse(serializeSaveJson(s));
  assert.equal(savedVersion, GAME_VERSION);
  assert.equal(importSaveCode(encode(JSON.stringify(unstamped))).ok, true);
  assert.equal(importSaveCode(exportSaveCode(s)).ok, true);
});

test('older game on a newer save: plays on, keeps the original, and the newer game takes it back', () => {
  const s = createInitialState(5);
  s.week = 9;
  const newer = asVersion(s, '9.0.0', { futureThing: 1 });
  const store = makeStore({ [SAVE_KEY]: newer });
  const res = loadLocalWithRecovery(store);
  assert.equal(res.newerVersion, '9.0.0');
  assert.equal(res.state.week, 9);
  saveLocal(res.state, store);
  assert.equal(store.getItem(SAVE_NEWER_KEY), newer);
  assert.equal(loadLocalWithRecovery(store).newerVersion, undefined);
  assert.equal(store.getItem(SAVE_NEWER_KEY), newer, 'an old game never throws the copy away');

  // The same story seen by the newer game: the kept copy is now not newer than the game
  const kept = asVersion(s, GAME_VERSION, { futureThing: 1 });
  const same = makeStore({ [SAVE_KEY]: asVersion(s, '0.3.38'), [SAVE_NEWER_KEY]: kept });
  loadLocalWithRecovery(same);
  assert.equal(JSON.parse(same.getItem(SAVE_KEY)).futureThing, 1);
  assert.equal(JSON.parse(same.getItem(SAVE_BAK_KEY)).savedVersion, '0.3.38');
  assert.equal(same.getItem(SAVE_NEWER_KEY), null);

  const later = { ...s, week: 12 };
  const other = createInitialState(6);
  for (const current of [later, other]) {
    const raw = asVersion(current, '0.3.38');
    const moved = makeStore({ [SAVE_KEY]: raw, [SAVE_NEWER_KEY]: kept });
    loadLocalWithRecovery(moved);
    assert.equal(moved.getItem(SAVE_KEY), raw, 'later progress and other dorms win');
  }
});

test('big dorm: the closing page sends the packed code, everything else the usual one', () => {
  const main = read('src/main.js');
  assert.match(main, /uploadCloudSave\(getCloudPayload\(keepalive\), \{ keepalive \}\)/);
  assert.match(main, /sameProgress && !isCloudNewer/);
  assert.match(read('sw.js'), /core\/text-pack\.js/);
});

test('far view paints people without shadows and faint lines, and only there', () => {
  const css = read('src/paper.css');
  assert.match(css, /#stage\.is-far \.paper-actor \.avatar-cast-shadow/);
  assert.doesNotMatch(css, /^\.avatar-cast-shadow[^{]*\{\s*display: none/m);
});
