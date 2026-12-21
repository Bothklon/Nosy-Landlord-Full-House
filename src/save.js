/**
 * Save / Load / Defensive Migration / Transfer Code (NLFH1.)
 * Single Source of Truth: imports FURN_SLOTS, SAVE_VERSION, GAME_VERSION from engine.js
 * localStorage prefix: nlfh_
 */

import {
  FURN_SLOTS,
  SAVE_VERSION,
  GAME_VERSION,
  createInitialState,
  getWeeksPerAgeYear,
  safeNum,
  clamp,
} from './engine.js';
import { fnv1aHex } from './rng.js';

export const STORAGE_PREFIX = 'nlfh_';
export const SAVE_KEY = `${STORAGE_PREFIX}save_v1`;
export const META_KEY = `${STORAGE_PREFIX}meta_v1`;
export const TUTORIAL_KEY = `${STORAGE_PREFIX}tutorial_seen`;
export const TRANSFER_PREFIX = 'NLFH1.';

function utf8ToBase64(str) {
  if (typeof Buffer !== 'undefined') {
    return Buffer.from(str, 'utf8').toString('base64');
  }
  const bytes = new TextEncoder().encode(str);
  let bin = '';
  for (let i = 0; i < bytes.length; i += 1) bin += String.fromCharCode(bytes[i]);
  return btoa(bin);
}

function base64ToUtf8(b64) {
  if (typeof Buffer !== 'undefined') {
    return Buffer.from(b64, 'base64').toString('utf8');
  }
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i += 1) bytes[i] = bin.charCodeAt(i);
  return new TextDecoder().decode(bytes);
}

/**
 * Defensive state normalizer (v0.1.0 -> v0.1.1 safe migration):
 * - Prevents NaN / Infinity across all numeric fields
 * - Enforces FURN_SLOTS from engine.js (Single Source of Truth)
 * - Migrates legacy age20Decided -> age20Resolved and adds hiddenRevealed: false
 */
