/**
 * Nosy Landlord: Full House — Core Pure JS Engine v0.2.2 (Zero DOM / Zero window)
 * Single Source of Truth for FURN_SLOTS, unified cash wallet (state.cash + bribePool),
 * 3-layer realistic traits, interview system, dorm rules, risk penalties, and decoupled lifecycle.
 */

import { createRand, createHrRng } from './rng.js';
import { generateRandomLook, inheritLook, inheritTraits } from './genetics.js';

export const GAME_VERSION = '0.2.2';
export const SAVE_VERSION = 1;

/** Single Source of Truth for furniture slot keys shared with save.js and catalog.json */
export const FURN_SLOTS = Object.freeze(['bed', 'cooling', 'decor', 'security']);

const DEFAULT_DATA = {
  catalog: {
    WEEKS_PER_AGE_YEAR: 4,
    FURN_SLOTS: [...FURN_SLOTS],
    BUILDING: {
      baseSlotsPerFloor: 5,
      sideExpandBaseCost: 8500,
      sideExpandStepCost: 4500,
      sideExpandFloorScale: 2000,
      floorUnlockBaseCost: 7000,
      floorUnlockStepCost: 4500,
      stairBaseCost: 1800,
      stairStepCost: 800,
      upkeepPerFloor: 820,
      upkeepPerFloorPerExtraSlot: 220,
      progressiveFloorStep: 1150,
      upkeepPerRoom: 700,
      upkeepPerFurniture: 310,
      monthlyRepairBase: 350,
      monthlyRepairPerRoom: 140,
    },
    ROOM_TIERS: {
      1: { level: 1, width: 1, maxOccupants: 3, buildCost: 3200, baseRent: 1850, label: 'ห้องเดี่ยว Lv.1' },
      2: { level: 2, width: 2, maxOccupants: 4, buildCost: 5800, upgradeCost: 3800, baseRent: 3300, label: 'ห้องคู่ Lv.2' },
      3: { level: 3, width: 3, maxOccupants: 5, buildCost: 9400, upgradeCost: 5600, baseRent: 5100, label: 'ห้องครอบครัว Lv.3' },
    },
    F1_AMENITIES: [],
    FURNITURE: [],
    JOBS: [
      { id: 'office_clerk', name: 'พนักงานบัญชี', shift: 'morning', income: 1600, reliability: 0.95 },
    ],
    NAMES: { first: ['ต้น', 'มิ้นท์'], last: ['สุขใจ', 'มั่นคง'] },
  },
  traits: { traits: [], secretTraits: [] },
  arcs: { bubbleTtlMs: 8000, bubbles: [], arcs: [] },
  interviews: { firstImpressions: { default: 'แต่งตัวเรียบร้อย ยืนรอคุยรายละเอียดสัญญาอย่างใจเย็น' }, topics: [], responses: {} },
  whatsNew: { version: GAME_VERSION, highlights: [] },
};

let activeData = DEFAULT_DATA;

export function initGameData(loaded) {
  if (!loaded || typeof loaded !== 'object') return activeData;
  activeData = {
    catalog: loaded.catalog || DEFAULT_DATA.catalog,
    traits: loaded.traits || DEFAULT_DATA.traits,
    arcs: loaded.arcs || DEFAULT_DATA.arcs,
    interviews: loaded.interviews || DEFAULT_DATA.interviews,
    whatsNew: loaded.whatsNew || DEFAULT_DATA.whatsNew,
  };
  return activeData;
}

export function getGameData() {
  return activeData;
}

export function getWeeksPerAgeYear() {
  const val = Number(activeData.catalog?.WEEKS_PER_AGE_YEAR);
  return Number.isFinite(val) && val >= 1 ? Math.floor(val) : 4;
}

export function safeNum(val, fallback = 0) {
  const n = Number(val);
  return Number.isFinite(n) ? n : fallback;
}

export function clamp(val, min, max) {
  const n = safeNum(val, min);
  return Math.max(min, Math.min(max, n));
}

function cloneState(s) {
  return structuredClone(s);
}

export function hasAnyNaN(obj) {
  if (typeof obj === 'number') return Number.isNaN(obj) || !Number.isFinite(obj);
  if (!obj || typeof obj !== 'object') return false;
  if (Array.isArray(obj)) return obj.some(hasAnyNaN);
  for (const v of Object.values(obj)) {
    if (hasAnyNaN(v)) return true;
  }
  return false;
}

export function getTraitMeta(traitId) {
  return (activeData.traits?.traits || []).find((t) => t.id === traitId) || null;
}

export function getSecretTraitMeta(secretId) {
  return (activeData.traits?.secretTraits || []).find((s) => s.id === secretId) || null;
}

export function isShadySecret(secretId) {
  if (!secretId) return false;
  const meta = getSecretTraitMeta(secretId);
  return meta ? meta.kind === 'shady' : false;
}

export function isRuleBreakerSecret(secretId) {
  if (!secretId) return false;
  const meta = getSecretTraitMeta(secretId);
  return meta ? meta.kind === 'rule_breaker' : false;
}

export function getMoveInPropForPerson(person) {
  if (!person) return null;
  if (person.secretTrait === 'secret_pet') return 'pet_cage_covered';
  if (isShadySecret(person.secretTrait) || person.secretTrait === 'secret_hoarder') return 'black_tape_box';
  const tr = Array.isArray(person.traits) ? person.traits : [];
  if (tr.includes('noisy')) return 'big_speaker';
  if (tr.includes('home_cook')) return 'cooking_pot';
  return null;
}

export function hasLandlordSense(state) {
  return safeNum(state?.stats?.shadyReveals, 0) + safeNum(state?.stats?.bubblesResolved, 0) >= 4;
}

export function spendCash(next, cost) {
  const c = Math.max(0, Math.round(safeNum(cost, 0)));
  if (c <= 0) return { ok: true };
  if (safeNum(next.cash, 0) < c) {
    return { ok: false, error: 'INSUFFICIENT_CASH' };
  }
  next.cash = Math.round(next.cash - c);
  return { ok: true };
}

function nextId(state, prefix) {
  state.seq = safeNum(state.seq, 0) + 1;
  return `${prefix}_${state.seq}`;
}

function makeEmptyFurniture() {
  const obj = {};
  for (const slot of FURN_SLOTS) obj[slot] = null;
  return obj;
}

export function createInitialState(seed = 20261221) {
  const rand = createRand(seed);
  const hr = createHrRng(seed);
  const baseW = Math.max(5, Math.floor(safeNum(activeData.catalog.BUILDING.baseSlotsPerFloor, 5)));
  return {
    v: SAVE_VERSION,
    gameVersion: GAME_VERSION,
    mode: 'endless',
    seed: (Number(seed) || 20261221) >>> 0,
    rngState: rand.getState(),
    hrRngState: hr.getState(),
    seq: 10,
    week: 1,
    cash: 12000,
    bribePool: 0,
    monthlyBribeIncome: 0,
    monthlyF1Income: 0,
    monthlyFineIncome: 0,
    heat: 0,
    pageRisk: 0,
    ratingPenaltyWeeks: 0,
    buildingWidth: baseW,
    dormRules: {
      allowPets: false,
      quietHours: false,
      strictScreen: false,
    },
    floors: [
      { floor: 1, kind: 'hub', hasStairs: true, hasElevator: false, slots: baseW, amenities: Array(baseW).fill(null) },
      { floor: 2, kind: 'residential', hasStairs: false, hasElevator: false, slots: baseW },
    ],
    rooms: {},
    households: {},
    persons: {},
    alumni: [],
    applicants: [],
    activeArc: null,
    completedArcs: [],
    recentBubbles: [],
    pendingEvent: null,
    lastMonthlyReport: null,
    chatNotices: [],
    logs: [],
    stats: {
      totalRentCollected: 0,
      totalBribeCollected: 0,
      totalFinesCollected: 0,
      marriages: 0,
      births: 0,
      age20Stayed: 0,
      age20RentedLocal: 0,
      age20QueuedLocal: 0,
      age20MovedOut: 0,
      passedAway: 0,
      earlyMoveOuts: 0,
      bubblesResolved: 0,
      arcsCompleted: 0,
      policeRaids: 0,
      pageExposes: 0,
      shadyReveals: 0,
    },
  };
}

function pushLog(state, text, kind = 'info') {
  state.logs = [{ week: state.week, kind, text: String(text || '') }, ...(state.logs || [])].slice(0, 40);
}

function pushChatNotice(state, kind, text) {
  const entry = {
    id: nextId(state, 'msg'),
    week: state.week,
    kind: String(kind || 'info'),
    text: String(text || ''),
    read: false,
  };
  state.chatNotices = [entry, ...(state.chatNotices || [])].slice(0, 30);
}

export function markChatNoticesRead(state) {
  const next = cloneState(state);
  next.chatNotices = (next.chatNotices || []).map((m) => ({ ...m, read: true }));
  return { ok: true, state: next };
}

export function setDormRule(state, ruleKey, value) {
  if (!['allowPets', 'quietHours', 'strictScreen'].includes(ruleKey)) {
    return { ok: false, error: 'INVALID_RULE', state };
  }
  const next = cloneState(state);
  if (!next.dormRules || typeof next.dormRules !== 'object') {
    next.dormRules = { allowPets: false, quietHours: false, strictScreen: false };
  }
  next.dormRules[ruleKey] = Boolean(value);
  const labels = {
    allowPets: 'อนุญาตสัตว์เลี้ยง',
    quietHours: 'งดเสียงหลัง 4 ทุ่ม',
    strictScreen: 'ตรวจประวัติเข้ม',
  };
  pushLog(next, `ปรับกฎหอพัก "${labels[ruleKey]}" → ${next.dormRules[ruleKey] ? 'เปิดใช้' : 'ปิด'}`, 'info');
  return { ok: true, state: next };
}

export function getFloorObj(state, floorNum) {
  return (state.floors || []).find((f) => f.floor === floorNum) || null;
}

export function getBuildingWidth(state) {
  const baseW = Math.max(5, Math.floor(safeNum(activeData.catalog.BUILDING.baseSlotsPerFloor, 5)));
  const floorMax = Array.isArray(state?.floors)
    ? state.floors.reduce((m, f) => Math.max(m, Math.floor(safeNum(f?.slots, 0))), 0)
    : 0;
  return Math.max(baseW, Math.floor(safeNum(state?.buildingWidth, 0)), floorMax);
}

export function getFloorCapacity(floorObj, state = null) {
  const fallback = state ? getBuildingWidth(state) : Math.max(5, Math.floor(safeNum(activeData.catalog.BUILDING.baseSlotsPerFloor, 5)));
  return Math.max(1, Math.floor(safeNum(floorObj?.slots, fallback)));
}

export function getSideExpandCost(state) {
  const cfg = activeData.catalog.BUILDING;
  const baseW = Math.max(5, Math.floor(safeNum(cfg.baseSlotsPerFloor, 5)));
  const curW = getBuildingWidth(state);
  const extraCols = Math.max(0, curW - baseW);
  const extraFloors = Math.max(0, (state?.floors?.length || 2) - 2);
  return Math.round(
    safeNum(cfg.sideExpandBaseCost, 8500)
    + extraCols * safeNum(cfg.sideExpandStepCost, 4500)
    + extraFloors * safeNum(cfg.sideExpandFloorScale, 2000)
  );
}

export function getOccupiedSlots(state, floorNum, excludeRoomId = null) {
  const occupied = new Set();
  for (const room of Object.values(state.rooms || {})) {
    if (room.floor !== floorNum || room.id === excludeRoomId) continue;
    for (let i = 0; i < room.width; i += 1) {
      occupied.add(room.slot + i);
    }
  }
  return occupied;
}

export function getFloorUnlockCost(state) {
  const cfg = activeData.catalog.BUILDING;
  const nextFloor = (state.floors?.length || 1) + 1;
  return cfg.floorUnlockBaseCost + Math.max(0, nextFloor - 3) * cfg.floorUnlockStepCost;
}

