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
  getWeeksPerAgeYear,
  createInitialState,
  buildFloor,
  buildStairs,
  buildF1Amenity,
  buildRoom,
  upgradeRoom,
  buyFurniture,
  inspectRoom,
  decideShadyResident,
  acceptApplicant,
  tickWeek,
  handleAge20Decision,
  handleAge70Passing,
  areRelated,
  resolveBubble,
  resolvePoliceRaid,
  resolvePageExpose,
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

test('version sync across package.json, version.json, index.html, whatsNew.json, and engine.js', () => {
  const pkg = JSON.parse(readFileSync(resolve(rootDir, 'package.json'), 'utf8'));
  const ver = JSON.parse(readFileSync(resolve(rootDir, 'version.json'), 'utf8'));
  const wn = JSON.parse(readFileSync(resolve(rootDir, 'data/whatsNew.json'), 'utf8'));
  const html = readFileSync(resolve(rootDir, 'index.html'), 'utf8');
  assert.equal(GAME_VERSION, '0.1.1');
  assert.equal(pkg.version, GAME_VERSION);
  assert.equal(ver.version, GAME_VERSION);
  assert.equal(wn.version, GAME_VERSION);
  assert.equal(ver.saveVersion, SAVE_VERSION);
  assert.ok(html.includes(`content="${GAME_VERSION}"`), 'index.html meta app-version must match');
});

test('Single Source of Truth: FURN_SLOTS & WEEKS_PER_AGE_YEAR=4 match catalog.json and save.js', () => {
  assert.equal(data.catalog.WEEKS_PER_AGE_YEAR, 4);
  assert.equal(getWeeksPerAgeYear(), 4);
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
  let res = buildRoom(s, 2, 0, 1);
  assert.equal(res.ok, false);
  assert.equal(res.error, 'STAIRS_REQUIRED');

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

  res = buildF1Amenity(s, 0, 'coin_laundry');
  assert.equal(res.ok, true);
  s = res.state;
  const tick = tickWeek(s);
  assert.equal(tick.report.f1Income, 220);

  res = buildFloor(s);
  assert.equal(res.ok, true);
  assert.equal(res.floor, 3);
});

test('time controller: 1x=180s, 2x=90s, 4x=45s, 8x=22.5s and Smart Auto-Pause', () => {
  assert.equal(WEEK_DURATION_MS[1], 180000);
  assert.equal(WEEK_DURATION_MS[2], 90000);
  assert.equal(WEEK_DURATION_MS[4], 45000);
  assert.equal(WEEK_DURATION_MS[8], 22500);

  const tc = createTimeController({ speed: 8 });
  assert.equal(tc.isRunning(), true);
  tc.advance(200);
  assert.equal(tc.getSnapshot().elapsedMs, 200);

  for (const reason of PAUSE_REASONS) {
    tc.setPauseFlag(reason, true);
    assert.equal(tc.isAutoPaused(), true);
    assert.equal(tc.isRunning(), false);
    assert.equal(tc.advance(250), 0);
    tc.setPauseFlag(reason, false);
  }
  assert.equal(tc.isRunning(), true);
  assert.equal(tc.getSnapshot().speed, 8);
  assert.equal(tc.getSnapshot().elapsedMs, 200);
});

