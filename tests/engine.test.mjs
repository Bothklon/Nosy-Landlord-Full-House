import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

import { loadDataInNode } from '../src/data-store.js';
import {
  GAME_VERSION,
  SAVE_VERSION,
  FURN_SLOTS,
  initGameData,
  createInitialState,
  buildFloor,
  buildStairs,
  buildF1Amenity,
  buildRoom,
  upgradeRoom,
  buyFurniture,
  acceptApplicant,
  tickWeek,
  handleAge20Decision,
  handleAge70Passing,
  resolveBubble,
  resolveArcChoice,
  hasAnyNaN,
} from '../src/engine.js';
import { WEEK_DURATION_MS, PAUSE_REASONS, createTimeController } from '../src/time.js';
import { createRand, createHrRng, createVisualRng } from '../src/rng.js';
import {
  STORAGE_PREFIX,
  TRANSFER_PREFIX,
  normalizeState,
  exportSaveCode,
  importSaveCode,
  saveLocal,
  loadLocal,
} from '../src/save.js';
import { inheritLook, inheritTraits } from '../src/genetics.js';

const rootDir = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const data = await loadDataInNode();
initGameData(data);

test('version sync across package.json, version.json, and engine.js', () => {
  const pkg = JSON.parse(readFileSync(resolve(rootDir, 'package.json'), 'utf8'));
  const ver = JSON.parse(readFileSync(resolve(rootDir, 'version.json'), 'utf8'));
  assert.equal(pkg.version, GAME_VERSION);
  assert.equal(ver.version, GAME_VERSION);
  assert.equal(ver.saveVersion, SAVE_VERSION);
});

test('Single Source of Truth: FURN_SLOTS matches catalog.json and save.js', () => {
  assert.deepEqual([...FURN_SLOTS], data.catalog.FURN_SLOTS);
  const raw = { rooms: { rm_1: { floor: 2, slot: 0, level: 1, furniture: { bed: 'bed_basic', unknown_slot: 'x' } } } };
  const norm = normalizeState(raw);
  assert.deepEqual(Object.keys(norm.rooms.rm_1.furniture), [...FURN_SLOTS]);
  assert.equal(norm.rooms.rm_1.furniture.bed, 'bed_basic');
  assert.equal(norm.rooms.rm_1.furniture.cooling, null);
});

test('3-tier RNG streams are deterministic and isolated', () => {
  const r1 = createRand(777);
  const r2 = createRand(777);
  assert.equal(r1.next(), r2.next());
  const hr = createHrRng(777);
  const vis = createVisualRng(777);
  assert.notEqual(r1.getState(), hr.getState());
  assert.notEqual(hr.getState(), vis.getState());
});

test('building rules: stairs required before room, F1 amenities weekly income, room tiers Lv.1-3', () => {
  let s = createInitialState(101);
  // Cannot place room on F2 before stairs
  let res = buildRoom(s, 2, 0, 1);
  assert.equal(res.ok, false);
  assert.equal(res.error, 'STAIRS_REQUIRED');

  // Build stairs on F2 then room Lv.1
  res = buildStairs(s, 2);
  assert.equal(res.ok, true);
  s = res.state;

  res = buildRoom(s, 2, 0, 1);
  assert.equal(res.ok, true);
  s = res.state;
  const rmId = res.roomId;
  assert.equal(s.rooms[rmId].width, 1);
  assert.equal(s.rooms[rmId].level, 1);
  assert.ok(s.applicants.length > 0, 'vacant room should generate applicants');

  // Upgrade room Lv.1 -> Lv.2 -> Lv.3
  s.cleanCash += 20000;
  res = upgradeRoom(s, rmId);
  assert.equal(res.ok, true);
  s = res.state;
  assert.equal(s.rooms[rmId].level, 2);
  assert.equal(s.rooms[rmId].width, 2);

  res = upgradeRoom(s, rmId);
  assert.equal(res.ok, true);
  s = res.state;
  assert.equal(s.rooms[rmId].level, 3);
  assert.equal(s.rooms[rmId].width, 3);

  // Build F1 amenity and verify weekly passive income
  res = buildF1Amenity(s, 0, 'coin_laundry');
  assert.equal(res.ok, true);
  s = res.state;
  const tick = tickWeek(s);
  assert.equal(tick.report.f1Income, 380);

  // Add F3 endless floor
  res = buildFloor(s);
  assert.equal(res.ok, true);
  assert.equal(res.floor, 3);
});