export function getStairCost(floorNum) {
  const cfg = activeData.catalog.BUILDING;
  return cfg.stairBaseCost + Math.max(0, floorNum - 2) * cfg.stairStepCost;
}

export function canPlaceRoom(state, floorNum, slot, level = 1) {
  const floorObj = getFloorObj(state, floorNum);
  if (!floorObj || floorObj.kind !== 'residential') return { ok: false, error: 'INVALID_FLOOR' };
  if (!floorObj.hasStairs && !floorObj.hasElevator) return { ok: false, error: 'STAIRS_REQUIRED' };
  const tier = activeData.catalog.ROOM_TIERS[String(level)];
  if (!tier) return { ok: false, error: 'INVALID_ROOM_LEVEL' };
  const cap = getFloorCapacity(floorObj);
  if (slot < 0 || slot + tier.width > cap) return { ok: false, error: 'OUT_OF_SLOTS' };
  const occupied = getOccupiedSlots(state, floorNum);
  for (let i = 0; i < tier.width; i += 1) {
    if (occupied.has(slot + i)) return { ok: false, error: 'SLOT_OCCUPIED' };
  }
  return { ok: true, tier };
}

export function buildFloor(state) {
  const next = cloneState(state);
  const cost = getFloorUnlockCost(next);
  const pay = spendCash(next, cost);
  if (!pay.ok) return { ok: false, error: pay.error, state };

  const nextFloorNum = next.floors.length + 1;
  const width = getBuildingWidth(next);
  next.buildingWidth = width;
  next.floors.push({
    floor: nextFloorNum,
    kind: 'residential',
    hasStairs: false,
    hasElevator: false,
    slots: width,
  });
  pushLog(next, `ต่อเติมชั้น ${nextFloorNum} สำเร็จ ต้องสร้างบันไดก่อนวางห้อง`, 'build');
  return { ok: true, state: next, floor: nextFloorNum, cost };
}

export function expandBuildingWidth(state) {
  const next = cloneState(state);
  const cost = getSideExpandCost(next);
  const pay = spendCash(next, cost);
  if (!pay.ok) return { ok: false, error: pay.error, state };

  const nextW = getBuildingWidth(next) + 1;
  next.buildingWidth = nextW;
  for (const f of next.floors) {
    f.slots = nextW;
    if (f.kind === 'hub') {
      if (!Array.isArray(f.amenities)) f.amenities = [];
      while (f.amenities.length < nextW) f.amenities.push(null);
    }
  }
  pushLog(next, `ขยายตึกด้านข้างเป็น ${nextW} ช่อง/ชั้น ทุกชั้นเรียบร้อย`, 'build');
  return { ok: true, state: next, buildingWidth: nextW, cost };
}

export function buildStairs(state, floorNum) {
  const next = cloneState(state);
  const floorObj = getFloorObj(next, floorNum);
  if (!floorObj || floorObj.kind !== 'residential') return { ok: false, error: 'INVALID_FLOOR', state };
  if (floorObj.hasStairs) return { ok: false, error: 'STAIRS_ALREADY_BUILT', state };
  const prevFloor = getFloorObj(next, floorNum - 1);
  if (prevFloor && prevFloor.kind === 'residential' && !prevFloor.hasStairs) {
    return { ok: false, error: 'PREV_FLOOR_NEEDS_STAIRS', state };
  }

  const cost = getStairCost(floorNum);
  const pay = spendCash(next, cost);
  if (!pay.ok) return { ok: false, error: pay.error, state };

  floorObj.hasStairs = true;
  pushLog(next, `สร้างบันไดเชื่อมชั้น ${floorNum} แล้ว พร้อมวางห้องพัก`, 'build');
  return { ok: true, state: next, cost };
}

export function buildF1Amenity(state, slotIndex, amenityId) {
  const next = cloneState(state);
  const f1 = getFloorObj(next, 1);
  const cap = f1 ? getFloorCapacity(f1, next) : 0;
  if (!f1 || slotIndex < 0 || slotIndex >= cap) return { ok: false, error: 'INVALID_F1_SLOT', state };
  if (!Array.isArray(f1.amenities)) f1.amenities = [];
  while (f1.amenities.length < cap) f1.amenities.push(null);
  if (f1.amenities[slotIndex]) return { ok: false, error: 'F1_SLOT_OCCUPIED', state };
  const item = (activeData.catalog.F1_AMENITIES || []).find((a) => a.id === amenityId);
  if (!item) return { ok: false, error: 'UNKNOWN_AMENITY', state };

  const pay = spendCash(next, item.cost);
  if (!pay.ok) return { ok: false, error: pay.error, state };

  f1.amenities[slotIndex] = item.id;
  pushLog(next, `ติดตั้ง ${item.name} ที่ชั้น 1 ช่อง ${slotIndex + 1}`, 'build');
  return { ok: true, state: next, amenity: item };
}

export function demolishF1Amenity(state, slotIndex) {
  const next = cloneState(state);
  const f1 = getFloorObj(next, 1);
  const cap = f1 ? getFloorCapacity(f1, next) : 0;
  if (!f1 || slotIndex < 0 || slotIndex >= cap) return { ok: false, error: 'INVALID_F1_SLOT', state };
  const currentId = f1.amenities?.[slotIndex];
  if (!currentId) return { ok: false, error: 'F1_SLOT_EMPTY', state };
  const item = (activeData.catalog.F1_AMENITIES || []).find((a) => a.id === currentId);
  const refund = Math.round(safeNum(item?.cost, 0) * 0.5);
  f1.amenities[slotIndex] = null;
  next.cash = Math.round(next.cash + refund);
  pushLog(next, `รื้อ ${item?.name || currentId} ชั้น 1 ช่อง ${slotIndex + 1} (คืนเงิน ${refund.toLocaleString()})`, 'build');
  return { ok: true, state: next, refund, removedId: currentId };
}

export function buildRoom(state, floorNum, slot, level = 1) {
  const next = cloneState(state);
  const check = canPlaceRoom(next, floorNum, slot, level);
  if (!check.ok) return { ok: false, error: check.error, state };

  const pay = spendCash(next, check.tier.buildCost);
  if (!pay.ok) return { ok: false, error: pay.error, state };

  const roomId = nextId(next, 'rm');
  next.rooms[roomId] = {
    id: roomId,
    floor: floorNum,
    slot,
    width: check.tier.width,
    level: check.tier.level,
    householdId: null,
    furniture: makeEmptyFurniture(),
    lastClueWeek: 0,
    lastInspectedWeek: 0,
    wearScore: 0,
  };
  pushLog(next, `สร้าง ${check.tier.label} ชั้น ${floorNum} ช่อง ${slot + 1} แล้ว`, 'build');
  ensureApplicantsForVacancy(next);
  return { ok: true, state: next, roomId, cost: check.tier.buildCost };
}

/**
 * Upgrade room Lv.1 -> Lv.2 -> Lv.3: tries expanding right first, then left if right is blocked.
 */
export function upgradeRoom(state, roomId) {
  const next = cloneState(state);
  const room = next.rooms[roomId];
  if (!room) return { ok: false, error: 'ROOM_NOT_FOUND', state };
  const nextLevel = room.level + 1;
  const tier = activeData.catalog.ROOM_TIERS[String(nextLevel)];
  if (!tier) return { ok: false, error: 'MAX_ROOM_LEVEL', state };

  const floorObj = getFloorObj(next, room.floor);
  const cap = getFloorCapacity(floorObj, next);
  const occupied = getOccupiedSlots(next, room.floor, roomId);
  const needed = tier.width - room.width;

  const canFitAt = (startSlot) => {
    if (startSlot < 0 || startSlot + tier.width > cap) return false;
    for (let i = 0; i < tier.width; i += 1) {
      if (occupied.has(startSlot + i)) return false;
    }
    return true;
  };

  let targetSlot = null;
  if (canFitAt(room.slot)) {
    targetSlot = room.slot;
  } else if (canFitAt(room.slot - needed)) {
    targetSlot = room.slot - needed;
  }

  if (targetSlot === null) {
    return { ok: false, error: 'ADJACENT_SLOT_OCCUPIED', state };
  }

  const pay = spendCash(next, tier.upgradeCost);
  if (!pay.ok) return { ok: false, error: pay.error, state };

  room.slot = targetSlot;
  room.level = tier.level;
  room.width = tier.width;
  pushLog(next, `ขยายห้องชั้น ${room.floor} เป็น ${tier.label} (จุ ${tier.maxOccupants} คน)`, 'build');
  return { ok: true, state: next, room, cost: tier.upgradeCost };
}

function revealRoomSecretsAndTraits(state, room, revealAllNormal = false) {
  if (!room?.householdId) return [];
  const hh = state.households[room.householdId];
  if (!hh) return [];
  const revealed = [];
  for (const pid of hh.memberIds) {
    const p = state.persons[pid];
    if (!p || p.status !== 'active') continue;
    if (revealAllNormal) {
      const set = new Set(Array.isArray(p.revealedTraits) ? p.revealedTraits : []);
      for (const t of p.traits || []) set.add(t);
      p.revealedTraits = Array.from(set);
    }
    if (p.secretTrait && !p.hiddenRevealed) {
      p.hiddenRevealed = true;
      state.stats.shadyReveals = safeNum(state.stats.shadyReveals, 0) + 1;
      revealed.push(p);
    }
  }
  return revealed;
}

export function buyFurniture(state, roomId, furnId) {
  const next = cloneState(state);
  const room = next.rooms[roomId];
  if (!room) return { ok: false, error: 'ROOM_NOT_FOUND', state };
  const item = (activeData.catalog.FURNITURE || []).find((f) => f.id === furnId);
  if (!item || !FURN_SLOTS.includes(item.slot)) return { ok: false, error: 'UNKNOWN_FURNITURE', state };
  if (room.furniture[item.slot] === item.id) return { ok: false, error: 'ALREADY_INSTALLED', state };

  const pay = spendCash(next, item.cost);
  if (!pay.ok) return { ok: false, error: pay.error, state };

  room.furniture[item.slot] = item.id;
  pushLog(next, `ติด ${item.name} ให้ห้องชั้น ${room.floor}`, 'build');

  let revealed = [];
  if (item.id === 'sec_cctv') {
    revealed = revealRoomSecretsAndTraits(next, room, false);
    if (revealed.length > 0) {
      const msg = `กล้อง CCTV จับภาพผิดปกติในห้องชั้น ${room.floor} ได้แล้ว!`;
      pushLog(next, msg, 'event');
      pushChatNotice(next, 'reveal', msg);
    }
  }
  return { ok: true, state: next, item, revealedCount: revealed.length };
}

/**
 * Player action: Knock & inspect room (1x per week per room) to uncover hidden traits/secrets.
 */