test('4 weeks = 1 age year & age >= 20 autonomous family decision (stay/rent_local/move_out)', () => {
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

  const startAge = s.persons[acc.personId].age;
  for (let i = 0; i < 4; i += 1) {
    s = tickWeek(s).state;
  }
  assert.equal(s.persons[acc.personId].age, startAge + 1, '4 weeks must advance age by +1 year');

  const makeChild = (id, name, age) => ({
    id, name, age, ageWeeks: 0, birthWeek: 1, jobId: null, shift: 'morning',
    look: null, traits: ['tidy'], secretTrait: null, hiddenRevealed: false, mood: 80,
    relationToHead: 'child', householdId: hhId, partnerId: null, parentIds: [acc.personId],
    age20Resolved: false, status: 'active',
  });
  s.persons.c_stay = makeChild('c_stay', 'น้องอยู่ต่อ', 20);
  s.persons.c_rent = makeChild('c_rent', 'น้องเช่าใหม่', 21); // age >= 20 guard
  s.persons.c_out = makeChild('c_out', 'น้องย้ายออก', 20);
  s.households[hhId].memberIds.push('c_stay', 'c_rent', 'c_out');

  assert.equal(handleAge20Decision(s, 'c_stay', 'stay'), 'stay');
  assert.equal(s.persons.c_stay.householdId, hhId);
  assert.equal(s.persons.c_stay.age20Resolved, true);

  assert.equal(handleAge20Decision(s, 'c_rent', 'rent_local'), 'rent_local');
  assert.ok(s.rooms[r2.roomId].householdId, 'rent_local should occupy vacant room');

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

  s.persons.heir_1 = {
    id: 'heir_1', name: 'ทายาท สุขใจ', age: 35, ageWeeks: 0, birthWeek: 1, jobId: 'office_clerk', shift: 'morning',
    look: null, traits: ['frugal'], secretTrait: null, hiddenRevealed: false, mood: 80,
    relationToHead: 'adult_child', householdId: hhId, partnerId: null, parentIds: [headId],
    age20Resolved: true, status: 'active',
  };
  s.households[hhId].memberIds.push('heir_1');

  s.persons[headId].age = 70;
  const res1 = handleAge70Passing(s, headId);
  assert.equal(res1.inherited, true);
  assert.equal(res1.heirId, 'heir_1');
  assert.equal(s.rooms[r1.roomId].householdId, hhId);
  assert.equal(s.persons.heir_1.relationToHead, 'head');

  s.persons.heir_1.age = 70;
  const res2 = handleAge70Passing(s, 'heir_1');
  assert.equal(res2.inherited, false);
  assert.equal(s.rooms[r1.roomId].householdId, null);
  assert.equal(s.households[hhId], undefined);
});

test('hiddenRevealed + inspectRoom + sec_cctv + decideShadyResident (extort/evict/report)', () => {
  let s = createInitialState(606);
  s.cleanCash = 30000;
  s = buildStairs(s, 2).state;
  const r1 = buildRoom(s, 2, 0, 1);
  s = r1.state;
  const acc = acceptApplicant(s, s.applicants[0].id, r1.roomId);
  s = acc.state;
  const pid = acc.personId;
  const hhId = acc.householdId;

  // Assign secretTrait manually; verify hiddenRevealed=false & shadyDealActive=false by default
  s.persons[pid].secretTrait = 'powder_dealer';
  assert.equal(s.persons[pid].hiddenRevealed, false);
  assert.equal(s.households[hhId].shadyDealActive, false);

  // Cannot decide shady action before revealing
  assert.equal(decideShadyResident(s, r1.roomId, 'extort').ok, false);

  // Inspect with clue present -> guaranteed reveal; second inspect same week blocked
  s.rooms[r1.roomId].lastClueWeek = s.week;
  const insp = inspectRoom(s, r1.roomId);
  assert.equal(insp.ok, true);
  assert.equal(insp.found, true);
  s = insp.state;
  assert.equal(s.persons[pid].hiddenRevealed, true);
  assert.equal(inspectRoom(s, r1.roomId).error, 'ALREADY_INSPECTED_THIS_WEEK');

  // Decide extort -> activates shadyDealActive & grants dirtyCash
  const ext = decideShadyResident(s, r1.roomId, 'extort');
  assert.equal(ext.ok, true);
  assert.equal(ext.state.households[hhId].shadyDealActive, true);
  assert.ok(ext.state.dirtyCash >= 1200);

  // Decide report -> vacates household, reduces heat, awards cleanCash
  s.heat = 40;
  const rep = decideShadyResident(s, r1.roomId, 'report');
  assert.equal(rep.ok, true);
  assert.equal(rep.state.rooms[r1.roomId].householdId, null);
  assert.ok(rep.state.heat < 40);

  // CCTV auto-reveals unrevealed secretTrait immediately on install
  let s2 = createInitialState(607);
  s2.cleanCash = 30000;
  s2 = buildStairs(s2, 2).state;
  const r2 = buildRoom(s2, 2, 0, 1);
  s2 = r2.state;
  const acc2 = acceptApplicant(s2, s2.applicants[0].id, r2.roomId);
  s2 = acc2.state;
  s2.persons[acc2.personId].secretTrait = 'secret_gamble';
  const cctv = buyFurniture(s2, r2.roomId, 'sec_cctv');
  assert.equal(cctv.ok, true);
  assert.equal(cctv.revealedCount, 1);
  assert.equal(cctv.state.persons[acc2.personId].hiddenRevealed, true);
});