export function normalizeState(raw) {
  const base = createInitialState(safeNum(raw?.seed, 20261221));
  if (!raw || typeof raw !== 'object') return base;
  const maxAgeWeeks = Math.max(0, getWeeksPerAgeYear() - 1);

  const out = {
    ...base,
    v: SAVE_VERSION,
    gameVersion: typeof raw.gameVersion === 'string' ? raw.gameVersion : GAME_VERSION,
    mode: 'endless',
    seed: safeNum(raw.seed, base.seed) >>> 0,
    rngState: safeNum(raw.rngState, base.rngState) >>> 0,
    hrRngState: safeNum(raw.hrRngState, base.hrRngState) >>> 0,
    seq: Math.max(10, Math.floor(safeNum(raw.seq, base.seq))),
    week: Math.max(1, Math.floor(safeNum(raw.week, 1))),
    cleanCash: Math.max(0, Math.round(safeNum(raw.cleanCash, base.cleanCash))),
    dirtyCash: Math.max(0, Math.round(safeNum(raw.dirtyCash, 0))),
    heat: clamp(safeNum(raw.heat, 0), 0, 100),
    pageRisk: clamp(safeNum(raw.pageRisk, 0), 0, 100),
    ratingPenaltyWeeks: Math.max(0, Math.floor(safeNum(raw.ratingPenaltyWeeks, 0))),
  };

  // Building width (migrate legacy 3-slot saves cleanly to minimum 5 slots, preserving wider expansions)
  const minWidth = Math.max(5, Math.floor(safeNum(base.buildingWidth, 5)));
  let detectedWidth = Math.max(minWidth, Math.floor(safeNum(raw.buildingWidth, 0)));
  if (Array.isArray(raw.floors)) {
    for (const f of raw.floors) {
      detectedWidth = Math.max(detectedWidth, Math.floor(safeNum(f?.slots, 0)));
      if (Array.isArray(f?.amenities)) detectedWidth = Math.max(detectedWidth, f.amenities.length);
    }
  }
  if (raw.rooms && typeof raw.rooms === 'object') {
    for (const r of Object.values(raw.rooms)) {
      if (!r || typeof r !== 'object') continue;
      const rightEdge = Math.floor(safeNum(r.slot, 0)) + Math.max(1, Math.floor(safeNum(r.width, safeNum(r.level, 1))));
      detectedWidth = Math.max(detectedWidth, rightEdge);
    }
  }
  out.buildingWidth = detectedWidth;

  // Floors
  if (Array.isArray(raw.floors) && raw.floors.length >= 1) {
    out.floors = raw.floors.map((f, idx) => {
      const floorNum = Math.max(1, Math.floor(safeNum(f?.floor, idx + 1)));
      const kind = floorNum === 1 ? 'hub' : 'residential';
      const entry = {
        floor: floorNum,
        kind,
        hasStairs: floorNum === 1 ? true : Boolean(f?.hasStairs),
        hasElevator: Boolean(f?.hasElevator),
        wing: Boolean(f?.wing),
        slots: detectedWidth,
      };
      if (kind === 'hub') {
        const am = Array.isArray(f?.amenities) ? f.amenities.slice(0, detectedWidth) : [];
        while (am.length < detectedWidth) am.push(null);
        entry.amenities = am.map((x) => (typeof x === 'string' && x ? x : null));
      }
      return entry;
    });
  }

  // Rooms (enforcing FURN_SLOTS Single Source of Truth)
  out.rooms = {};
  if (raw.rooms && typeof raw.rooms === 'object') {
    for (const [rid, r] of Object.entries(raw.rooms)) {
      if (!r || typeof r !== 'object') continue;
      const furn = {};
      for (const slot of FURN_SLOTS) {
        const val = r.furniture?.[slot];
        furn[slot] = typeof val === 'string' && val ? val : null;
      }
      const level = clamp(Math.floor(safeNum(r.level, 1)), 1, 3);
      out.rooms[rid] = {
        id: typeof r.id === 'string' ? r.id : rid,
        floor: Math.max(2, Math.floor(safeNum(r.floor, 2))),
        slot: Math.max(0, Math.floor(safeNum(r.slot, 0))),
        width: clamp(Math.floor(safeNum(r.width, level)), 1, 3),
        level,
        householdId: typeof r.householdId === 'string' ? r.householdId : null,
        furniture: furn,
        lastClueWeek: Math.max(0, Math.floor(safeNum(r.lastClueWeek, 0))),
        lastInspectedWeek: Math.max(0, Math.floor(safeNum(r.lastInspectedWeek, 0))),
      };
    }
  }

  // Households
  out.households = {};
  if (raw.households && typeof raw.households === 'object') {
    for (const [hid, h] of Object.entries(raw.households)) {
      if (!h || typeof h !== 'object') continue;
      out.households[hid] = {
        id: typeof h.id === 'string' ? h.id : hid,
        roomId: typeof h.roomId === 'string' ? h.roomId : null,
        memberIds: Array.isArray(h.memberIds) ? h.memberIds.filter((x) => typeof x === 'string') : [],
        rentArrears: Math.max(0, Math.floor(safeNum(h.rentArrears, 0))),
        shadyDealActive: Boolean(h.shadyDealActive),
        shadyDecision: typeof h.shadyDecision === 'string' ? h.shadyDecision : null,
        createdWeek: Math.max(1, Math.floor(safeNum(h.createdWeek, 1))),
      };
    }
  }

  // Persons (supports v0.1.0 -> v0.1.1 migration)
  out.persons = {};
  if (raw.persons && typeof raw.persons === 'object') {
    for (const [pid, p] of Object.entries(raw.persons)) {
      if (!p || typeof p !== 'object') continue;
      const resolved20 = typeof p.age20Resolved === 'boolean'
        ? p.age20Resolved
        : Boolean(p.age20Decided);
      out.persons[pid] = {
        id: typeof p.id === 'string' ? p.id : pid,
        name: typeof p.name === 'string' ? p.name : 'ลูกบ้าน',
        age: clamp(Math.floor(safeNum(p.age, 24)), 0, 120),
        ageWeeks: clamp(Math.floor(safeNum(p.ageWeeks, 0)), 0, maxAgeWeeks),
        birthWeek: Math.floor(safeNum(p.birthWeek, 1)),
        jobId: typeof p.jobId === 'string' ? p.jobId : null,
        shift: ['morning', 'evening', 'night'].includes(p.shift) ? p.shift : 'morning',
        look: p.look && typeof p.look === 'object' ? { ...p.look } : null,
        traits: Array.isArray(p.traits) ? p.traits.filter((x) => typeof x === 'string') : [],
        secretTrait: typeof p.secretTrait === 'string' ? p.secretTrait : null,
        hiddenRevealed: Boolean(p.hiddenRevealed),
        mood: clamp(safeNum(p.mood, 70), 0, 100),
        relationToHead: typeof p.relationToHead === 'string' ? p.relationToHead : 'head',
        householdId: typeof p.householdId === 'string' ? p.householdId : null,
        partnerId: typeof p.partnerId === 'string' ? p.partnerId : null,
        parentIds: Array.isArray(p.parentIds) ? p.parentIds.filter((x) => typeof x === 'string') : [],
        age20Resolved: resolved20,
        status: ['active', 'waiting_room', 'alumni', 'passed'].includes(p.status) ? p.status : 'active',
      };
    }
  }

  out.alumni = Array.isArray(raw.alumni) ? raw.alumni.map((a) => ({
    personId: String(a?.personId || ''),
    name: String(a?.name || 'อดีตลูกบ้าน'),
    ageAtExit: clamp(Math.floor(safeNum(a?.ageAtExit, 20)), 0, 120),
    reason: String(a?.reason || 'move_out'),
    week: Math.max(1, Math.floor(safeNum(a?.week, 1))),
    lastFloor: Math.max(1, Math.floor(safeNum(a?.lastFloor, 2))),
    summary: String(a?.summary || ''),
  })) : [];

  out.applicants = Array.isArray(raw.applicants) ? raw.applicants
    .filter((a) => a && typeof a === 'object')
    .map((a) => {
      const baseApp = {
        id: typeof a.id === 'string' && a.id ? a.id : `app_${out.seq += 1}`,
        name: typeof a.name === 'string' ? a.name : 'ผู้สมัครเช่า',
        age: clamp(Math.floor(safeNum(a.age, 24)), 18, 120),
        jobId: typeof a.jobId === 'string' ? a.jobId : null,
        shift: ['morning', 'evening', 'night'].includes(a.shift) ? a.shift : 'morning',
        look: a.look && typeof a.look === 'object' ? { ...a.look } : null,
        traits: Array.isArray(a.traits) ? a.traits.filter((x) => typeof x === 'string') : [],
        secretTrait: typeof a.secretTrait === 'string' ? a.secretTrait : null,
        publicHint: typeof a.publicHint === 'string' ? a.publicHint : '',
        depositOffer: Math.max(0, Math.round(safeNum(a.depositOffer, 0))),
        expiresWeek: Math.max(1, Math.floor(safeNum(a.expiresWeek, out.week + 4))),
      };
      if (a.isLocalChild) {
        baseApp.isLocalChild = true;
        baseApp.existingPersonId = typeof a.existingPersonId === 'string' ? a.existingPersonId : null;
        baseApp.originHouseholdId = typeof a.originHouseholdId === 'string' ? a.originHouseholdId : null;
        baseApp.originFloor = Math.max(2, Math.floor(safeNum(a.originFloor, 2)));
        baseApp.parentIds = Array.isArray(a.parentIds) ? a.parentIds.filter((x) => typeof x === 'string') : [];
      }
      return baseApp;
    }) : [];
  out.activeArc = raw.activeArc && typeof raw.activeArc === 'object' ? { ...raw.activeArc } : null;
  out.completedArcs = Array.isArray(raw.completedArcs) ? raw.completedArcs.filter((x) => typeof x === 'string') : [];
  out.recentBubbles = Array.isArray(raw.recentBubbles) ? raw.recentBubbles.filter((x) => typeof x === 'string') : [];
  out.pendingEvent = raw.pendingEvent && typeof raw.pendingEvent === 'object' ? structuredClone(raw.pendingEvent) : null;
  out.lastMonthlyReport = raw.lastMonthlyReport && typeof raw.lastMonthlyReport === 'object' ? { ...raw.lastMonthlyReport } : null;
  out.logs = Array.isArray(raw.logs) ? raw.logs.slice(0, 40) : [];

  out.stats = { ...base.stats };
  if (raw.stats && typeof raw.stats === 'object') {
    for (const k of Object.keys(base.stats)) {
      out.stats[k] = Math.max(0, safeNum(raw.stats[k], 0));
    }
  }

  return out;
}