export function inspectRoom(state, roomId) {
  const next = cloneState(state);
  const room = next.rooms[roomId];
  if (!room || !room.householdId) return { ok: false, error: 'ROOM_EMPTY', state };
  if (safeNum(room.lastInspectedWeek, 0) >= next.week) {
    return { ok: false, error: 'ALREADY_INSPECTED_THIS_WEEK', state };
  }

  const hh = next.households[room.householdId];
  if (!hh) return { ok: false, error: 'ROOM_EMPTY', state };
  room.lastInspectedWeek = next.week;

  // Reveal at least 1 unrevealed normal trait on inspect
  for (const pid of hh.memberIds) {
    const p = next.persons[pid];
    if (!p || p.status !== 'active') continue;
    const rev = new Set(Array.isArray(p.revealedTraits) ? p.revealedTraits : []);
    const hiddenNormal = (p.traits || []).find((t) => !rev.has(t));
    if (hiddenNormal) {
      rev.add(hiddenNormal);
      p.revealedTraits = Array.from(rev);
    }
  }

  const hiddenSecrets = hh.memberIds
    .map((pid) => next.persons[pid])
    .filter((p) => p && p.status === 'active' && p.secretTrait && !p.hiddenRevealed);

  if (hiddenSecrets.length === 0) {
    pushLog(next, `เคาะตรวจห้องชั้น ${room.floor} แล้ว ไม่พบสิ่งผิดปกติเพิ่มเติม`, 'info');
    return { ok: true, state: next, found: false };
  }

  const rand = createRand(next.rngState);
  const hasCctv = room.furniture?.security === 'sec_cctv';
  const hasClue = safeNum(room.lastClueWeek, 0) > 0;
  const detectChance = (hasCctv || hasClue) ? 1.0 : 0.65;
  const caught = rand.chance(detectChance);
  next.rngState = rand.getState();

  if (caught) {
    const revealed = revealRoomSecretsAndTraits(next, room, true);
    const firstSecret = getSecretTraitMeta(revealed[0]?.secretTrait);
    const msg = `จับโป๊ะห้องชั้น ${room.floor} สำเร็จ! พบพฤติกรรม "${firstSecret?.name || 'แอบซ่อน'}"`;
    pushLog(next, msg, 'event');
    pushChatNotice(next, 'reveal', msg);
    return { ok: true, state: next, found: true, revealedIds: revealed.map((p) => p.id) };
  }

  for (const pid of hh.memberIds) {
    const p = next.persons[pid];
    if (p && p.status === 'active') p.mood = clamp(p.mood - 2, 0, 100);
  }
  pushLog(next, `เคาะตรวจห้องชั้น ${room.floor} แต่ลูกบ้านเก็บหลักฐานทัน`, 'info');
  return { ok: true, state: next, found: false };
}

export function hasBindingEvidence(state, roomId) {
  const room = state.rooms?.[roomId];
  if (!room?.householdId) return false;
  const hh = state.households?.[room.householdId];
  if (!hh) return false;
  return hh.memberIds.some((pid) => {
    const p = state.persons?.[pid];
    return p && p.status === 'active' && Array.isArray(p.interviewNotes) && p.interviewNotes.length > 0 && p.secretTrait && p.hiddenRevealed;
  });
}

/**
 * Cancel active bribe deal on a room with 4-week lockout before re-extorting.
 */
export function cancelShadyDeal(state, roomId) {
  const next = cloneState(state);
  const room = next.rooms[roomId];
  if (!room || !room.householdId) return { ok: false, error: 'ROOM_EMPTY', state };
  const hh = next.households[room.householdId];
  if (!hh || !hh.shadyDealActive) return { ok: false, error: 'NO_ACTIVE_DEAL', state };

  hh.shadyDealActive = false;
  hh.shadyDecision = 'stopped';
  hh.shadyDealCooldownUntil = next.week + 4;
  for (const pid of hh.memberIds) {
    const p = next.persons[pid];
    if (p && p.status === 'active') p.mood = clamp(p.mood - 12, 0, 100);
  }
  next.pageRisk = clamp(next.pageRisk + 4, 0, 100);
  const msg = `ยุติรับสินบนห้องชั้น ${room.floor} (อารมณ์ -12%, เพจแฉ +4%)`;
  pushLog(next, msg, 'event');
  pushChatNotice(next, 'info', msg);
  return { ok: true, state: next };
}

/**
 * Player decision after revealing a shady or rule-breaker resident:
 * 'extort' | 'evict' | 'report' | 'fine' | 'evict_breach'
 */
export function decideShadyResident(state, roomId, action) {
  const next = cloneState(state);
  const room = next.rooms[roomId];
  if (!room || !room.householdId) return { ok: false, error: 'ROOM_EMPTY', state };
  const hh = next.households[room.householdId];
  if (!hh) return { ok: false, error: 'ROOM_EMPTY', state };

  const revealedSecret = hh.memberIds
    .map((pid) => next.persons[pid])
    .find((p) => p && p.status === 'active' && p.secretTrait && p.hiddenRevealed);
  if (!revealedSecret) return { ok: false, error: 'SHADY_NOT_REVEALED', state };

  const secretMeta = getSecretTraitMeta(revealedSecret.secretTrait);
  const isShady = secretMeta?.kind === 'shady';
  const hasEvidence = hasBindingEvidence(next, roomId);
  const stubbornBonus = hh.memberIds.some((pid) => (next.persons[pid]?.traits || []).includes('stubborn')) ? 3 : 0;

  if (action === 'extort') {
    if (!isShady) return { ok: false, error: 'NOT_SHADY_RESIDENT', state };
    if (safeNum(hh.shadyDealCooldownUntil, 0) > next.week) {
      return { ok: false, error: 'DEAL_LOCKED', state };
    }
    hh.shadyDealActive = true;
    hh.shadyDecision = 'extort';
    next.cash = Math.round(next.cash + 1200);
    next.bribePool = Math.round(safeNum(next.bribePool, 0) + 1200);
    next.monthlyBribeIncome = Math.round(safeNum(next.monthlyBribeIncome, 0) + 1200);
    next.stats.totalBribeCollected = safeNum(next.stats.totalBribeCollected, 0) + 1200;
    next.heat = clamp(next.heat + 6, 0, 100);
    next.pageRisk = clamp(next.pageRisk + 2, 0, 100);
    pushLog(next, `เปิดรับสินบนจากห้องชั้น ${room.floor} (+1,200, เพ่งเล็ง +6%)`, 'event');
    return { ok: true, state: next, action };
  }

  if (action === 'fine') {
    if (!hasEvidence && !isRuleBreakerSecret(revealedSecret.secretTrait)) {
      return { ok: false, error: 'NO_CONTRACT_FINE_BASIS', state };
    }
    next.cash = Math.round(next.cash + 800);
    next.monthlyFineIncome = Math.round(safeNum(next.monthlyFineIncome, 0) + 800);
    next.stats.totalFinesCollected = safeNum(next.stats.totalFinesCollected, 0) + 800;
    for (const pid of hh.memberIds) {
      const p = next.persons[pid];
      if (p && p.status === 'active') p.mood = clamp(p.mood - 10, 0, 100);
    }
    // Clear rule-breaker secret once fined if it's not a pet under allowPets
    if (isRuleBreakerSecret(revealedSecret.secretTrait)) {
      revealedSecret.secretTrait = null;
      revealedSecret.hiddenRevealed = false;
      room.lastClueWeek = 0;
    }
    const msg = `ปรับตามสัญญาห้องชั้น ${room.floor} (+800 บาท)`;
    pushLog(next, msg, 'event');
    pushChatNotice(next, 'fine', msg);
    return { ok: true, state: next, action };
  }

  if (action === 'evict_breach') {
    if (!hasEvidence) return { ok: false, error: 'NO_BINDING_EVIDENCE', state };
    vacateHousehold(next, hh.id, 'evicted', 'ถูกเชิญออกฐานผิดคำให้การตามสัญญา');
    if (isShady) next.heat = clamp(next.heat - 6, 0, 100);
    next.stats.earlyMoveOuts += 1;
    pushLog(next, `เชิญห้องชั้น ${room.floor} ออกฐานผิดคำพูด (เพจแฉ +0%)`, 'event');
    ensureApplicantsForVacancy(next);
    return { ok: true, state: next, action };
  }

  if (action === 'evict') {
    vacateHousehold(next, hh.id, 'evicted', 'ถูกเชิญออกหลังเจ้าของหอจับโป๊ะ');
    if (isShady) next.heat = clamp(next.heat - 6, 0, 100);
    next.pageRisk = clamp(next.pageRisk + 1 + stubbornBonus, 0, 100);
    next.stats.earlyMoveOuts += 1;
    pushLog(next, `เชิญผู้เช่าห้องชั้น ${room.floor} ออกทันที${isShady ? ' (เพ่งเล็ง -6%)' : ''}`, 'event');
    ensureApplicantsForVacancy(next);
    return { ok: true, state: next, action };
  }

  if (action === 'report') {
    if (!isShady) return { ok: false, error: 'NOT_SHADY_RESIDENT', state };
    vacateHousehold(next, hh.id, 'arrested', 'ถูกแจ้งสายตรวจมาคุมตัวออกจากหอ');
    next.heat = clamp(next.heat - 14, 0, 100);
    next.cash = Math.round(next.cash + 1000);
    next.pageRisk = clamp(next.pageRisk + 3 + stubbornBonus, 0, 100);
    next.stats.earlyMoveOuts += 1;
    pushLog(next, `แจ้งสายตรวจจัดการห้องชั้น ${room.floor} (เพ่งเล็ง -14%, รางวัล +1,000)`, 'event');
    ensureApplicantsForVacancy(next);
    return { ok: true, state: next, action };
  }

  return { ok: false, error: 'INVALID_SHADY_ACTION', state };
}

function pickFirstImpression(traits, secretTrait) {
  const map = activeData.interviews?.firstImpressions || {};
  if (secretTrait && map[secretTrait]) return map[secretTrait];
  for (const t of traits || []) {
    if (map[t]) return map[t];
  }
  return map.default || 'แต่งตัวเรียบร้อย ยืนรอคุยรายละเอียดสัญญาอย่างใจเย็น';
}

function generateApplicant(state, hrRng) {
  const names = activeData.catalog.NAMES;
  const first = hrRng.pick(names.first) || 'ต้น';
  const last = hrRng.pick(names.last) || 'สุขใจ';
  const allNormal = activeData.traits.traits || [];
  const habits = allNormal.filter((t) => t.layer === 'roomHabit');
  const socials = allNormal.filter((t) => t.layer === 'socialTrait');
  const rules = state.dormRules || {};

  // Word-of-Mouth referral (20% chance when there is a happy resident mood >= 75)
  const happyResidents = Object.values(state.persons || {}).filter((p) => p && p.status === 'active' && p.mood >= 75);
  let referredBy = null;
  let referrer = null;
  if (happyResidents.length > 0 && hrRng.chance(0.2)) {
    referrer = hrRng.pick(happyResidents);
    referredBy = { personId: referrer.id, name: referrer.name };
  }

  // Layer 1: roomHabit (quietHours boosts 'quiet')
  let habitId = null;
  if (habits.length > 0) {
    if (rules.quietHours && hrRng.chance(0.35) && habits.some((h) => h.id === 'quiet')) {
      habitId = 'quiet';
    } else if (referrer && (referrer.traits || []).includes('noisy') && hrRng.chance(0.45)) {
      habitId = 'noisy';
    } else {
      habitId = hrRng.pick(habits).id;
    }
  } else if (allNormal.length > 0) {
    habitId = hrRng.pick(allNormal).id;
  }

  // Layer 2: socialTrait
  let socialId = null;
  if (socials.length > 0) {
    socialId = hrRng.pick(socials).id;
  } else if (allNormal.length > 1 && hrRng.chance(0.45)) {
    socialId = hrRng.pick(allNormal).id;
  }
  const traits = Array.from(new Set([habitId, socialId].filter(Boolean)));

  // Job selection: night_owl prefers night shift (preferShift wired!)
  const jobs = activeData.catalog.JOBS || DEFAULT_DATA.catalog.JOBS;
  const habitMeta = getTraitMeta(habitId);
  let job = null;
  if (habitMeta?.preferShift) {
    const preferredJobs = jobs.filter((j) => j.shift === habitMeta.preferShift);
    if (preferredJobs.length > 0 && hrRng.chance(0.75)) {
      job = hrRng.pick(preferredJobs);
    }
  }
  if (!job) job = hrRng.pick(jobs) || DEFAULT_DATA.catalog.JOBS[0];

  // Layer 3: secretTrait (rule_breaker ~22% | shady ~18%, reduced 45% under strictScreen)
  const allSecrets = activeData.traits.secretTraits || [];
  const ruleBreakers = allSecrets.filter((s) => s.kind === 'rule_breaker');
  const shadys = allSecrets.filter((s) => s.kind === 'shady');
  let shadyChance = 0.18;
  if (rules.strictScreen) shadyChance *= 0.55;
  if (referrer && isShadySecret(referrer.secretTrait)) shadyChance = Math.min(0.5, shadyChance + 0.25);

  let secretTrait = null;
  const roll = hrRng.next();
  if (shadys.length > 0 && roll < shadyChance) {
    secretTrait = hrRng.pick(shadys).id;
  } else if (ruleBreakers.length > 0 && roll < shadyChance + 0.22) {
    secretTrait = hrRng.pick(ruleBreakers).id;
  }

  const revealedTraits = referredBy && traits.length > 0 ? [traits[0]] : [];
  const patience = traits.includes('stubborn') ? 2 : 3;

  return {
    id: nextId(state, 'app'),
    name: `${first} ${last}`,
    age: hrRng.int(21, 42),
    jobId: job.id,
    shift: job.shift,
    look: generateRandomLook(hrRng),
    traits,
    revealedTraits,
    secretTrait,
    firstImpression: pickFirstImpression(traits, secretTrait),
    publicHint: '',
    referredBy,
    patience,
    askedTopics: [],
    interviewLog: [],
    interviewNotes: [],
    lastTell: null,
    negotiatedDeposit: false,
    depositOffer: 1000 + hrRng.int(0, 5) * 200,
    expiresWeek: state.week + 4,
  };
}