test('high heat triggers police_raid and high pageRisk triggers page_expose', () => {
  let s = createInitialState(707);
  s.cleanCash = 20000;
  s.dirtyCash = 4000;
  s.heat = 98;
  const t1 = tickWeek(s);
  s = t1.state;
  assert.equal(s.pendingEvent?.type, 'police_raid');
  assert.equal(s.stats.policeRaids, 1);
  const resRaid = resolvePoliceRaid(s, 0);
  assert.equal(resRaid.ok, true);
  assert.ok(resRaid.state.heat < 70);
  assert.ok(resRaid.state.dirtyCash < 4000);

  let s2 = createInitialState(708);
  s2.cleanCash = 20000;
  s2.pageRisk = 80;
  const t2 = tickWeek(s2);
  s2 = t2.state;
  assert.equal(s2.pendingEvent?.type, 'page_expose');
  assert.equal(s2.stats.pageExposes, 1);
  const resExp = resolvePageExpose(s2, 1);
  assert.equal(resExp.ok, true);
  assert.equal(resExp.state.ratingPenaltyWeeks, 4);
});

test('areRelated blocks parent-child, siblings, and grandparent-grandchild from marrying', () => {
  const s = createInitialState(808);
  s.persons = {
    gp: { id: 'gp', parentIds: [] },
    dad: { id: 'dad', parentIds: ['gp'] },
    mom: { id: 'mom', parentIds: [] },
    c1: { id: 'c1', parentIds: ['dad', 'mom'] },
    c2: { id: 'c2', parentIds: ['dad', 'mom'] },
    stranger: { id: 'stranger', parentIds: ['other_1'] },
  };
  assert.equal(areRelated(s, s.persons.dad, s.persons.c1), true, 'parent-child blocked');
  assert.equal(areRelated(s, s.persons.c1, s.persons.c2), true, 'siblings blocked');
  assert.equal(areRelated(s, s.persons.gp, s.persons.c1), true, 'grandparent-grandchild blocked');
  assert.equal(areRelated(s, s.persons.c1, s.persons.stranger), false, 'unrelated allowed');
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

test('save round-trip & v0.1.0 -> v0.1.1 migration preserve fields with zero NaN', () => {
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
  s = acceptApplicant(s, s.applicants[0].id, r1.roomId).state;
  s = resolveBubble(s, 'bub_parcel_mix', 0, r1.roomId).state;
  s = tickWeek(s).state;

  const code = exportSaveCode(s);
  assert.ok(code.startsWith('NLFH1.'));
  const imp = importSaveCode(code);
  assert.equal(imp.ok, true);
  assert.equal(hasAnyNaN(imp.state), false);
  assert.deepEqual(imp.state, normalizeState(s));

  // Legacy v0.1.0 person migration (age20Decided -> age20Resolved, hiddenRevealed -> false)
  const legacy = normalizeState({
    persons: { p1: { id: 'p1', name: 'เก่า', age: 20, age20Decided: true, secretTrait: 'powder_dealer' } },
    cleanCash: NaN,
    heat: 999,
  });
  assert.equal(hasAnyNaN(legacy), false);
  assert.equal(legacy.persons.p1.age20Resolved, true);
  assert.equal(legacy.persons.p1.hiddenRevealed, false);
  assert.equal(legacy.heat, 100);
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