export function exportSaveCode(state) {
  const clean = normalizeState(state);
  const json = JSON.stringify(clean);
  const hash = fnv1aHex(json);
  const b64 = utf8ToBase64(json);
  return `${TRANSFER_PREFIX}${hash}.${b64}`;
}

export function importSaveCode(codeStr) {
  const trimmed = String(codeStr || '').trim();
  if (!trimmed.startsWith(TRANSFER_PREFIX)) {
    return { ok: false, error: `รหัสย้ายเครื่องต้องขึ้นต้นด้วย ${TRANSFER_PREFIX}` };
  }
  const rest = trimmed.slice(TRANSFER_PREFIX.length);
  const dot = rest.indexOf('.');
  if (dot <= 0) return { ok: false, error: 'รูปแบบรหัสย้ายเครื่องไม่ถูกต้อง' };
  const hash = rest.slice(0, dot);
  const b64 = rest.slice(dot + 1);
  try {
    const json = base64ToUtf8(b64);
    if (fnv1aHex(json) !== hash) {
      return { ok: false, error: 'รหัสย้ายเครื่องไม่ครบหรือถูกแก้ไข' };
    }
    const parsed = JSON.parse(json);
    return { ok: true, state: normalizeState(parsed) };
  } catch {
    return { ok: false, error: 'ไม่สามารถถอดรหัสเซฟได้' };
  }
}