function getVacantRooms(state) {
  return Object.values(state.rooms || {}).filter((r) => !r.householdId);
}

function expireApplicants(state) {
  const kept = [];
  for (const app of state.applicants || []) {
    if (safeNum(app.expiresWeek, 0) < state.week) {
      if (app.isLocalChild && app.existingPersonId) {
        const person = state.persons?.[app.existingPersonId];
        if (person && person.status === 'waiting_room') {
          archivePerson(
            state,
            person,
            'move_out',
            safeNum(app.originFloor, 2),
            'รอห้องว่างในหอครบกำหนด 6 สัปดาห์ ย้ายออกไปตั้งตัว'
          );
          state.stats.age20MovedOut = safeNum(state.stats.age20MovedOut, 0) + 1;
          pushLog(state, `${person.name} รอห้องว่างครบ 6 สัปดาห์แล้วย้ายออกไปตั้งตัว`, 'life');
        }
      }
      continue;
    }
    kept.push(app);
  }
  state.applicants = kept;
}

function ensureApplicantsForVacancy(state) {
  expireApplicants(state);
  const vacant = getVacantRooms(state);
  if (vacant.length === 0) return;
  const hrRng = createHrRng(state.hrRngState);
  let baseDesired = Math.min(4, Math.max(2, vacant.length + 1));
  if (state.dormRules?.allowPets && hrRng.chance(0.15)) baseDesired = Math.min(5, baseDesired + 1);
  if (state.dormRules?.strictScreen) baseDesired = Math.max(1, baseDesired - 1);
  const desired = safeNum(state.ratingPenaltyWeeks, 0) > 0 ? Math.max(1, baseDesired - 2) : baseDesired;
  while (state.applicants.length < desired) {
    state.applicants.push(generateApplicant(state, hrRng));
  }
  state.hrRngState = hrRng.getState();
}

export function refreshApplicants(state) {
  const next = cloneState(state);
  const vacant = getVacantRooms(next);
  if (vacant.length === 0) return { ok: false, error: 'NO_VACANT_ROOMS', state };
  next.applicants = (next.applicants || []).filter((a) => a.isLocalChild && safeNum(a.expiresWeek, 0) >= next.week);
  ensureApplicantsForVacancy(next);
  return { ok: true, state: next };
}

/**
 * Interview an applicant on one of 4 conversational topics:
 * 'work_schedule' | 'occupants_pets' | 'room_habits' | 'past_dorm'
 */
export function askInterviewQuestion(state, applicantId, topicId) {
  const next = cloneState(state);
  const idx = (next.applicants || []).findIndex((a) => a.id === applicantId);
  if (idx === -1) return { ok: false, error: 'APPLICANT_NOT_FOUND', state };
  const app = next.applicants[idx];
  if (!Array.isArray(app.askedTopics)) app.askedTopics = [];
  if (!Array.isArray(app.interviewLog)) app.interviewLog = [];
  if (!Array.isArray(app.interviewNotes)) app.interviewNotes = [];
  if (!Array.isArray(app.revealedTraits)) app.revealedTraits = [];

  if (app.askedTopics.includes(topicId)) {
    return { ok: false, error: 'TOPIC_ALREADY_ASKED', state };
  }

  const respBank = activeData.interviews?.responses?.[topicId];
  if (!respBank) return { ok: false, error: 'UNKNOWN_TOPIC', state };

  // Match secretTrait first, then normal traits, else default
  let chosen = null;
  if (app.secretTrait && respBank[app.secretTrait]) {
    chosen = respBank[app.secretTrait];
  } else {
    for (const t of app.traits || []) {
      if (respBank[t]) {
        chosen = respBank[t];
        break;
      }
    }
  }
  if (!chosen) chosen = respBank.default || { text: 'อยู่เรียบง่าย ไม่มีปัญหาอะไรแน่นอน', tell: null, isLie: false };

  app.askedTopics.push(topicId);
  if (chosen.revealTrait && (app.traits || []).includes(chosen.revealTrait) && !app.revealedTraits.includes(chosen.revealTrait)) {
    app.revealedTraits.push(chosen.revealTrait);
  }
  if (chosen.note && !app.interviewNotes.includes(chosen.note)) {
    app.interviewNotes.push(chosen.note);
  }

  const senseActive = hasLandlordSense(next);
  let tell = chosen.tell || null;
  if (!tell && chosen.isLie && senseActive) tell = 'shifty';

  const askedCount = app.askedTopics.length;
  const maxPatience = safeNum(app.patience, 3);
  const hrRng = createHrRng(next.hrRngState);
  let walkedOut = false;

  if (askedCount > maxPatience) {
    const isStubborn = (app.traits || []).includes('stubborn');
    const isShady = isShadySecret(app.secretTrait);
    if (isStubborn) {
      walkedOut = true;
    } else if (!isShady && hrRng.chance(0.55)) {
      walkedOut = true;
    } else if (isShady && !tell) {
      tell = 'sweat';
    }
  }
  next.hrRngState = hrRng.getState();

  app.lastTell = tell;
  const entry = {
    topicId,
    text: chosen.text,
    tell,
    isLie: Boolean(chosen.isLie),
    highlighted: Boolean(chosen.isLie && senseActive),
    note: chosen.note || null,
  };
  app.interviewLog.push(entry);

  if (walkedOut) {
    next.applicants.splice(idx, 1);
    const msg = `${app.name} รู้สึกอึดอัดที่ถูกซักหลายข้อ จึงขอตัวไม่เช่าห้อง`;
    pushLog(next, msg, 'tenant');
    pushChatNotice(next, 'interview', msg);
    return { ok: true, state: next, walkedOut: true, entry };
  }

  return { ok: true, state: next, walkedOut: false, entry };
}

/**
 * Negotiate deposit during interview: mode = 'raise' (+500) | 'lower' (-300)
 */
export function negotiateApplicantDeposit(state, applicantId, mode = 'raise') {
  const next = cloneState(state);
  const idx = (next.applicants || []).findIndex((a) => a.id === applicantId);
  if (idx === -1) return { ok: false, error: 'APPLICANT_NOT_FOUND', state };
  const app = next.applicants[idx];
  if (app.negotiatedDeposit) return { ok: false, error: 'ALREADY_NEGOTIATED', state };

  app.negotiatedDeposit = true;
  if (!Array.isArray(app.askedTopics)) app.askedTopics = [];
  if (!app.askedTopics.includes('deposit_negotiate')) app.askedTopics.push('deposit_negotiate');
  if (!Array.isArray(app.interviewLog)) app.interviewLog = [];

  const hrRng = createHrRng(next.hrRngState);
  const hardBargain = (app.traits || []).includes('frugal') || (app.traits || []).includes('stubborn');
  let walkedOut = false;
  let text = '';
  let tell = null;

  if (mode === 'raise') {
    if (hardBargain && hrRng.chance(0.65)) {
      walkedOut = true;
      text = 'มัดจำแพงไป ขอไปดูหออื่นก่อน';
      tell = 'awkward';
    } else if (hrRng.chance(0.7)) {
      app.depositOffer = Math.round(safeNum(app.depositOffer, 1000) + 500);
      text = 'ได้ เพิ่มมัดจำให้อีก 500 เพื่อความสบายใจทั้งสองฝ่าย';
      tell = isShadySecret(app.secretTrait) ? 'shifty' : null;
    } else {
      text = 'งบตึงมาก ขอจ่ายมัดจำเท่าเดิมก่อนนะ';
      tell = 'awkward';
    }
  } else {
    app.depositOffer = Math.max(400, Math.round(safeNum(app.depositOffer, 1000) - 300));
    text = 'ลดมัดจำให้ตั้ง 300 ขอบใจมาก สัญญาว่าจะดูแลห้องอย่างดี';
    tell = null;
  }

  next.hrRngState = hrRng.getState();
  app.lastTell = tell;
  const entry = { topicId: 'deposit_negotiate', text, tell, isLie: false, highlighted: false, note: null };
  app.interviewLog.push(entry);

  if (walkedOut) {
    next.applicants.splice(idx, 1);
    const msg = `${app.name} ถอยไม่เช่าหลังขอเพิ่มมัดจำ +500`;
    pushLog(next, msg, 'tenant');
    return { ok: true, state: next, walkedOut: true, entry };
  }
  return { ok: true, state: next, walkedOut: false, entry };
}

export function acceptApplicant(state, applicantId, roomId) {
  const next = cloneState(state);
  const room = next.rooms[roomId];
  if (!room) return { ok: false, error: 'ROOM_NOT_FOUND', state };
  if (room.householdId) return { ok: false, error: 'ROOM_OCCUPIED', state };
  const idx = (next.applicants || []).findIndex((a) => a.id === applicantId);
  if (idx === -1) return { ok: false, error: 'APPLICANT_NOT_FOUND', state };

  const app = next.applicants[idx];
  next.applicants.splice(idx, 1);

  const weeksPerYear = getWeeksPerAgeYear();
  const hhId = nextId(next, 'hh');
  let personId = null;

  if (app.isLocalChild && app.existingPersonId && next.persons[app.existingPersonId]) {
    const existing = next.persons[app.existingPersonId];
    personId = existing.id;
    existing.householdId = hhId;
    existing.relationToHead = 'head';
    existing.status = 'active';
    existing.age20Resolved = true;
    existing.moveInWeek = next.week;
    existing.moveInProp = getMoveInPropForPerson(existing);
    next.stats.age20RentedLocal = safeNum(next.stats.age20RentedLocal, 0) + 1;
  } else {
    personId = nextId(next, 'p');
    const newPerson = {
      id: personId,
      name: app.name,
      age: app.age,
      ageWeeks: 0,
      birthWeek: next.week - app.age * weeksPerYear,
      jobId: app.jobId,
      shift: app.shift,
      look: app.look,
      traits: [...(app.traits || [])],
      revealedTraits: [...(app.revealedTraits || [])],
      interviewNotes: [...(app.interviewNotes || [])],
      depositPaid: safeNum(app.depositOffer, 0),
      secretTrait: app.secretTrait || null,
      hiddenRevealed: false,
      mood: 76,
      relationToHead: 'head',
      householdId: hhId,
      partnerId: null,
      parentIds: Array.isArray(app.parentIds) ? [...app.parentIds] : [],
      age20Resolved: app.age >= 20,
      status: 'active',
      moveInWeek: next.week,
      moveInProp: null,
    };
    newPerson.moveInProp = getMoveInPropForPerson(newPerson);
    next.persons[personId] = newPerson;
  }

  next.households[hhId] = {
    id: hhId,
    roomId,
    memberIds: [personId],
    rentArrears: 0,
    shadyDealActive: false,
    shadyDecision: null,
    shadyDealCooldownUntil: 0,
    createdWeek: next.week,
  };
  room.householdId = hhId;
  room.lastClueWeek = 0;
  room.lastInspectedWeek = 0;
  const deposit = safeNum(app.depositOffer, 0);
  next.cash = Math.round(next.cash + deposit);
  pushLog(
    next,
    app.isLocalChild
      ? `${app.name} (ลูกหลานในหอ) ย้ายเข้าห้องชั้น ${room.floor} แล้ว${deposit > 0 ? ` (+${deposit} มัดจำกันเอง)` : ''}`
      : `${app.name} ย้ายเข้าห้องชั้น ${room.floor} (+${deposit} เงินมัดจำ)`,
    'tenant'
  );
  if (Array.isArray(app.interviewNotes) && app.interviewNotes.length > 0) {
    pushChatNotice(next, 'note', `บันทึกคำให้การ ${app.name} (ชั้น ${room.floor}): ${app.interviewNotes[0]}`);
  }

  if (room.furniture?.security === 'sec_cctv') {
    revealRoomSecretsAndTraits(next, room, false);
  }
  return { ok: true, state: next, personId, householdId: hhId };
}