test('time controller: 1x=180s, 2x=90s, 4x=45s and Smart Auto-Pause preserves speed & progress', () => {
  assert.equal(WEEK_DURATION_MS[1], 180000);
  assert.equal(WEEK_DURATION_MS[2], 90000);
  assert.equal(WEEK_DURATION_MS[4], 45000);

  const tc = createTimeController({ speed: 2 });
  assert.equal(tc.isRunning(), true);
  tc.advance(200);
  const before = tc.getSnapshot().elapsedMs;
  assert.equal(before, 200);

  for (const reason of PAUSE_REASONS) {
    tc.setPauseFlag(reason, true);
    assert.equal(tc.isAutoPaused(), true);
    assert.equal(tc.isRunning(), false);
    assert.equal(tc.advance(250), 0);
    tc.setPauseFlag(reason, false);
  }
  assert.equal(tc.isRunning(), true);
  assert.equal(tc.getSnapshot().speed, 2);
  assert.equal(tc.getSnapshot().elapsedMs, 200);
});

test('age-20 autonomous family decision: stay, rent_local, and move_out -> alumni', () => {
  let s = createInitialState(202);
  s.cleanCash = 30000;
  s = buildStairs(s, 2).state;
  const r1 = buildRoom(s, 2, 0, 1);
  s = r1.state;
  const r2 = buildRoom(s, 2, 1, 1);
  s = r2.state;
  const acc = acceptApplicant(s, s.applicants[0].id, r1.roomId);
  s = acc.state;
  const hhId = acc.householdId;

  // Insert 3 children turning 20
  const makeChild = (id, name) => ({
    id, name, age: 20, ageWeeks: 0, birthWeek: 1, jobId: null, shift: 'morning',
    look: null, traits: ['tidy'], secretTrait: null, mood: 80,
    relationToHead: 'child', householdId: hhId, partnerId: null, parentIds: [acc.personId],
    age20Decided: false, status: 'active',
  });
  s.persons.c_stay = makeChild('c_stay', 'น้องอยู่ต่อ');
  s.persons.c_rent = makeChild('c_rent', 'น้องเช่าใหม่');
  s.persons.c_out = makeChild('c_out', 'น้องย้ายออก');
  s.households[hhId].memberIds.push('c_stay', 'c_rent', 'c_out');

  assert.equal(handleAge20Decision(s, 'c_stay', 'stay'), 'stay');
  assert.equal(s.persons.c_stay.householdId, hhId);

  assert.equal(handleAge20Decision(s, 'c_rent', 'rent_local'), 'rent_local');
  assert.ok(s.rooms[r2.roomId].householdId, 'rent_local should occupy vacant room');
  assert.notEqual(s.persons.c_rent.householdId, hhId);

  assert.equal(handleAge20Decision(s, 'c_out', 'move_out'), 'move_out');
  assert.equal(s.persons.c_out.status, 'alumni');
  assert.ok(s.alumni.some((a) => a.personId === 'c_out' && a.reason === 'move_out'));
});

test('age-70 passing: heir inherits room and deceased enters alumni; last resident vacates room', () => {
  let s = createInitialState(303);
  s.cleanCash = 20000;
  s = buildStairs(s, 2).state;
  const r1 = buildRoom(s, 2, 0, 1);
  s = r1.state;
  const acc = acceptApplicant(s, s.applicants[0].id, r1.roomId);
  s = acc.state;
  const headId = acc.personId;
  const hhId = acc.householdId;

  // Add heir
  s.persons.heir_1 = {
    id: 'heir_1', name: 'ทายาท สุขใจ', age: 35, ageWeeks: 0, birthWeek: 1, jobId: 'office_clerk', shift: 'morning',
    look: null, traits: ['frugal'], secretTrait: null, mood: 80,
    relationToHead: 'adult_child', householdId: hhId, partnerId: null, parentIds: [headId],
    age20Decided: true, status: 'active',
  };
  s.households[hhId].memberIds.push('heir_1');

  // Head reaches 70 -> passes away, heir inherits
  s.persons[headId].age = 70;
  const res1 = handleAge70Passing(s, headId);
  assert.equal(res1.inherited, true);
  assert.equal(res1.heirId, 'heir_1');
  assert.equal(s.rooms[r1.roomId].householdId, hhId);
  assert.equal(s.persons.heir_1.relationToHead, 'head');
  assert.ok(s.alumni.some((a) => a.personId === headId && a.reason === 'passed'));

  // Heir reaches 70 -> last resident passes away, room becomes vacant
  s.persons.heir_1.age = 70;
  const res2 = handleAge70Passing(s, 'heir_1');
  assert.equal(res2.inherited, false);
  assert.equal(s.rooms[r1.roomId].householdId, null);
  assert.equal(s.households[hhId], undefined);
});