function getStorage(customStorage) {
  if (customStorage) return customStorage;
  try {
    return typeof localStorage !== 'undefined' ? localStorage : null;
  } catch {
    return null;
  }
}

export function saveLocal(state, customStorage = null) {
  const store = getStorage(customStorage);
  if (!store) return false;
  try {
    store.setItem(SAVE_KEY, JSON.stringify(normalizeState(state)));
    return true;
  } catch {
    return false;
  }
}

export function loadLocal(customStorage = null) {
  const store = getStorage(customStorage);
  if (!store) return null;
  try {
    const raw = store.getItem(SAVE_KEY);
    if (!raw) return null;
    return normalizeState(JSON.parse(raw));
  } catch {
    return null;
  }
}

export function clearLocal(customStorage = null) {
  const store = getStorage(customStorage);
  if (!store) return;
  try {
    store.removeItem(SAVE_KEY);
  } catch {
    // ignore
  }
}

export function loadMeta(customStorage = null) {
  const store = getStorage(customStorage);
  const fallback = { lastSeenVersion: '', bestWeek: 0, bestCleanCash: 0 };
  if (!store) return fallback;
  try {
    const raw = store.getItem(META_KEY);
    return raw ? { ...fallback, ...JSON.parse(raw) } : fallback;
  } catch {
    return fallback;
  }
}

export function saveMeta(meta, customStorage = null) {
  const store = getStorage(customStorage);
  if (!store) return false;
  try {
    store.setItem(META_KEY, JSON.stringify(meta));
    return true;
  } catch {
    return false;
  }
}
