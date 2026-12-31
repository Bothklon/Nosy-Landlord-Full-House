/**
 * Save / Load / Defensive Migration / Transfer Code (NLFH1., packed for the cloud: NLFH2.)
 * Single Source of Truth: imports FURN_SLOTS, SAVE_VERSION, GAME_VERSION from engine.js
 * Backward-compatible migration from v0.1.x / v0.2.1 (cleanCash + dirtyCash -> cash, removes floor.wing)
 * localStorage prefix: nlfh_
 */

import { normalizeSoi9State, isSoi9Untouched } from './soi9.js';
import { normalizeSecretsState, isSecretsUntouched } from './secrets.js';
import {
  FURN_SLOTS,
  getBasementDepth,
  getBasementItemDepth,
  SAVE_VERSION,
  GAME_VERSION,
  COMMUNAL_MAX_SLOTS,
  WEEKS_PER_YEAR,
  ENDING_TARGET_WEEK,
  DECADE_MILESTONE_YEARS,
  createInitialState,
  getWeeksPerAgeYear,
  inferGenderFromName,
  chatStableHash,
  sanitizeDormName,
  normalizeGiftCode,
  isSystemChatNotice,
  resolveChatChannel,
  pruneChatList,
  VALID_VEHICLE_TYPES,
  VALID_CURB_POLICIES,
  DEFAULT_PARKING_FEE,
  deriveVehicleType,
  pruneParkingAssignments,
  safeNum,
  clamp,
} from './engine.js';
import { sanitizeLookForGender } from './genetics.js';
import { fnv1aHex } from './rng.js';
import { packText, unpackText } from './core/text-pack.js';

export const STORAGE_PREFIX = 'nlfh_';
export const SAVE_KEY = `${STORAGE_PREFIX}save_v1`;
export const SAVE_BAK_KEY = `${STORAGE_PREFIX}save_bak_v1`;
export const META_KEY = `${STORAGE_PREFIX}meta_v1`;
export const TUTORIAL_KEY = `${STORAGE_PREFIX}tutorial_seen`;
export const TRANSFER_PREFIX = 'NLFH1.';
/** Same content, packed small enough to leave with a closing page. Only used for the cloud. */
export const PACKED_PREFIX = 'NLFH2.';
/** Untouched copy of a save made by a newer game, kept while an older game plays on. */
export const SAVE_NEWER_KEY = `${STORAGE_PREFIX}save_newer_v1`;
export const MAX_ACTIVE_RELATIVES = 120;
export const MAX_ACTIVE_RELATIVE_HOPS = 6;
export const MAX_EXTINCT_TREES = 10;
export const MAX_EXTINCT_PERSONS = 40;
export const SAVE_STORAGE_WARNING_MSG = 'บันทึกเซฟลงเครื่องไม่สำเร็จ (พื้นที่จัดเก็บเต็มหรือถูกปิดไว้) แนะนำให้คัดลอกรหัสย้ายเครื่องเก็บสำรองไว้ก่อน';
export const SAVE_BACKUP_RESTORED_MSG = 'กู้เซฟล่าสุดจากข้อมูลสำรองในเครื่องเรียบร้อย';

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
 * Defensive state normalizer (v0.1.0..v0.2.1 -> v0.2.2 safe migration):
 * - Combines legacy cleanCash + dirtyCash -> cash when cash is missing
 * - Strips legacy floor.wing cleanly
 * - Prevents NaN / Infinity across all numeric fields
 * - Enforces FURN_SLOTS from engine.js (Single Source of Truth)
 */
function sanitizeWeekMap(raw) {
  const out = {};
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
  for (const [key, week] of Object.entries(raw)) {
    const w = Math.floor(safeNum(week, 0));
    if (/^[a-z0-9_]{1,40}$/.test(key) && w > 0) out[key] = w;
  }
  return out;
}