export function rejectApplicant(state, applicantId) {
  const next = cloneState(state);
  const idx = (next.applicants || []).findIndex((a) => a.id === applicantId);
  if (idx === -1) return { ok: false, error: 'APPLICANT_NOT_FOUND', state };
  const [removed] = next.applicants.splice(idx, 1);
  if (removed?.isLocalChild && removed.existingPersonId) {
    const person = next.persons?.[removed.existingPersonId];
    if (person && person.status === 'waiting_room') {
      archivePerson(
        next,
        person,
        'move_out',
        safeNum(removed.originFloor, 2),
        'ถูกปฏิเสธคำขอเช่าห้องแยกในหอ ย้ายออกไปตั้งตัว'
      );
      next.stats.age20MovedOut = safeNum(next.stats.age20MovedOut, 0) + 1;
      pushLog(next, `${person.name} ไม่ได้ห้องแยกในหอ จึงย้ายออกไปตั้งตัว`, 'life');
    }
  }
  return { ok: true, state: next };
}

export function getRoomRent(state, roomId) {
  const room = state.rooms[roomId];
  if (!room) return 0;
  const tier = activeData.catalog.ROOM_TIERS[String(room.level)] || activeData.catalog.ROOM_TIERS['1'];
  let rent = tier.baseRent;
  for (const slot of FURN_SLOTS) {
    const fId = room.furniture?.[slot];
    if (!fId) continue;
    const item = (activeData.catalog.FURNITURE || []).find((f) => f.id === fId);
    if (item) rent += safeNum(item.rentBonus, 0);
  }
  const hh = room.householdId ? state.households[room.householdId] : null;
  if (hh) {
    const members = hh.memberIds.map((pid) => state.persons[pid]).filter((p) => p && p.status === 'active');
    const extraAdults = members.filter((p) => (p.age || 0) >= 20).length - 1;
    if (extraAdults > 0) rent += extraAdults * 350;

    // Wire tidy.rentMod (1.04) from traits.json!
    let rentMod = 1;
    for (const m of members) {
      for (const tId of m.traits || []) {
        const tm = getTraitMeta(tId);
        if (tm?.rentMod && tm.rentMod > rentMod) rentMod = tm.rentMod;
      }
      // Wire dormRules.allowPets + secret_pet petRentBonus (+250)
      if (state.dormRules?.allowPets && m.secretTrait === 'secret_pet') {
        const sm = getSecretTraitMeta('secret_pet');
        rent += safeNum(sm?.petRentBonus, 250);
      }
    }
    rent *= rentMod;
  }
  return Math.round(rent);
}

function archivePerson(state, person, reason, lastFloor, summary) {
  person.status = reason === 'passed' ? 'passed' : 'alumni';
  person.householdId = null;
  if (person.partnerId && state.persons[person.partnerId]) {
    state.persons[person.partnerId].partnerId = null;
  }
  state.alumni.unshift({
    personId: person.id,
    name: person.name,
    ageAtExit: person.age,
    reason,
    week: state.week,
    lastFloor: safeNum(lastFloor, 2),
    summary,
  });
  state.alumni = state.alumni.slice(0, 120);
}

function vacateHousehold(state, hhId, reason, summaryText) {
  const hh = state.households[hhId];
  if (!hh) return;
  const room = hh.roomId ? state.rooms[hh.roomId] : null;
  const lastFloor = room?.floor || 2;
  for (const pid of [...hh.memberIds]) {
    const p = state.persons[pid];
    if (p && p.status === 'active') {
      archivePerson(state, p, reason, lastFloor, summaryText);
    }
  }
  if (room) {
    room.householdId = null;
    room.lastClueWeek = 0;
  }
  delete state.households[hhId];
}

export function evictHousehold(state, roomId) {
  const next = cloneState(state);
  const room = next.rooms[roomId];
  if (!room || !room.householdId) return { ok: false, error: 'ROOM_EMPTY', state };
  const hh = next.households[room.householdId];
  const head = hh ? next.persons[hh.memberIds[0]] : null;
  const stubbornBonus = hh && hh.memberIds.some((pid) => (next.persons[pid]?.traits || []).includes('stubborn')) ? 3 : 0;
  vacateHousehold(next, room.householdId, 'evicted', 'ถูกเจ้าของหอเชิญย้ายออก');
  next.pageRisk = clamp(next.pageRisk + 4 + stubbornBonus, 0, 100);
  next.stats.earlyMoveOuts += 1;
  pushLog(next, `เชิญครัวเรือน ${head?.name || ''} ออกจากชั้น ${room.floor}`, 'crisis');
  ensureApplicantsForVacancy(next);
  return { ok: true, state: next };
}

export function areRelated(state, pA, pB) {
  if (!pA || !pB) return false;
  if (pA.id === pB.id) return true;
  const aParents = Array.isArray(pA.parentIds) ? pA.parentIds : [];
  const bParents = Array.isArray(pB.parentIds) ? pB.parentIds : [];
  if (aParents.includes(pB.id) || bParents.includes(pA.id)) return true;
  if (aParents.length > 0 && aParents.some((pid) => bParents.includes(pid))) return true;
  const aGrand = aParents.flatMap((pid) => state.persons[pid]?.parentIds || []);
  const bGrand = bParents.flatMap((pid) => state.persons[pid]?.parentIds || []);
  if (aGrand.includes(pB.id) || bGrand.includes(pA.id)) return true;
  return false;
}

export function handleAge20Decision(state, personId, forcedChoice = null, rngObj = null, lifeNotices = null) {
  const person = state.persons[personId];
  if (!person || person.status !== 'active' || person.age < 20 || person.age20Resolved) {
    return null;
  }
  person.age20Resolved = true;
  const hh = person.householdId ? state.households[person.householdId] : null;
  const room = hh?.roomId ? state.rooms[hh.roomId] : null;
  const rng = rngObj || createHrRng(state.hrRngState);

  if (!person.jobId) {
    const jobs = activeData.catalog.JOBS || DEFAULT_DATA.catalog.JOBS;
    const preferNight = (person.traits || []).includes('night_owl');
    const nightJobs = jobs.filter((j) => j.shift === 'night');
    const job = (preferNight && nightJobs.length > 0 && rng.chance(0.75))
      ? rng.pick(nightJobs)
      : (rng.pick(jobs) || DEFAULT_DATA.catalog.JOBS[0]);
    person.jobId = job.id;
    person.shift = job.shift;
  }

  const vacantRooms = getVacantRooms(state);
  let decision = forcedChoice;
  if (!decision) {
    const roll = rng.next();
    if (person.mood >= 55 && roll < 0.36) {
      decision = 'rent_local';
    } else if (roll < 0.72) {
      decision = 'stay';
    } else {
      decision = 'move_out';
    }
  }

  let msg = '';
  let resultDecision = decision;
  if (decision === 'stay') {
    person.relationToHead = 'adult_child';
    state.stats.age20Stayed += 1;
    msg = `${person.name} อายุครบ 20 ปี ครอบครัวให้อยู่ห้องเดิมช่วยหารค่าเช่า`;
  } else if (decision === 'rent_local' && vacantRooms.length > 0) {
    const targetRoom = vacantRooms[0];
    if (hh) hh.memberIds = hh.memberIds.filter((id) => id !== personId);
    const newHhId = nextId(state, 'hh');
    person.householdId = newHhId;
    person.relationToHead = 'head';
    state.households[newHhId] = {
      id: newHhId,
      roomId: targetRoom.id,
      memberIds: [personId],
      rentArrears: 0,
      shadyDealActive: false,
      shadyDecision: null,
      shadyDealCooldownUntil: 0,
      createdWeek: state.week,
    };
    targetRoom.householdId = newHhId;
    state.stats.age20RentedLocal += 1;
    msg = `${person.name} อายุครบ 20 ปี ขอเช่าห้องว่างชั้น ${targetRoom.floor} แยกครอบครัวในหอนี้`;
  } else if (decision === 'rent_local' && vacantRooms.length === 0) {
    if (hh) hh.memberIds = hh.memberIds.filter((id) => id !== personId);
    person.householdId = null;
    person.relationToHead = 'head';
    person.status = 'waiting_room';
    if (!Array.isArray(state.applicants)) state.applicants = [];
    state.applicants.unshift({
      id: nextId(state, 'app'),
      isLocalChild: true,
      existingPersonId: person.id,
      originHouseholdId: hh?.id || null,
      originFloor: room?.floor || 2,
      name: person.name,
      age: person.age,
      jobId: person.jobId,
      shift: person.shift,
      look: person.look ? { ...person.look } : null,
      traits: [...(person.traits || [])],
      revealedTraits: [...(person.revealedTraits || person.traits || [])],
      secretTrait: person.secretTrait || null,
      firstImpression: 'ลูกหลานในหอ รอห้องว่างเพื่อแยกครอบครัว',
      publicHint: 'ลูกหลานในหอ รอห้องว่างเพื่อแยกครอบครัว',
      parentIds: [...(person.parentIds || [])],
      patience: 4,
      askedTopics: [],
      interviewLog: [],
      interviewNotes: [],
      negotiatedDeposit: false,
      depositOffer: 500,
      expiresWeek: state.week + 6,
    });
    state.stats.age20QueuedLocal = safeNum(state.stats.age20QueuedLocal, 0) + 1;
    resultDecision = 'rent_local_queued';
    msg = `${person.name} อายุครบ 20 ปี อยากเช่าห้องแยกในหอนี้! รออยู่ในคิวใบสมัคร 6 สัปดาห์`;
  } else {
    if (hh) hh.memberIds = hh.memberIds.filter((id) => id !== personId);
    archivePerson(state, person, 'move_out', room?.floor || 2, 'เติบโตครบ 20 ปี ย้ายออกไปตั้งตัว');
    state.stats.age20MovedOut += 1;
    msg = `${person.name} อายุครบ 20 ปี ย้ายออกไปตั้งตัวและเข้าทำเนียบศิษย์เก่า`;
  }

  pushLog(state, msg, 'life');
  if (Array.isArray(lifeNotices)) {
    lifeNotices.push({ kind: 'age20', decision: resultDecision, text: msg });
  }
  if (!rngObj) state.hrRngState = rng.getState();
  return resultDecision;
}