test('genetics inheritance blends parent traits and can inherit secret trait', () => {
  const rng = createHrRng(555);
  const pA = { traits: ['tidy', 'romantic'], secretTrait: 'powder_dealer', look: { skin: 0, head: 'oval', hair: 'short', back: 'none', hc: '#2c221e', glasses: 1 } };
  const pB = { traits: ['gossip'], secretTrait: null, look: { skin: 2, head: 'round', hair: 'fringe', back: 'long', hc: '#6b442c', glasses: 0 } };
  const childLook = inheritLook(pA, pB, rng);
  assert.ok(childLook && typeof childLook.hc === 'string');

  let sawSecret = false;
  for (let i = 0; i < 40; i += 1) {
    const res = inheritTraits(pA, pB, data.traits, rng);
    assert.ok(res.traits.length >= 1);
    if (res.secretTrait === 'powder_dealer') sawSecret = true;
  }
  assert.equal(sawSecret, true);
});

test('save round-trip preserves all fields, nlfh_ prefix, NLFH1. transfer code, and zero NaN', () => {
  assert.equal(STORAGE_PREFIX, 'nlfh_');
  assert.equal(TRANSFER_PREFIX, 'NLFH1.');

  let s = createInitialState(404);
  s.cleanCash = 18500;
  s.dirtyCash = 2400;
  s.heat = 17;
  s.pageRisk = 9;
  s = buildStairs(s, 2).state;
  s = buildF1Amenity(s, 1, 'vending_noodle').state;
  const r1 = buildRoom(s, 2, 0, 1);
  s = r1.state;
  s = buyFurniture(s, r1.roomId, 'bed_basic').state;
  s = buyFurniture(s, r1.roomId, 'cool_ac').state;
  s = acceptApplicant(s, s.applicants[0].id, r1.roomId).state;
  s = resolveBubble(s, 'bub_parcel_mix', 0, r1.roomId).state;
  s = tickWeek(s).state;

  // Transfer code round-trip
  const code = exportSaveCode(s);
  assert.ok(code.startsWith('NLFH1.'));
  const imp = importSaveCode(code);
  assert.equal(imp.ok, true);
  assert.equal(hasAnyNaN(imp.state), false);
  assert.deepEqual(imp.state, normalizeState(s));

  // LocalStorage adapter round-trip
  const mem = new Map();
  const mockStorage = {
    getItem: (k) => (mem.has(k) ? mem.get(k) : null),
    setItem: (k, v) => mem.set(k, String(v)),
    removeItem: (k) => mem.delete(k),
  };
  assert.equal(saveLocal(s, mockStorage), true);
  const loaded = loadLocal(mockStorage);
  assert.deepEqual(loaded, normalizeState(s));

  // Corrupted / NaN legacy save resilience
  const broken = normalizeState({ cleanCash: NaN, dirtyCash: 'oops', heat: 999, week: -5, rooms: { r1: { level: 99 } } });
  assert.equal(hasAnyNaN(broken), false);
  assert.equal(broken.heat, 100);
  assert.equal(broken.week, 1);
  assert.equal(broken.rooms.r1.level, 3);
});

test('data integrity: 12 bubbles, 4 3-episode arcs, 2 secret traits, secular Thai tone', () => {
  assert.equal(data.traits.secretTraits.length, 2);
  assert.equal(data.arcs.bubbles.length, 12);
  assert.equal(data.arcs.arcs.length, 4);
  for (const arc of data.arcs.arcs) {
    assert.equal(arc.episodes.length, 3, `Arc ${arc.id} must have 3 episodes`);
  }
  const allText = JSON.stringify(data.arcs) + JSON.stringify(data.traits);
  assert.equal(allText.includes('โยม'), false, 'Secular tone must not use โยม');
  assert.equal(/ครับ|ค่ะ/.test(allText), false, 'Landlord neutral tone must not use ครับ/ค่ะ');
});
