/**
 * Nosy Landlord: Full House — Core Pure JS Engine v0.1.1 (Zero DOM / Zero window)
 * Single Source of Truth for FURN_SLOTS, versions, building, dual-wallet, secret traits,
 * risk penalties (police raids & page exposes), and decoupled lifecycle (4 weeks = 1 age year).
 */

import { createRand, createHrRng } from './rng.js';
import { generateRandomLook, inheritLook, inheritTraits } from './genetics.js';

export const GAME_VERSION = '0.2.1';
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
  whatsNew: { version: GAME_VERSION, highlights: [] },
};

let activeData = DEFAULT_DATA;

export function initGameData(loaded) {
  if (!loaded || typeof loaded !== 'object') return activeData;
  activeData = {
    catalog: loaded.catalog || DEFAULT_DATA.catalog,
    traits: loaded.traits || DEFAULT_DATA.traits,
    arcs: loaded.arcs || DEFAULT_DATA.arcs,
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

export function getDirtySpendHeat(cost) {
  const c = Math.max(0, safeNum(cost, 0));
  if (c <= 0) return 0;
  return Math.min(6, Math.max(1, Math.round(c / 4500)));
}

function spendFromWallet(next, cost, wallet = 'clean', { applyDirtyHeat = true, allowFallback = false } = {}) {
  const c = Math.max(0, safeNum(cost, 0));
  if (c <= 0) return { ok: true, walletUsed: wallet === 'dirty' ? 'dirty' : 'clean', heatAdded: 0 };

  let use = wallet === 'dirty' ? 'dirty' : 'clean';
  if (use === 'clean' && next.cleanCash < c) {
    if (allowFallback && next.dirtyCash >= c) use = 'dirty';
    else return { ok: false, error: 'INSUFFICIENT_CLEAN_CASH' };
  } else if (use === 'dirty' && next.dirtyCash < c) {
    if (allowFallback && next.cleanCash >= c) use = 'clean';
    else return { ok: false, error: 'INSUFFICIENT_DIRTY_CASH' };
  }

  let heatAdded = 0;
  if (use === 'clean') {
    next.cleanCash = Math.round(next.cleanCash - c);
  } else {
    next.dirtyCash = Math.round(next.dirtyCash - c);
    if (applyDirtyHeat) {
      heatAdded = getDirtySpendHeat(c);
      next.heat = clamp(next.heat + heatAdded, 0, 100);
    }
  }
  return { ok: true, walletUsed: use, heatAdded };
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
    cleanCash: 12000,
    dirtyCash: 0,
    heat: 0,
    pageRisk: 0,
    ratingPenaltyWeeks: 0,
    buildingWidth: baseW,
    floors: [
      { floor: 1, kind: 'hub', hasStairs: true, hasElevator: false, wing: false, slots: baseW, amenities: Array(baseW).fill(null) },
      { floor: 2, kind: 'residential', hasStairs: false, hasElevator: false, wing: false, slots: baseW },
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
    logs: [],
    stats: {
      totalRentCollected: 0,
      totalDirtyCollected: 0,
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

export function buildFloor(state, wallet = 'clean') {
  const next = cloneState(state);
  const cost = getFloorUnlockCost(next);
  const pay = spendFromWallet(next, cost, wallet);
  if (!pay.ok) return { ok: false, error: pay.error, state };

  const nextFloorNum = next.floors.length + 1;
  const width = getBuildingWidth(next);
  next.buildingWidth = width;
  next.floors.push({
    floor: nextFloorNum,
    kind: 'residential',
    hasStairs: false,
    hasElevator: false,
    wing: false,
    slots: width,
  });
  pushLog(next, `ต่อเติมชั้น ${nextFloorNum} สำเร็จ ต้องสร้างบันไดก่อนวางห้อง`, 'build');
  return { ok: true, state: next, floor: nextFloorNum, cost, heatAdded: pay.heatAdded };
}

export function expandBuildingWidth(state, wallet = 'clean') {
  const next = cloneState(state);
  const cost = getSideExpandCost(next);
  const pay = spendFromWallet(next, cost, wallet);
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
  return { ok: true, state: next, buildingWidth: nextW, cost, heatAdded: pay.heatAdded };
}

export function buildStairs(state, floorNum, wallet = 'clean') {
  const next = cloneState(state);
  const floorObj = getFloorObj(next, floorNum);
  if (!floorObj || floorObj.kind !== 'residential') return { ok: false, error: 'INVALID_FLOOR', state };
  if (floorObj.hasStairs) return { ok: false, error: 'STAIRS_ALREADY_BUILT', state };
  const prevFloor = getFloorObj(next, floorNum - 1);
  if (prevFloor && prevFloor.kind === 'residential' && !prevFloor.hasStairs) {
    return { ok: false, error: 'PREV_FLOOR_NEEDS_STAIRS', state };
  }

  const cost = getStairCost(floorNum);
  const pay = spendFromWallet(next, cost, wallet);
  if (!pay.ok) return { ok: false, error: pay.error, state };

  floorObj.hasStairs = true;
  pushLog(next, `สร้างบันไดเชื่อมชั้น ${floorNum} แล้ว พร้อมวางห้องพัก`, 'build');
  return { ok: true, state: next, cost, heatAdded: pay.heatAdded };
}

export function buildF1Amenity(state, slotIndex, amenityId, wallet = 'clean') {
  const next = cloneState(state);
  const f1 = getFloorObj(next, 1);
  const cap = f1 ? getFloorCapacity(f1, next) : 0;
  if (!f1 || slotIndex < 0 || slotIndex >= cap) return { ok: false, error: 'INVALID_F1_SLOT', state };
  if (!Array.isArray(f1.amenities)) f1.amenities = [];
  while (f1.amenities.length < cap) f1.amenities.push(null);
  if (f1.amenities[slotIndex]) return { ok: false, error: 'F1_SLOT_OCCUPIED', state };
  const item = (activeData.catalog.F1_AMENITIES || []).find((a) => a.id === amenityId);
  if (!item) return { ok: false, error: 'UNKNOWN_AMENITY', state };

  const pay = spendFromWallet(next, item.cost, wallet);
  if (!pay.ok) return { ok: false, error: pay.error, state };

  f1.amenities[slotIndex] = item.id;
  pushLog(next, `ติดตั้ง ${item.name} ที่ชั้น 1 ช่อง ${slotIndex + 1}`, 'build');
  return { ok: true, state: next, amenity: item, heatAdded: pay.heatAdded };
}

export function buildRoom(state, floorNum, slot, level = 1, wallet = 'clean') {
  const next = cloneState(state);
  const check = canPlaceRoom(next, floorNum, slot, level);
  if (!check.ok) return { ok: false, error: check.error, state };

  const pay = spendFromWallet(next, check.tier.buildCost, wallet);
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
  };
  pushLog(next, `สร้าง ${check.tier.label} ชั้น ${floorNum} ช่อง ${slot + 1} แล้ว`, 'build');
  ensureApplicantsForVacancy(next);
  return { ok: true, state: next, roomId, cost: check.tier.buildCost, heatAdded: pay.heatAdded };
}

export function upgradeRoom(state, roomId, wallet = 'clean') {
  const next = cloneState(state);
  const room = next.rooms[roomId];
  if (!room) return { ok: false, error: 'ROOM_NOT_FOUND', state };
  const nextLevel = room.level + 1;
  const tier = activeData.catalog.ROOM_TIERS[String(nextLevel)];
  if (!tier) return { ok: false, error: 'MAX_ROOM_LEVEL', state };

  const floorObj = getFloorObj(next, room.floor);
  const cap = getFloorCapacity(floorObj);
  if (room.slot + tier.width > cap) return { ok: false, error: 'OUT_OF_SLOTS', state };
  const occupied = getOccupiedSlots(next, room.floor, roomId);
  for (let i = 0; i < tier.width; i += 1) {
    if (occupied.has(room.slot + i)) return { ok: false, error: 'ADJACENT_SLOT_OCCUPIED', state };
  }

  const pay = spendFromWallet(next, tier.upgradeCost, wallet);
  if (!pay.ok) return { ok: false, error: pay.error, state };

  room.level = tier.level;
  room.width = tier.width;
  pushLog(next, `ขยายห้องชั้น ${room.floor} เป็น ${tier.label} (จุ ${tier.maxOccupants} คน)`, 'build');
  return { ok: true, state: next, room, cost: tier.upgradeCost, heatAdded: pay.heatAdded };
}

function revealRoomShadyResidents(state, room) {
  if (!room?.householdId) return [];
  const hh = state.households[room.householdId];
  if (!hh) return [];
  const revealed = [];
  for (const pid of hh.memberIds) {
    const p = state.persons[pid];
    if (p && p.status === 'active' && p.secretTrait && !p.hiddenRevealed) {
      p.hiddenRevealed = true;
      state.stats.shadyReveals = safeNum(state.stats.shadyReveals, 0) + 1;
      revealed.push(p);
    }
  }
  return revealed;
}

export function buyFurniture(state, roomId, furnId, wallet = 'clean') {
  const next = cloneState(state);
  const room = next.rooms[roomId];
  if (!room) return { ok: false, error: 'ROOM_NOT_FOUND', state };
  const item = (activeData.catalog.FURNITURE || []).find((f) => f.id === furnId);
  if (!item || !FURN_SLOTS.includes(item.slot)) return { ok: false, error: 'UNKNOWN_FURNITURE', state };
  if (room.furniture[item.slot] === item.id) return { ok: false, error: 'ALREADY_INSTALLED', state };

  const pay = spendFromWallet(next, item.cost, wallet);
  if (!pay.ok) return { ok: false, error: pay.error, state };

  room.furniture[item.slot] = item.id;
  pushLog(next, `ติด ${item.name} ให้ห้องชั้น ${room.floor}`, 'build');

  let revealed = [];
  if (item.id === 'sec_cctv') {
    revealed = revealRoomShadyResidents(next, room);
    if (revealed.length > 0) {
      pushLog(next, `กล้อง CCTV จับภาพผิดปกติในห้องชั้น ${room.floor} ได้แล้ว!`, 'event');
    }
  }
  return { ok: true, state: next, item, heatAdded: pay.heatAdded, revealedCount: revealed.length };
}

/**
 * Player action: Knock & inspect room (1x per week per room) to uncover hidden secret traits.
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

  const hiddenShady = hh.memberIds
    .map((pid) => next.persons[pid])
    .filter((p) => p && p.status === 'active' && p.secretTrait && !p.hiddenRevealed);

  if (hiddenShady.length === 0) {
    pushLog(next, `เคาะตรวจห้องชั้น ${room.floor} แล้ว ไม่พบสิ่งผิดปกติ`, 'info');
    return { ok: true, state: next, found: false };
  }

  const rand = createRand(next.rngState);
  const hasCctv = room.furniture?.security === 'sec_cctv';
  const hasClue = safeNum(room.lastClueWeek, 0) > 0;
  const detectChance = (hasCctv || hasClue) ? 1.0 : 0.65;
  const caught = rand.chance(detectChance);
  next.rngState = rand.getState();

  if (caught) {
    const revealed = revealRoomShadyResidents(next, room);
    pushLog(next, `จับโป๊ะห้องชั้น ${room.floor} สำเร็จ! พบพฤติกรรมสายเทา`, 'event');
    return { ok: true, state: next, found: true, revealedIds: revealed.map((p) => p.id) };
  }

  for (const pid of hh.memberIds) {
    const p = next.persons[pid];
    if (p && p.status === 'active') p.mood = clamp(p.mood - 2, 0, 100);
  }
  pushLog(next, `เคาะตรวจห้องชั้น ${room.floor} แต่ลูกบ้านเก็บหลักฐานทัน`, 'info');
  return { ok: true, state: next, found: false };
}

/**
 * Player decision after revealing a shady resident: 'extort' | 'evict' | 'report'
 */
export function decideShadyResident(state, roomId, action) {
  const next = cloneState(state);
  const room = next.rooms[roomId];
  if (!room || !room.householdId) return { ok: false, error: 'ROOM_EMPTY', state };
  const hh = next.households[room.householdId];
  if (!hh) return { ok: false, error: 'ROOM_EMPTY', state };

  const revealedShady = hh.memberIds
    .map((pid) => next.persons[pid])
    .find((p) => p && p.status === 'active' && p.secretTrait && p.hiddenRevealed);
  if (!revealedShady) return { ok: false, error: 'SHADY_NOT_REVEALED', state };

  if (action === 'extort') {
    hh.shadyDealActive = true;
    hh.shadyDecision = 'extort';
    next.dirtyCash = Math.round(next.dirtyCash + 1200);
    next.stats.totalDirtyCollected += 1200;
    next.heat = clamp(next.heat + 6, 0, 100);
    next.pageRisk = clamp(next.pageRisk + 2, 0, 100);
    pushLog(next, `เปิดดีลซองปิดปากกับห้องชั้น ${room.floor} (+1,200 เทา, Heat +6%)`, 'event');
    return { ok: true, state: next, action };
  }

  if (action === 'evict') {
    vacateHousehold(next, hh.id, 'evicted', 'ถูกเชิญออกหลังเจ้าของหอจับโป๊ะสายเทา');
    next.heat = clamp(next.heat - 6, 0, 100);
    next.pageRisk = clamp(next.pageRisk + 1, 0, 100);
    next.stats.earlyMoveOuts += 1;
    pushLog(next, `เชิญผู้เช่าสายเทาห้องชั้น ${room.floor} ออกทันที (Heat -6%)`, 'event');
    ensureApplicantsForVacancy(next);
    return { ok: true, state: next, action };
  }

  if (action === 'report') {
    vacateHousehold(next, hh.id, 'arrested', 'ถูกแจ้งสายตรวจมาคุมตัวออกจากหอ');
    next.heat = clamp(next.heat - 14, 0, 100);
    next.cleanCash = Math.round(next.cleanCash + 1000);
    next.pageRisk = clamp(next.pageRisk + 3, 0, 100);
    next.stats.earlyMoveOuts += 1;
    pushLog(next, `แจ้งสายตรวจจัดการห้องชั้น ${room.floor} (Heat -14%, รางวัล +1,000)`, 'event');
    ensureApplicantsForVacancy(next);
    return { ok: true, state: next, action };
  }

  return { ok: false, error: 'INVALID_SHADY_ACTION', state };
}

function generateApplicant(state, hrRng) {
  const names = activeData.catalog.NAMES;
  const first = hrRng.pick(names.first) || 'ต้น';
  const last = hrRng.pick(names.last) || 'สุขใจ';
  const job = hrRng.pick(activeData.catalog.JOBS) || DEFAULT_DATA.catalog.JOBS[0];
  const normalTraits = activeData.traits.traits || [];
  const t1 = normalTraits.length ? hrRng.pick(normalTraits).id : null;
  const t2 = normalTraits.length > 1 && hrRng.chance(0.45) ? hrRng.pick(normalTraits).id : null;
  const traits = Array.from(new Set([t1, t2].filter(Boolean)));
  const secrets = activeData.traits.secretTraits || [];
  const secretTrait = secrets.length > 0 && hrRng.chance(0.22) ? hrRng.pick(secrets).id : null;

  return {
    id: nextId(state, 'app'),
    name: `${first} ${last}`,
    age: hrRng.int(21, 42),
    jobId: job.id,
    shift: job.shift,
    look: generateRandomLook(hrRng),
    traits,
    secretTrait,
    publicHint: secretTrait ? (secrets.find((s) => s.id === secretTrait)?.publicHint || '') : '',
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
  const baseDesired = Math.min(4, Math.max(2, vacant.length + 1));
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
  // Preserve active local-child special queue entries while refreshing regular applicants
  next.applicants = (next.applicants || []).filter((a) => a.isLocalChild && safeNum(a.expiresWeek, 0) >= next.week);
  ensureApplicantsForVacancy(next);
  return { ok: true, state: next };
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
    // Reuse existing person to preserve id, parentIds, look, traits, secretTrait, hiddenRevealed, age, jobId, shift
    const existing = next.persons[app.existingPersonId];
    personId = existing.id;
    existing.householdId = hhId;
    existing.relationToHead = 'head';
    existing.status = 'active';
    existing.age20Resolved = true;
    next.stats.age20RentedLocal = safeNum(next.stats.age20RentedLocal, 0) + 1;
  } else {
    personId = nextId(next, 'p');
    next.persons[personId] = {
      id: personId,
      name: app.name,
      age: app.age,
      ageWeeks: 0,
      birthWeek: next.week - app.age * weeksPerYear,
      jobId: app.jobId,
      shift: app.shift,
      look: app.look,
      traits: [...(app.traits || [])],
      secretTrait: app.secretTrait || null,
      hiddenRevealed: false,
      mood: 76,
      relationToHead: 'head',
      householdId: hhId,
      partnerId: null,
      parentIds: Array.isArray(app.parentIds) ? [...app.parentIds] : [],
      age20Resolved: app.age >= 20,
      status: 'active',
    };
  }
  next.households[hhId] = {
    id: hhId,
    roomId,
    memberIds: [personId],
    rentArrears: 0,
    shadyDealActive: false,
    shadyDecision: null,
    createdWeek: next.week,
  };
  room.householdId = hhId;
  room.lastClueWeek = 0;
  room.lastInspectedWeek = 0;
  const deposit = safeNum(app.depositOffer, 0);
  next.cleanCash = Math.round(next.cleanCash + deposit);
  pushLog(
    next,
    app.isLocalChild
      ? `${app.name} (ลูกหลานในหอ) ย้ายเข้าห้องชั้น ${room.floor} แล้ว${deposit > 0 ? ` (+${deposit} มัดจำกันเอง)` : ''}`
      : `${app.name} ย้ายเข้าห้องชั้น ${room.floor} (+${deposit} เงินมัดจำ)`,
    'tenant'
  );

  if (room.furniture?.security === 'sec_cctv') {
    revealRoomShadyResidents(next, room);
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
    const extraAdults = hh.memberIds.filter((pid) => (state.persons[pid]?.age || 0) >= 20).length - 1;
    if (extraAdults > 0) rent += extraAdults * 350;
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
  vacateHousehold(next, room.householdId, 'evicted', 'ถูกเจ้าของหอเชิญย้ายออก');
  next.pageRisk = clamp(next.pageRisk + 4, 0, 100);
  next.stats.earlyMoveOuts += 1;
  pushLog(next, `เชิญครัวเรือน ${head?.name || ''} ออกจากชั้น ${room.floor}`, 'crisis');
  ensureApplicantsForVacancy(next);
  return { ok: true, state: next };
}

/**
 * Checks whether two persons are blood relatives (parent-child, siblings, grandparent-grandchild).
 */
export function areRelated(state, pA, pB) {
  if (!pA || !pB) return false;
  if (pA.id === pB.id) return true;
  const aParents = Array.isArray(pA.parentIds) ? pA.parentIds : [];
  const bParents = Array.isArray(pB.parentIds) ? pB.parentIds : [];

  // Parent-child
  if (aParents.includes(pB.id) || bParents.includes(pA.id)) return true;
  // Siblings / half-siblings (share any parent)
  if (aParents.length > 0 && aParents.some((pid) => bParents.includes(pid))) return true;
  // Grandparent-grandchild
  const aGrand = aParents.flatMap((pid) => state.persons[pid]?.parentIds || []);
  const bGrand = bParents.flatMap((pid) => state.persons[pid]?.parentIds || []);
  if (aGrand.includes(pB.id) || bGrand.includes(pA.id)) return true;

  return false;
}

/**
 * Age-20 autonomous family decision: 'stay' | 'rent_local' | 'move_out'
 * Condition: p.age >= 20 && !p.age20Resolved
 */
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
    const job = rng.pick(activeData.catalog.JOBS) || DEFAULT_DATA.catalog.JOBS[0];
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
      createdWeek: state.week,
    };
    targetRoom.householdId = newHhId;
    state.stats.age20RentedLocal += 1;
    msg = `${person.name} อายุครบ 20 ปี ขอเช่าห้องว่างชั้น ${targetRoom.floor} แยกครอบครัวในหอนี้`;
  } else if (decision === 'rent_local' && vacantRooms.length === 0) {
    // Queue in state.applicants as special "ลูกหลานในหอ" entry for 6 weeks instead of instant move_out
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
      secretTrait: person.secretTrait || null,
      publicHint: 'ลูกหลานในหอ รอห้องว่างเพื่อแยกครอบครัว',
      parentIds: [...(person.parentIds || [])],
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

/**
 * Age-70 natural passing + room inheritance to remaining household members.
 */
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

  // 1. Romance -> Marriage merge (with blood-relation guard, mood guard, age gap guard, tuned rate)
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
      if (a.traits.includes('romantic') || b.traits.includes('romantic')) chance += 0.03;
      if (a.traits.includes('gossip') || b.traits.includes('gossip')) chance += 0.015;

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

  // 2. Childbirth in married households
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
        secretTrait,
        hiddenRevealed: false,
        mood: 85,
        relationToHead: 'child',
        householdId: hh.id,
        partnerId: null,
        parentIds: [head.id, partner.id],
        age20Resolved: false,
        status: 'active',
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
  const cleanCost = choice.cleanCash < 0 ? Math.abs(choice.cleanCash) : 0;
  const dirtyCost = choice.dirtyCash < 0 ? Math.abs(choice.dirtyCash) : 0;
  const totalAvail = safeNum(state.cleanCash, 0) + safeNum(state.dirtyCash, 0);
  if (cleanCost > 0 && state.cleanCash < cleanCost && totalAvail < cleanCost) return false;
  if (dirtyCost > 0 && state.dirtyCash < dirtyCost && totalAvail < dirtyCost) return false;
  return true;
}

function applyChoiceEffects(next, choice, targetRoomId = null, hrRng = null, lifeNotices = null) {
  if (choice.cleanCash > 0) next.cleanCash = Math.round(next.cleanCash + choice.cleanCash);
  if (choice.cleanCash < 0) {
    const cost = Math.abs(choice.cleanCash);
    const pay = spendFromWallet(next, cost, 'clean', { allowFallback: true });
    if (!pay.ok) next.cleanCash = Math.max(0, next.cleanCash - Math.min(next.cleanCash, cost));
  }
  if (choice.cleanBonus > 0) next.cleanCash = Math.round(next.cleanCash + choice.cleanBonus);
  if (choice.dirtyCash > 0) {
    next.dirtyCash = Math.round(next.dirtyCash + choice.dirtyCash);
    next.stats.totalDirtyCollected += choice.dirtyCash;
  }
  if (choice.dirtyCash < 0) {
    const cost = Math.abs(choice.dirtyCash);
    const pay = spendFromWallet(next, cost, 'dirty', { allowFallback: true });
    if (!pay.ok) next.dirtyCash = Math.max(0, next.dirtyCash - Math.min(next.dirtyCash, cost));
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

  if (choiceIndex === 0) {
    const fine = 3500;
    const pay = spendFromWallet(next, fine, 'clean', { allowFallback: true });
    if (!pay.ok) next.cleanCash = 0;
    const seized = Math.round(next.dirtyCash * 0.5);
    next.dirtyCash = Math.max(0, next.dirtyCash - seized);
    next.heat = clamp(next.heat - 35, 0, 100);
    pushLog(next, `จ่ายค่าปรับตรวจค้นและโดนยึดซองเทา ${seized.toLocaleString()} (Heat -35%)`, 'crisis');
  } else {
    const seized = Math.round(next.dirtyCash * 0.8);
    next.dirtyCash = Math.max(0, next.dirtyCash - seized);
    const shadyHh = Object.values(next.households).find((h) => h.shadyDealActive)
      || Object.values(next.households).find((h) => h.memberIds.some((pid) => next.persons[pid]?.secretTrait));
    if (shadyHh) {
      vacateHousehold(next, shadyHh.id, 'arrested', 'ถูกสายตรวจบุกจับคาห้อง');
      next.stats.earlyMoveOuts += 1;
    }
    next.heat = clamp(next.heat - 45, 0, 100);
    next.pageRisk = clamp(next.pageRisk + 8, 0, 100);
    pushLog(next, `สายตรวจบุกจับผู้เช่าสายเทาและยึดเงินร้อน ${seized.toLocaleString()} (Heat -45%)`, 'crisis');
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
    const pay = spendFromWallet(next, cost, 'clean', { allowFallback: true });
    if (!pay.ok) next.cleanCash = 0;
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
  for (const r of rooms) {
    for (const slot of FURN_SLOTS) {
      if (r.furniture?.[slot]) furnCount += 1;
    }
  }
  const roomUpkeep = roomCount * safeNum(cfg.upkeepPerRoom, 700) + furnCount * safeNum(cfg.upkeepPerFurniture, 310);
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
    next.cleanCash = Math.round(next.cleanCash + f1Income);
  }
  if (f1PageReduce > 0) {
    next.pageRisk = clamp(next.pageRisk - f1PageReduce, 0, 100);
  }

  // 2. Weekly resident aging (4 weeks = 1 year), mood, CCTV reveal, secret traits, night clues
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

    const hh = p.householdId ? next.households[p.householdId] : null;
    const room = hh?.roomId ? next.rooms[hh.roomId] : null;
    let moodDelta = f1Mood > 0 ? 1 : 0;
    if (room) {
      if (room.furniture?.security === 'sec_cctv' && p.secretTrait && !p.hiddenRevealed) {
        p.hiddenRevealed = true;
        next.stats.shadyReveals = safeNum(next.stats.shadyReveals, 0) + 1;
        const msg = `กล้อง CCTV จับโป๊ะ ${p.name} ชั้น ${room.floor} ได้แล้ว!`;
        pushLog(next, msg, 'event');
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
      const tm = (activeData.traits.traits || []).find((t) => t.id === tId);
      if (tm?.moodDelta) moodDelta += tm.moodDelta * 0.5;
      if (tm?.pageRiskDelta && rand.chance(0.16)) {
        next.pageRisk = clamp(next.pageRisk + tm.pageRiskDelta, 0, 100);
      }
    }
    p.mood = clamp(p.mood + moodDelta - 0.5, 0, 100);

    // Secret shady trait behavior:
    // - If shadyDealActive === false: only leaves night clues & tiny ambient heat (NO auto dirtyCash!)
    // - If shadyDealActive === true: landlord receives weekly dirtyCash + heat + pageRisk
    if (p.secretTrait && room) {
      const sm = (activeData.traits.secretTraits || []).find((s) => s.id === p.secretTrait);
      if (hh?.shadyDealActive) {
        if (sm && rand.chance(0.6)) {
          const offer = safeNum(sm.weeklyDirtyOffer, 1200);
          next.dirtyCash = Math.round(next.dirtyCash + offer);
          next.stats.totalDirtyCollected += offer;
          next.heat = clamp(next.heat + safeNum(sm.heatPerWeek, 3), 0, 100);
          next.pageRisk = clamp(next.pageRisk + safeNum(sm.pageRiskPerWeek, 1), 0, 100);
          room.lastClueWeek = next.week;
          roomOutputs[room.id] = { label: `+${offer} เทา`, kind: 'dirty' };
        }
      } else if (rand.chance(0.45)) {
        room.lastClueWeek = next.week;
        next.heat = clamp(next.heat + 0.38, 0, 100);
      }
    }
  }

  // Natural heat & pageRisk decay (scales modestly with building occupancy so 5+ col dorms stay balanced)
  const heatDecay = 1.35 + Math.min(0.6, activeIds.length * 0.02);
  const pageDecay = 0.85 + Math.min(0.45, activeIds.length * 0.018);
  next.heat = clamp(Math.round((next.heat - heatDecay) * 10) / 10, 0, 100);
  next.pageRisk = clamp(Math.round((next.pageRisk - pageDecay) * 10) / 10, 0, 100);

  // 3. Romance & births (blood-relation guarded)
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
      if (head.traits.includes('frugal')) rel = Math.min(0.99, rel + 0.08);
      if (avgMood < 30) rel -= 0.25;

      const rent = getRoomRent(next, room.id);
      if (rand.chance(Math.max(0.25, rel))) {
        rentTotal += rent;
        hh.rentArrears = Math.max(0, hh.rentArrears - 1);
        roomOutputs[room.id] = { label: `+${rent}`, kind: 'clean' };
      } else {
        hh.rentArrears += 1;
        unpaidCount += 1;
        roomOutputs[room.id] = { label: 'ค้างค่าเช่า', kind: 'warn' };
      }

      if (hh.rentArrears >= 2 || avgMood <= 12) {
        const crisisReason = hh.rentArrears >= 2 ? 'ค้างค่าเช่าสะสม ย้ายออกก่อนกำหนด' : 'อารมณ์พังต่อเนื่อง ขอย้ายออก';
        vacateHousehold(next, hh.id, 'crisis', crisisReason);
        next.stats.earlyMoveOuts += 1;
        pushLog(next, `ห้องชั้น ${room.floor}: ${crisisReason}`, 'crisis');
      }
    }

    const upkeepInfo = computeMonthlyUpkeep(next);
    const netClean = rentTotal - upkeepInfo.total;
    next.cleanCash = Math.round(Math.max(0, next.cleanCash + netClean));
    next.stats.totalRentCollected += rentTotal;

    const occupiedCount = Object.keys(next.households).length;
    if (next.cleanCash < 1000 && next.dirtyCash < 1000 && occupiedCount === 0) {
      next.cleanCash += 3500;
      pushLog(next, 'ได้เงินอุดหนุนซ่อมหอพักฉุกเฉิน +3,500', 'info');
    }

    monthlyReport = {
      month: Math.floor(next.week / 4),
      week: next.week,
      rentTotal,
      upkeep: upkeepInfo.total,
      repairCost: upkeepInfo.repairCost,
      netClean,
      unpaidCount,
      occupiedRooms: occupiedCount,
      totalRooms: roomList.length,
      cleanCash: next.cleanCash,
      dirtyCash: next.dirtyCash,
      heat: Math.round(next.heat),
      pageRisk: Math.round(next.pageRisk),
    };
    next.lastMonthlyReport = monthlyReport;
  }

  // 5. High-Risk Punishment Events (Police Raid on heat >= 75/95, Page Expose on pageRisk >= 75)
  if (!next.pendingEvent && (next.heat >= 95 || (next.heat >= 75 && rand.chance(0.35)))) {
    next.stats.policeRaids = safeNum(next.stats.policeRaids, 0) + 1;
    next.pendingEvent = {
      type: 'police_raid',
      title: 'สายตรวจบุกตรวจค้นหอพัก!',
      text: `ระดับ Heat พุ่งถึง ${Math.round(next.heat)}% รถสายตรวจจอดเรียงหน้าตึกขอตรวจทะเบียนห้องเช่าทันที`,
      choices: [
        { label: 'ยอมจ่ายค่าปรับ (-3,500 & ยึดซองเทา 50%)', cleanCash: -3500 },
        { label: 'ให้ค้นห้องสายเทา (ยึดซองเทา 80% & จับคนผิด)', cleanCash: 0 },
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
        { label: 'ขอคุยก่อน (-1,800 · เพจแฉ -30%)', cleanCash: -1800 },
        { label: 'เชิญตามสบาย (รีวิวตก 4 สัปดาห์)', cleanCash: 0 },
      ],
    };
    pushLog(next, 'เพจดังแฉหอพักขึ้นฟีด!', 'crisis');
  }

  // 6. Mini-Arc trigger (if no pendingEvent)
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

  // 7. Keep applicants topped up for vacant rooms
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