export function handleAge70Passing(state, personId, lifeNotices = null) {
  const person = state.persons[personId];
  if (!person || person.status !== 'active' || person.age < 70) return null;

  const hhId = person.householdId;
  const hh = hhId ? state.households[hhId] : null;
  const room = hh?.roomId ? state.rooms[hh.roomId] : null;
  const lastFloor = room?.floor || 2;

  if (hh) {
    hh.memberIds = hh.memberIds.filter((id) => id !== personId);
  }
  archivePerson(state, person, 'passed', lastFloor, 'ถึงแก่กรรมอย่างสงบในวัย 70 ปี');
  state.stats.passedAway += 1;

  if (hh && hh.memberIds.length > 0) {
    const heir = state.persons[hh.memberIds[0]];
    if (heir) heir.relationToHead = 'head';
    const msg = `${person.name} ถึงแก่กรรมในวัย 70 ปี · ${heir?.name || 'คนในครอบครัว'} สืบทอดห้องชั้น ${lastFloor} ต่อ`;
    pushLog(state, msg, 'life');
    if (Array.isArray(lifeNotices)) lifeNotices.push({ kind: 'passed', text: msg });
    return { inherited: true, heirId: heir?.id || null, roomId: room?.id || null };
  }

  if (hh) {
    if (room) room.householdId = null;
    delete state.households[hhId];
  }
  const msg = `${person.name} ถึงแก่กรรมในวัย 70 ปี ห้องชั้น ${lastFloor} ว่างลงพร้อมรับผู้เช่าใหม่`;
  pushLog(state, msg, 'life');
  if (Array.isArray(lifeNotices)) lifeNotices.push({ kind: 'passed', text: msg });
  return { inherited: false, heirId: null, roomId: room?.id || null };
}

export function tryBuildingRomanceAndBirths(state, hrRng, lifeNotices = null) {
  const activePersons = Object.values(state.persons).filter((p) => p.status === 'active');

  const singles = activePersons.filter(
    (p) => !p.partnerId && p.age >= 20 && p.age <= 55 && p.mood >= 55 && p.householdId
  );
  if (singles.length >= 2) {
    const a = hrRng.pick(singles);
    const candidates = singles.filter(
      (b) => b.id !== a.id
        && b.householdId !== a.householdId
        && Math.abs(a.age - b.age) <= 18
        && !areRelated(state, a, b)
    );
    if (candidates.length > 0) {
      const b = hrRng.pick(candidates);
      let chance = 0.035;
      // Wire romanceBonus directly from traits.json
      const seenBonus = new Set();
      for (const tid of [...(a.traits || []), ...(b.traits || [])]) {
        if (seenBonus.has(tid)) continue;
        const tm = getTraitMeta(tid);
        if (tm?.romanceBonus) {
          chance += safeNum(tm.romanceBonus, 0);
          seenBonus.add(tid);
        }
      }

      if (hrRng.chance(chance)) {
        const hhA = state.households[a.householdId];
        const hhB = state.households[b.householdId];
        const rmA = hhA?.roomId ? state.rooms[hhA.roomId] : null;
        const rmB = hhB?.roomId ? state.rooms[hhB.roomId] : null;
        if (hhA && hhB && rmA && rmB) {
          const capA = activeData.catalog.ROOM_TIERS[String(rmA.level)]?.maxOccupants || 3;
          if (hhA.memberIds.length + hhB.memberIds.length <= capA) {
            a.partnerId = b.id;
            b.partnerId = a.id;
            for (const mid of hhB.memberIds) {
              const mp = state.persons[mid];
              if (mp) {
                mp.householdId = hhA.id;
                if (mid === b.id) mp.relationToHead = 'partner';
                hhA.memberIds.push(mid);
              }
            }
            hhA.shadyDealActive = hhA.shadyDealActive || hhB.shadyDealActive;
            rmB.householdId = null;
            delete state.households[hhB.id];
            state.stats.marriages += 1;
            const msg = `${a.name} กับ ${b.name} แต่งงานย้ายรวมห้องชั้น ${rmA.floor} แล้ว!`;
            pushLog(state, msg, 'life');
            if (Array.isArray(lifeNotices)) lifeNotices.push({ kind: 'marriage', text: msg });
          }
        }
      }
    }
  }

  for (const hh of Object.values(state.households)) {
    const room = hh.roomId ? state.rooms[hh.roomId] : null;
    if (!room) continue;
    const cap = activeData.catalog.ROOM_TIERS[String(room.level)]?.maxOccupants || 3;
    if (hh.memberIds.length >= cap) continue;

    const head = state.persons[hh.memberIds[0]];
    const partner = head?.partnerId ? state.persons[head.partnerId] : null;
    if (!head || !partner || partner.status !== 'active') continue;
    if (head.age < 22 || head.age > 45 || partner.age < 22 || partner.age > 45) continue;
    if (head.mood < 50 || partner.mood < 50) continue;

    if (hrRng.chance(0.055)) {
      const childId = nextId(state, 'p');
      const first = hrRng.pick(activeData.catalog.NAMES.first) || 'ต้นกล้า';
      const surname = (head.name.split(' ')[1]) || 'สุขใจ';
      const { traits, secretTrait } = inheritTraits(head, partner, activeData.traits, hrRng);
      const look = inheritLook(head, partner, hrRng);
      state.persons[childId] = {
        id: childId,
        name: `${first} ${surname}`,
        age: 0,
        ageWeeks: 0,
        birthWeek: state.week,
        jobId: null,
        shift: 'morning',
        look,
        traits,
        revealedTraits: [],
        interviewNotes: [],
        depositPaid: 0,
        secretTrait,
        hiddenRevealed: false,
        mood: 85,
        relationToHead: 'child',
        householdId: hh.id,
        partnerId: null,
        parentIds: [head.id, partner.id],
        age20Resolved: false,
        status: 'active',
        moveInWeek: 0,
        moveInProp: null,
      };
      hh.memberIds.push(childId);
      state.stats.births += 1;
      const msg = `ยินดีด้วย! ห้องชั้น ${room.floor} มีสมาชิกใหม่ชื่อ น้อง${first}`;
      pushLog(state, msg, 'life');
      if (Array.isArray(lifeNotices)) lifeNotices.push({ kind: 'birth', text: msg });
    }
  }
}

export function getChoiceAvailability(state, choice) {
  const cashCost = (choice.cleanCash < 0 ? Math.abs(choice.cleanCash) : 0)
    + (choice.dirtyCash < 0 ? Math.abs(choice.dirtyCash) : 0)
    + (choice.cash < 0 ? Math.abs(choice.cash) : 0);
  if (cashCost > 0 && safeNum(state.cash, 0) < cashCost) return false;
  return true;
}

function applyChoiceEffects(next, choice, targetRoomId = null, hrRng = null, lifeNotices = null) {
  const cleanDelta = safeNum(choice.cleanCash, 0) + safeNum(choice.cleanBonus, 0) + safeNum(choice.cash, 0);
  const bribeDelta = safeNum(choice.dirtyCash, 0);

  if (cleanDelta > 0) {
    next.cash = Math.round(next.cash + cleanDelta);
  } else if (cleanDelta < 0) {
    const cost = Math.abs(cleanDelta);
    const pay = spendCash(next, cost);
    if (!pay.ok) next.cash = Math.max(0, next.cash - Math.min(next.cash, cost));
  }

  if (bribeDelta > 0) {
    next.cash = Math.round(next.cash + bribeDelta);
    next.bribePool = Math.round(safeNum(next.bribePool, 0) + bribeDelta);
    next.monthlyBribeIncome = Math.round(safeNum(next.monthlyBribeIncome, 0) + bribeDelta);
    next.stats.totalBribeCollected = safeNum(next.stats.totalBribeCollected, 0) + bribeDelta;
  } else if (bribeDelta < 0) {
    const cost = Math.abs(bribeDelta);
    const pay = spendCash(next, cost);
    if (!pay.ok) next.cash = Math.max(0, next.cash - Math.min(next.cash, cost));
  }

  if (Number.isFinite(choice.heat)) next.heat = clamp(next.heat + choice.heat, 0, 100);
  if (Number.isFinite(choice.pageRisk)) next.pageRisk = clamp(next.pageRisk + choice.pageRisk, 0, 100);
  if (Number.isFinite(choice.mood)) {
    for (const p of Object.values(next.persons)) {
      if (p.status === 'active') p.mood = clamp(p.mood + choice.mood, 0, 100);
    }
  }
  if (choice.evictTarget && targetRoomId && next.rooms[targetRoomId]?.householdId) {
    vacateHousehold(next, next.rooms[targetRoomId].householdId, 'crisis', 'ย้ายออกหลังเคลียร์เรื่องสายเทา');
    next.stats.earlyMoveOuts += 1;
  }
  if (choice.romanceBoost && hrRng) {
    tryBuildingRomanceAndBirths(next, hrRng, lifeNotices);
  }
}

export function pickRandomBubble(state, rand) {
  const bubbles = activeData.arcs.bubbles || [];
  if (bubbles.length === 0) return null;
  const recent = (state.recentBubbles || []).slice(-6);
  const pool = bubbles.filter((b) => !recent.includes(b.id));
  const candidates = pool.length > 0 ? pool : bubbles;
  return rand.pick(candidates);
}

export function resolveBubble(state, bubbleId, choiceIndex, roomId = null) {
  const next = cloneState(state);
  const bub = (activeData.arcs.bubbles || []).find((b) => b.id === bubbleId);
  if (!bub || !bub.choices?.[choiceIndex]) return { ok: false, error: 'INVALID_BUBBLE_CHOICE', state };
  const hrRng = createHrRng(next.hrRngState);
  applyChoiceEffects(next, bub.choices[choiceIndex], roomId, hrRng);
  next.hrRngState = hrRng.getState();
  next.recentBubbles = [...(next.recentBubbles || []), bubbleId].slice(-6);
  next.stats.bubblesResolved += 1;
  if (next.pendingEvent?.type === 'bubble' && next.pendingEvent.id === bubbleId) {
    next.pendingEvent = null;
  }
  pushLog(next, `จัดการเรื่อง "${bub.title}" → ${bub.choices[choiceIndex].label}`, 'event');
  return { ok: true, state: next };
}

export function resolveArcChoice(state, choiceIndex) {
  const next = cloneState(state);
  const ev = next.pendingEvent;
  if (!ev || ev.type !== 'arc') return { ok: false, error: 'NO_PENDING_ARC', state };
  const arc = (activeData.arcs.arcs || []).find((a) => a.id === ev.arcId);
  const ep = arc?.episodes?.[ev.epIndex];
  const choice = ep?.choices?.[choiceIndex];
  if (!choice) return { ok: false, error: 'INVALID_ARC_CHOICE', state };

  const hrRng = createHrRng(next.hrRngState);
  applyChoiceEffects(next, choice, ev.targetRoomId, hrRng);
  next.hrRngState = hrRng.getState();

  const nextEp = ev.epIndex + 1;
  if (nextEp >= arc.episodes.length) {
    next.completedArcs = Array.from(new Set([...(next.completedArcs || []), arc.id]));
    next.activeArc = null;
    next.stats.arcsCompleted += 1;
    pushLog(next, `จบมินิอาร์ก "${arc.title}"`, 'event');
  } else {
    next.activeArc = { arcId: arc.id, epIndex: nextEp, targetRoomId: ev.targetRoomId, nextTriggerWeek: next.week + 2 };
  }
  next.pendingEvent = null;
  return { ok: true, state: next };
}

export function resolvePoliceRaid(state, choiceIndex) {
  const next = cloneState(state);
  const ev = next.pendingEvent;
  if (!ev || ev.type !== 'police_raid') return { ok: false, error: 'NO_PENDING_RAID', state };

  const pool = Math.max(0, Math.round(safeNum(next.bribePool, 0)));
  if (choiceIndex === 0) {
    const fine = 3500;
    const pay = spendCash(next, fine);
    if (!pay.ok) next.cash = 0;
    const seized = Math.min(next.cash, Math.round(pool * 0.5));
    next.cash = Math.max(0, Math.round(next.cash - seized));
    next.bribePool = Math.max(0, Math.round(pool - Math.round(pool * 0.5)));
    next.heat = clamp(next.heat - 35, 0, 100);
    const msg = `จ่ายค่าปรับตรวจค้นและโดนยึดยอดสินบน ${seized.toLocaleString()} (เพ่งเล็ง -35%)`;
    pushLog(next, msg, 'crisis');
    pushChatNotice(next, 'crisis', msg);
  } else {
    const seized = Math.min(next.cash, Math.round(pool * 0.8));
    next.cash = Math.max(0, Math.round(next.cash - seized));
    next.bribePool = Math.max(0, Math.round(pool - Math.round(pool * 0.8)));
    const shadyHh = Object.values(next.households).find((h) => h.shadyDealActive)
      || Object.values(next.households).find((h) => h.memberIds.some((pid) => isShadySecret(next.persons[pid]?.secretTrait)));
    if (shadyHh) {
      vacateHousehold(next, shadyHh.id, 'arrested', 'ถูกสายตรวจบุกจับคาห้อง');
      next.stats.earlyMoveOuts += 1;
    }
    next.heat = clamp(next.heat - 45, 0, 100);
    next.pageRisk = clamp(next.pageRisk + 8, 0, 100);
    const msg = `สายตรวจบุกจับผู้เช่าสายเทาและยึดยอดสินบน ${seized.toLocaleString()} (เพ่งเล็ง -45%)`;
    pushLog(next, msg, 'crisis');
    pushChatNotice(next, 'crisis', msg);
  }

  next.pendingEvent = null;
  ensureApplicantsForVacancy(next);
  return { ok: true, state: next };
}

