/**
 * Nosy Landlord: Full House — Core Pure JS Engine v0.2.2 (Zero DOM / Zero window)
 * Single Source of Truth for FURN_SLOTS, unified cash wallet (state.cash + bribePool),
 * 3-layer realistic traits, interview system, dorm rules, risk penalties, and decoupled lifecycle.
 */

import { createRand, createHrRng } from './rng.js';
import { generateRandomLook, inheritLook, inheritTraits } from './genetics.js';

export const GAME_VERSION = '0.2.3';
export const SAVE_VERSION = 1;

/** Single Source of Truth for furniture slot keys shared with save.js and catalog.json */
export const FURN_SLOTS = Object.freeze(['bed', 'cooling', 'decor', 'security']);
export const ROOM_UPGRADE_KEYS = Object.freeze(['thick_wall', 'seal_door', 'sound_floor']);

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
    ROOM_UPGRADES: [
      { id: 'thick_wall', name: 'ผนังปูนหนา', cost: 1800, rentBonus: 150, desc: 'ตัดเสียงดังและกำแพงมีหูซ้าย-ขวา 100% · ค่าเช่า +150/ด.' },
      { id: 'seal_door', name: 'ประตูซีลกันเสียง-กลิ่น', cost: 1500, rentBonus: 0, desc: 'ตัดกลิ่นลอยข้ามห้อง 100% · ลดเพจแฉจากดราม่าห้องนี้ -50%' },
      { id: 'sound_floor', name: 'พื้นซับเสียง', cost: 1400, rentBonus: 0, desc: 'ตัดเสียงตีนหนักบน-ล่างและแรงสั่นเครื่องซักผ้า 100%' },
    ],
    FLOOR_UPGRADES: [
      { id: 'floor_keycard', name: 'คีย์การ์ดประจำชั้น', cost: 3200, rentPct: 0.05, clueBoost: 0.2, desc: 'กันเหตุของหายทั้งชั้น 100% · ค่าเช่าทั้งชั้น +5% · โอกาสเจอเบาะแสดึก +20%' },
    ],
    JOBS: [
      { id: 'office_clerk', name: 'พนักงานบัญชี', shift: 'morning', income: 1600, reliability: 0.95 },
    ],
    NAMES: { first: ['ต้น', 'มิ้นท์'], last: ['สุขใจ', 'มั่นคง'] },
  },
  traits: { traits: [], secretTraits: [] },
  arcs: { bubbleTtlMs: 8000, bubbles: [], arcs: [] },
  interviews: { firstImpressions: { default: 'แต่งตัวเรียบร้อย ยืนรอคุยรายละเอียดสัญญาอย่างใจเย็น' }, topics: [], responses: {} },
  chats: { chemistryMeta: [], complaints: {}, gossip: [], praises: {}, rentDefer: [], moveRefusals: {} },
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
    chats: loaded.chats || DEFAULT_DATA.chats,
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