export function normalizeState(raw) {
  const base = createInitialState(safeNum(raw?.seed, 20261221));
  if (!raw || typeof raw !== 'object') return base;
  const maxAgeWeeks = Math.max(0, getWeeksPerAgeYear() - 1);

  // Unified cash migration (v0.2.1 cleanCash + dirtyCash -> v0.2.2 cash)
  let migratedCash = base.cash;
  if (raw.cash !== undefined && Number.isFinite(Number(raw.cash))) {
    migratedCash = Math.max(0, Math.round(Number(raw.cash)));
  } else if (raw.cleanCash !== undefined || raw.dirtyCash !== undefined) {
    const cleanPart = Math.max(0, safeNum(raw.cleanCash, 0));
    const dirtyPart = Math.max(0, safeNum(raw.dirtyCash, 0));
    migratedCash = Math.round(cleanPart + dirtyPart);
  }

  let migratedBribePool = 0;
  if (raw.bribePool !== undefined && Number.isFinite(Number(raw.bribePool))) {
    migratedBribePool = Math.max(0, Math.round(Number(raw.bribePool)));
  } else if (raw.dirtyCash !== undefined && Number.isFinite(Number(raw.dirtyCash))) {
    migratedBribePool = Math.max(0, Math.round(Number(raw.dirtyCash)));
  }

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
    cash: migratedCash,
    bribePool: migratedBribePool,
    monthlyBribeIncome: Math.max(0, Math.round(safeNum(raw.monthlyBribeIncome, 0))),
    monthlyF1Income: Math.max(0, Math.round(safeNum(raw.monthlyF1Income, 0))),
    monthlyFineIncome: Math.max(0, Math.round(safeNum(raw.monthlyFineIncome, 0))),
    heat: clamp(safeNum(raw.heat, 0), 0, 100),
    pageRisk: clamp(safeNum(raw.pageRisk, 0), 0, 100),
    ratingPenaltyWeeks: Math.max(0, Math.floor(safeNum(raw.ratingPenaltyWeeks, 0))),
    zoneDramaCooldown: Math.max(0, Math.floor(safeNum(raw.zoneDramaCooldown, 0))),
    legacyEventCooldown: Math.max(0, Math.floor(safeNum(raw.legacyEventCooldown, 0))),
    majorEvent: raw.majorEvent && typeof raw.majorEvent === 'object' && typeof raw.majorEvent.id === 'string'
      ? {
        id: String(raw.majorEvent.id),
        title: String(raw.majorEvent.title || 'เหตุการณ์ใหญ่'),
        desc: String(raw.majorEvent.desc || ''),
        stage: Math.max(1, Math.floor(safeNum(raw.majorEvent.stage, 1))),
        maxStages: Math.max(1, Math.floor(safeNum(raw.majorEvent.maxStages, 2))),
        startedWeek: Math.max(1, Math.floor(safeNum(raw.majorEvent.startedWeek, safeNum(raw.week, 1)))),
        pendingChoice: Boolean(raw.majorEvent.pendingChoice),
        chosen: typeof raw.majorEvent.chosen === 'string' ? raw.majorEvent.chosen : null,
        summary: String(raw.majorEvent.summary || ''),
        luckyNumber: typeof raw.majorEvent.luckyNumber === 'string' ? raw.majorEvent.luckyNumber.slice(0, 6) : null,
        luckySourceLabel: typeof raw.majorEvent.luckySourceLabel === 'string' ? raw.majorEvent.luckySourceLabel.slice(0, 80) : null,
        drawNumber: typeof raw.majorEvent.drawNumber === 'string' ? raw.majorEvent.drawNumber.slice(0, 6) : null,
        outcome: typeof raw.majorEvent.outcome === 'string' ? raw.majorEvent.outcome.slice(0, 32) : null,
        winnerRoomId: typeof raw.majorEvent.winnerRoomId === 'string' ? raw.majorEvent.winnerRoomId.slice(0, 32) : null,
        bookieBonus: Math.max(0, Math.round(safeNum(raw.majorEvent.bookieBonus, 0))),
        committedRoll: Number.isInteger(raw.majorEvent.committedRoll) && raw.majorEvent.committedRoll >= 0 && raw.majorEvent.committedRoll < 100
          ? raw.majorEvent.committedRoll
          : null,
        hostRoomId: typeof raw.majorEvent.hostRoomId === 'string' ? raw.majorEvent.hostRoomId.slice(0, 32) : null,
        shareInstallment: Math.max(0, Math.round(safeNum(raw.majorEvent.shareInstallment, 0))),
        sharePaid: Math.max(0, Math.round(safeNum(raw.majorEvent.sharePaid, 0))),
        sharePayout: Math.max(0, Math.round(safeNum(raw.majorEvent.sharePayout, 0))),
        shareForfeited: Boolean(raw.majorEvent.shareForfeited),
        sharePeekCaught: Boolean(raw.majorEvent.sharePeekCaught),
        marketIncome: Math.max(0, Math.round(safeNum(raw.majorEvent.marketIncome, 0))),
        playerBet: raw.majorEvent.playerBet && typeof raw.majorEvent.playerBet === 'object' && typeof raw.majorEvent.playerBet.tierId === 'string'
          ? {
            tierId: String(raw.majorEvent.playerBet.tierId).slice(0, 24),
            mode: raw.majorEvent.playerBet.mode === 'underground' ? 'underground' : 'official',
            number: typeof raw.majorEvent.playerBet.number === 'string' ? raw.majorEvent.playerBet.number.slice(0, 6) : '00',
            cost: Math.max(0, Math.round(safeNum(raw.majorEvent.playerBet.cost, 0))),
            payout: Math.max(0, Math.round(safeNum(raw.majorEvent.playerBet.payout, 0))),
            result: ['pending', 'won', 'lost', 'scammed'].includes(raw.majorEvent.playerBet.result)
              ? raw.majorEvent.playerBet.result
              : 'pending',
            wonAmount: Math.max(0, Math.round(safeNum(raw.majorEvent.playerBet.wonAmount, 0))),
          }
          : null,
      }
      : null,
    majorEventCooldown: Math.max(0, Math.floor(safeNum(raw.majorEventCooldown, 0))),
    pokdengWeek: Math.max(0, Math.floor(safeNum(raw.pokdengWeek, 0))),
    pokdengHandsThisWeek: clamp(Math.floor(safeNum(raw.pokdengHandsThisWeek, 0)), 0, 3),
    pokdengSeq: Math.max(0, Math.floor(safeNum(raw.pokdengSeq, 0))),
    mamaCupWeek: Math.max(0, Math.floor(safeNum(raw.mamaCupWeek, 0))),
    mamaCupRoundsThisWeek: clamp(Math.floor(safeNum(raw.mamaCupRoundsThisWeek, 0)), 0, 2),
    mamaCupSeq: Math.max(0, Math.floor(safeNum(raw.mamaCupSeq, 0))),
    viralWeeks: Math.max(0, Math.floor(safeNum(raw.viralWeeks, 0))),
    rentDiscountWeeks: Math.max(0, Math.floor(safeNum(raw.rentDiscountWeeks, 0))),
    staff: {
      guard: Boolean(raw.staff?.guard),
      maid: Boolean(raw.staff?.maid),
      tech: Boolean(raw.staff?.tech),
    },
    mapRating: Math.round(clamp(safeNum(raw.mapRating, 4.2), raw.buildingTheme === 'tycoon_mansion' ? 4.0 : 1.0, 5.0) * 100) / 100,
    moleRoomId: typeof raw.moleRoomId === 'string' && raw.moleRoomId ? raw.moleRoomId : null,
    eavesdropCount: Math.max(0, Math.floor(safeNum(raw.eavesdropCount, 0))),
    lastEavesdropWeek: Math.max(0, Math.floor(safeNum(raw.lastEavesdropWeek, 0))),
    eavesdropWeekCount: clamp(Math.floor(safeNum(raw.eavesdropWeekCount, 0)), 0, 2),
    lastMoleEavesdropWeek: Math.max(0, Math.floor(safeNum(raw.lastMoleEavesdropWeek, 0))),
    lastMajorEventId: typeof raw.lastMajorEventId === 'string' && raw.lastMajorEventId ? raw.lastMajorEventId : null,
    decadeMilestonesSeen: Array.isArray(raw.decadeMilestonesSeen)
      ? Array.from(new Set(
        raw.decadeMilestonesSeen
          .map((y) => Math.floor(safeNum(y, 0)))
          .filter((y) => DECADE_MILESTONE_YEARS.includes(y))
      )).sort((a, b) => a - b)
      : [],
    decadeReports: Array.isArray(raw.decadeReports)
      ? raw.decadeReports
        .filter((r) => r && typeof r === 'object')
        .slice(-10)
        .map((r) => ({
          year: Math.max(1, Math.floor(safeNum(r.year, 10))),
          week: Math.max(1, Math.floor(safeNum(r.week, 40))),
          cash: Math.round(safeNum(r.cash, migratedCash)),
          mapRating: Math.round(clamp(safeNum(r.mapRating, 4.2), 1.0, 5.0) * 100) / 100,
          collectionCount: Math.max(0, Math.floor(safeNum(r.collectionCount, 0))),
          activeTenants: Math.max(0, Math.floor(safeNum(r.activeTenants, 0))),
          familyTrees: Math.max(0, Math.floor(safeNum(r.familyTrees, 0))),
          maxGen: Math.max(0, Math.floor(safeNum(r.maxGen, 0))),
        }))
      : [],
    endingReached: raw.endingReached && typeof raw.endingReached === 'object' && typeof raw.endingReached.id === 'string'
      ? {
        id: String(raw.endingReached.id),
        title: String(raw.endingReached.title || 'หอในฝันแห่งซอย 9'),
        badge: String(raw.endingReached.badge || 'ฉบับพิเศษหอซอย 9'),
        headline: String(raw.endingReached.headline || ''),
        summary: String(raw.endingReached.summary || ''),
        canContinueEndless: raw.endingReached.id === 'shutdown_bad' ? false : Boolean(raw.endingReached.canContinueEndless !== false),
        week: Math.max(1, Math.floor(safeNum(raw.endingReached.week, safeNum(raw.week, 1)))),
        stats: raw.endingReached.stats && typeof raw.endingReached.stats === 'object'
          ? {
            cash: Math.round(safeNum(raw.endingReached.stats.cash, migratedCash)),
            netWorth: Math.round(safeNum(raw.endingReached.stats.netWorth, safeNum(raw.endingReached.stats.cash, migratedCash))),
            mapRating: Math.round(clamp(safeNum(raw.endingReached.stats.mapRating, safeNum(raw.mapRating, 4.2)), 1.0, 5.0) * 100) / 100,
            collectionUnlocked: Math.max(0, Math.floor(safeNum(raw.endingReached.stats.collectionUnlocked, 0))),
            collectionTotal: Math.max(1, Math.floor(safeNum(raw.endingReached.stats.collectionTotal, 54))),
            collectionPct: clamp(safeNum(raw.endingReached.stats.collectionPct, 0), 0, 100),
            unlockedThemes: Math.max(1, Math.floor(safeNum(raw.endingReached.stats.unlockedThemes, 1))),
            staffCount: clamp(Math.floor(safeNum(raw.endingReached.stats.staffCount, 0)), 0, 3),
            activeTenants: Math.max(0, Math.floor(safeNum(raw.endingReached.stats.activeTenants, 0))),
            familyTrees: Math.max(0, Math.floor(safeNum(raw.endingReached.stats.familyTrees, 0))),
            maxGen: Math.max(0, Math.floor(safeNum(raw.endingReached.stats.maxGen, 0))),
            year: Math.max(1, Math.floor(safeNum(raw.endingReached.stats.year, Math.max(1, Math.floor((Math.max(1, Math.floor(safeNum(raw.endingReached.week, safeNum(raw.week, 1)))) - 1) / WEEKS_PER_YEAR) + 1)))),
            avgMood: clamp(Math.round(safeNum(raw.endingReached.stats.avgMood, 70)), 0, 100),
            heat: clamp(Math.round(safeNum(raw.endingReached.stats.heat, safeNum(raw.heat, 0))), 0, 100),
            pageRisk: clamp(Math.round(safeNum(raw.endingReached.stats.pageRisk, safeNum(raw.pageRisk, 0))), 0, 100),
          }
          : {
            cash: migratedCash,
            netWorth: migratedCash,
            mapRating: Math.round(clamp(safeNum(raw.mapRating, 4.2), 1.0, 5.0) * 100) / 100,
            collectionUnlocked: 0,
            collectionTotal: 54,
            collectionPct: 0,
            unlockedThemes: 1,
            staffCount: 0,
            activeTenants: 0,
            familyTrees: 0,
            maxGen: 0,
            year: Math.max(1, Math.floor((Math.max(1, Math.floor(safeNum(raw.week, 1))) - 1) / WEEKS_PER_YEAR) + 1),
            avgMood: 70,
            heat: clamp(Math.round(safeNum(raw.heat, 0)), 0, 100),
            pageRisk: clamp(Math.round(safeNum(raw.pageRisk, 0)), 0, 100),
          },
      }
      : null,
    endlessMode: Boolean(raw.endlessMode),
    mutator: ['permanent_flood', 'haunted_dorm', 'press_x2'].includes(raw.mutator) ? raw.mutator : null,
    collection: {
      tenants: raw.collection?.tenants && typeof raw.collection.tenants === 'object'
        ? Object.fromEntries(
          Object.entries(raw.collection.tenants)
            .filter(([k, v]) => typeof k === 'string' && v && typeof v === 'object')
            .map(([k, v]) => [k, { unlockedWeek: Math.max(1, Math.floor(safeNum(v.unlockedWeek, 1))) }])
        )
        : {},
      events: raw.collection?.events && typeof raw.collection.events === 'object'
        ? Object.fromEntries(
          Object.entries(raw.collection.events)
            .filter(([k, v]) => typeof k === 'string' && v && typeof v === 'object')
            .map(([k, v]) => [k, { unlockedWeek: Math.max(1, Math.floor(safeNum(v.unlockedWeek, 1))) }])
        )
        : {},
      titles: raw.collection?.titles && typeof raw.collection.titles === 'object'
        ? Object.fromEntries(
          Object.entries(raw.collection.titles)
            .filter(([k, v]) => typeof k === 'string' && v && typeof v === 'object')
            .map(([k, v]) => [k, { unlockedWeek: Math.max(1, Math.floor(safeNum(v.unlockedWeek, 1))) }])
        )
        : {},
      relics: raw.collection?.relics && typeof raw.collection.relics === 'object'
        ? Object.fromEntries(
          Object.entries(raw.collection.relics)
            .filter(([k, v]) => typeof k === 'string' && v && typeof v === 'object')
            .map(([k, v]) => [k, { unlockedWeek: Math.max(1, Math.floor(safeNum(v.unlockedWeek, 1))) }])
        )
        : {},
    },
    equippedRelics: Array.isArray(raw.equippedRelics)
      ? Array.from(new Set(raw.equippedRelics.filter((x) => typeof x === 'string' && x))).slice(0, 3)
      : [],
    equippedTitleId: typeof raw.equippedTitleId === 'string' && raw.equippedTitleId ? raw.equippedTitleId : null,
    buildingTheme: ['classic', 'minimal', 'retro90', 'loft', 'mu_gold', 'cyber_soi9', 'tycoon_mansion'].includes(raw.buildingTheme)
      ? raw.buildingTheme
      : 'classic',
    unlockedThemes: Array.isArray(raw.unlockedThemes)
      ? Array.from(new Set(['classic', ...raw.unlockedThemes.filter((x) => ['classic', 'minimal', 'retro90', 'loft', 'mu_gold', 'cyber_soi9', 'tycoon_mansion'].includes(x))]))
      : ['classic'],
    prestigeProps: {
      gateArch: Boolean(raw.prestigeProps?.gateArch),
      luckyCat: Boolean(raw.prestigeProps?.luckyCat),
      customSign: Boolean(raw.prestigeProps?.customSign),
    },
    customDormName: sanitizeDormName(raw.customDormName),
    dormRules: {
      allowPets: Boolean(raw.dormRules?.allowPets),
      quietHours: Boolean(raw.dormRules?.quietHours),
      strictScreen: Boolean(raw.dormRules?.strictScreen),
    },
    marketTrend: {
      id: ['new_dorm_rival', 'transit_boom', 'crackdown_week'].includes(raw.marketTrend?.id)
        ? raw.marketTrend.id
        : 'transit_boom',
      untilWeek: Math.max(1, Math.floor(safeNum(raw.marketTrend?.untilWeek, Math.max(8, safeNum(raw.week, 1) + 7)))),
    },
    activeQuests: Array.isArray(raw.activeQuests)
      ? raw.activeQuests.filter((q) => q && typeof q === 'object').slice(0, 6).map((q) => ({
        id: String(q.id || `qst_${base.seq}`),
        chatId: String(q.chatId || ''),
        questType: String(q.questType || 'quest_noodle'),
        roomId: typeof q.roomId === 'string' ? q.roomId : null,
        floor: Math.max(1, Math.floor(safeNum(q.floor, 2))),
        personId: typeof q.personId === 'string' ? q.personId : null,
        senderName: String(q.senderName || 'ลูกบ้าน'),
        deadlineWeek: Math.max(1, Math.floor(safeNum(q.deadlineWeek, safeNum(raw.week, 1) + 4))),
        status: ['accepted', 'completed', 'expired'].includes(q.status) ? q.status : 'accepted',
      }))
      : [],
    bigEventLastWeek: {
      merit: Math.max(0, Math.floor(safeNum(raw.bigEventLastWeek?.merit, 0))),
      mookata: Math.max(0, Math.floor(safeNum(raw.bigEventLastWeek?.mookata, 0))),
      repaint: Math.max(0, Math.floor(safeNum(raw.bigEventLastWeek?.repaint, 0))),
    },
    annualAwards: Array.isArray(raw.annualAwards)
      ? raw.annualAwards.filter((a) => a && typeof a === 'object').slice(0, 60).map((a) => ({
        year: Math.max(1, Math.floor(safeNum(a.year, 1))),
        id: String(a.id || 'people_choice'),
        icon: String(a.icon || 'trophy'),
        title: String(a.title || 'หอขวัญใจชาวซอย'),
        summary: String(a.summary || ''),
        bonus: Math.max(0, Math.round(safeNum(a.bonus, 2000))),
      }))
      : [],
    alleyPetWeek: Math.max(0, Math.floor(safeNum(raw.alleyPetWeek, 0))),
    alleyPetCount: clamp(Math.floor(safeNum(raw.alleyPetCount, 0)), 0, 10),
    recentBuildingEvents: Array.isArray(raw.recentBuildingEvents)
      ? raw.recentBuildingEvents.filter((s) => typeof s === 'string' && s).slice(0, 8)
      : [],
    recentZoneDramas: Array.isArray(raw.recentZoneDramas)
      ? raw.recentZoneDramas.filter((s) => typeof s === 'string' && s).slice(0, 8)
      : [],
  };

  // Building width (migrate legacy 3-slot saves cleanly to minimum 5 slots)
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

  // Floors (strips legacy floor.wing cleanly)
  if (Array.isArray(raw.floors) && raw.floors.length >= 1) {
    out.floors = raw.floors.map((f, idx) => {
      const floorNum = Math.max(1, Math.floor(safeNum(f?.floor, idx + 1)));
      const kind = floorNum === 1 ? 'hub' : 'residential';
      const entry = {
        floor: floorNum,
        kind,
        hasStairs: floorNum === 1 ? true : Boolean(f?.hasStairs),
        hasElevator: floorNum === 1 ? false : Boolean(f?.hasElevator),
        hasKeycard: floorNum === 1 ? false : Boolean(f?.hasKeycard),
        slots: detectedWidth,
      };
      if (kind === 'hub') {
        const am = Array.isArray(f?.amenities) ? f.amenities.slice(0, detectedWidth) : [];
        while (am.length < detectedWidth) am.push(null);
        entry.amenities = am.map((x) => (typeof x === 'string' && x ? x : null));
        const lv = Array.isArray(f?.amenityLevels) ? f.amenityLevels.slice(0, detectedWidth) : [];
        while (lv.length < detectedWidth) lv.push(1);
        entry.amenityLevels = lv.map((x) => clamp(Math.floor(safeNum(x, 1)), 1, 3));
      }
      return entry;
    });
  }

  // Communal slot-based amenities (B1 & R; >= 5 slots/zone, scales with buildingWidth; old saves stay 100% compatible)
  const communalSlotCap = Math.max(COMMUNAL_MAX_SLOTS, detectedWidth);
  const sanitizeCommunalList = (rawList) => {
    if (!Array.isArray(rawList)) return [];
    const cleaned = [];
    const usedByDepth = {};
    for (const item of rawList) {
      if (!item || typeof item !== 'object' || typeof item.id !== 'string' || !item.id) continue;
      const slots = clamp(Math.floor(safeNum(item.slots, 1)), 1, communalSlotCap);
      const depth = getBasementItemDepth(item);
      const used = usedByDepth[depth] || 0;
      if (used + slots > communalSlotCap) continue;
      const startSlot = clamp(Math.floor(safeNum(item.startSlot, used)), 0, communalSlotCap - slots);
      cleaned.push({
        id: item.id,
        startSlot,
        slots,
        level: clamp(Math.floor(safeNum(item.level, 1)), 1, 3),
        ...(depth > 1 ? { depth } : {}),
      });
      usedByDepth[depth] = used + slots;
    }
    return cleaned.sort((a, b) => (getBasementItemDepth(a) - getBasementItemDepth(b)) || (a.startSlot - b.startSlot));
  };
  out.communal = {
    B1: sanitizeCommunalList(raw.communal?.B1),
    R: sanitizeCommunalList(raw.communal?.R),
  };
  // Dug basement floors (B2/B3): written only when dug; never shallower than an installed item
  const basementDepth = out.communal.B1.reduce((m, it) => Math.max(m, getBasementItemDepth(it)), getBasementDepth(raw));
  if (basementDepth > 1) out.communal.basementDepth = basementDepth;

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
      // Blinds moved from the cooling slot to their own window slot so AC and blinds fit together
      if (furn.cooling === 'cool_blinds') {
        furn.window = furn.window || 'cool_blinds';
        furn.cooling = null;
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
        upgrades: {
          thick_wall: Boolean(r.upgrades?.thick_wall),
          seal_door: Boolean(r.upgrades?.seal_door),
          sound_floor: Boolean(r.upgrades?.sound_floor),
        },
        complaintStreak: r.complaintStreak && typeof r.complaintStreak === 'object'
          ? Object.fromEntries(
            Object.entries(r.complaintStreak).map(([k, v]) => [String(k), Math.max(0, Math.floor(safeNum(v, 0)))])
          )
          : {},
        lastClueWeek: Math.max(0, Math.floor(safeNum(r.lastClueWeek, 0))),
        lastInspectedWeek: Math.max(0, Math.floor(safeNum(r.lastInspectedWeek, 0))),
        wearScore: Math.max(0, safeNum(r.wearScore, 0)),
        legacy: ['blessed', 'haunted'].includes(r.legacy) ? r.legacy : null,
        hadPriorTenant: Boolean(r.hadPriorTenant),
        blessedEvents: Math.max(0, Math.floor(safeNum(r.blessedEvents, 0))),
        questRentBonus: Math.max(0, Math.round(safeNum(r.questRentBonus, 0))),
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
        shadyFined: Boolean(h.shadyFined),
        shadyDealCooldownUntil: Math.max(0, Math.floor(safeNum(h.shadyDealCooldownUntil, 0))),
        moveLockUntil: Math.max(0, Math.floor(safeNum(h.moveLockUntil, 0))),
        pendingRentDefer: h.pendingRentDefer && typeof h.pendingRentDefer === 'object'
          ? {
            amount: Math.max(0, Math.round(safeNum(h.pendingRentDefer.amount, 0))),
            dueWeek: Math.max(1, Math.floor(safeNum(h.pendingRentDefer.dueWeek, out.week + 1))),
          }
          : null,
        createdWeek: Math.max(1, Math.floor(safeNum(h.createdWeek, 1))),
      };
    }
  }

  // Persons
  out.persons = {};
  if (raw.persons && typeof raw.persons === 'object') {
    for (const [pid, p] of Object.entries(raw.persons)) {
      if (!p || typeof p !== 'object') continue;
      const resolved20 = typeof p.age20Resolved === 'boolean'
        ? p.age20Resolved
        : Boolean(p.age20Decided);
      const traits = Array.isArray(p.traits) ? p.traits.filter((x) => typeof x === 'string') : [];
      const revealedTraits = Array.isArray(p.revealedTraits)
        ? p.revealedTraits.filter((x) => typeof x === 'string')
        : [];
      const personId = typeof p.id === 'string' ? p.id : pid;
      const personName = typeof p.name === 'string' ? p.name : 'ลูกบ้าน';
      const idHash = chatStableHash(personId);
      const nameTag = inferGenderFromName(personName);
      const resolvedGender = (nameTag === 'm' || nameTag === 'f')
        ? nameTag
        : ((p.gender === 'm' || p.gender === 'f')
          ? p.gender
          : ((p.look?.gender === 'm' || p.look?.gender === 'f')
            ? p.look.gender
            : (idHash % 2 === 0 ? 'm' : 'f')));
      const normalizedLook = p.look && typeof p.look === 'object'
        ? sanitizeLookForGender(p.look, resolvedGender, idHash)
        : null;
      const personAge = clamp(Math.floor(safeNum(p.age, 24)), 0, 120);
      const personJobId = typeof p.jobId === 'string' ? p.jobId : null;
      const personStatus = ['active', 'waiting_room', 'alumni', 'passed'].includes(p.status) ? p.status : 'active';
      let normalizedVehicle = null;
      if (p.vehicleType === undefined) {
        normalizedVehicle = personStatus === 'active' ? deriveVehicleType(personId, personJobId, personAge) : null;
      } else if (VALID_VEHICLE_TYPES.includes(p.vehicleType)) {
        normalizedVehicle = p.vehicleType;
      }
      out.persons[pid] = {
        id: personId,
        name: personName,
        gender: resolvedGender,
        age: personAge,
        ageWeeks: clamp(Math.floor(safeNum(p.ageWeeks, 0)), 0, maxAgeWeeks),
        birthWeek: Math.floor(safeNum(p.birthWeek, 1)),
        jobId: personJobId,
        shift: ['morning', 'evening', 'night'].includes(p.shift) ? p.shift : 'morning',
        vehicleType: normalizedVehicle,
        look: normalizedLook,
        traits,
        revealedTraits,
        interviewNotes: Array.isArray(p.interviewNotes) ? p.interviewNotes.filter((x) => typeof x === 'string') : [],
        depositPaid: Math.max(0, Math.round(safeNum(p.depositPaid, 0))),
        secretTrait: typeof p.secretTrait === 'string' ? p.secretTrait : null,
        hiddenRevealed: Boolean(p.hiddenRevealed),
        mood: clamp(safeNum(p.mood, 70), 0, 100),
        relationToHead: typeof p.relationToHead === 'string' ? p.relationToHead : 'head',
        householdId: typeof p.householdId === 'string' ? p.householdId : null,
        partnerId: typeof p.partnerId === 'string' ? p.partnerId : null,
        parentIds: Array.isArray(p.parentIds) ? p.parentIds.filter((x) => typeof x === 'string') : [],
        age20Resolved: resolved20,
        status: personStatus,
        moveInWeek: Math.max(0, Math.floor(safeNum(p.moveInWeek, 0))),
        moveInProp: typeof p.moveInProp === 'string' ? p.moveInProp : null,
        vipId: typeof p.vipId === 'string' ? p.vipId : null,
        vipTag: typeof p.vipTag === 'string' ? p.vipTag : null,
        vipRentBonus: Math.max(0, Math.round(safeNum(p.vipRentBonus, 0))),
      };
    }
  }

  // v0.3.3 migration: never reject/reset 1.0.0 saves; clear non-bad endingReached if week < ENDING_TARGET_WEEK (240) and !endlessMode
  if (out.endingReached && out.endingReached.id !== 'shutdown_bad' && out.week < ENDING_TARGET_WEEK && !out.endlessMode) {
    out.endingReached = null;
  }

  out.alumni = Array.isArray(raw.alumni) ? raw.alumni.slice(0, 120).map((a) => ({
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
      const appId = typeof a.id === 'string' && a.id ? a.id : `app_${out.seq += 1}`;
      const appName = typeof a.name === 'string' ? a.name : 'ผู้สมัครเช่า';
      const appHash = chatStableHash(appId);
      const appNameTag = inferGenderFromName(appName);
      const appGender = (appNameTag === 'm' || appNameTag === 'f')
        ? appNameTag
        : ((a.gender === 'm' || a.gender === 'f')
          ? a.gender
          : ((a.look?.gender === 'm' || a.look?.gender === 'f')
            ? a.look.gender
            : (appHash % 2 === 0 ? 'm' : 'f')));
      const appLook = a.look && typeof a.look === 'object'
        ? sanitizeLookForGender(a.look, appGender, appHash)
        : null;
      const appAge = clamp(Math.floor(safeNum(a.age, 24)), 18, 120);
      const appJobId = typeof a.jobId === 'string' ? a.jobId : null;
      const appVehicleType = a.vehicleType === null
        ? null
        : (VALID_VEHICLE_TYPES.includes(a.vehicleType)
          ? a.vehicleType
          : deriveVehicleType(appId, appJobId, appAge));
      const baseApp = {
        id: appId,
        name: appName,
        gender: appGender,
        age: appAge,
        jobId: appJobId,
        shift: ['morning', 'evening', 'night'].includes(a.shift) ? a.shift : 'morning',
        vehicleType: appVehicleType,
        look: appLook,
        traits: Array.isArray(a.traits) ? a.traits.filter((x) => typeof x === 'string') : [],
        revealedTraits: Array.isArray(a.revealedTraits) ? a.revealedTraits.filter((x) => typeof x === 'string') : [],
        secretTrait: typeof a.secretTrait === 'string' ? a.secretTrait : null,
        firstImpression: typeof a.firstImpression === 'string' ? a.firstImpression : '',
        publicHint: typeof a.publicHint === 'string' ? a.publicHint : '',
        referredBy: a.referredBy && typeof a.referredBy === 'object'
          ? { personId: String(a.referredBy.personId || ''), name: String(a.referredBy.name || '') }
          : null,
        vipId: typeof a.vipId === 'string' ? a.vipId : null,
        vipTag: typeof a.vipTag === 'string' ? a.vipTag : null,
        vipRentBonus: Math.max(0, Math.round(safeNum(a.vipRentBonus, 0))),
        patience: clamp(Math.floor(safeNum(a.patience, 3)), 1, 5),
        askedTopics: Array.isArray(a.askedTopics) ? a.askedTopics.filter((x) => typeof x === 'string') : [],
        interviewLog: Array.isArray(a.interviewLog) ? a.interviewLog.slice(0, 10) : [],
        interviewNotes: Array.isArray(a.interviewNotes) ? a.interviewNotes.filter((x) => typeof x === 'string') : [],
        lastTell: typeof a.lastTell === 'string' ? a.lastTell : null,
        negotiatedDeposit: Boolean(a.negotiatedDeposit),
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
  // v0.3.37: guest tenants + neighbourhood arcs (old saves start with a short wait before the first guest)
  out.soiArcWeeks = sanitizeWeekMap(raw.soiArcWeeks);
  out.guestsMet = sanitizeWeekMap(raw.guestsMet);
  out.nextGuestWeek = Math.max(1, Math.floor(safeNum(raw.nextGuestWeek, Math.max(6, out.week + 2))));
  out.lastGuestId = typeof raw.lastGuestId === 'string' ? raw.lastGuestId : null;
  // v0.3.37: the soi starts as four plots nobody owns (old saves included)
  out.soi9 = normalizeSoi9State(raw.soi9);
  out.secrets = normalizeSecretsState(raw.secrets);
  out.recentBubbles = Array.isArray(raw.recentBubbles) ? raw.recentBubbles.filter((x) => typeof x === 'string').slice(-30) : [];
  out.pendingEvent = raw.pendingEvent && typeof raw.pendingEvent === 'object' ? structuredClone(raw.pendingEvent) : null;
  out.lastBuildingEventId = typeof raw.lastBuildingEventId === 'string' && raw.lastBuildingEventId.trim()
    ? raw.lastBuildingEventId.trim()
    : null;
  out.lastMonthlyReport = raw.lastMonthlyReport && typeof raw.lastMonthlyReport === 'object' ? { ...raw.lastMonthlyReport } : null;
  out.discoveredChemistries = Array.isArray(raw.discoveredChemistries)
    ? Array.from(new Set(raw.discoveredChemistries.filter((x) => typeof x === 'string')))
    : [];
  out.redeemedCodes = Array.isArray(raw.redeemedCodes)
    ? Array.from(new Set(raw.redeemedCodes.map((c) => normalizeGiftCode(c)).filter(Boolean)))
    : [];
  out.commemorativeBadges = Array.isArray(raw.commemorativeBadges)
    ? Array.from(new Set(raw.commemorativeBadges.filter((x) => typeof x === 'string' && x.trim()).map((x) => x.trim())))
    : [];
  const rawChats = Array.isArray(raw.chats) ? raw.chats : (Array.isArray(raw.chatNotices) ? raw.chatNotices : []);
  out.chats = pruneChatList(rawChats.map((m) => {
    const kind = String(m?.kind || 'info');
    const validStatuses = ['pending', 'resolved', 'tense'];
    const senderName = typeof m?.senderName === 'string' ? m.senderName : '';
    const roomId = typeof m?.roomId === 'string' ? m.roomId : null;
    const sourceRoomId = typeof m?.sourceRoomId === 'string' ? m.sourceRoomId : null;
    const rawMeta = m?.meta && typeof m.meta === 'object' ? { ...m.meta } : null;
    const isSysNotice = isSystemChatNotice({ kind, senderName, roomId, sourceRoomId, meta: rawMeta });
    const defaultStatus = !isSysNotice && ['complaint', 'gossip', 'move_threat', 'reveal', 'crisis', 'zone_drama', 'legacy_drama'].includes(kind) ? 'pending' : null;
    const rawReplies = Array.isArray(m?.replies) ? m.replies : [];
    const normalized = {
      id: String(m?.id || `msg_${out.seq += 1}`),
      week: Math.max(1, Math.floor(safeNum(m?.week, out.week))),
      kind,
      zoneId: ['B1', 'F1', 'R', 'FURN'].includes(m?.zoneId) ? m.zoneId : null,
      senderName,
      roomId,
      sourceRoomId,
      chemId: typeof m?.chemId === 'string' ? m.chemId : null,
      text: String(m?.text || ''),
      read: Boolean(m?.read),
      escalated: Boolean(m?.escalated),
      actionState: typeof m?.actionState === 'string' ? m.actionState : null,
      threadStatus: isSysNotice ? null : (validStatuses.includes(m?.threadStatus) ? m.threadStatus : defaultStatus),
      replyTurns: Math.max(0, Math.min(3, Math.floor(safeNum(m?.replyTurns, Math.floor(rawReplies.length / 2))))),
      replies: rawReplies.slice(-8).map((r) => ({
        id: String(r?.id || `rep_${out.seq += 1}`),
        senderRole: ['juristic', 'witness', 'tenant'].includes(r?.senderRole) ? r.senderRole : 'tenant',
        senderName: typeof r?.senderName === 'string' ? r.senderName : '',
        personId: typeof r?.personId === 'string' ? r.personId : null,
        roomId: typeof r?.roomId === 'string' ? r.roomId : null,
        text: String(r?.text || ''),
        week: Math.max(1, Math.floor(safeNum(r?.week, out.week))),
        badge: typeof r?.badge === 'string' ? r.badge : '',
        tone: typeof r?.tone === 'string' ? r.tone : 'accept',
        effectNote: typeof r?.effectNote === 'string' ? r.effectNote : '',
      })),
      meta: isSysNotice ? { ...(rawMeta || {}), systemNotice: true } : rawMeta,
    };
    return {
      ...normalized,
      channel: resolveChatChannel({ ...normalized, channel: m?.channel }),
    };
  }));
  out.chatNotices = out.chats;
  out.milestones = {
    claimed: Array.isArray(raw.milestones?.claimed)
      ? Array.from(new Set(raw.milestones.claimed.filter((x) => typeof x === 'string')))
      : [],
    hasTycoonBadge: Boolean(raw.milestones?.hasTycoonBadge),
  };
  out.logs = Array.isArray(raw.logs) ? raw.logs.slice(0, 40) : [];

  out.stats = { ...base.stats };
  if (raw.stats && typeof raw.stats === 'object') {
    for (const k of Object.keys(base.stats)) {
      if (k === 'totalBribeCollected' && raw.stats.totalBribeCollected === undefined && raw.stats.totalDirtyCollected !== undefined) {
        out.stats[k] = Math.max(0, safeNum(raw.stats.totalDirtyCollected, 0));
      } else {
        out.stats[k] = Math.max(0, safeNum(raw.stats[k], 0));
      }
    }
  }

  // Parking state (sanitized + pruned against active persons & B1 parking zone)
  const rawPark = raw.parking && typeof raw.parking === 'object' ? raw.parking : {};
  const rawActWeeks = rawPark.curbActionWeekByPerson && typeof rawPark.curbActionWeekByPerson === 'object'
    ? rawPark.curbActionWeekByPerson
    : {};
  const cleanActWeeks = {};
  for (const [pid, wVal] of Object.entries(rawActWeeks)) {
    const wNum = Number(wVal);
    if (Number.isFinite(wNum) && wNum > 0) {
      cleanActWeeks[pid] = Math.floor(wNum);
    }
  }
  out.parking = {
    assignments: rawPark.assignments && typeof rawPark.assignments === 'object' ? { ...rawPark.assignments } : {},
    monthlyFee: clamp(Math.round(safeNum(rawPark.monthlyFee, DEFAULT_PARKING_FEE)), 0, 2000),
    curbPolicy: VALID_CURB_POLICIES.includes(rawPark.curbPolicy) ? rawPark.curbPolicy : 'warn',
    curbPressureWeeks: Math.max(0, Math.floor(safeNum(rawPark.curbPressureWeeks, 0))),
    curbCooldownWeeks: Math.max(0, Math.floor(safeNum(rawPark.curbCooldownWeeks, 0))),
    curbRisk: clamp(Number(safeNum(rawPark.curbRisk, 0).toFixed(1)), 0, 100),
    curbActionWeekByPerson: cleanActWeeks,
  };
  // Prune orphaned households & unbounded historical alumni/passed persons (after applicants/quests are normalized)
  pruneHistoricalRecords(out);
  pruneParkingAssignments(out);

  return out;
}

/**
 * Prunes orphaned households and unbounded historical (alumni/passed) persons while preserving:
 * - 100% of active, waiting_room, household-member, applicant-linked, and quest-linked persons
 * - Multi-generation family relatives of active/protected persons (up to MAX_ACTIVE_RELATIVE_HOPS / MAX_ACTIVE_RELATIVES)
 * - Up to MAX_EXTINCT_TREES most recent extinct family trees (capped at MAX_EXTINCT_PERSONS)
 * Also strips transient gameplay-only fields from retained alumni/passed persons.
 * Idempotent and zero RNG mutation.
 */
function pruneHistoricalRecords(out) {
  const persons = out.persons || {};
  const households = out.households || {};
  const rooms = out.rooms || {};

  // 1. Prune orphaned households not referenced by any room, active/waiting person, or applicant
  const referencedHhIds = new Set();
  for (const r of Object.values(rooms)) {
    if (r?.householdId) referencedHhIds.add(r.householdId);
  }
  for (const p of Object.values(persons)) {
    if ((p?.status === 'active' || p?.status === 'waiting_room') && p.householdId) {
      referencedHhIds.add(p.householdId);
    }
  }
  for (const a of out.applicants || []) {
    if (a?.originHouseholdId) referencedHhIds.add(a.originHouseholdId);
  }
  for (const hid of Object.keys(households)) {
    if (!referencedHhIds.has(hid)) {
      delete households[hid];
    }
  }

  // 2. Sanitize partnerId / parentIds before graph traversal
  const initialIds = new Set(Object.keys(persons));
  for (const p of Object.values(persons)) {
    if (p.partnerId && (!initialIds.has(p.partnerId) || p.partnerId === p.id)) p.partnerId = null;
    if (Array.isArray(p.parentIds)) {
      p.parentIds = p.parentIds.filter((id) => id && id !== p.id && initialIds.has(id));
    }
  }

  // 3. Identify protected person IDs
  const protectedIds = new Set();
  for (const [pid, p] of Object.entries(persons)) {
    if (p.status === 'active' || p.status === 'waiting_room') protectedIds.add(pid);
  }
  for (const h of Object.values(households)) {
    for (const mid of h.memberIds || []) {
      if (initialIds.has(mid)) protectedIds.add(mid);
    }
  }
  for (const a of out.applicants || []) {
    if (a?.existingPersonId && initialIds.has(a.existingPersonId)) protectedIds.add(a.existingPersonId);
    if (a?.referredBy?.personId && initialIds.has(a.referredBy.personId)) protectedIds.add(a.referredBy.personId);
    for (const parId of a?.parentIds || []) {
      if (initialIds.has(parId)) protectedIds.add(parId);
    }
  }
  for (const q of out.activeQuests || []) {
    if (q?.personId && initialIds.has(q.personId)) protectedIds.add(q.personId);
  }

  // 4. Build undirected family adjacency graph (partnerId + parentIds)
  const adj = new Map();
  const ensureAdj = (id) => {
    let set = adj.get(id);
    if (!set) {
      set = new Set();
      adj.set(id, set);
    }
    return set;
  };
  for (const [pid, p] of Object.entries(persons)) {
    ensureAdj(pid);
    if (p.partnerId && initialIds.has(p.partnerId)) {
      ensureAdj(pid).add(p.partnerId);
      ensureAdj(p.partnerId).add(pid);
    }
    for (const parId of p.parentIds || []) {
      if (!initialIds.has(parId)) continue;
      ensureAdj(pid).add(parId);
      ensureAdj(parId).add(pid);
    }
  }

  // 5. Partition into connected components
  const keepIds = new Set(protectedIds);
  const visited = new Set();
  const activeRelativeCandidates = [];
  const extinctTrees = [];

  for (const seedId of Object.keys(persons)) {
    if (visited.has(seedId)) continue;
    const comp = [];
    const queue = [seedId];
    visited.add(seedId);
    while (queue.length > 0) {
      const cur = queue.shift();
      comp.push(cur);
      for (const nb of adj.get(cur) || []) {
        if (!visited.has(nb)) {
          visited.add(nb);
          queue.push(nb);
        }
      }
    }

    const protectedInComp = comp.filter((id) => protectedIds.has(id));
    if (protectedInComp.length > 0) {
      // Multi-source BFS from all protected persons in this component
      const dist = new Map();
      const bfs = [];
      for (const pid of protectedInComp) {
        dist.set(pid, 0);
        bfs.push(pid);
      }
      while (bfs.length > 0) {
        const cur = bfs.shift();
        const d = dist.get(cur);
        if (d >= MAX_ACTIVE_RELATIVE_HOPS) continue;
        for (const nb of adj.get(cur) || []) {
          if (!dist.has(nb)) {
            dist.set(nb, d + 1);
            bfs.push(nb);
          }
        }
      }
      for (const [id, d] of dist.entries()) {
        if (d > 0 && !protectedIds.has(id)) {
          const p = persons[id];
          const recency = Math.max(safeNum(p?.moveInWeek, 0), safeNum(p?.birthWeek, 0));
          activeRelativeCandidates.push({ id, dist: d, recency });
        }
      }
    } else if (comp.length >= 2) {
      let maxRecency = -Infinity;
      let maxId = '';
      for (const id of comp) {
        const p = persons[id];
        const rec = Math.max(safeNum(p?.moveInWeek, 0), safeNum(p?.birthWeek, 0));
        if (rec > maxRecency) maxRecency = rec;
        if (id > maxId) maxId = id;
      }
      extinctTrees.push({ comp, maxRecency, maxId });
    }
    // Isolated single alumni/passed persons (comp.length === 1, not protected) are pruned here.
  }

  // Keep closest/most-recent relatives of active tenants up to MAX_ACTIVE_RELATIVES
  activeRelativeCandidates.sort((a, b) => (a.dist - b.dist) || (b.recency - a.recency) || (a.id < b.id ? -1 : 1));
  for (let i = 0; i < Math.min(activeRelativeCandidates.length, MAX_ACTIVE_RELATIVES); i += 1) {
    keepIds.add(activeRelativeCandidates[i].id);
  }

  // Keep most recent extinct family trees up to MAX_EXTINCT_TREES / MAX_EXTINCT_PERSONS
  extinctTrees.sort((a, b) => (b.maxRecency - a.maxRecency) || (b.maxId < a.maxId ? -1 : 1));
  let keptExtinctTrees = 0;
  let keptExtinctPersons = 0;
  for (const tree of extinctTrees) {
    if (keptExtinctTrees >= MAX_EXTINCT_TREES) break;
    if (keptExtinctTrees > 0 && keptExtinctPersons + tree.comp.length > MAX_EXTINCT_PERSONS) continue;
    for (const id of tree.comp) keepIds.add(id);
    keptExtinctTrees += 1;
    keptExtinctPersons += tree.comp.length;
  }

  // 6. Delete pruned persons & trim transient fields on retained alumni/passed persons
  for (const pid of Object.keys(persons)) {
    if (!keepIds.has(pid)) {
      delete persons[pid];
      continue;
    }
    const p = persons[pid];
    if (!protectedIds.has(pid) && (p.status === 'alumni' || p.status === 'passed')) {
      p.householdId = null;
      p.interviewNotes = [];
      p.traits = [];
      p.revealedTraits = [];
      p.secretTrait = null;
      p.hiddenRevealed = false;
      p.vehicleType = null;
      p.depositPaid = 0;
      p.moveInProp = null;
      p.vipId = null;
      p.vipTag = null;
      p.vipRentBonus = 0;
      p.ageWeeks = 0;
      p.mood = 70;
      p.jobId = null;
      p.shift = 'morning';
      p.relationToHead = 'head';
    }
  }

  // 7. Final pass: strip any partnerId/parentIds pointing to pruned persons
  const finalIds = new Set(Object.keys(persons));
  for (const p of Object.values(persons)) {
    if (p.partnerId && !finalIds.has(p.partnerId)) p.partnerId = null;
    if (Array.isArray(p.parentIds)) {
      p.parentIds = p.parentIds.filter((id) => id && id !== p.id && finalIds.has(id));
    }
  }
}

/**
 * Produces a lossless compact JSON-ready object from a normalized state by:
 * - Omitting duplicate `chatNotices` (restored from `chats` by normalizeState)
 * - Omitting default/null/empty fields that normalizeState restores identically
 * Output remains 100% compatible with normalizeState() and NLFH1. transfer codes.
 */
export function compactStateForSave(clean) {
  const s = { ...clean };
  for (const k of ['soiArcWeeks', 'guestsMet']) {
    if (s[k] && Object.keys(s[k]).length === 0) delete s[k];
  }
  if (s.lastGuestId === null) delete s.lastGuestId;
  if (isSoi9Untouched(s.soi9)) delete s.soi9;
  if (isSecretsUntouched(s.secrets)) delete s.secrets;
  // Never serialize duplicate chatNotices alongside chats
  delete s.chatNotices;

  // Compact top-level optional nulls, false booleans, zero counters, and empty arrays
  const nullDefaults = [
    'majorEvent', 'endingReached', 'mutator', 'equippedTitleId', 'moleRoomId',
    'lastMajorEventId', 'activeArc', 'pendingEvent', 'lastBuildingEventId', 'lastMonthlyReport',
  ];
  for (const k of nullDefaults) {
    if (s[k] === null) delete s[k];
  }
  const zeroDefaults = [
    'bribePool', 'monthlyBribeIncome', 'monthlyF1Income', 'monthlyFineIncome',
    'heat', 'pageRisk', 'ratingPenaltyWeeks', 'zoneDramaCooldown', 'legacyEventCooldown',
    'majorEventCooldown', 'pokdengWeek', 'pokdengHandsThisWeek', 'pokdengSeq',
    'mamaCupWeek', 'mamaCupRoundsThisWeek', 'mamaCupSeq',
    'viralWeeks', 'rentDiscountWeeks', 'eavesdropCount', 'lastEavesdropWeek',
    'eavesdropWeekCount', 'lastMoleEavesdropWeek', 'alleyPetWeek', 'alleyPetCount',
  ];
  for (const k of zeroDefaults) {
    if (s[k] === 0) delete s[k];
  }
  if (s.endlessMode === false) delete s.endlessMode;
  const emptyArrayDefaults = [
    'decadeMilestonesSeen', 'decadeReports', 'equippedRelics', 'activeQuests',
    'annualAwards', 'recentBuildingEvents', 'recentZoneDramas', 'alumni',
    'applicants', 'completedArcs', 'recentBubbles', 'discoveredChemistries',
    'redeemedCodes', 'commemorativeBadges', 'logs',
  ];
  for (const k of emptyArrayDefaults) {
    if (Array.isArray(s[k]) && s[k].length === 0) delete s[k];
  }

  // Compact rooms
  if (clean.rooms && typeof clean.rooms === 'object') {
    const roomsOut = {};
    for (const [rid, r] of Object.entries(clean.rooms)) {
      const furnOut = {};
      for (const [slot, val] of Object.entries(r.furniture || {})) {
        if (val) furnOut[slot] = val;
      }
      const ro = {
        floor: r.floor,
        slot: r.slot,
        level: r.level,
      };
      if (r.id !== rid) ro.id = r.id;
      if (r.width !== r.level) ro.width = r.width;
      if (r.householdId) ro.householdId = r.householdId;
      if (Object.keys(furnOut).length > 0) ro.furniture = furnOut;
      const upOut = {};
      if (r.upgrades?.thick_wall) upOut.thick_wall = true;
      if (r.upgrades?.seal_door) upOut.seal_door = true;
      if (r.upgrades?.sound_floor) upOut.sound_floor = true;
      if (Object.keys(upOut).length > 0) ro.upgrades = upOut;
      if (r.complaintStreak && Object.keys(r.complaintStreak).length > 0) ro.complaintStreak = r.complaintStreak;
      if (r.lastClueWeek) ro.lastClueWeek = r.lastClueWeek;
      if (r.lastInspectedWeek) ro.lastInspectedWeek = r.lastInspectedWeek;
      if (r.wearScore) ro.wearScore = r.wearScore;
      if (r.legacy) ro.legacy = r.legacy;
      if (r.hadPriorTenant) ro.hadPriorTenant = true;
      if (r.blessedEvents) ro.blessedEvents = r.blessedEvents;
      if (r.questRentBonus) ro.questRentBonus = r.questRentBonus;
      roomsOut[rid] = ro;
    }
    s.rooms = roomsOut;
  }

  // Compact households
  if (clean.households && typeof clean.households === 'object') {
    const hhOut = {};
    for (const [hid, h] of Object.entries(clean.households)) {
      const ho = {
        memberIds: h.memberIds,
        createdWeek: h.createdWeek,
      };
      if (h.id !== hid) ho.id = h.id;
      if (h.roomId) ho.roomId = h.roomId;
      if (h.rentArrears) ho.rentArrears = h.rentArrears;
      if (h.shadyDealActive) ho.shadyDealActive = true;
      if (h.shadyDecision) ho.shadyDecision = h.shadyDecision;
      if (h.shadyFined) ho.shadyFined = true;
      if (h.shadyDealCooldownUntil) ho.shadyDealCooldownUntil = h.shadyDealCooldownUntil;
      if (h.moveLockUntil) ho.moveLockUntil = h.moveLockUntil;
      if (h.pendingRentDefer) ho.pendingRentDefer = h.pendingRentDefer;
      hhOut[hid] = ho;
    }
    s.households = hhOut;
  }

  // Compact persons
  if (clean.persons && typeof clean.persons === 'object') {
    const pOut = {};
    for (const [pid, p] of Object.entries(clean.persons)) {
      const po = {
        name: p.name,
        gender: p.gender,
        age: p.age,
        birthWeek: p.birthWeek,
      };
      if (p.id !== pid) po.id = p.id;
      if (p.status !== 'active') po.status = p.status;
      if (p.ageWeeks) po.ageWeeks = p.ageWeeks;
      if (p.jobId) po.jobId = p.jobId;
      if (p.shift !== 'morning') po.shift = p.shift;
      // Preserve explicit null vehicleType for active persons so normalizeState does not re-derive
      if (p.status === 'active') {
        po.vehicleType = p.vehicleType;
      } else if (p.vehicleType) {
        po.vehicleType = p.vehicleType;
      }
      if (p.look) po.look = p.look;
      if (p.traits?.length) po.traits = p.traits;
      if (p.revealedTraits?.length) po.revealedTraits = p.revealedTraits;
      if (p.interviewNotes?.length) po.interviewNotes = p.interviewNotes;
      if (p.depositPaid) po.depositPaid = p.depositPaid;
      if (p.secretTrait) po.secretTrait = p.secretTrait;
      if (p.hiddenRevealed) po.hiddenRevealed = true;
      if (p.mood !== 70) po.mood = p.mood;
      if (p.relationToHead !== 'head') po.relationToHead = p.relationToHead;
      if (p.householdId) po.householdId = p.householdId;
      if (p.partnerId) po.partnerId = p.partnerId;
      if (p.parentIds?.length) po.parentIds = p.parentIds;
      if (p.age20Resolved) po.age20Resolved = true;
      if (p.moveInWeek) po.moveInWeek = p.moveInWeek;
      if (p.moveInProp) po.moveInProp = p.moveInProp;
      if (p.vipId) po.vipId = p.vipId;
      if (p.vipTag) po.vipTag = p.vipTag;
      if (p.vipRentBonus) po.vipRentBonus = p.vipRentBonus;
      pOut[pid] = po;
    }
    s.persons = pOut;
  }

  // Compact chats
  if (Array.isArray(clean.chats)) {
    s.chats = clean.chats.map((m) => {
      const mo = {
        id: m.id,
        week: m.week,
        kind: m.kind,
        text: m.text,
        channel: m.channel,
      };
      if (m.zoneId) mo.zoneId = m.zoneId;
      if (m.senderName) mo.senderName = m.senderName;
      if (m.roomId) mo.roomId = m.roomId;
      if (m.sourceRoomId) mo.sourceRoomId = m.sourceRoomId;
      if (m.chemId) mo.chemId = m.chemId;
      if (m.read) mo.read = true;
      if (m.escalated) mo.escalated = true;
      if (m.actionState) mo.actionState = m.actionState;
      if (m.threadStatus !== null) mo.threadStatus = m.threadStatus;
      if (m.replyTurns) mo.replyTurns = m.replyTurns;
      if (m.replies?.length) {
        mo.replies = m.replies.map((r) => {
          const ro = { id: r.id, text: r.text, week: r.week };
          if (r.senderRole !== 'tenant') ro.senderRole = r.senderRole;
          if (r.senderName) ro.senderName = r.senderName;
          if (r.personId) ro.personId = r.personId;
          if (r.roomId) ro.roomId = r.roomId;
          if (r.badge) ro.badge = r.badge;
          if (r.tone !== 'accept') ro.tone = r.tone;
          if (r.effectNote) ro.effectNote = r.effectNote;
          return ro;
        });
      }
      if (m.meta) mo.meta = m.meta;
      return mo;
    });
  }

  return s;
}

/** 0.3.39 is newer than 0.3.4: numbers are compared, not letters. Unknown versions are never newer. */
export function isNewerVersion(version, than = GAME_VERSION) {
  const read = (v) => (/^\d+(\.\d+)*$/.test(String(v ?? '').trim()) ? String(v).trim().split('.').map(Number) : null);
  const a = read(version);
  const b = read(than);
  if (!a || !b) return false;
  for (let i = 0; i < Math.max(a.length, b.length); i += 1) {
    if ((a[i] || 0) !== (b[i] || 0)) return (a[i] || 0) > (b[i] || 0);
  }
  return false;
}

export const getNewerSaveMsg = (version) => `เซฟนี้มาจากเกมรุ่นใหม่กว่า (v${version}) รีโหลดเกมเป็นรุ่นล่าสุดก่อน แล้วค่อยเปิดเซฟนี้`;

/** savedVersion = the game that wrote this save (gameVersion = the game the dorm was started in). */
export function serializeSaveJson(state) {
  const clean = normalizeState(state);
  return JSON.stringify({ ...compactStateForSave(clean), savedVersion: GAME_VERSION });
}

/** Short save code for the moment the page closes. */
export function exportPackedSaveCode(state) {
  const json = serializeSaveJson(state);
  return `${PACKED_PREFIX}${fnv1aHex(json)}.${packText(json)}`;
}

export function exportSaveCode(state) {
  const json = serializeSaveJson(state);
  const hash = fnv1aHex(json);
  const b64 = utf8ToBase64(json);
  return `${TRANSFER_PREFIX}${hash}.${b64}`;
}

export function importSaveCode(codeStr) {
  const trimmed = String(codeStr || '').trim();
  if (!trimmed) {
    return { ok: false, error: `ยังไม่ได้วางรหัสย้ายเครื่อง กรุณาวางรหัสที่ขึ้นต้นด้วย ${TRANSFER_PREFIX} แล้วลองใหม่` };
  }
  const invalidMsg = 'รหัสย้ายเครื่องไม่สมบูรณ์หรือรูปแบบไม่ถูกต้อง ระบบยังคงเซฟเดิมของคุณไว้ตามปกติ';
  const isPacked = trimmed.startsWith(PACKED_PREFIX);
  if (!isPacked && !trimmed.startsWith(TRANSFER_PREFIX)) {
    return { ok: false, error: invalidMsg };
  }
  const rest = trimmed.slice(TRANSFER_PREFIX.length);
  const dot = rest.indexOf('.');
  if (dot <= 0) return { ok: false, error: invalidMsg };
  const hash = rest.slice(0, dot);
  const b64 = rest.slice(dot + 1);
  if (!b64) return { ok: false, error: invalidMsg };
  try {
    const json = isPacked ? unpackText(b64) : base64ToUtf8(b64);
    if (fnv1aHex(json) !== hash) {
      return { ok: false, error: invalidMsg };
    }
    const parsed = JSON.parse(json);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return { ok: false, error: invalidMsg };
    }
    if (isNewerVersion(parsed.savedVersion)) {
      return { ok: false, code: 'NEWER_VERSION', error: getNewerSaveMsg(parsed.savedVersion) };
    }
    return { ok: true, state: normalizeState(parsed) };
  } catch {
    return { ok: false, error: invalidMsg };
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

function parseValidSaveJson(raw) {
  if (typeof raw !== 'string' || !raw.trim()) return null;
  try {
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function backupStateToLocalBak(state, customStorage = null) {
  const store = getStorage(customStorage);
  if (!store || !state || typeof state !== 'object') return false;
  try {
    store.setItem(SAVE_BAK_KEY, serializeSaveJson(state));
    return true;
  } catch {
    // Skip backup silently on QuotaExceededError or restricted storage
    return false;
  }
}

export function saveLocal(state, customStorage = null) {
  const store = getStorage(customStorage);
  if (!store) return false;
  let prevValidRaw = null;
  try {
    const existingRaw = store.getItem(SAVE_KEY);
    if (parseValidSaveJson(existingRaw)) {
      prevValidRaw = existingRaw;
    }
  } catch {
    prevValidRaw = null;
  }
  const nextJson = serializeSaveJson(state);
  try {
    store.setItem(SAVE_KEY, nextJson);
  } catch {
    return false;
  }
  if (prevValidRaw && prevValidRaw !== nextJson) {
    try {
      store.setItem(SAVE_BAK_KEY, prevValidRaw);
    } catch {
      // Never fail main save if backup hits QuotaExceededError
    }
  }
  return true;
}

/**
 * An older game (old cache, a release taken back) may open a save of a newer one. It plays on, but the
 * original is kept aside; the newer game takes it back if the same dorm has not moved on since.
 */
function takeBackNewerSave(store) {
  try {
    const kept = parseValidSaveJson(store.getItem(SAVE_NEWER_KEY));
    if (!kept || isNewerVersion(kept.savedVersion)) return;
    const raw = store.getItem(SAVE_KEY);
    const current = parseValidSaveJson(raw);
    const isSameDorm = !current || safeNum(current.seed, 0) === safeNum(kept.seed, 0);
    if (isSameDorm && safeNum(kept.week, 1) >= safeNum(current?.week, 0)) {
      store.setItem(SAVE_KEY, JSON.stringify(kept));
      if (current) store.setItem(SAVE_BAK_KEY, raw);
    }
    store.removeItem(SAVE_NEWER_KEY);
  } catch {
    // Storage full or blocked: the save in use stays as it is
  }
}

export function loadLocalWithRecovery(customStorage = null) {
  const store = getStorage(customStorage);
  if (!store) return { state: null, restoredFromBackup: false };
  takeBackNewerSave(store);
  try {
    const raw = store.getItem(SAVE_KEY);
    const parsed = parseValidSaveJson(raw);
    if (parsed) {
      if (isNewerVersion(parsed.savedVersion)) {
        try {
          store.setItem(SAVE_NEWER_KEY, raw);
        } catch {
          // No room for a second copy: the backup slot still gets it on the first save
        }
        return { state: normalizeState(parsed), restoredFromBackup: false, newerVersion: parsed.savedVersion };
      }
      return { state: normalizeState(parsed), restoredFromBackup: false };
    }
  } catch {
    // fall through to backup recovery
  }
  try {
    const bakRaw = store.getItem(SAVE_BAK_KEY);
    const parsedBak = parseValidSaveJson(bakRaw);
    if (parsedBak) {
      const recovered = normalizeState(parsedBak);
      try {
        store.setItem(SAVE_KEY, serializeSaveJson(recovered));
      } catch {
        // best-effort restore write
      }
      return { state: recovered, restoredFromBackup: true };
    }
  } catch {
    // ignore backup read error
  }
  return { state: null, restoredFromBackup: false };
}

export function loadLocal(customStorage = null) {
  return loadLocalWithRecovery(customStorage).state;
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
  const fallback = { lastSeenVersion: '', bestWeek: 0, bestCash: 0 };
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