export function resolvePageExpose(state, choiceIndex) {
  const next = cloneState(state);
  const ev = next.pendingEvent;
  if (!ev || ev.type !== 'page_expose') return { ok: false, error: 'NO_PENDING_EXPOSE', state };

  if (choiceIndex === 0) {
    const cost = 1800;
    const pay = spendCash(next, cost);
    if (!pay.ok) next.cash = 0;
    next.pageRisk = clamp(next.pageRisk - 30, 0, 100);
    next.ratingPenaltyWeeks = 0;
    for (const p of Object.values(next.persons)) {
      if (p.status === 'active') p.mood = clamp(p.mood + 4, 0, 100);
    }
    pushLog(next, 'เจรจาชดเชยลูกบ้านและเคลียร์เพจแฉสำเร็จ (เพจแฉ -30%)', 'event');
  } else {
    next.pageRisk = clamp(next.pageRisk - 15, 0, 100);
    next.ratingPenaltyWeeks = 4;
    for (const p of Object.values(next.persons)) {
      if (p.status === 'active') p.mood = clamp(p.mood - 8, 0, 100);
    }
    next.applicants = next.applicants.slice(0, 1);
    pushLog(next, 'ปล่อยเพจแฉลงฟีด ใบสมัครลดลงและอารมณ์ลูกบ้านตก 4 สัปดาห์', 'crisis');
  }

  next.pendingEvent = null;
  return { ok: true, state: next };
}

export function dismissPendingEvent(state) {
  const next = cloneState(state);
  next.pendingEvent = null;
  return { ok: true, state: next };
}

export function computeMonthlyUpkeep(state) {
  const cfg = activeData.catalog.BUILDING;
  const baseW = Math.max(5, Math.floor(safeNum(cfg.baseSlotsPerFloor, 5)));
  const extraCols = Math.max(0, getBuildingWidth(state) - baseW);
  const perExtraSlot = safeNum(cfg.upkeepPerFloorPerExtraSlot, 220);
  const floorUpkeep = (state.floors || []).reduce(
    (sum, f) => sum
      + safeNum(cfg.upkeepPerFloor, 820)
      + extraCols * perExtraSlot
      + Math.max(0, f.floor - 2) * safeNum(cfg.progressiveFloorStep, 1150),
    0
  );
  const rooms = Object.values(state.rooms || {});
  const roomCount = rooms.length;
  let furnCount = 0;
  let hiddenRoommateUpkeep = 0;
  for (const r of rooms) {
    for (const slot of FURN_SLOTS) {
      if (r.furniture?.[slot]) furnCount += 1;
    }
    const hh = r.householdId ? state.households?.[r.householdId] : null;
    if (hh && hh.memberIds.some((pid) => state.persons?.[pid]?.secretTrait === 'secret_roommate')) {
      const sm = getSecretTraitMeta('secret_roommate');
      hiddenRoommateUpkeep += safeNum(sm?.hiddenUpkeep, 180);
    }
  }
  const roomUpkeep = roomCount * safeNum(cfg.upkeepPerRoom, 700)
    + furnCount * safeNum(cfg.upkeepPerFurniture, 310)
    + hiddenRoommateUpkeep;
  const repairCost = safeNum(cfg.monthlyRepairBase, 350)
    + roomCount * safeNum(cfg.monthlyRepairPerRoom, 140)
    + extraCols * 180;
  return {
    floorUpkeep,
    roomUpkeep,
    repairCost,
    total: floorUpkeep + roomUpkeep + repairCost,
  };
}

/**
 * Projects full monthly cashflow for the Monthly Account modal & HUD alert.
 */
export function computeMonthlyPreview(state) {
  let rentTotal = 0;
  let bribeProjected = 0;
  let activeBribeRooms = 0;
  let heatPerWeekProjected = 0;

  for (const room of Object.values(state.rooms || {})) {
    if (!room.householdId) continue;
    const hh = state.households?.[room.householdId];
    if (!hh) continue;
    rentTotal += getRoomRent(state, room.id);
    if (hh.shadyDealActive) {
      activeBribeRooms += 1;
      for (const pid of hh.memberIds) {
        const p = state.persons?.[pid];
        if (p && p.status === 'active' && isShadySecret(p.secretTrait)) {
          const sm = getSecretTraitMeta(p.secretTrait);
          const offer = safeNum(sm?.weeklyBribeOffer, 1400);
          bribeProjected += Math.round(offer * 0.6 * 4);
          heatPerWeekProjected += safeNum(sm?.heatPerWeek, 3) * 0.6;
        }
      }
    }
  }
  if (activeBribeRooms >= 2) {
    heatPerWeekProjected += (activeBribeRooms - 1) * 1.1;
  }

  const f1 = getFloorObj(state, 1);
  let f1Weekly = 0;
  if (f1 && Array.isArray(f1.amenities)) {
    for (const aId of f1.amenities) {
      if (!aId) continue;
      const item = (activeData.catalog.F1_AMENITIES || []).find((a) => a.id === aId);
      if (item) f1Weekly += safeNum(item.weeklyIncome, 0);
    }
  }
  const f1Monthly = f1Weekly * 4;
  const upkeep = computeMonthlyUpkeep(state);
  const netNormal = Math.round(rentTotal + f1Monthly - upkeep.total);
  const netWithBribe = Math.round(netNormal + bribeProjected);
  const willShortfall = safeNum(state.cash, 0) + netNormal < 0;

  return {
    rentTotal: Math.round(rentTotal),
    f1Monthly: Math.round(f1Monthly),
    bribeProjected: Math.round(bribeProjected),
    upkeep,
    netNormal,
    netWithBribe,
    willShortfall,
    activeBribeRooms,
    heatPerWeekProjected: Number(heatPerWeekProjected.toFixed(1)),
  };
}