function makeEmptyUpgrades() {
  return { thick_wall: false, seal_door: false, sound_floor: false };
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
      { floor: 1, kind: 'hub', hasStairs: true, hasElevator: false, hasKeycard: false, slots: baseW, amenities: Array(baseW).fill(null) },
      { floor: 2, kind: 'residential', hasStairs: false, hasElevator: false, hasKeycard: false, slots: baseW },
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
    discoveredChemistries: [],
    chats: [],
    chatNotices: [],
    milestones: { claimed: [], hasTycoonBadge: false },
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

function pushChat(state, opts) {
  const entry = {
    id: nextId(state, 'msg'),
    week: state.week,
    kind: String(opts?.kind || 'info'),
    senderName: String(opts?.senderName || ''),
    roomId: opts?.roomId || null,
    sourceRoomId: opts?.sourceRoomId || null,
    chemId: opts?.chemId || null,
    text: String(opts?.text || ''),
    read: false,
    escalated: Boolean(opts?.escalated),
    actionState: opts?.actionState || null,
    meta: opts?.meta ? { ...opts.meta } : null,
  };
  const current = Array.isArray(state.chats) ? state.chats : (Array.isArray(state.chatNotices) ? state.chatNotices : []);
  state.chats = [entry, ...current].slice(0, 30);
  state.chatNotices = state.chats;
  return entry;
}

function pushChatNotice(state, kind, text, extra = null) {
  return pushChat(state, { kind, text, ...(extra || {}) });
}

export function markChatNoticesRead(state) {
  const next = cloneState(state);
  const list = Array.isArray(next.chats) ? next.chats : (Array.isArray(next.chatNotices) ? next.chatNotices : []);
  next.chats = list.map((m) => ({ ...m, read: true }));
  next.chatNotices = next.chats;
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
    hasKeycard: false,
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
  const check = canPlaceRoom(state, floorNum, slot, level);
  if (!check.ok) return { ok: false, error: check.error, state };
  if (safeNum(state.cash, 0) < Math.max(0, Math.round(safeNum(check.tier.buildCost, 0)))) {
    return { ok: false, error: 'INSUFFICIENT_CASH', state };
  }
  const next = cloneState(state);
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
    upgrades: makeEmptyUpgrades(),
    complaintStreak: {},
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
 * Buy permanent room structural upgrade: thick_wall (1800) | seal_door (1500) | sound_floor (1400)
 */
export function buyRoomUpgrade(state, roomId, upgradeId) {
  if (!ROOM_UPGRADE_KEYS.includes(upgradeId)) {
    return { ok: false, error: 'UNKNOWN_UPGRADE', state };
  }
  const next = cloneState(state);
  const room = next.rooms[roomId];
  if (!room) return { ok: false, error: 'ROOM_NOT_FOUND', state };
  if (!room.upgrades || typeof room.upgrades !== 'object') room.upgrades = makeEmptyUpgrades();
  if (room.upgrades[upgradeId]) return { ok: false, error: 'ALREADY_INSTALLED', state };

  const catalogList = activeData.catalog.ROOM_UPGRADES || DEFAULT_DATA.catalog.ROOM_UPGRADES;
  const item = catalogList.find((u) => u.id === upgradeId);
  if (!item) return { ok: false, error: 'UNKNOWN_UPGRADE', state };

  const pay = spendCash(next, item.cost);
  if (!pay.ok) return { ok: false, error: pay.error, state };

  room.upgrades[upgradeId] = true;
  pushLog(next, `ติดงานช่าง "${item.name}" ให้ห้องชั้น ${room.floor} ช่อง ${room.slot + 1}`, 'build');
  return { ok: true, state: next, item };
}

/**
 * Buy permanent floor keycard access (3,200): blocks hallway theft 100%, +5% rent, +20% clue discovery on floor.
 */
export function buyFloorKeycard(state, floorNum) {
  const next = cloneState(state);
  const fl = getFloorObj(next, floorNum);
  if (!fl || fl.kind !== 'residential') return { ok: false, error: 'INVALID_FLOOR', state };
  if (fl.hasKeycard) return { ok: false, error: 'ALREADY_INSTALLED', state };

  const catalogList = activeData.catalog.FLOOR_UPGRADES || DEFAULT_DATA.catalog.FLOOR_UPGRADES;
  const item = catalogList.find((u) => u.id === 'floor_keycard') || { id: 'floor_keycard', name: 'คีย์การ์ดประจำชั้น', cost: 3200 };

  const pay = spendCash(next, item.cost);
  if (!pay.ok) return { ok: false, error: pay.error, state };

  fl.hasKeycard = true;
  pushLog(next, `ติดตั้ง ${item.name} ชั้น ${floorNum} แล้ว (กันของหาย 100%, ค่าเช่าชั้นนี้ +5%)`, 'build');
  return { ok: true, state: next, item };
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
    vacateHousehold(next, hh.id, 'evicted', 'ถูกเชิญออกฐานผิดคำให้การตามสัญญา', { triggerDepositDrama: true, hasEvidence: true });
    if (isShady) next.heat = clamp(next.heat - 6, 0, 100);
    next.stats.earlyMoveOuts += 1;
    pushLog(next, `เชิญห้องชั้น ${room.floor} ออกฐานผิดคำพูด (เพจแฉ +0%)`, 'event');
    ensureApplicantsForVacancy(next);
    return { ok: true, state: next, action };
  }

  if (action === 'evict') {
    vacateHousehold(next, hh.id, 'evicted', 'ถูกเชิญออกหลังเจ้าของหอจับโป๊ะ', { triggerDepositDrama: true, hasEvidence: true });
    if (isShady) next.heat = clamp(next.heat - 6, 0, 100);
    next.pageRisk = clamp(next.pageRisk + 1 + stubbornBonus, 0, 100);
    next.stats.earlyMoveOuts += 1;
    pushLog(next, `เชิญผู้เช่าห้องชั้น ${room.floor} ออกทันที${isShady ? ' (เพ่งเล็ง -6%)' : ''}`, 'event');
    ensureApplicantsForVacancy(next);
    return { ok: true, state: next, action };
  }

  if (action === 'report') {
    if (!isShady) return { ok: false, error: 'NOT_SHADY_RESIDENT', state };
    vacateHousehold(next, hh.id, 'arrested', 'ถูกแจ้งสายตรวจมาคุมตัวออกจากหอ', { triggerDepositDrama: true, hasEvidence: true });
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
    moveLockUntil: 0,
    pendingRentDefer: null,
    createdWeek: next.week,
  };
  room.householdId = hhId;
  room.lastClueWeek = 0;
  room.lastInspectedWeek = 0;
  room.complaintStreak = {};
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

export function getRoomRent(state, roomId, chemSummary = null) {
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
  if (room.upgrades?.thick_wall) {
    rent += 150;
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
    const chem = chemSummary || evaluateBuildingChemistry(state);
    const chemBonusPct = safeNum(chem.roomModifiers?.[roomId]?.rentPct, 0);
    const fl = getFloorObj(state, room.floor);
    const keycardPct = fl?.hasKeycard ? 0.05 : 0;
    rent *= (rentMod + chemBonusPct + keycardPct);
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

function vacateHousehold(state, hhId, reason, summaryText, opts = {}) {
  const hh = state.households[hhId];
  if (!hh) return;
  const room = hh.roomId ? state.rooms[hh.roomId] : null;
  const lastFloor = room?.floor || 2;
  const members = [...hh.memberIds].map((pid) => state.persons[pid]).filter((p) => p && p.status === 'active');
  const head = members[0] || null;
  const isStubborn = members.some((p) => (p.traits || []).includes('stubborn'));
  const hasEvidence = Boolean(opts.hasEvidence) || members.some((p) => (Array.isArray(p.interviewNotes) && p.interviewNotes.length > 0 && p.secretTrait && p.hiddenRevealed) || (p.secretTrait && p.hiddenRevealed));

  if (opts.triggerDepositDrama && room && safeNum(room.wearScore, 0) > 0 && !state.pendingEvent && head) {
    const wear = Number(safeNum(room.wearScore, 0).toFixed(1));
    const repairBill = Math.min(2500, Math.max(300, Math.round(wear * 90)));
    const depositHeld = Math.max(500, Math.round(safeNum(head.depositPaid, 1000)));
    state.pendingEvent = {
      type: 'deposit_drama',
      title: `ตรวจห้องคืนมัดจำ (ชั้น ${room.floor} ช่อง ${room.slot + 1})`,
      roomId: room.id,
      floor: room.floor,
      slot: room.slot,
      tenantName: head.name,
      wearScore: wear,
      repairBill,
      depositHeld,
      hasEvidence,
      isStubborn,
      text: `${head.name} ย้ายออกแล้ว สภาพห้องมีรอยโทรมระดับ ${wear} ค่าซ่อมล้างจริง ${repairBill.toLocaleString()} บาท (ถือมัดจำไว้ ${depositHeld.toLocaleString()} บาท)`,
      choices: [
        { label: `คืนมัดจำเต็ม (ควักซ่อมเอง -${repairBill.toLocaleString()} · เพจแฉ -2%)`, cash: -repairBill },
        { label: `หักมัดจำตามจริง (${repairBill.toLocaleString()} บาท)${hasEvidence ? ' · มีหลักฐาน' : (isStubborn ? ' · เสี่ยงเพจแฉ +4%' : '')}`, cash: 0 },
        { label: `หักเผื่อค่าเสื่อม (+400 · เสี่ยงเพจแฉ +${isStubborn ? 14 : 8}%)`, cash: 0 },
      ],
    };
  }

  for (const pid of [...hh.memberIds]) {
    const p = state.persons[pid];
    if (p && p.status === 'active') {
      archivePerson(state, p, reason, lastFloor, summaryText);
    }
  }
  if (room) {
    room.householdId = null;
    room.lastClueWeek = 0;
    room.complaintStreak = {};
    if (!state.pendingEvent || state.pendingEvent.type !== 'deposit_drama' || state.pendingEvent.roomId !== room.id) {
      room.wearScore = 0;
    }
  }
  delete state.households[hhId];
}

export function resolveDepositDrama(state, choiceIndex) {
  const next = cloneState(state);
  const ev = next.pendingEvent;
  if (!ev || ev.type !== 'deposit_drama') return { ok: false, error: 'NO_DEPOSIT_DRAMA', state };

  const bill = Math.max(0, Math.round(safeNum(ev.repairBill, 400)));
  if (choiceIndex === 0) {
    const pay = spendCash(next, bill);
    if (!pay.ok) next.cash = Math.max(0, next.cash - Math.min(next.cash, bill));
    next.pageRisk = clamp(next.pageRisk - 2, 0, 100);
    pushLog(next, `คืนมัดจำเต็มให้ ${ev.tenantName} และออกค่าซ่อมเอง ${bill.toLocaleString()} บาท (เพจแฉ -2%)`, 'event');
  } else if (choiceIndex === 1) {
    if (!ev.hasEvidence && ev.isStubborn) {
      next.pageRisk = clamp(next.pageRisk + 4, 0, 100);
      pushLog(next, `หักมัดจำตามจริง ${ev.tenantName} (${bill.toLocaleString()} บาท) แต่ลูกบ้านหัวแข็งไม่พอใจ (เพจแฉ +4%)`, 'event');
    } else {
      pushLog(next, `หักมัดจำตามจริง ${ev.tenantName} (${bill.toLocaleString()} บาท) เรียบร้อย`, 'event');
    }
  } else if (choiceIndex === 2) {
    next.cash = Math.round(next.cash + 400);
    const riskAdd = ev.isStubborn ? 14 : 8;
    next.pageRisk = clamp(next.pageRisk + riskAdd, 0, 100);
    const msg = `หักเผื่อค่าเสื่อม ${ev.tenantName} (+400 บาท · เพจแฉ +${riskAdd}%)`;
    pushLog(next, msg, 'crisis');
    pushChatNotice(next, 'crisis', `${ev.tenantName} แคปบิลหักมัดจำไปโพสต์โวยในกลุ่มหอ!`);
  } else {
    return { ok: false, error: 'INVALID_CHOICE', state };
  }

  if (ev.roomId && next.rooms?.[ev.roomId]) {
    next.rooms[ev.roomId].wearScore = 0;
  }
  next.pendingEvent = null;
  return { ok: true, state: next };
}

export function evictHousehold(state, roomId) {
  const next = cloneState(state);
  const room = next.rooms[roomId];
  if (!room || !room.householdId) return { ok: false, error: 'ROOM_EMPTY', state };
  const hh = next.households[room.householdId];
  const head = hh ? next.persons[hh.memberIds[0]] : null;
  const stubbornBonus = hh && hh.memberIds.some((pid) => (next.persons[pid]?.traits || []).includes('stubborn')) ? 3 : 0;
  vacateHousehold(next, room.householdId, 'evicted', 'ถูกเจ้าของหอเชิญย้ายออก', { triggerDepositDrama: true });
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
      moveLockUntil: 0,
      pendingRentDefer: null,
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
      // Wire romanceBonus directly from traits.json + couple_spark (+35% cross-room romance)
      const seenBonus = new Set();
      for (const tid of [...(a.traits || []), ...(b.traits || [])]) {
        if (seenBonus.has(tid)) continue;
        const tm = getTraitMeta(tid);
        if (tm?.romanceBonus) {
          chance += safeNum(tm.romanceBonus, 0);
          seenBonus.add(tid);
        }
      }
      const rmCheckA = state.households[a.householdId]?.roomId ? state.rooms[state.households[a.householdId].roomId] : null;
      const rmCheckB = state.households[b.householdId]?.roomId ? state.rooms[state.households[b.householdId].roomId] : null;
      if (rmCheckA && rmCheckB && rmCheckA.floor === rmCheckB.floor
        && ((rmCheckA.slot + (rmCheckA.width || 1) === rmCheckB.slot) || (rmCheckB.slot + (rmCheckB.width || 1) === rmCheckA.slot))
        && (a.traits || []).includes('romantic') && (b.traits || []).includes('romantic')) {
        chance *= 1.35;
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

      // Living Dorm Evolution: noisy new parent has 40% chance to mellow into quiet
      for (const parentP of [head, partner]) {
        if (parentP && (parentP.traits || []).includes('noisy') && hrRng.chance(0.4)) {
          parentP.traits = parentP.traits.map((t) => (t === 'noisy' ? 'quiet' : t));
          if (Array.isArray(parentP.revealedTraits) && parentP.revealedTraits.includes('noisy')) {
            parentP.revealedTraits = parentP.revealedTraits.map((t) => (t === 'noisy' ? 'quiet' : t));
          }
          pushLog(state, `${parentP.name} มีลูกแล้วเปลี่ยนนิสัยจากสายปาร์ตี้เป็นรักสงบ`, 'life');
        }
      }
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

function formatRoomTag(room) {
  return room ? `F${room.floor}-ช่อง ${room.slot + 1}` : 'ข้างห้อง';
}

function formatChatTemplate(tpl, vars = {}) {
  return String(tpl || '').replace(/\{(\w+)\}/g, (_m, k) => (vars[k] !== undefined ? String(vars[k]) : ''));
}

function getRoomActiveMembers(state, room) {
  if (!room?.householdId) return [];
  const hh = state.households?.[room.householdId];
  if (!hh) return [];
  return (hh.memberIds || []).map((pid) => state.persons?.[pid]).filter((p) => p && p.status === 'active');
}

function roomHasTrait(members, traitId) {
  return members.some((m) => Array.isArray(m.traits) && m.traits.includes(traitId));
}

function roomHasChild(members) {
  return members.some((m) => safeNum(m.age, 25) < 18);
}

function roomHasShady(members) {
  return members.some((m) => isShadySecret(m.secretTrait));
}

/**
 * 4-Way Building Chemistry Engine (Left-Right, Up-Down, F1->F2, 4-Way Radius).
 * Covers all 10 chemistries and exact structural upgrade cancellations.
 */
export function evaluateBuildingChemistry(state) {
  const rooms = Object.values(state.rooms || {});
  const occupied = rooms.filter((r) => Boolean(r.householdId) && getRoomActiveMembers(state, r).length > 0);
  const memberCache = new Map();
  for (const r of occupied) memberCache.set(r.id, getRoomActiveMembers(state, r));

  const roomModifiers = {};
  const ensureMod = (rid) => {
    if (!roomModifiers[rid]) {
      roomModifiers[rid] = { moodDelta: 0, rentPct: 0, pageRiskDelta: 0, romanceBoost: 0, clueBoost: 0 };
    }
    return roomModifiers[rid];
  };

  const activeEffects = [];
  const discoveredSet = new Set();
  const complaints = []; // { chemId, reporterRoomId, sourceRoomId, revealTraits: [] }
  const praises = [];    // { chemId, roomId }

  const sealFactor = (room) => (room?.upgrades?.seal_door ? 0.5 : 1);

  const isHorizontalNeighbor = (a, b) => a.floor === b.floor
    && ((a.slot + (a.width || 1) === b.slot) || (b.slot + (b.width || 1) === a.slot));
  const isVerticalPair = (top, bot) => top.floor === bot.floor + 1
    && top.slot < bot.slot + (bot.width || 1)
    && bot.slot < top.slot + (top.width || 1);

  // Pairwise horizontal & vertical checks
  for (let i = 0; i < occupied.length; i += 1) {
    const a = occupied[i];
    const memA = memberCache.get(a.id);
    for (let j = i + 1; j < occupied.length; j += 1) {
      const b = occupied[j];
      const memB = memberCache.get(b.id);

      if (isHorizontalNeighbor(a, b)) {
        const thickBlocked = Boolean(a.upgrades?.thick_wall || b.upgrades?.thick_wall);
        const sealBlocked = Boolean(a.upgrades?.seal_door || b.upgrades?.seal_door);

        // 1. couple_spark (romantic + romantic)
        if (roomHasTrait(memA, 'romantic') && roomHasTrait(memB, 'romantic')) {
          discoveredSet.add('couple_spark');
          activeEffects.push({ id: 'couple_spark', rooms: [a.id, b.id] });
          ensureMod(a.id).moodDelta += 2;
          ensureMod(b.id).moodDelta += 2;
          ensureMod(a.id).romanceBoost += 0.35;
          ensureMod(b.id).romanceBoost += 0.35;
          praises.push({ chemId: 'couple_spark', roomId: a.id });
        }

        // 2. neat_zone (tidy + tidy)
        if (roomHasTrait(memA, 'tidy') && roomHasTrait(memB, 'tidy')) {
          discoveredSet.add('neat_zone');
          activeEffects.push({ id: 'neat_zone', rooms: [a.id, b.id] });
          ensureMod(a.id).moodDelta += 2;
          ensureMod(b.id).moodDelta += 2;
          ensureMod(a.id).rentPct += 0.06;
          ensureMod(b.id).rentPct += 0.06;
          praises.push({ chemId: 'neat_zone', roomId: a.id });
        }

        // 3. wall_noise (noisy/night_owl vs quiet/child) — 100% blocked by thick_wall
        const checkWallNoise = (src, srcMem, vic, vicMem) => {
          if (thickBlocked) return;
          const isNoisySrc = roomHasTrait(srcMem, 'noisy') || roomHasTrait(srcMem, 'night_owl');
          const isSensitiveVic = roomHasTrait(vicMem, 'quiet') || roomHasChild(vicMem);
          if (isNoisySrc && isSensitiveVic) {
            discoveredSet.add('wall_noise');
            activeEffects.push({ id: 'wall_noise', rooms: [vic.id, src.id] });
            ensureMod(vic.id).moodDelta -= 3;
            ensureMod(vic.id).pageRiskDelta += 0.6 * sealFactor(src);
            const rev = [];
            if (roomHasTrait(srcMem, 'noisy')) rev.push('noisy');
            if (roomHasTrait(srcMem, 'night_owl')) rev.push('night_owl');
            complaints.push({ chemId: 'wall_noise', reporterRoomId: vic.id, sourceRoomId: src.id, revealTraits: rev });
          }
        };
        checkWallNoise(a, memA, b, memB);
        checkWallNoise(b, memB, a, memA);

        // 4. thin_wall_spy (shady vs quiet/tidy) — 100% blocked by thick_wall
        const checkThinSpy = (src, srcMem, vic, vicMem) => {
          if (thickBlocked) return;
          if (roomHasShady(srcMem) && (roomHasTrait(vicMem, 'quiet') || roomHasTrait(vicMem, 'tidy'))) {
            discoveredSet.add('thin_wall_spy');
            activeEffects.push({ id: 'thin_wall_spy', rooms: [vic.id, src.id] });
            ensureMod(vic.id).pageRiskDelta += 0.5 * sealFactor(src);
            complaints.push({ chemId: 'thin_wall_spy', reporterRoomId: vic.id, sourceRoomId: src.id, revealTraits: [] });
          }
        };
        checkThinSpy(a, memA, b, memB);
        checkThinSpy(b, memB, a, memA);

        // 5. smell_leak (messy/home_cook vs tidy/quiet) — 100% blocked by seal_door
        const checkSmell = (src, srcMem, vic, vicMem) => {
          if (sealBlocked) return;
          const isSmelly = roomHasTrait(srcMem, 'messy') || roomHasTrait(srcMem, 'home_cook');
          const isSensitive = roomHasTrait(vicMem, 'tidy') || roomHasTrait(vicMem, 'quiet');
          if (isSmelly && isSensitive) {
            discoveredSet.add('smell_leak');
            activeEffects.push({ id: 'smell_leak', rooms: [vic.id, src.id] });
            ensureMod(vic.id).moodDelta -= 2.5;
            ensureMod(vic.id).pageRiskDelta += 0.4;
            const rev = [];
            if (roomHasTrait(srcMem, 'messy')) rev.push('messy');
            if (roomHasTrait(srcMem, 'home_cook')) rev.push('home_cook');
            complaints.push({ chemId: 'smell_leak', reporterRoomId: vic.id, sourceRoomId: src.id, revealTraits: rev });
          }
        };
        checkSmell(a, memA, b, memB);
        checkSmell(b, memB, a, memA);

        // 10. cctv_watch (sec_cctv boosts neighbor clue discovery +25%)
        if (a.furniture?.security === 'sec_cctv') {
          discoveredSet.add('cctv_watch');
          activeEffects.push({ id: 'cctv_watch', rooms: [a.id, b.id] });
          ensureMod(b.id).clueBoost += 0.25;
        }
        if (b.furniture?.security === 'sec_cctv') {
          discoveredSet.add('cctv_watch');
          activeEffects.push({ id: 'cctv_watch', rooms: [b.id, a.id] });
          ensureMod(a.id).clueBoost += 0.25;
        }
      }

      // 6. heavy_footsteps (Up-Down: >=3 people OR child OR noisy above quiet) — 100% blocked by sound_floor on top OR bottom
      const checkFootsteps = (top, topMem, bot, botMem) => {
        if (!isVerticalPair(top, bot)) return;
        if (top.upgrades?.sound_floor || bot.upgrades?.sound_floor) return;
        const heavyTop = topMem.length >= 3 || roomHasChild(topMem) || roomHasTrait(topMem, 'noisy');
        if (heavyTop && roomHasTrait(botMem, 'quiet')) {
          discoveredSet.add('heavy_footsteps');
          activeEffects.push({ id: 'heavy_footsteps', rooms: [bot.id, top.id] });
          ensureMod(bot.id).moodDelta -= 3;
          ensureMod(bot.id).pageRiskDelta += 0.5 * sealFactor(top);
          const rev = roomHasTrait(topMem, 'noisy') ? ['noisy'] : [];
          complaints.push({ chemId: 'heavy_footsteps', reporterRoomId: bot.id, sourceRoomId: top.id, revealTraits: rev });
        }
      };
      checkFootsteps(a, memA, b, memB);
      checkFootsteps(b, memB, a, memA);

      // 9. amulet_aura (4-way: decor_amulet radiates mood +1, pageRisk -0.3 to adjacent occupied rooms)
      const is4Way = isHorizontalNeighbor(a, b) || isVerticalPair(a, b) || isVerticalPair(b, a);
      if (is4Way) {
        if (a.furniture?.decor === 'decor_amulet') {
          discoveredSet.add('amulet_aura');
          activeEffects.push({ id: 'amulet_aura', rooms: [a.id, b.id] });
          ensureMod(b.id).moodDelta += 1;
          ensureMod(b.id).pageRiskDelta -= 0.3;
        }
        if (b.furniture?.decor === 'decor_amulet') {
          discoveredSet.add('amulet_aura');
          activeEffects.push({ id: 'amulet_aura', rooms: [b.id, a.id] });
          ensureMod(a.id).moodDelta += 1;
          ensureMod(a.id).pageRiskDelta -= 0.3;
        }
      }
    }
  }

  // F1 -> F2 vertical chemistries (7. laundry_vibe & 8. parcel_perk)
  const f1 = getFloorObj(state, 1);
  if (f1 && Array.isArray(f1.amenities)) {
    for (const r of occupied) {
      if (r.floor !== 2) continue;
      const mem = memberCache.get(r.id);
      let aboveLaundry = false;
      let aboveParcel = false;
      for (let sIdx = r.slot; sIdx < r.slot + (r.width || 1); sIdx += 1) {
        if (f1.amenities[sIdx] === 'coin_laundry') aboveLaundry = true;
        if (f1.amenities[sIdx] === 'parcel_desk') aboveParcel = true;
      }
      if (aboveLaundry && roomHasTrait(mem, 'quiet') && !r.upgrades?.sound_floor) {
        discoveredSet.add('laundry_vibe');
        activeEffects.push({ id: 'laundry_vibe', rooms: [r.id] });
        ensureMod(r.id).moodDelta -= 2;
        complaints.push({ chemId: 'laundry_vibe', reporterRoomId: r.id, sourceRoomId: null, revealTraits: [] });
      }
      if (aboveParcel) {
        discoveredSet.add('parcel_perk');
        activeEffects.push({ id: 'parcel_perk', rooms: [r.id] });
        ensureMod(r.id).moodDelta += 2;
        ensureMod(r.id).rentPct += 0.03;
        praises.push({ chemId: 'parcel_perk', roomId: r.id });
      }
    }
  }

  return {
    activeEffects,
    roomModifiers,
    discoveredIds: Array.from(discoveredSet),
    complaints,
    praises,
  };
}

/**
 * Evaluate a tenant room move / room-exchange request ("นิติเจอมนุษย์ป้า").
 */
export function evaluateMoveRequest(state, fromRoomId, toRoomId) {
  const fromRoom = state.rooms?.[fromRoomId];
  const toRoom = state.rooms?.[toRoomId];
  if (!fromRoom || !toRoom) return { ok: false, error: 'ROOM_NOT_FOUND' };
  if (fromRoomId === toRoomId) return { ok: false, error: 'SAME_ROOM' };
  if (!fromRoom.householdId) return { ok: false, error: 'ROOM_EMPTY' };

  const fromHh = state.households?.[fromRoom.householdId];
  if (!fromHh) return { ok: false, error: 'ROOM_EMPTY' };
  if (safeNum(fromHh.moveLockUntil, 0) > state.week) {
    return { ok: false, error: 'MOVE_LOCKED', waitWeeks: fromHh.moveLockUntil - state.week };
  }

  const fromCapNeeded = fromHh.memberIds.length;
  const toTier = activeData.catalog.ROOM_TIERS[String(toRoom.level)] || activeData.catalog.ROOM_TIERS['1'];
  if (fromCapNeeded > toTier.maxOccupants) {
    return { ok: false, error: 'TARGET_TOO_SMALL' };
  }

  const toHh = toRoom.householdId ? state.households?.[toRoom.householdId] : null;
  if (toHh) {
    if (safeNum(toHh.moveLockUntil, 0) > state.week) {
      return { ok: false, error: 'TARGET_MOVE_LOCKED', waitWeeks: toHh.moveLockUntil - state.week };
    }
    const fromTier = activeData.catalog.ROOM_TIERS[String(fromRoom.level)] || activeData.catalog.ROOM_TIERS['1'];
    if (toHh.memberIds.length > fromTier.maxOccupants) {
      return { ok: false, error: 'ORIGIN_TOO_SMALL' };
    }
  }

  const members = getRoomActiveMembers(state, fromRoom);
  const head = members[0];
  const chem = evaluateBuildingChemistry(state);
  const hasActiveComplaint = Object.values(fromRoom.complaintStreak || {}).some((v) => v > 0)
    || chem.complaints.some((c) => c.reporterRoomId === fromRoomId);

  if (hasActiveComplaint) {
    return {
      ok: true,
      willing: true,
      reason: 'complaint',
      cost: 0,
      moodDelta: 5,
      tenantName: head?.name || 'ลูกบ้าน',
      dialogue: 'ดีเลยนิติ กำลังปวดหัวกับข้างห้องอยู่พอดี ขอย้ายไปห้องใหม่เลยนะ!',
      isExchange: Boolean(toHh),
    };
  }

  if (toRoom.level > fromRoom.level) {
    return {
      ok: true,
      willing: true,
      reason: 'upgrade',
      cost: 300,
      moodDelta: 6,
      tenantName: head?.name || 'ลูกบ้าน',
      dialogue: 'ห้องใหม่ใหญ่กว่าเดิมเยอะเลย! ช่วยค่าขนของนิดหน่อย 300 บาท เดี๋ยวย้ายให้ทันที',
      isExchange: Boolean(toHh),
    };
  }

  const isStubborn = roomHasTrait(members, 'stubborn');
  const isFrugal = roomHasTrait(members, 'frugal');
  const stayedWeeks = Math.max(0, state.week - safeNum(fromHh.createdWeek, 1));
  const refusalKey = isStubborn
    ? 'stubborn'
    : (isFrugal ? 'frugal' : (stayedWeeks >= 12 ? 'longStay' : 'sameOrSmaller'));
  const refusalBank = activeData.chats?.moveRefusals || {};
  const dialogue = refusalBank[refusalKey] || 'ไม่สะดวกย้ายห้องตอนนี้ ถ้าไม่มีค่าช่วยขนขอยังไม่ย้ายนะ';

  return {
    ok: true,
    willing: false,
    reason: refusalKey,
    isStubborn,
    helpCost: 600,
    forceMoodDelta: -18,
    forcePageRisk: isStubborn ? 9 : 6,
    tenantName: head?.name || 'ลูกบ้าน',
    dialogue,
    isExchange: Boolean(toHh),
  };
}

/**
 * Execute a room move or exchange after evaluation/negotiation:
 * mode = 'willing' | 'pay_help' | 'force'
 */
export function executeRoomMove(state, fromRoomId, toRoomId, mode = 'willing') {
  const evalRes = evaluateMoveRequest(state, fromRoomId, toRoomId);
  if (!evalRes.ok) return { ok: false, error: evalRes.error, state };

  const next = cloneState(state);
  const fromRoom = next.rooms[fromRoomId];
  const toRoom = next.rooms[toRoomId];
  const fromHh = next.households[fromRoom.householdId];
  const toHh = toRoom.householdId ? next.households[toRoom.householdId] : null;
  const members = getRoomActiveMembers(next, fromRoom);
  const head = members[0];

  if (mode === 'willing') {
    if (!evalRes.willing) return { ok: false, error: 'TENANT_REFUSED', state };
    if (evalRes.cost > 0) {
      const pay = spendCash(next, evalRes.cost);
      if (!pay.ok) return { ok: false, error: pay.error, state };
    }
    for (const m of members) m.mood = clamp(m.mood + evalRes.moodDelta, 0, 100);
  } else if (mode === 'pay_help') {
    const pay = spendCash(next, 600);
    if (!pay.ok) return { ok: false, error: pay.error, state };
  } else if (mode === 'force') {
    for (const m of members) m.mood = clamp(m.mood - 18, 0, 100);
    const riskAdd = evalRes.isStubborn ? 9 : 6;
    next.pageRisk = clamp(next.pageRisk + riskAdd, 0, 100);
    const threatText = activeData.chats?.moveRefusals?.forceThreat
      || 'บังคับย้ายกันแบบนี้เลยเหรอนิติ! เดี๋ยวรู้กันในกลุ่มรีวิวหอพักแน่!';
    pushChat(next, {
      kind: 'move_threat',
      senderName: head?.name || 'ลูกบ้าน',
      roomId: toRoomId,
      text: threatText,
    });
  } else {
    return { ok: false, error: 'INVALID_MOVE_MODE', state };
  }

  // Perform the move or 2-way room exchange
  fromRoom.householdId = toHh ? toHh.id : null;
  toRoom.householdId = fromHh.id;
  fromHh.roomId = toRoom.id;
  fromHh.moveLockUntil = next.week + 4;
  if (toHh) {
    toHh.roomId = fromRoom.id;
    toHh.moveLockUntil = next.week + 4;
  }
  fromRoom.complaintStreak = {};
  toRoom.complaintStreak = {};
  fromRoom.lastClueWeek = 0;
  toRoom.lastClueWeek = 0;

  pushLog(
    next,
    toHh
      ? `สลับห้อง ${formatRoomTag(fromRoom)} กับ ${formatRoomTag(toRoom)} เรียบร้อย`
      : `ย้าย ${head?.name || 'ลูกบ้าน'} จาก ${formatRoomTag(fromRoom)} ไป ${formatRoomTag(toRoom)} เรียบร้อย`,
    'tenant'
  );
  return { ok: true, state: next, evalRes };
}

/**
 * Interactive reply to a monthly rent-deferral chat message:
 * action = 'defer' | 'fine' | 'ultimatum'
 */
export function resolveRentDeferChat(state, chatId, action) {
  const next = cloneState(state);
  const list = Array.isArray(next.chats) ? next.chats : [];
  const msg = list.find((m) => m.id === chatId);
  if (!msg || msg.kind !== 'rent_defer' || msg.actionState !== 'pending') {
    return { ok: false, error: 'INVALID_CHAT_ACTION', state };
  }
  const hhId = msg.meta?.householdId;
  const amount = Math.max(0, Math.round(safeNum(msg.meta?.amount, 0)));
  const hh = hhId ? next.households?.[hhId] : null;
  const members = hh ? hh.memberIds.map((pid) => next.persons?.[pid]).filter((p) => p && p.status === 'active') : [];

  if (action === 'defer') {
    msg.actionState = 'deferred';
    msg.read = true;
    for (const m of members) m.mood = clamp(m.mood + 5, 0, 100);
    if (hh) {
      hh.pendingRentDefer = { amount, dueWeek: next.week + 1 };
    }
    pushLog(next, `ยอมให้ ${msg.senderName || 'ลูกบ้าน'} ผัดค่าเช่า 1 สัปดาห์ (อารมณ์ +5)`, 'tenant');
    return { ok: true, state: next, action };
  }

  if (action === 'fine') {
    msg.actionState = 'fined';
    msg.read = true;
    next.cash = Math.round(next.cash + amount + 250);
    next.monthlyFineIncome = Math.round(safeNum(next.monthlyFineIncome, 0) + 250);
    next.stats.totalRentCollected = safeNum(next.stats.totalRentCollected, 0) + amount;
    next.stats.totalFinesCollected = safeNum(next.stats.totalFinesCollected, 0) + 250;
    for (const m of members) m.mood = clamp(m.mood - 8, 0, 100);
    if (hh) hh.rentArrears = Math.max(0, hh.rentArrears - 1);
    pushLog(next, `เก็บค่าเช่าพร้อมค่าปรับล่าช้า +250 จาก ${msg.senderName || 'ลูกบ้าน'}`, 'event');
    return { ok: true, state: next, action };
  }

  if (action === 'ultimatum') {
    msg.actionState = 'ultimatum';
    msg.read = true;
    next.cash = Math.round(next.cash + amount);
    next.stats.totalRentCollected = safeNum(next.stats.totalRentCollected, 0) + amount;
    next.pageRisk = clamp(next.pageRisk + 4, 0, 100);
    if (hh) hh.rentArrears = Math.max(0, hh.rentArrears - 1);
    pushLog(next, `ยื่นคำขาดเก็บค่าเช่าทันทีจาก ${msg.senderName || 'ลูกบ้าน'} (เพจแฉ +4%)`, 'event');
    return { ok: true, state: next, action };
  }

  return { ok: false, error: 'UNKNOWN_RENT_ACTION', state };
}

/**
 * 10 Landlord Milestones (Manual Claim + Retroactive Progress Scan).
 */
export const MILESTONE_DEFS = Object.freeze([
  { id: 'tenants_3', title: 'มีผู้เช่าครบ 3 ห้อง', rewardText: '+1,200 บาท', cash: 1200, target: 3 },
  { id: 'chem_2', title: 'ค้นพบเรื่องในหอครบ 2 แบบ', rewardText: '+1,000 บาท', cash: 1000, target: 2 },
  { id: 'f1_3', title: 'ติดตั้งส่วนกลางชั้น 1 ครบ 3 ช่อง', rewardText: '+1,500 บาท', cash: 1500, target: 3 },
  { id: 'catch_1', title: 'จับโป๊ะความลับ/สายเทาครั้งแรก', rewardText: '+1,200 บาท · เพ่งเล็ง -5%', cash: 1200, heatDelta: -5, target: 1 },
  { id: 'floor_4', title: 'ต่อตึกถึงชั้น F4', rewardText: '+2,000 บาท', cash: 2000, target: 4 },
  { id: 'marry_1', title: 'มีคู่รักแต่งงานในหอ 1 คู่', rewardText: '+1,500 บาท · เพจแฉ -5%', cash: 1500, pageRiskDelta: -5, target: 1 },
  { id: 'upgrade_2', title: 'ติดตั้งงานช่างหรือคีย์การ์ดครบ 2 ชิ้น', rewardText: '+1,800 บาท', cash: 1800, target: 2 },
  { id: 'room_lv2_2', title: 'อัปเกรดห้องเป็น Lv.2+ ครบ 2 ห้อง', rewardText: '+2,500 บาท', cash: 2500, target: 2 },
  { id: 'child_rent_1', title: 'รับลูกหลานในหอเข้าห้องแยก 1 คน', rewardText: '+3,000 บาท', cash: 3000, target: 1 },
  { id: 'year3_clean', title: 'ผ่านปีที่ 3 โดยเพ่งเล็ง < 60% และเพจแฉ < 60%', rewardText: '+5,000 บาท · ตราเจ้าสัวหอพัก', cash: 5000, tycoonBadge: true, target: 1 },
]);

export function getMilestonesStatus(state) {
  const claimedSet = new Set(Array.isArray(state?.milestones?.claimed) ? state.milestones.claimed : []);
  const rooms = Object.values(state?.rooms || {});
  const occupiedCount = rooms.filter((r) => Boolean(r.householdId)).length;
  const chemCount = Array.isArray(state?.discoveredChemistries) ? state.discoveredChemistries.length : 0;
  const f1Count = (getFloorObj(state, 1)?.amenities || []).filter(Boolean).length;
  const reveals = safeNum(state?.stats?.shadyReveals, 0);
  const floorsCount = (state?.floors || []).length;
  const marriages = safeNum(state?.stats?.marriages, 0);
  let upgradeCount = 0;
  for (const r of rooms) {
    if (r.upgrades?.thick_wall) upgradeCount += 1;
    if (r.upgrades?.seal_door) upgradeCount += 1;
    if (r.upgrades?.sound_floor) upgradeCount += 1;
  }
  for (const fl of state?.floors || []) {
    if (fl.hasKeycard) upgradeCount += 1;
  }
  const lv2Rooms = rooms.filter((r) => safeNum(r.level, 1) >= 2).length;
  const localChildren = safeNum(state?.stats?.age20RentedLocal, 0);
  const year3Clean = safeNum(state?.week, 1) >= 13 && safeNum(state?.heat, 0) < 60 && safeNum(state?.pageRisk, 0) < 60 ? 1 : 0;

  const progressMap = {
    tenants_3: occupiedCount,
    chem_2: chemCount,
    f1_3: f1Count,
    catch_1: reveals,
    floor_4: floorsCount,
    marry_1: marriages,
    upgrade_2: upgradeCount,
    room_lv2_2: lv2Rooms,
    child_rent_1: localChildren,
    year3_clean: year3Clean,
  };

  const items = MILESTONE_DEFS.map((def) => {
    const progress = progressMap[def.id] || 0;
    const claimed = claimedSet.has(def.id);
    const completed = claimed || progress >= def.target;
    const claimable = completed && !claimed;
    return { ...def, progress: Math.min(def.target, progress), completed, claimed, claimable };
  });

  return {
    items,
    claimedCount: items.filter((i) => i.claimed).length,
    claimableCount: items.filter((i) => i.claimable).length,
    totalCount: items.length,
    hasTycoonBadge: Boolean(state?.milestones?.hasTycoonBadge),
  };
}

export function claimMilestone(state, milestoneId) {
  const status = getMilestonesStatus(state);
  const target = status.items.find((i) => i.id === milestoneId);
  if (!target) return { ok: false, error: 'UNKNOWN_MILESTONE', state };
  if (target.claimed) return { ok: false, error: 'ALREADY_CLAIMED', state };
  if (!target.claimable) return { ok: false, error: 'NOT_COMPLETED', state };

  const next = cloneState(state);
  if (!next.milestones || typeof next.milestones !== 'object') {
    next.milestones = { claimed: [], hasTycoonBadge: false };
  }
  if (!Array.isArray(next.milestones.claimed)) next.milestones.claimed = [];
  next.milestones.claimed.push(milestoneId);

  if (target.cash) next.cash = Math.round(next.cash + target.cash);
  if (target.heatDelta) next.heat = clamp(next.heat + target.heatDelta, 0, 100);
  if (target.pageRiskDelta) next.pageRisk = clamp(next.pageRisk + target.pageRiskDelta, 0, 100);
  if (target.tycoonBadge) next.milestones.hasTycoonBadge = true;

  pushLog(next, `รับรางวัลภารกิจ "${target.title}" (${target.rewardText})`, 'event');
  return { ok: true, state: next, milestone: target };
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

  // 1.5 Evaluate 4-Way Building Chemistry (and record discoveredChemistries)
  const chem = evaluateBuildingChemistry(next);
  if (!Array.isArray(next.discoveredChemistries)) next.discoveredChemistries = [];
  for (const cid of chem.discoveredIds) {
    if (!next.discoveredChemistries.includes(cid)) next.discoveredChemistries.push(cid);
  }

  // Apply chemistry room modifiers (mood & pageRisk) & track complaintStreak -> Juristic Chat + Escalation + Living Dorm Evolution
  const activeComplaintKeys = new Set();
  let weeklyChemPageRisk = 0;
  for (const [rid, mod] of Object.entries(chem.roomModifiers || {})) {
    const rObj = next.rooms[rid];
    if (!rObj?.householdId) continue;
    const mems = getRoomActiveMembers(next, rObj);
    if (mod.moodDelta) {
      for (const m of mems) m.mood = clamp(m.mood + mod.moodDelta, 0, 100);
    }
    if (mod.pageRiskDelta) {
      weeklyChemPageRisk += mod.pageRiskDelta;
    }
  }
  if (weeklyChemPageRisk !== 0) {
    next.pageRisk = clamp(next.pageRisk + clamp(weeklyChemPageRisk, -1.5, 2.2), 0, 100);
  }

  const chatTemplates = activeData.chats || {};
  const seenChatThisWeek = new Set();
  let escalatedPenaltyApplied = false;
  for (const comp of chem.complaints || []) {
    const repRoom = next.rooms[comp.reporterRoomId];
    const srcRoom = comp.sourceRoomId ? next.rooms[comp.sourceRoomId] : null;
    if (!repRoom) continue;
    const pairKey = `${repRoom.id}:${comp.chemId}`;
    activeComplaintKeys.add(pairKey);
    if (!repRoom.complaintStreak || typeof repRoom.complaintStreak !== 'object') repRoom.complaintStreak = {};
    const prevStreak = safeNum(repRoom.complaintStreak[comp.chemId], 0);
    const nextStreak = prevStreak + 1;
    repRoom.complaintStreak[comp.chemId] = nextStreak;

    // Auto-unlock offending traits in revealedTraits on source room!
    if (srcRoom && Array.isArray(comp.revealTraits) && comp.revealTraits.length > 0) {
      for (const sm of getRoomActiveMembers(next, srcRoom)) {
        const rev = new Set(Array.isArray(sm.revealedTraits) ? sm.revealedTraits : []);
        for (const tId of comp.revealTraits) {
          if ((sm.traits || []).includes(tId)) rev.add(tId);
        }
        sm.revealedTraits = Array.from(rev);
      }
    }
    if (comp.chemId === 'thin_wall_spy' && srcRoom) {
      srcRoom.lastClueWeek = next.week;
    }

    const repHead = getRoomActiveMembers(next, repRoom)[0];
    const tplObj = chatTemplates.complaints?.[comp.chemId] || {};
    const vars = {
      reporterRoom: formatRoomTag(repRoom),
      sourceRoom: formatRoomTag(srcRoom),
      reporterName: repHead?.name || 'ลูกบ้าน',
    };

    if (nextStreak === 1 && !seenChatThisWeek.has(pairKey)) {
      seenChatThisWeek.add(pairKey);
      pushChat(next, {
        kind: 'complaint',
        senderName: repHead?.name || `ห้อง ${formatRoomTag(repRoom)}`,
        roomId: repRoom.id,
        sourceRoomId: srcRoom?.id || null,
        chemId: comp.chemId,
        text: formatChatTemplate(tplObj.normal || `ห้อง ${vars.reporterRoom} แจ้งปัญหากับ ${vars.sourceRoom}`, vars),
        escalated: false,
      });
    } else if (nextStreak >= 4 && nextStreak % 3 === 1 && !seenChatThisWeek.has(pairKey)) {
      seenChatThisWeek.add(pairKey);
      if (!escalatedPenaltyApplied) {
        escalatedPenaltyApplied = true;
        const sealMult = srcRoom?.upgrades?.seal_door ? 0.5 : 1;
        next.pageRisk = clamp(next.pageRisk + 1.5 * sealMult, 0, 100);
      }
      pushChat(next, {
        kind: 'complaint',
        senderName: repHead?.name || `ห้อง ${formatRoomTag(repRoom)}`,
        roomId: repRoom.id,
        sourceRoomId: srcRoom?.id || null,
        chemId: comp.chemId,
        text: formatChatTemplate(tplObj.escalated || `ปล่อยปัญหาห้อง ${vars.reporterRoom} ค้างเกิน 3 สัปดาห์แล้ว!`, vars),
        escalated: true,
      });
      // Living Dorm Evolution: distressed resident may turn stubborn
      if (repHead && !(repHead.traits || []).includes('stubborn') && rand.chance(0.25)) {
        repHead.traits = [...(repHead.traits || []), 'stubborn'];
        if (Array.isArray(repHead.revealedTraits) && !repHead.revealedTraits.includes('stubborn')) {
          repHead.revealedTraits.push('stubborn');
        }
        pushLog(next, `${repHead.name} ทนปัญหาค้างสะสมจนกลายเป็นคนหัวแข็งไม่ยอมคน`, 'life');
      }
    }
  }

  // Decay resolved complaint streaks cleanly
  for (const rObj of Object.values(next.rooms || {})) {
    if (!rObj.complaintStreak) continue;
    for (const cKey of Object.keys(rObj.complaintStreak)) {
      if (!activeComplaintKeys.has(`${rObj.id}:${cKey}`)) {
        delete rObj.complaintStreak[cKey];
      }
    }
  }

  // Hallway Theft Event (when >= 5 built rooms, on floor without floor_keycard and room without sec_cctv)
  const allRoomsList = Object.values(next.rooms || {});
  if (allRoomsList.length >= 5) {
    const vulnerableRooms = allRoomsList.filter((r) => {
      if (!r.householdId) return false;
      if (r.furniture?.security === 'sec_cctv') return false;
      const fl = getFloorObj(next, r.floor);
      return fl && !fl.hasKeycard;
    });
    if (vulnerableRooms.length > 0 && rand.chance(0.04)) {
      const victimRoom = rand.pick(vulnerableRooms);
      const vMems = getRoomActiveMembers(next, victimRoom);
      for (const m of vMems) m.mood = clamp(m.mood - 10, 0, 100);
      next.pageRisk = clamp(next.pageRisk + 6, 0, 100);
      const vHead = vMems[0];
      const tpl = chatTemplates.complaints?.theft?.normal || 'นิติ! ของหน้าห้อง {reporterRoom} หายไปเฉยเลย';
      pushChat(next, {
        kind: 'complaint',
        senderName: vHead?.name || `ห้อง ${formatRoomTag(victimRoom)}`,
        roomId: victimRoom.id,
        sourceRoomId: null,
        chemId: 'theft',
        text: formatChatTemplate(tpl, { reporterRoom: formatRoomTag(victimRoom) }),
      });
      pushLog(next, `เกิดเหตุของหายหน้าห้อง ${formatRoomTag(victimRoom)} (อารมณ์ -10%, เพจแฉ +6%)`, 'crisis');
    }
  }

  // Gossip Whisper Chat: happy gossip resident (mood >= 75) tips off an unrevealed secret room
  const happyGossips = Object.values(next.persons || {}).filter(
    (p) => p && p.status === 'active' && p.mood >= 75 && (p.traits || []).includes('gossip') && p.householdId
  );
  if (happyGossips.length > 0 && rand.chance(0.22)) {
    const secretRooms = allRoomsList.filter((r) => {
      if (!r.householdId) return false;
      return getRoomActiveMembers(next, r).some((p) => p.secretTrait && !p.hiddenRevealed);
    });
    if (secretRooms.length > 0) {
      const tipper = rand.pick(happyGossips);
      const targetRm = rand.pick(secretRooms);
      targetRm.lastClueWeek = next.week;
      const tipTpl = rand.pick(chatTemplates.gossip || ['กระซิบนะนิติ ห้อง {sourceRoom} ดูมีพิรุธตอนดึก ลองแวะเช็กดูสิ']);
      pushChat(next, {
        kind: 'gossip',
        senderName: tipper.name,
        roomId: next.households[tipper.householdId]?.roomId || null,
        sourceRoomId: targetRm.id,
        text: formatChatTemplate(tipTpl, { sourceRoom: formatRoomTag(targetRm) }),
      });
    }
  }

  // Praise Chat for good chemistries (couple_spark, neat_zone, parcel_perk)
  if ((chem.praises || []).length > 0 && rand.chance(0.14)) {
    const pr = rand.pick(chem.praises);
    const pRoom = next.rooms[pr.roomId];
    const pHead = pRoom ? getRoomActiveMembers(next, pRoom)[0] : null;
    const pText = chatTemplates.praises?.[pr.chemId];
    if (pText && pRoom) {
      pushChat(next, {
        kind: 'praise',
        senderName: pHead?.name || `ห้อง ${formatRoomTag(pRoom)}`,
        roomId: pRoom.id,
        chemId: pr.chemId,
        text: pText,
      });
    }
  }

  // Resolve any pending 1-week deferred rent due this week (80% pays full, 20% defaults)
  for (const hh of Object.values(next.households || {})) {
    if (hh.pendingRentDefer && safeNum(hh.pendingRentDefer.dueWeek, 0) <= next.week) {
      const amt = safeNum(hh.pendingRentDefer.amount, 0);
      const rm = hh.roomId ? next.rooms[hh.roomId] : null;
      const head = getRoomActiveMembers(next, rm)[0];
      hh.pendingRentDefer = null;
      if (rand.chance(0.8)) {
        next.cash = Math.round(next.cash + amt);
        next.stats.totalRentCollected = safeNum(next.stats.totalRentCollected, 0) + amt;
        hh.rentArrears = Math.max(0, hh.rentArrears - 1);
        if (rm) roomOutputs[rm.id] = { label: `+${amt}`, kind: 'clean' };
        pushLog(next, `${head?.name || 'ลูกบ้าน'} โอนค่าเช่าที่ขอผัดไว้ครบ ${amt.toLocaleString()} บาทแล้ว`, 'tenant');
      } else {
        hh.rentArrears += 1;
        if (rm) roomOutputs[rm.id] = { label: 'เบี้ยวค่าเช่า', kind: 'warn' };
        pushChat(next, {
          kind: 'info',
          senderName: head?.name || 'ลูกบ้าน',
          roomId: rm?.id || null,
          text: `ขอโทษนะนิติ เงินยังไม่เข้าจริง ๆ รอบนี้ขอค้างไว้ก่อนนะ`,
        });
      }
    }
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
      const flObj = getFloorObj(next, room.floor);
      const cctvNeighborBoost = safeNum(chem.roomModifiers?.[room.id]?.clueBoost, 0);
      const keycardBoost = flObj?.hasKeycard ? 0.2 : 0;
      const clueChance = clamp(0.45 + (gossipFloors.has(room.floor) ? 0.18 : 0) + cctvNeighborBoost + keycardBoost, 0, 0.98);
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

      const rent = getRoomRent(next, room.id, chem);
      if (rand.chance(rel)) {
        rentTotal += rent;
        hh.rentArrears = Math.max(0, hh.rentArrears - 1);
        roomOutputs[room.id] = { label: `+${rent}`, kind: 'clean' };
      } else {
        hh.rentArrears += 1;
        unpaidCount += 1;
        roomOutputs[room.id] = { label: 'ค้างค่าเช่า', kind: 'warn' };
        if ((head.traits || []).includes('pay_later') || avgMood < 48) {
          const deferTpl = rand.pick(chatTemplates.rentDefer || ['นิติ ขอผัดค่าเช่า {amount} บาทไปอาทิตย์หน้าได้ไหม']);
          pushChat(next, {
            kind: 'rent_defer',
            senderName: head.name,
            roomId: room.id,
            text: formatChatTemplate(deferTpl, { amount: rent.toLocaleString() }),
            actionState: 'pending',
            meta: { roomId: room.id, householdId: hh.id, amount: rent },
          });
        }
      }

      const isStubborn = members.some((m) => (m.traits || []).includes('stubborn'));
      const moodQuitThreshold = isStubborn ? 5 : 12;
      if (hh.rentArrears >= 2 || avgMood <= moodQuitThreshold) {
        const crisisReason = hh.rentArrears >= 2 ? 'ค้างค่าเช่าสะสม ย้ายออกก่อนกำหนด' : 'อารมณ์พังต่อเนื่อง ขอย้ายออก';
        vacateHousehold(next, hh.id, 'crisis', crisisReason, { triggerDepositDrama: true });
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