export function tickWeek(state) {
  const next = cloneState(state);
  const rand = createRand(next.rngState);
  const hrRng = createHrRng(next.hrRngState);

  next.week = safeNum(next.week, 1) + 1;
  if (safeNum(next.ratingPenaltyWeeks, 0) > 0) {
    next.ratingPenaltyWeeks = Math.max(0, next.ratingPenaltyWeeks - 1);
  }

  const roomOutputs = {};
  const lifeNotices = [];
  const weeksPerYear = getWeeksPerAgeYear();

  // 1. F1 Social Hub Amenities weekly income & bonuses
  const f1 = getFloorObj(next, 1);
  let f1Income = 0;
  let f1Mood = 0;
  let f1PageReduce = 0;
  if (f1 && Array.isArray(f1.amenities)) {
    f1.amenities.forEach((aId, idx) => {
      if (!aId) return;
      const item = (activeData.catalog.F1_AMENITIES || []).find((a) => a.id === aId);
      if (!item) return;
      f1Income += safeNum(item.weeklyIncome, 0);
      f1Mood += safeNum(item.moodBonus, 0);
      f1PageReduce += safeNum(item.pageRiskReduce, 0);
      roomOutputs[`F1_${idx}`] = { label: `+${item.weeklyIncome}`, kind: 'clean' };
    });
  }
  if (f1Income > 0) {
    next.cash = Math.round(next.cash + f1Income);
    next.monthlyF1Income = Math.round(safeNum(next.monthlyF1Income, 0) + f1Income);
  }
  if (f1PageReduce > 0) {
    next.pageRisk = clamp(next.pageRisk - f1PageReduce, 0, 100);
  }

  // Count gossip presence per floor for clueBoost
  const gossipFloors = new Set();
  for (const r of Object.values(next.rooms || {})) {
    if (!r.householdId) continue;
    const hh = next.households[r.householdId];
    if (hh && hh.memberIds.some((pid) => (next.persons[pid]?.traits || []).includes('gossip'))) {
      gossipFloors.add(r.floor);
    }
  }

  // 2. Weekly resident aging, mood, 3-layer trait effects, CCTV reveal, bribes & clues
  let activeBribeRooms = 0;
  const countedBribeHh = new Set();

  const activeIds = Object.keys(next.persons).filter((id) => next.persons[id]?.status === 'active');
  for (const pid of activeIds) {
    const p = next.persons[pid];
    if (!p || p.status !== 'active') continue;
    p.ageWeeks = safeNum(p.ageWeeks, 0) + 1;
    if (p.ageWeeks >= weeksPerYear) {
      p.ageWeeks = 0;
      p.age = safeNum(p.age, 20) + 1;
    }

    if (p.age >= 70) {
      handleAge70Passing(next, pid, lifeNotices);
      continue;
    }
    if (p.age >= 20 && !p.age20Resolved && p.relationToHead === 'child') {
      handleAge20Decision(next, pid, null, hrRng, lifeNotices);
    }

    // Gradual natural discovery of 1 hidden normal trait over time (~12%/week)
    const revSet = new Set(Array.isArray(p.revealedTraits) ? p.revealedTraits : []);
    const unrevealed = (p.traits || []).find((t) => !revSet.has(t));
    if (unrevealed && rand.chance(0.12)) {
      revSet.add(unrevealed);
      p.revealedTraits = Array.from(revSet);
    }

    const hh = p.householdId ? next.households[p.householdId] : null;
    const room = hh?.roomId ? next.rooms[hh.roomId] : null;
    let moodDelta = f1Mood > 0 ? 1 : 0;

    if (room) {
      if (room.furniture?.security === 'sec_cctv' && p.secretTrait && !p.hiddenRevealed) {
        p.hiddenRevealed = true;
        next.stats.shadyReveals = safeNum(next.stats.shadyReveals, 0) + 1;
        const sm = getSecretTraitMeta(p.secretTrait);
        const msg = `กล้อง CCTV จับโป๊ะ ${p.name} ชั้น ${room.floor} (${sm?.name || 'ผิดปกติ'}) ได้แล้ว!`;
        pushLog(next, msg, 'event');
        pushChatNotice(next, 'reveal', msg);
        lifeNotices.push({ kind: 'reveal', text: msg });
      }
      for (const slot of FURN_SLOTS) {
        const fId = room.furniture?.[slot];
        if (!fId) continue;
        const item = (activeData.catalog.FURNITURE || []).find((f) => f.id === fId);
        if (item?.moodBonus) moodDelta += Math.ceil(item.moodBonus / 4);
        if (item?.heatReduce) next.heat = clamp(next.heat - item.heatReduce * 0.25, 0, 100);
        if (item?.pageRiskReduce) next.pageRisk = clamp(next.pageRisk - item.pageRiskReduce * 0.25, 0, 100);
      }
    }

    for (const tId of p.traits || []) {
      const tm = getTraitMeta(tId);
      if (!tm) continue;
      if (tm.moodDelta) moodDelta += tm.moodDelta * 0.5;
      if (tm.pageRiskDelta && tm.pageRiskDelta > 0 && rand.chance(0.16)) {
        next.pageRisk = clamp(next.pageRisk + tm.pageRiskDelta, 0, 100);
      } else if (tm.pageRiskDelta && tm.pageRiskDelta < 0) {
        next.pageRisk = clamp(next.pageRisk + tm.pageRiskDelta, 0, 100);
      }
      // Wire superstitious.amuletBonus (+5) & amuletPageReduce when decor_amulet is installed!
      if (tm.amuletBonus && room?.furniture?.decor === 'decor_amulet') {
        moodDelta += safeNum(tm.amuletBonus, 5);
        next.pageRisk = clamp(next.pageRisk - safeNum(tm.amuletPageReduce, 0.4), 0, 100);
      }
      // Wire tidy.needsBasicFurn
      if (tm.needsBasicFurn && room && !room.furniture?.bed && !room.furniture?.cooling) {
        moodDelta -= 1;
      }
      // Wire wearPerWeek (messy / home_cook)
      if (tm.wearPerWeek && room) {
        room.wearScore = Number((safeNum(room.wearScore, 0) + tm.wearPerWeek).toFixed(1));
      }
    }
    p.mood = clamp(p.mood + moodDelta - 0.5, 0, 100);

    // Layer 3: secretTrait behavior (shady vs rule_breaker)
    if (p.secretTrait && room) {
      const sm = getSecretTraitMeta(p.secretTrait);
      const clueChance = 0.45 + (gossipFloors.has(room.floor) ? 0.18 : 0);
      if (sm?.kind === 'shady') {
        if (hh?.shadyDealActive) {
          if (!countedBribeHh.has(hh.id)) {
            countedBribeHh.add(hh.id);
            activeBribeRooms += 1;
          }
          if (rand.chance(0.6)) {
            const offer = safeNum(sm.weeklyBribeOffer, 1400);
            next.cash = Math.round(next.cash + offer);
            next.bribePool = Math.round(safeNum(next.bribePool, 0) + offer);
            next.monthlyBribeIncome = Math.round(safeNum(next.monthlyBribeIncome, 0) + offer);
            next.stats.totalBribeCollected = safeNum(next.stats.totalBribeCollected, 0) + offer;
            next.heat = clamp(next.heat + safeNum(sm.heatPerWeek, 3), 0, 100);
            next.pageRisk = clamp(next.pageRisk + safeNum(sm.pageRiskPerWeek, 1.5), 0, 100);
            room.lastClueWeek = next.week;
            roomOutputs[room.id] = { label: `+${offer} สินบน`, kind: 'dirty' };
          }
        } else if (rand.chance(clueChance)) {
          room.lastClueWeek = next.week;
          next.heat = clamp(next.heat + 0.38, 0, 100);
        }
      } else if (sm?.kind === 'rule_breaker') {
        if (sm.wearPerWeek) {
          room.wearScore = Number((safeNum(room.wearScore, 0) + sm.wearPerWeek).toFixed(1));
        }
        if (sm.pageRiskPerWeek && rand.chance(0.4)) {
          next.pageRisk = clamp(next.pageRisk + sm.pageRiskPerWeek, 0, 100);
        }
        const isPetAllowed = p.secretTrait === 'secret_pet' && Boolean(next.dormRules?.allowPets);
        if (!isPetAllowed && rand.chance(clueChance * 0.7)) {
          room.lastClueWeek = next.week;
        }
      }
    }
  }

  // Multi-bribe heat multiplier when >= 2 active bribe rooms simultaneously
  if (activeBribeRooms >= 2) {
    const extraHeat = (activeBribeRooms - 1) * 1.1;
    next.heat = clamp(next.heat + extraHeat, 0, 100);
  }

  // Natural heat & pageRisk decay
  const heatDecay = 1.35 + Math.min(0.6, activeIds.length * 0.02);
  const pageDecay = 0.85 + Math.min(0.45, activeIds.length * 0.018);
  next.heat = clamp(Math.round((next.heat - heatDecay) * 10) / 10, 0, 100);
  next.pageRisk = clamp(Math.round((next.pageRisk - pageDecay) * 10) / 10, 0, 100);

  // 3. Romance & births
  tryBuildingRomanceAndBirths(next, hrRng, lifeNotices);

  // 4. Monthly Rent Collection (every 4 weeks) + Progressive Upkeep + Early Move-Out
  let monthlyReport = null;
  if (next.week % 4 === 0) {
    let rentTotal = 0;
    let unpaidCount = 0;
    const roomList = Object.values(next.rooms);

    for (const room of roomList) {
      if (!room.householdId) continue;
      const hh = next.households[room.householdId];
      if (!hh) {
        room.householdId = null;
        continue;
      }
      const members = hh.memberIds.map((id) => next.persons[id]).filter((p) => p && p.status === 'active');
      if (members.length === 0) {
        room.householdId = null;
        delete next.households[hh.id];
        continue;
      }

      const avgMood = members.reduce((sum, m) => sum + m.mood, 0) / members.length;
      const head = members[0];
      const job = (activeData.catalog.JOBS || []).find((j) => j.id === head.jobId);
      let rel = safeNum(job?.reliability, 0.9);
      for (const tId of head.traits || []) {
        const tm = getTraitMeta(tId);
        if (tm?.reliabilityBonus) rel += safeNum(tm.reliabilityBonus, 0);
      }
      rel = clamp(rel, 0.25, 0.99);
      if (avgMood < 30) rel = Math.max(0.25, rel - 0.25);

      const rent = getRoomRent(next, room.id);
      if (rand.chance(rel)) {
        rentTotal += rent;
        hh.rentArrears = Math.max(0, hh.rentArrears - 1);
        roomOutputs[room.id] = { label: `+${rent}`, kind: 'clean' };
      } else {
        hh.rentArrears += 1;
        unpaidCount += 1;
        roomOutputs[room.id] = { label: 'ค้างค่าเช่า', kind: 'warn' };
        if ((head.traits || []).includes('pay_later')) {
          pushChatNotice(next, 'rent', `${head.name} (ชั้น ${room.floor}) ทักขอผัดค่าเช่ารอบนี้`);
        }
      }

      const isStubborn = members.some((m) => (m.traits || []).includes('stubborn'));
      const moodQuitThreshold = isStubborn ? 5 : 12;
      if (hh.rentArrears >= 2 || avgMood <= moodQuitThreshold) {
        const crisisReason = hh.rentArrears >= 2 ? 'ค้างค่าเช่าสะสม ย้ายออกก่อนกำหนด' : 'อารมณ์พังต่อเนื่อง ขอย้ายออก';
        vacateHousehold(next, hh.id, 'crisis', crisisReason);
        next.stats.earlyMoveOuts += 1;
        pushLog(next, `ห้องชั้น ${room.floor}: ${crisisReason}`, 'crisis');
      }
    }

    const upkeepInfo = computeMonthlyUpkeep(next);
    const netRentMinusUpkeep = rentTotal - upkeepInfo.total;
    next.cash = Math.round(Math.max(0, next.cash + netRentMinusUpkeep));
    next.stats.totalRentCollected += rentTotal;

    const occupiedCount = Object.keys(next.households).length;
    if (next.cash < 1000 && occupiedCount === 0) {
      next.cash += 3500;
      pushLog(next, 'ได้เงินอุดหนุนซ่อมหอพักฉุกเฉิน +3,500', 'info');
    }

    const f1Monthly = Math.round(safeNum(next.monthlyF1Income, 0));
    const bribeMonthly = Math.round(safeNum(next.monthlyBribeIncome, 0));
    const fineMonthly = Math.round(safeNum(next.monthlyFineIncome, 0));
    const netTotal = Math.round(rentTotal + f1Monthly + bribeMonthly + fineMonthly - upkeepInfo.total);

    monthlyReport = {
      month: Math.floor(next.week / 4),
      week: next.week,
      rentTotal,
      f1Monthly,
      bribeMonthly,
      fineMonthly,
      upkeep: upkeepInfo.total,
      repairCost: upkeepInfo.repairCost,
      netTotal,
      unpaidCount,
      occupiedRooms: occupiedCount,
      totalRooms: roomList.length,
      cash: next.cash,
      bribePool: next.bribePool,
      heat: Math.round(next.heat),
      pageRisk: Math.round(next.pageRisk),
    };
    next.lastMonthlyReport = monthlyReport;
    next.monthlyF1Income = 0;
    next.monthlyBribeIncome = 0;
    next.monthlyFineIncome = 0;
  }

  // 5. High-Risk Punishment Events (Police Raid on heat >= 75/95, Page Expose on pageRisk >= 75)
  if (!next.pendingEvent && (next.heat >= 95 || (next.heat >= 75 && rand.chance(0.35)))) {
    next.stats.policeRaids = safeNum(next.stats.policeRaids, 0) + 1;
    next.pendingEvent = {
      type: 'police_raid',
      title: 'สายตรวจบุกตรวจค้นหอพัก!',
      text: `ระดับเพ่งเล็งพุ่งถึง ${Math.round(next.heat)}% รถสายตรวจจอดเรียงหน้าตึกขอตรวจทะเบียนห้องเช่าทันที`,
      choices: [
        { label: 'ยอมจ่ายค่าปรับ (-3,500 & ยึดยอดสินบน 50%)', cash: -3500 },
        { label: 'ให้ค้นห้องสายเทา (ยึดยอดสินบน 80% & จับคนผิด)', cash: 0 },
      ],
    };
    pushLog(next, 'สายตรวจบุกตรวจค้นหอพัก!', 'crisis');
  } else if (!next.pendingEvent && next.pageRisk >= 75) {
    next.stats.pageExposes = safeNum(next.stats.pageExposes, 0) + 1;
    next.pendingEvent = {
      type: 'page_expose',
      title: 'เพจดังแฉหอพักขึ้นฟีด!',
      text: `ความเสี่ยงเพจแฉแตะ ${Math.round(next.pageRisk)}% โพสต์รีวิวติดลบเริ่มแชร์ว่อนซอย ใบสมัครกำลังจะหดหาย`,
      choices: [
        { label: 'ขอคุยก่อน (-1,800 · เพจแฉ -30%)', cash: -1800 },
        { label: 'เชิญตามสบาย (รีวิวตก 4 สัปดาห์)', cash: 0 },
      ],
    };
    pushLog(next, 'เพจดังแฉหอพักขึ้นฟีด!', 'crisis');
  }

  // 6. Mini-Arc trigger
  if (!next.pendingEvent && Object.keys(next.households).length > 0) {
    if (next.activeArc && next.week >= next.activeArc.nextTriggerWeek) {
      const arc = (activeData.arcs.arcs || []).find((a) => a.id === next.activeArc.arcId);
      const ep = arc?.episodes?.[next.activeArc.epIndex];
      if (arc && ep) {
        next.pendingEvent = {
          type: 'arc',
          arcId: arc.id,
          arcTitle: arc.title,
          epIndex: next.activeArc.epIndex,
          episode: ep,
          targetRoomId: next.activeArc.targetRoomId,
        };
      }
    } else if (!next.activeArc && next.week >= 3 && rand.chance(0.18)) {
      const uncompleted = (activeData.arcs.arcs || []).filter((a) => !next.completedArcs.includes(a.id));
      const eligible = uncompleted.filter((a) => {
        if (!a.requireSecret) return true;
        return Object.values(next.persons).some((p) => p.status === 'active' && p.secretTrait === a.requireSecret);
      });
      const chosenArc = rand.pick(eligible);
      if (chosenArc) {
        const targetRoom = Object.values(next.rooms).find((r) => r.householdId) || null;
        next.pendingEvent = {
          type: 'arc',
          arcId: chosenArc.id,
          arcTitle: chosenArc.title,
          epIndex: 0,
          episode: chosenArc.episodes[0],
          targetRoomId: targetRoom?.id || null,
        };
      }
    }
  }

  // 7. Keep applicants topped up
  ensureApplicantsForVacancy(next);

  next.rngState = rand.getState();
  next.hrRngState = hrRng.getState();

  return {
    ok: true,
    state: next,
    report: {
      week: next.week,
      f1Income,
      roomOutputs,
      lifeNotices,
      monthlyReport,
      pendingEvent: next.pendingEvent,
    },
  };
}
