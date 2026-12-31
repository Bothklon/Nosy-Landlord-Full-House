/**
 * Nosy Landlord: Full House — Core Pure JS Engine v0.2.2 (Zero DOM / Zero window)
 * Single Source of Truth for FURN_SLOTS, unified cash wallet (state.cash + bribePool),
 * 3-layer realistic traits, interview system, dorm rules, risk penalties, and decoupled lifecycle.
 */

import { createRand, createHrRng } from './rng.js';
import {
  isGuestId,
  getGuestList,
  getSoiArcs,
  pickNextGuest,
  buildGuestApplicant,
  getGuestChatLine,
  listStartableSoiArcs,
  isSoiCastIntact,
  getSoiCastRooms,
  buildSoiEpisode,
  fillSoiText,
} from './soi.js';
import {
  SOI9_SHOP_IDS,
  SOI9_MAX_LEVEL,
  EMPTY_SOI9_DATA,
  createSoi9State,
  getSoi9Plots,
  getSoi9Shops,
  getShopMeta,
  getShopItem,
  createShopPlot,
  arrangeLayout,
  getPlayMeta,
  getPlay,
  getPlacedItems,
  getActivePairs,
  getThemeList,
  getShopWish,
  pickShopWish,
  isWishOver,
  getDartsStatus,
  getDartsFriend,
  hasSoi9Project,
  getPlotPrice,
  getShopLevelCost,
  getSoi9Value,
  getSoi9MonthlyUpkeep,
  getSoi9Effects,
  getSoi9MoodDelta,
  getFestivalStatus,
  pickSoi9Event,
  pickSoi9Visitors,
} from './soi9.js';
import {
  EMPTY_SECRETS_DATA,
  CASE_WEEKS,
  FEUD_WEEKS,
  LOOKS_PER_WEEK,
  PICKUP_WEEKS,
  SOOTHE_COST,
  createSecretsState,
  getSecrets,
  getFlirtAnswer,
  getHiddenTraits,
  getFirstName,
  getClueText,
  getCaseView,
  getDueStory,
  getSceneChoices,
  getStageBonus,
  findStory,
  findScene,
  isSecretCastValid,
  roomOfPerson,
  describeSecretChoice,
  buildSecretEvent,
} from './secrets.js';
import { getDartsRules, getFortuneOptions, getFortuneStatus, getGrillStatus, getNewsStatus, getNewsTeller, getServedStep, pickNews } from './soi9-play.js';
import { maxCookScore } from './core/timing-cook.js';
import { generateRandomLook, inheritLook, inheritTraits, inheritSecretTrait, normalizeGender } from './genetics.js';

export const GAME_VERSION = '0.3.43';
export const SAVE_VERSION = 1;
export const DEFAULT_DORM_NAME = 'หอนี้มีเรื่อง';
export const DORM_NAME_MAX_LEN = 24;
import { ALLEY_MASCOTS } from './pets.js';

export const COMMUNAL_MAX_SLOTS = 5;
export const ALLEY_PET_QUOTA_PER_WEEK = 2;
export const WEEKS_PER_YEAR = 4;
export const ENDING_TARGET_YEAR = 60;
export const ENDING_TARGET_WEEK = WEEKS_PER_YEAR * ENDING_TARGET_YEAR;
export const DECADE_MILESTONE_YEARS = Object.freeze([10, 20, 30, 40, 50]);
export const BANKRUPTCY_LIMIT = -10000;
export const VALID_MUTATORS = Object.freeze(['permanent_flood', 'haunted_dorm', 'press_x2']);

const DEFAULT_ENDINGS = Object.freeze([
  {
    id: 'shutdown_bad',
    title: 'ปิดตำนานซอย 9',
    badge: 'ฉากจบวิกฤต',
    headline: 'ช็อกซอย 9! หอพักดังปิดตัวฟ้าผ่า หลังดราม่าถล่มหนักจนรับมือไม่ไหว',
    summary: 'ทั้งเสียงบ่น เพจแฉ และวิกฤตการเงินถาโถมจนต้องแขวนป้ายปิดกิจการ ถึงเวลาตั้งหลักเริ่มบทใหม่',
    canContinueEndless: false,
  },
  {
    id: 'mu_empire',
    title: 'อาณาจักรสายมูแห่งชาติ',
    badge: 'ฉากจบพิเศษ · สายมู',
    headline: 'ฮือฮาทั้งบาง! หอซอย 9 ผงาดแลนด์มาร์กสายมู คนแห่จองห้องข้ามปี',
    summary: 'ศาลเจ้าบนดาดฟ้าและบารมีประจำตึกเปลี่ยนเรื่องชวนขนลุกให้กลายเป็นจุดขายสุดปังตลอด 60 ปี',
    canContinueEndless: true,
  },
  {
    id: 'shady_tycoon',
    title: 'เจ้าพ่อหอสายเทา',
    badge: 'ฉากจบพิเศษ · เจ้าพ่อซอย 9',
    headline: 'เบื้องหลังเงินล้าน! เจ้าของหอซอย 9 เดินเกมลับสุดเฉียบ รอดทุกด่านตรวจตลอด 60 ปี',
    summary: 'บริหารทั้งค่าเช่าและดีลลับใต้โต๊ะได้เนียนกริบ กอบโกยเงินหอทะลุเป้าโดยไม่มีใครเอาผิดได้',
    canContinueEndless: true,
  },
  {
    id: 'grand_family',
    title: 'ตึกตระกูลใหญ่',
    badge: 'ฉากจบพิเศษ · ครอบครัวข้ามรุ่น',
    headline: 'อบอุ่นข้ามรุ่น! หอซอย 9 กลายเป็นบ้านใหญ่หลายชั่วอายุคน',
    summary: 'จากห้องเช่าธรรมดาสู่ชุมชนครอบครัวใหญ่ที่ลูกหลานเติบโตและอยู่เคียงข้างกันครบหลายรุ่น',
    canContinueEndless: true,
  },
  {
    id: 'viral_legend',
    title: 'หอไวรัลแตก',
    badge: 'ฉากจบพิเศษ · ยอดฮิตติดเทรนด์',
    headline: 'รีวิวพุ่งทะลุเพดาน! หอซอย 9 ครองแชมป์หอในฝันยอดฮิตติดเทรนด์',
    summary: 'ชื่อเสียงระดับท็อปและเรื่องเล่าประจำซอยทำให้หอแห่งนี้กลายเป็นตำนานที่ใครก็อยากย้ายเข้ามา',
    canContinueEndless: true,
  },
  {
    id: 'dream_dorm',
    title: 'หอในฝันแห่งซอย 9',
    badge: 'ฉากจบมาตรฐาน · สายดี',
    headline: '60 ปีแห่งความภูมิใจ! หอซอย 9 คว้ารางวัลหอพักน่าอยู่ประจำย่าน',
    summary: 'บริหารด้วยใจ คุมบรรยากาศลงตัว ลูกบ้านอยู่เย็นเป็นสุขและพร้อมอยู่ต่ออีกยาวนาน',
    canContinueEndless: true,
  },
]);

const DEFAULT_MUTATORS = Object.freeze([
  {
    id: 'permanent_flood',
    name: 'ซอยน้ำท่วมถาวร',
    shortName: 'ซอยน้ำท่วมถาวร',
    icon: 'rainy',
    desc: 'ฝนตกชุก น้ำท่วมซอย 9 บ่อยขึ้น 2 เท่า พร้อมค่าบำรุงส่วนกลางบานปลาย +20%',
  },
  {
    id: 'haunted_dorm',
    name: 'หอผีดุ',
    shortName: 'หอผีดุ',
    icon: 'candle',
    desc: 'เรื่องลี้ลับประจำห้องเด้งถี่ทุก 2 สัปดาห์ และลูกบ้านใหม่เปิดฉากมาใจหวิว (-6 อารมณ์)',
  },
  {
    id: 'press_x2',
    name: 'นักข่าวจ้องจับผิด x2',
    shortName: 'นักข่าว x2',
    icon: 'press',
    desc: 'เพจแฉจับตาทุกฝีก้าว ทุกเหตุการณ์ที่เพิ่มกระแสเพจแฉจะแรงขึ้นเป็น 2 เท่า',
  },
]);

export function getEndingsCatalog() {
  const list = Array.isArray(activeData.catalog?.ENDINGS) && activeData.catalog.ENDINGS.length > 0
    ? activeData.catalog.ENDINGS
    : DEFAULT_ENDINGS;
  return list;
}

export function getMutatorsCatalog() {
  const list = Array.isArray(activeData.catalog?.MUTATORS) && activeData.catalog.MUTATORS.length > 0
    ? activeData.catalog.MUTATORS
    : DEFAULT_MUTATORS;
  return list;
}

export function getMutatorMeta(mutatorId) {
  if (!mutatorId) return null;
  return getMutatorsCatalog().find((m) => m && m.id === mutatorId) || null;
}

export function applyPageRiskDelta(state, delta) {
  const d = safeNum(delta, 0);
  const scaled = (d > 0 && state?.mutator === 'press_x2') ? d * 2 : d;
  state.pageRisk = clamp(Math.round((safeNum(state.pageRisk, 0) + scaled) * 10) / 10, 0, 100);
  return state.pageRisk;
}

/** Single Source of Truth for furniture slot keys shared with save.js and catalog.json */
export const FURN_SLOTS = Object.freeze(['bed', 'cooling', 'window', 'decor', 'security', 'work', 'comfort', 'pet']);
export const ROOM_UPGRADE_KEYS = Object.freeze(['thick_wall', 'seal_door', 'sound_floor']);

/** 3-Season Calendar (1 in-game year = 48 weeks = 12 months, 16 weeks per season) */
export const SEASONS = Object.freeze({
  summer: { id: 'summer', name: 'หน้าร้อน', icon: 'summer', desc: 'ห้องไม่มีแอร์/พัดลมอารมณ์ตกไว · ค่าไฟส่วนกลางเพิ่ม +12% · สงกรานต์' },
  rainy: { id: 'rainy', name: 'หน้าฝน', icon: 'rainy', desc: 'ชั้นบนสุดเสี่ยงฝ้ารั่วซึม/อับชื้น · โซนซักอบ F1 โบนัส +30%' },
  cool: { id: 'cool', name: 'หน้าหนาว', icon: 'cool', desc: 'อารมณ์ดีขึ้น · จีบ/แต่งงานไว +35% · เคานต์ดาวน์ & วาเลนไทน์' },
});

export function getSeasonInfo(week = 1, mutator = null) {
  const w = Math.max(1, Math.floor(safeNum(week, 1)));
  const weekInYear = ((w - 1) % 48) + 1;
  let base;
  if (mutator === 'permanent_flood') {
    // 2x rainy weeks (32/48 weeks instead of 16/48)
    if (weekInYear <= 8) base = SEASONS.summer;
    else if (weekInYear <= 40) base = SEASONS.rainy;
    else base = SEASONS.cool;
  } else {
    if (weekInYear <= 16) base = SEASONS.summer;
    else if (weekInYear <= 32) base = SEASONS.rainy;
    else base = SEASONS.cool;
  }

  let festivalId = null;
  let festivalName = '';
  if (weekInYear >= 13 && weekInYear <= 16) {
    festivalId = 'songkran';
    festivalName = 'สงกรานต์';
  } else if (weekInYear === 39) {
    festivalId = 'valentine';
    festivalName = 'วาเลนไทน์';
  } else if (weekInYear >= 45 && weekInYear <= 48) {
    festivalId = 'countdown';
    festivalName = 'ปีใหม่';
  }
  return {
    ...base,
    weekInYear,
    isRainy: base.id === 'rainy',
    isFestival: Boolean(festivalId),
    festivalId,
    festivalName,
  };
}

/** Soi 9 Market Trends (rotates every 6-10 weeks) */
export const MARKET_TRENDS = Object.freeze({
  new_dorm_rival: {
    id: 'new_dorm_rival',
    name: 'หอใหม่เปิดตัดราคาปากซอย',
    shortName: 'หอใหม่ตัดราคา',
    effect: 'ใบสมัครลดลงชั่วคราว (-1 คน)',
    kind: 'warn',
  },
  transit_boom: {
    id: 'transit_boom',
    name: 'รถไฟฟ้า/ออฟฟิศเปิดใกล้ซอย',
    shortName: 'รถไฟฟ้าบูม',
    effect: 'ใบสมัครเพิ่ม (+1 คน) · ค่าเช่าตลาด +6%',
    kind: 'good',
  },
  crackdown_week: {
    id: 'crackdown_week',
    name: 'กวาดล้างสายเทาทั้งเขต',
    shortName: 'กวาดล้างทั้งเขต',
    effect: 'เพ่งเล็งจากสินบนขึ้นไว 2 เท่า (กดยุติรับสินบนหลบได้)',
    kind: 'danger',
  },
});

export function getMarketTrendInfo(state) {
  const id = state?.marketTrend?.id || 'transit_boom';
  const meta = MARKET_TRENDS[id] || MARKET_TRENDS.transit_boom;
  const untilWeek = Math.max(safeNum(state?.week, 1), Math.floor(safeNum(state?.marketTrend?.untilWeek, 8)));
  const remainWeeks = Math.max(0, untilWeek - safeNum(state?.week, 1));
  return { ...meta, untilWeek, remainWeeks };
}

/** Rare VIP Applicant Profiles (3 types) */
export const VIP_PROFILES = Object.freeze([
  {
    id: 'vip_youtuber',
    vipTag: 'VIP ยูทูบเบอร์',
    jobId: 'live_seller',
    shift: 'evening',
    traits: ['gossip', 'romantic'],
    rentBonus: 450,
    depositOffer: 2200,
    firstImpression: 'พกขาตั้งกล้องกับไมค์ไร้สาย ยิ้มกว้างพร้อมถ่ายรีวิวหอพักลงช่อง',
  },
  {
    id: 'vip_chef',
    vipTag: 'VIP เชฟตกอับ',
    jobId: 'street_chef',
    shift: 'evening',
    traits: ['home_cook', 'tidy'],
    rentBonus: 400,
    depositOffer: 2000,
    firstImpression: 'หิ้วกระเป๋าชุดมีดเชฟอย่างดี กลิ่นเครื่องเทศหอมติดเสื้อ สัญญาจะเก็บครัวเนี๊ยบ',
  },
  {
    id: 'vip_fortune',
    vipTag: 'VIP หมอดูคิวทอง',
    jobId: 'fortune_teller',
    shift: 'evening',
    traits: ['superstitious', 'quiet'],
    rentBonus: 500,
    depositOffer: 2600,
    firstImpression: 'ถือสำรับไพ่ห่อผ้าไหม ทักว่าหอนี้ฮวงจุ้ยดีอยู่แล้วรุ่ง เตรียมวางมัดจำก้อนโต',
  },
]);

/** Big Building-Wide Events (1x per 48 weeks per event) */
export const BIG_EVENTS = Object.freeze([
  {
    id: 'merit',
    name: 'ทำบุญตึก/เลี้ยงพระ',
    cost: 4500,
    desc: 'ล้างประวัติเสียทุกห้องในตึก · อารมณ์ทั้งตึก +10 · เพจแฉ -8% · เพ่งเล็ง -5%',
  },
  {
    id: 'mookata',
    name: 'ปาร์ตี้หมูกระทะดาดฟ้า',
    cost: 3500,
    desc: 'อารมณ์ทั้งตึก +14 · เร่งคู่จิ้น/แต่งงาน · เพจแฉ -5%',
  },
  {
    id: 'repaint',
    name: 'รีโนเวททาสีตึกใหญ่',
    cost: 6000,
    desc: 'ล้างความโทรมทุกห้องเหลือ 0 · เพจแฉ -12% · อารมณ์ทั้งตึก +8 · ดึงผู้สมัครเพิ่ม',
  },
]);

export function getF1AmenityTier(amenityId, level = 1) {
  const lv = clamp(Math.floor(safeNum(level, 1)), 1, 3);
  const item = (activeData.catalog.F1_AMENITIES || DEFAULT_DATA.catalog.F1_AMENITIES || []).find((a) => a.id === amenityId);
  if (!item) return null;
  if (Array.isArray(item.tiers) && item.tiers.length > 0) {
    const found = item.tiers.find((t) => t.level === lv) || item.tiers[0];
    return {
      id: item.id,
      baseCost: safeNum(item.cost, 0),
      level: found.level || lv,
      name: found.name || item.name,
      upgradeCost: safeNum(found.upgradeCost, lv === 2 ? 3500 : (lv === 3 ? 6500 : 0)),
      weeklyIncome: safeNum(found.weeklyIncome, item.weeklyIncome),
      moodBonus: safeNum(found.moodBonus, item.moodBonus),
      pageRiskReduce: safeNum(found.pageRiskReduce, item.pageRiskReduce || 0),
      applicantBonus: safeNum(found.applicantBonus, 0),
      laundryVibeMult: found.laundryVibeMult !== undefined ? safeNum(found.laundryVibeMult, 1) : 1,
      preventTheft: Boolean(found.preventTheft),
      shadyScanBoost: safeNum(found.shadyScanBoost, 0),
      desc: found.desc || item.desc || '',
    };
  }
  return {
    id: item.id,
    baseCost: safeNum(item.cost, 0),
    level: lv,
    name: item.name,
    upgradeCost: lv === 2 ? 3500 : (lv === 3 ? 6500 : 0),
    weeklyIncome: safeNum(item.weeklyIncome, 200),
    moodBonus: safeNum(item.moodBonus, 2),
    pageRiskReduce: safeNum(item.pageRiskReduce, 0),
    applicantBonus: 0,
    laundryVibeMult: 1,
    preventTheft: false,
    shadyScanBoost: 0,
    desc: item.desc || '',
  };
}

/**
 * Computes Dorm Identity automatically from current building state & history.
 */
export function computeDormIdentity(state) {
  const rooms = Object.values(state.rooms || {});
  const households = Object.values(state.households || {});
  const persons = Object.values(state.persons || {}).filter((p) => p && p.status === 'active');
  const activeBribeRooms = households.filter((h) => h.shadyDealActive).length;
  const amuletRooms = rooms.filter((r) => r.furniture?.decor === 'decor_amulet').length;
  const mysticCount = persons.filter((p) => (p.traits || []).includes('superstitious')).length;
  const familyHouseholds = households.filter((h) => (h.memberIds || []).length >= 2).length;
  const f1 = getFloorObj(state, 1);
  const f1MaxLv = Array.isArray(f1?.amenityLevels) ? Math.max(1, ...f1.amenityLevels.map((x) => safeNum(x, 1))) : 1;
  const keycardFloors = (state.floors || []).filter((f) => f.hasKeycard).length;
  const upgradeCount = rooms.reduce((sum, r) => {
    const up = r.upgrades || {};
    return sum + (up.thick_wall ? 1 : 0) + (up.seal_door ? 1 : 0) + (up.sound_floor ? 1 : 0);
  }, 0);

  if (activeBribeRooms >= 2 || safeNum(state.heat, 0) >= 50 || safeNum(state.stats?.totalBribeCollected, 0) >= 12000) {
    return {
      id: 'shady_legend',
      name: 'หอสีเทาในตำนาน',
      icon: 'shades',
      desc: 'ชื่อเสียงเลื่องลือในวงการสายดึก ดึงดูดผู้สมัครเงินหนาและสายเทาเข้าหอมากขึ้น',
    };
  }
  if (amuletRooms >= 2 || mysticCount >= 2) {
    return {
      id: 'mystic_hub',
      name: 'หอสายมูประจำซอย',
      icon: 'amulet',
      desc: 'ยันต์แน่นทุกชั้น ดึงดูดลูกบ้านสายมูและช่วยกันดราม่าเพจแฉได้ดีกว่าปกติ',
    };
  }
  if ((safeNum(state.stats?.marriages, 0) + safeNum(state.stats?.births, 0)) >= 2 || familyHouseholds >= 2) {
    return {
      id: 'warm_family',
      name: 'หอครอบครัวอบอุ่น',
      icon: 'house',
      desc: 'บรรยากาศเป็นกันเอง ดึงดูดผู้สมัครรักสงบ/โรแมนติก และลูกบ้านอารมณ์ดีขึ้น',
    };
  }
  if (f1MaxLv >= 2 || keycardFloors >= 1 || upgradeCount >= 2) {
    return {
      id: 'premium_soi',
      name: 'หอพรีเมียมปากซอย',
      icon: 'sparkle',
      desc: 'ระบบความปลอดภัยและส่วนกลางจัดเต็ม ดึงดูดผู้สมัครรายได้ดีและจ่ายค่าเช่าตรงเวลา',
    };
  }
  return {
    id: 'new_dorm',
    name: 'หอพักน้องใหม่ซอย 9',
    icon: 'building',
    desc: 'กำลังสร้างชื่อในซอย 9 พัฒนาตึกและสไตล์การบริหารเพื่อปลดล็อกฉายาเฉพาะตัว',
  };
}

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
      upkeepPerFurniture: 110,
      monthlyRepairBase: 350,
      monthlyRepairPerRoom: 140,
    },
    ROOM_TIERS: {
      1: { level: 1, width: 1, maxOccupants: 3, buildCost: 3200, baseRent: 2300, label: 'ห้องเดี่ยว Lv.1' },
      2: { level: 2, width: 2, maxOccupants: 4, buildCost: 5800, upgradeCost: 3800, baseRent: 3950, label: 'ห้องคู่ Lv.2' },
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
  banter: {
    version: '0.3.1',
    maxLineLength: 26,
    pairs: [
      { id: 'f1_fallback_1', category: 'F1', lineA: 'เครื่องนี้ปั่นเสร็จยัง', lineB: 'อีก 5 นาทีจ้า' },
      { id: 'sec_fallback_1', category: 'gossip_secret', lineA: 'เมื่อคืนได้ยินเสียงแปลกปะ', lineB: 'ชู่ว เดี๋ยวนิติได้ยิน', secret: true },
    ],
  },
  soi: { guests: [], arcs: [] },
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
    banter: loaded.banter || DEFAULT_DATA.banter,
    soi: loaded.soi || DEFAULT_DATA.soi,
    soi9: loaded.soi9 || EMPTY_SOI9_DATA,
    secrets: loaded.secrets || EMPTY_SECRETS_DATA,
    whatsNew: loaded.whatsNew || DEFAULT_DATA.whatsNew,
  };
  return activeData;
}

export function getBanterData() {
  return activeData.banter || DEFAULT_DATA.banter;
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

export function hasActiveSecretTrait(person) {
  if (!person || !person.secretTrait) return false;
  return safeNum(person.age, 0) >= 20;
}

export function compareRoomsByFloorSlot(a, b) {
  const fa = safeNum(a?.floor, 0);
  const fb = safeNum(b?.floor, 0);
  if (fa !== fb) return fa - fb;
  const sa = safeNum(a?.slot, 0);
  const sb = safeNum(b?.slot, 0);
  if (sa !== sb) return sa - sb;
  return String(a?.id || '').localeCompare(String(b?.id || ''));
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

export const VALID_VEHICLE_TYPES = Object.freeze(['scooter', 'sedan', 'pickup']);
export const VEHICLE_LABELS = Object.freeze({
  scooter: 'มอเตอร์ไซค์',
  sedan: 'รถเก๋ง',
  pickup: 'รถกระบะ',
});
export const VALID_CURB_POLICIES = Object.freeze(['allow', 'warn', 'fine']);
export const CURB_GRACE_QUOTA = 1;
export const DEFAULT_PARKING_FEE = 450;
export const PARKING_CAPACITY_BY_LEVEL = Object.freeze({ 1: 10, 2: 25, 3: 50 });
export const MAX_WEEKLY_CURB_RISK_ADD = 18;
export const MAX_WEEKLY_CURB_FINE_VEHICLES = 6;

export function deriveVehicleType(seedKey, jobId, age = 25) {
  if (safeNum(age, 25) < 18) return null;
  const h = chatStableHash(`veh:${String(seedKey || '')}:${String(jobId || '')}`) % 100;
  switch (jobId) {
    case 'delivery_rider':
      return h < 85 ? 'scooter' : null;
    case 'street_chef':
      return h < 45 ? 'pickup' : (h < 70 ? 'scooter' : null);
    case 'freelance_dev':
      return h < 40 ? 'sedan' : (h < 60 ? 'scooter' : null);
    case 'live_seller':
      return h < 35 ? 'sedan' : (h < 60 ? 'pickup' : null);
    case 'office_clerk':
      return h < 30 ? 'sedan' : (h < 55 ? 'scooter' : null);
    case 'fortune_teller':
      return h < 30 ? 'sedan' : (h < 50 ? 'scooter' : null);
    case 'night_guard':
      return h < 45 ? 'scooter' : null;
    case 'barista':
      return h < 30 ? 'scooter' : (h < 40 ? 'sedan' : null);
    default:
      return h < 30 ? 'sedan' : (h < 50 ? 'scooter' : null);
  }
}

export function getParkingAmenities(state) {
  const list = Array.isArray(state?.communal?.B1) ? state.communal.B1 : [];
  return list.filter((it) => it && it.id === 'parking');
}

export function getParkingAmenity(state) {
  const list = getParkingAmenities(state);
  return list[0] || null;
}

export function getMaxParkingLevel(state) {
  const list = getParkingAmenities(state);
  if (!list.length) return 0;
  let maxLv = 1;
  for (const it of list) {
    const lv = clamp(Math.floor(safeNum(it.level, 1)), 1, 3);
    if (lv > maxLv) maxLv = lv;
  }
  return maxLv;
}

export function getParkingCapacity(state) {
  const list = getParkingAmenities(state);
  if (!list.length) return 0;
  let total = 0;
  for (const park of list) {
    const lv = clamp(Math.floor(safeNum(park.level, 1)), 1, 3);
    total += PARKING_CAPACITY_BY_LEVEL[lv] || 10;
  }
  return total;
}

export function getParkingBayIds(state) {
  const cap = getParkingCapacity(state);
  if (cap <= 0) return [];
  const out = [];
  for (let i = 1; i <= cap; i += 1) out.push(`P${i}`);
  return out;
}

export function getParkingOccupancy(state) {
  const cap = getParkingCapacity(state);
  const assign = state?.parking?.assignments || {};
  let used = 0;
  for (const pid of Object.values(assign)) {
    if (typeof pid === 'string' && pid) used += 1;
  }
  return { used, capacity: cap, free: Math.max(0, cap - used) };
}

export function getParkingBudgetCap(person, parkingLevel = 1) {
  const vt = person?.vehicleType;
  if (!VALID_VEHICLE_TYPES.includes(vt)) return 0;
  const base = vt === 'pickup' ? 650 : (vt === 'sedan' ? 600 : 400);
  const job = (activeData.catalog?.JOBS || []).find((j) => j.id === person?.jobId);
  const jobInc = safeNum(job?.income, 1500);
  const incBonus = jobInc >= 1800 ? 150 : (jobInc >= 1600 ? 75 : 0);
  const lv = clamp(Math.floor(safeNum(parkingLevel, 1)), 1, 3);
  const lvBonus = lv >= 3 ? 300 : (lv === 2 ? 150 : 0);
  return base + incBonus + lvBonus;
}

export function pruneParkingAssignments(state) {
  if (!state || typeof state !== 'object') return state;
  const raw = state.parking && typeof state.parking === 'object' ? state.parking : {};
  const curWeek = Math.max(1, Math.floor(safeNum(state.week, 1)));
  const cleanActWeeks = {};
  if (raw.curbActionWeekByPerson && typeof raw.curbActionWeekByPerson === 'object') {
    for (const [pid, wVal] of Object.entries(raw.curbActionWeekByPerson)) {
      const wInt = Math.floor(safeNum(wVal, 0));
      const p = state.persons?.[pid];
      if (p && p.status === 'active' && wInt >= curWeek) {
        cleanActWeeks[pid] = wInt;
      }
    }
  }
  const parking = {
    assignments: {},
    monthlyFee: clamp(Math.round(safeNum(raw.monthlyFee, DEFAULT_PARKING_FEE)), 0, 2000),
    curbPolicy: VALID_CURB_POLICIES.includes(raw.curbPolicy) ? raw.curbPolicy : 'warn',
    curbPressureWeeks: Math.max(0, Math.floor(safeNum(raw.curbPressureWeeks, 0))),
    curbCooldownWeeks: Math.max(0, Math.floor(safeNum(raw.curbCooldownWeeks, 0))),
    curbRisk: clamp(Number(safeNum(raw.curbRisk, 0).toFixed(1)), 0, 100),
    curbActionWeekByPerson: cleanActWeeks,
  };
  const bayIds = getParkingBayIds(state);
  const cap = bayIds.length;
  const rawAssign = raw.assignments && typeof raw.assignments === 'object' ? raw.assignments : {};
  const seenPersons = new Set();

  // Preserve valid occupied slots (P1..P{cap} plus legacy P*b subslots) up to capacity; keep map sparse for small saves
  for (const bay of bayIds) {
    if (seenPersons.size >= cap) break;
    const subKey = `${bay}b`;
    const mainPid = typeof rawAssign[bay] === 'string' ? rawAssign[bay] : null;
    const subPid = typeof rawAssign[subKey] === 'string' ? rawAssign[subKey] : null;

    let cleanMain = null;
    if (mainPid && !seenPersons.has(mainPid)) {
      const p = state.persons?.[mainPid];
      if (p && p.status === 'active' && VALID_VEHICLE_TYPES.includes(p.vehicleType)) {
        cleanMain = mainPid;
        seenPersons.add(mainPid);
      }
    }
    if (cleanMain) {
      parking.assignments[bay] = cleanMain;
    }

    if (subPid && !seenPersons.has(subPid) && seenPersons.size < cap) {
      const sp = state.persons?.[subPid];
      const mainP = cleanMain ? state.persons?.[cleanMain] : null;
      const canPair = !mainP || mainP.vehicleType === 'scooter';
      if (sp && sp.status === 'active' && sp.vehicleType === 'scooter' && canPair) {
        seenPersons.add(subPid);
        if (!parking.assignments[bay]) {
          parking.assignments[bay] = subPid;
        } else {
          parking.assignments[subKey] = subPid;
        }
      }
    }
  }

  state.parking = parking;
  return state;
}

export function findCompatibleParkingSlot(state, vehicleType) {
  if (!VALID_VEHICLE_TYPES.includes(vehicleType)) return null;
  const bayIds = getParkingBayIds(state);
  if (bayIds.length === 0) return null;
  const assign = state?.parking?.assignments || {};
  const usedCount = Object.values(assign).filter((pid) => typeof pid === 'string' && pid).length;
  if (usedCount >= bayIds.length) return null;

  for (const bay of bayIds) {
    if (!assign[bay] && !assign[`${bay}b`]) return bay;
  }
  return null;
}

export function autoAssignEligibleParking(state) {
  const park = getParkingAmenity(state);
  if (!park) return 0;
  pruneParkingAssignments(state);
  const curFee = clamp(Math.round(safeNum(state.parking?.monthlyFee, DEFAULT_PARKING_FEE)), 0, 2000);
  const curb = getCurbParkedList(state);
  let moved = 0;
  for (const c of curb) {
    if (curFee <= c.budgetCap || (state.parking.curbPolicy === 'fine' && curFee <= c.budgetCap + 100)) {
      const freeSlot = findCompatibleParkingSlot(state, c.vehicleType);
      if (freeSlot) {
        state.parking.assignments[freeSlot] = c.personId;
        moved += 1;
      } else {
        break;
      }
    }
  }
  pruneParkingAssignments(state);
  return moved;
}

export function getCurbParkedList(state) {
  const park = getParkingAmenity(state);
  const parkLv = park ? getMaxParkingLevel(state) : 1;
  const assign = state?.parking?.assignments || {};
  const assignedSet = new Set(Object.values(assign).filter((pid) => typeof pid === 'string' && pid));
  const fee = clamp(Math.round(safeNum(state?.parking?.monthlyFee, DEFAULT_PARKING_FEE)), 0, 2000);
  const out = [];

  for (const room of Object.values(state?.rooms || {})) {
    if (!room?.householdId) continue;
    const hh = state.households?.[room.householdId];
    if (!hh) continue;
    for (const pid of hh.memberIds || []) {
      const p = state.persons?.[pid];
      if (!p || p.status !== 'active' || !VALID_VEHICLE_TYPES.includes(p.vehicleType)) continue;
      if (assignedSet.has(p.id)) continue;
      const budgetCap = getParkingBudgetCap(p, parkLv);
      const maxAcceptableFee = budgetCap + 150;
      const overBudgetForMove = Boolean(park && fee > maxAcceptableFee);
      const compatSlot = park ? findCompatibleParkingSlot(state, p.vehicleType) : null;
      const curWeek = Math.max(1, Math.floor(safeNum(state?.week, 1)));
      const actedThisWeek = Number(state?.parking?.curbActionWeekByPerson?.[p.id]) === curWeek;
      let reason = 'จอดชั่วคราวหน้าหอ';
      if (!park) reason = 'ยังไม่มีลานจอดรถ B1';
      else if (!compatSlot) reason = 'ช่องจอดใต้หอเต็ม';
      else if (fee > budgetCap) reason = 'ค่าจอดเกินงบ';
      out.push({
        personId: p.id,
        name: p.name,
        roomId: room.id,
        floor: room.floor,
        slot: room.slot,
        vehicleType: p.vehicleType,
        budgetCap,
        maxAcceptableFee,
        overBudgetForMove,
        actedThisWeek,
        canMoveToB1: Boolean(compatSlot && !overBudgetForMove),
        reason,
      });
    }
  }
  return out;
}

export function assignParkingSlot(state, slotId, personId) {
  const park = getParkingAmenity(state);
  if (!park) return { ok: false, error: 'NO_PARKING_ZONE', state };
  const p = state?.persons?.[personId];
  if (!p || p.status !== 'active' || !VALID_VEHICLE_TYPES.includes(p.vehicleType)) {
    return { ok: false, error: 'NO_VEHICLE', state };
  }
  const bayIds = getParkingBayIds(state);
  const isSub = typeof slotId === 'string' && slotId.endsWith('b');
  const baseBay = isSub ? slotId.slice(0, -1) : slotId;
  if (!bayIds.includes(baseBay)) return { ok: false, error: 'INVALID_SLOT', state };
  if (isSub && p.vehicleType !== 'scooter') {
    return { ok: false, error: 'SCOOTER_ONLY_SUBSLOT', state };
  }

  const next = cloneState(state);
  pruneParkingAssignments(next);
  const assign = next.parking.assignments;
  const alreadyAssigned = Object.values(assign).includes(personId);
  const usedCount = Object.values(assign).filter((pid) => typeof pid === 'string' && pid).length;
  if (!alreadyAssigned && usedCount >= bayIds.length && !assign[slotId]) {
    return { ok: false, error: 'PARKING_FULL', state };
  }

  for (const [k, v] of Object.entries(assign)) {
    if (v === personId) {
      delete assign[k];
    }
  }

  if (isSub) {
    const mainPid = assign[baseBay];
    const mainP = mainPid ? next.persons?.[mainPid] : null;
    if (mainP && mainP.vehicleType !== 'scooter') {
      return { ok: false, error: 'BAY_OCCUPIED_BY_CAR', state };
    }
    if (!mainPid) assign[baseBay] = personId;
    else assign[slotId] = personId;
  } else {
    if (p.vehicleType !== 'scooter' && assign[`${baseBay}b`]) {
      return { ok: false, error: 'BAY_HAS_PAIRED_SCOOTER', state };
    }
    assign[baseBay] = personId;
  }

  pruneParkingAssignments(next);
  pushLog(next, `จัดช่องจอด ${baseBay} ให้ ${p.name} (${VEHICLE_LABELS[p.vehicleType]})`, 'info');
  return { ok: true, state: next, slotId: isSub ? slotId : baseBay };
}

export function unassignParkingSlot(state, slotId) {
  const next = cloneState(state);
  pruneParkingAssignments(next);
  const assign = next.parking.assignments;
  if (!assign[slotId]) {
    return { ok: false, error: 'SLOT_EMPTY', state };
  }
  const pid = assign[slotId];
  delete assign[slotId];
  pruneParkingAssignments(next);
  const p = next.persons?.[pid];
  pushLog(next, `ยกเลิกช่องจอด ${slotId}${p ? ` ของ ${p.name}` : ''}`, 'info');
  return { ok: true, state: next };
}

export function setParkingFee(state, fee) {
  const num = Number(fee);
  if (!Number.isFinite(num)) return { ok: false, error: 'INVALID_FEE', state };
  const clamped = clamp(Math.round(num), 0, 2000);
  const next = cloneState(state);
  pruneParkingAssignments(next);
  next.parking.monthlyFee = clamped;
  pushLog(next, `ปรับค่าจอดรถ B1 เป็น ${clamped.toLocaleString()} บาท/เดือน`, 'info');
  return { ok: true, state: next, monthlyFee: clamped };
}

export function setCurbPolicy(state, policy) {
  if (!VALID_CURB_POLICIES.includes(policy)) return { ok: false, error: 'INVALID_POLICY', state };
  const next = cloneState(state);
  pruneParkingAssignments(next);
  next.parking.curbPolicy = policy;
  const labels = { allow: 'ปล่อยจอดฟรี', warn: 'เตือนก่อน', fine: 'ห้ามจอด-ปรับจริง' };
  pushLog(next, `เปลี่ยนนโยบายจอดหน้าหอเป็น "${labels[policy]}"`, 'info');
  return { ok: true, state: next, curbPolicy: policy };
}

export function resolveCurbVehicleAction(state, personId, action) {
  const p = state?.persons?.[personId];
  if (!p || p.status !== 'active' || !VALID_VEHICLE_TYPES.includes(p.vehicleType)) {
    return { ok: false, error: 'PERSON_NO_VEHICLE', state };
  }
  const curWeek = Math.max(1, Math.floor(safeNum(state?.week, 1)));
  const alreadyActed = Number(state?.parking?.curbActionWeekByPerson?.[personId]) === curWeek;

  if (action === 'move_b1') {
    const park = getParkingAmenity(state);
    if (!park) return { ok: false, error: 'NO_PARKING_ZONE', state };
    const parkLv = getMaxParkingLevel(state);
    const curFee = clamp(Math.round(safeNum(state?.parking?.monthlyFee, DEFAULT_PARKING_FEE)), 0, 2000);
    const maxAcceptable = getParkingBudgetCap(p, parkLv) + 150;
    if (curFee > maxAcceptable) {
      return { ok: false, error: 'OVER_BUDGET', state };
    }
    const slot = findCompatibleParkingSlot(state, p.vehicleType);
    if (!slot) return { ok: false, error: 'NO_FREE_BAY', state };
    const res = assignParkingSlot(state, slot, personId);
    if (!res.ok) return res;
    if (!alreadyActed) {
      res.state.parking.curbRisk = clamp(safeNum(res.state.parking.curbRisk, 0) - 8, 0, 100);
    }
    res.state.parking.curbActionWeekByPerson[personId] = curWeek;
    return { ok: true, state: res.state, action, slotId: slot };
  }
  if (action !== 'warn' && action !== 'fine') {
    return { ok: false, error: 'INVALID_ACTION', state };
  }
  if (alreadyActed) {
    return { ok: false, error: 'ALREADY_ACTED_THIS_WEEK', state };
  }
  const next = cloneState(state);
  pruneParkingAssignments(next);
  const targetP = next.persons[personId];
  next.parking.curbActionWeekByPerson[personId] = curWeek;
  if (action === 'warn') {
    targetP.mood = clamp(safeNum(targetP.mood, 60) - 3, 0, 100);
    next.parking.curbRisk = clamp(safeNum(next.parking.curbRisk, 0) - 10, 0, 100);
    pushLog(next, `เตือน ${targetP.name} เรื่องจอด${VEHICLE_LABELS[targetP.vehicleType]}หน้าหอ`, 'info');
    return { ok: true, state: next, action };
  }
  // action === 'fine': real cost/risk (mood -8, pageRisk +2%, curbRisk +3)
  next.cash = Math.round(safeNum(next.cash, 0) + 250);
  next.monthlyFineIncome = Math.round(safeNum(next.monthlyFineIncome, 0) + 250);
  next.stats.totalFinesCollected = safeNum(next.stats.totalFinesCollected, 0) + 250;
  targetP.mood = clamp(safeNum(targetP.mood, 60) - 8, 0, 100);
  next.pageRisk = clamp(safeNum(next.pageRisk, 0) + 2, 0, 100);
  next.parking.curbRisk = clamp(safeNum(next.parking.curbRisk, 0) + 3, 0, 100);
  pushLog(next, `ปรับจอดหน้าหอ ${targetP.name} (+250 บาท · อารมณ์ -8 · เพจแฉ +2%)`, 'event');
  return { ok: true, state: next, action };
}

export function resolveCurbDrama(state, choiceIndex) {
  if (state?.pendingEvent?.type !== 'curb_drama') {
    return { ok: false, error: 'NO_CURB_DRAMA', state };
  }
  const next = cloneState(state);
  pruneParkingAssignments(next);
  const idx = Math.floor(safeNum(choiceIndex, 0));
  if (idx === 0) {
    const payAmt = Math.min(400, Math.max(0, Math.round(safeNum(next.cash, 0))));
    next.cash = Math.max(0, Math.round(safeNum(next.cash, 0) - payAmt));
    next.monthlyEventExpense = Math.round(safeNum(next.monthlyEventExpense, 0) + payAmt);
    for (const p of Object.values(next.persons || {})) {
      if (p && p.status === 'active') p.mood = clamp(safeNum(p.mood, 60) + 2, 0, 100);
    }
    next.pageRisk = clamp(safeNum(next.pageRisk, 0) - 2, 0, 100);
    next.parking.curbRisk = clamp(safeNum(next.parking.curbRisk, 0) - 25, 0, 100);
    pushLog(next, `จัดระเบียบหน้าหอแบบประนีประนอม (-${payAmt.toLocaleString()} บาท · อารมณ์ +2 · เพจแฉ -2%)`, 'event');
  } else {
    next.cash = Math.round(safeNum(next.cash, 0) + 500);
    next.monthlyFineIncome = Math.round(safeNum(next.monthlyFineIncome, 0) + 500);
    next.stats.totalFinesCollected = safeNum(next.stats.totalFinesCollected, 0) + 500;
    for (const c of getCurbParkedList(next)) {
      const tp = next.persons?.[c.personId];
      if (tp && tp.status === 'active') tp.mood = clamp(safeNum(tp.mood, 60) - 8, 0, 100);
    }
    next.pageRisk = clamp(safeNum(next.pageRisk, 0) + 4, 0, 100);
    next.parking.curbRisk = clamp(safeNum(next.parking.curbRisk, 0) - 15, 0, 100);
    pushLog(next, 'ล็อกล้อและปรับรถจอดล้นหน้าหอ (+500 บาท · เพจแฉ +4%)', 'event');
  }
  next.pendingEvent = null;
  return { ok: true, state: next };
}

export function createInitialState(seedOrOpts = 20261221) {
  const isOpts = seedOrOpts && typeof seedOrOpts === 'object';
  const rawSeed = isOpts ? seedOrOpts.seed : seedOrOpts;
  const seed = (Number(rawSeed) || 20261221) >>> 0;
  const rawMutator = isOpts ? seedOrOpts.mutator : null;
  const mutator = VALID_MUTATORS.includes(rawMutator) ? rawMutator : null;
  const rand = createRand(seed);
  const hr = createHrRng(seed);
  const baseW = Math.max(5, Math.floor(safeNum(activeData.catalog.BUILDING.baseSlotsPerFloor, 5)));
  return {
    v: SAVE_VERSION,
    gameVersion: GAME_VERSION,
    mode: 'endless',
    seed,
    rngState: rand.getState(),
    hrRngState: hr.getState(),
    seq: 10,
    week: 1,
    cash: 18500,
    bribePool: 0,
    monthlyBribeIncome: 0,
    monthlyF1Income: 0,
    monthlyFineIncome: 0,
    heat: 0,
    pageRisk: 0,
    ratingPenaltyWeeks: 0,
    zoneDramaCooldown: 0,
    legacyEventCooldown: 0,
    majorEvent: null,
    majorEventCooldown: 0,
    viralWeeks: 0,
    rentDiscountWeeks: 0,
    staff: {
      guard: false,
      maid: false,
      tech: false,
    },
    mapRating: 4.2,
    moleRoomId: null,
    eavesdropCount: 0,
    lastEavesdropWeek: 0,
    eavesdropWeekCount: 0,
    lastMoleEavesdropWeek: 0,
    lastMajorEventId: null,
    decadeMilestonesSeen: [],
    decadeReports: [],
    endingReached: null,
    endlessMode: false,
    mutator,
    collection: {
      tenants: {},
      events: {},
      titles: {},
      relics: {},
    },
    equippedRelics: [],
    equippedTitleId: null,
    buildingTheme: 'classic',
    unlockedThemes: ['classic'],
    prestigeProps: {
      gateArch: false,
      luckyCat: false,
      customSign: false,
    },
    customDormName: sanitizeDormName(isOpts ? seedOrOpts.customDormName : ''),
    buildingWidth: baseW,
    dormRules: {
      allowPets: false,
      quietHours: false,
      strictScreen: false,
    },
    floors: [
      { floor: 1, kind: 'hub', hasStairs: true, hasElevator: false, hasKeycard: false, slots: baseW, amenities: Array(baseW).fill(null), amenityLevels: Array(baseW).fill(1) },
      { floor: 2, kind: 'residential', hasStairs: false, hasElevator: false, hasKeycard: false, slots: baseW },
    ],
    communal: {
      B1: [],
      R: [],
    },
    parking: {
      assignments: {},
      monthlyFee: DEFAULT_PARKING_FEE,
      curbPolicy: 'warn',
      curbPressureWeeks: 0,
      curbCooldownWeeks: 0,
      curbRisk: 0,
    },
    marketTrend: { id: 'transit_boom', untilWeek: 8 },
    activeQuests: [],
    bigEventLastWeek: { merit: 0, mookata: 0, repaint: 0 },
    annualAwards: [],
    rooms: {},
    households: {},
    persons: {},
    alumni: [],
    applicants: [],
    activeArc: null,
    completedArcs: [],
    soiArcWeeks: {},
    guestsMet: {},
    nextGuestWeek: 6,
    lastGuestId: null,
    soi9: createSoi9State(),
    secrets: createSecretsState(),
    recentBubbles: [],
    pendingEvent: null,
    lastBuildingEventId: null,
    lastMonthlyReport: null,
    discoveredChemistries: [],
    redeemedCodes: [],
    commemorativeBadges: [],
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
      legacyEventsResolved: 0,
      shadyActionsCount: 0,
      viralEventsWon: 0,
      bankruptWeeks: 0,
      bubblesResolved: 0,
      arcsCompleted: 0,
      stormReady: 0,
      policeRaids: 0,
      pageExposes: 0,
      shadyReveals: 0,
      questsCompleted: 0,
      bigEventsHosted: 0,
      alumniVisits: 0,
      zoneDramaCount: 0,
      legacyDramaCount: 0,
      chatInvestigateCount: 0,
      majorEventsTriggered: 0,
      staffHired: 0,
      molesCaught: 0,
      themesBought: 0,
      propsBought: 0,
      pinnedReviewWeek: 0,
    },
  };
}

export function pushLog(state, text, kind = 'info') {
  state.logs = [{ week: state.week, kind, text: String(text || '') }, ...(state.logs || [])].slice(0, 40);
}

export const CHAT_READONLY_NOTICE_KINDS = Object.freeze(['notice', 'interview', 'note', 'fine']);
export const CHAT_GROUP_LIMIT = 20;
export const CHAT_DM_LIMIT = 20;
export const CHAT_RECORD_LIMIT = 20;

export function isSystemChatNotice(msg) {
  if (!msg || typeof msg !== 'object') return true;
  const kind = String(msg.kind || 'info');
  if (msg.meta?.systemNotice) return true;
  if (CHAT_READONLY_NOTICE_KINDS.includes(kind)) return true;
  // Legacy saves before v0.3.10: pushChatNotice('info' | 'reveal' | 'crisis') had no sender/room/person target
  if (
    ['info', 'reveal', 'crisis'].includes(kind)
    && !msg.senderName
    && !msg.roomId
    && !msg.sourceRoomId
    && !msg.meta?.personId
  ) {
    return true;
  }
  return false;
}

export function isChatRecordNotice(msg) {
  if (!msg || typeof msg !== 'object') return false;
  const kind = String(msg.kind || 'info');
  return (
    kind === 'note'
    || kind === 'fine'
    || kind === 'interview'
    || kind === 'notice'
    || (kind === 'info' && isSystemChatNotice(msg))
  );
}

/**
 * Single Source of Truth for 2-channel Juristic Chat routing ('group' | 'dm').
 * - 'dm': 1-on-1 rent deferral/chase, move threats, personal quests, secret whispers/deals, rent defaults.
 * - 'group': common-area drama, cross-room gossip/complaints, praise, system notices/fines.
 */
export function resolveChatChannel(msg) {
  if (!msg || typeof msg !== 'object') return 'group';
  if (isSystemChatNotice(msg)) return 'group';
  if (msg.channel === 'dm' || msg.meta?.channel === 'dm') return 'dm';
  if (msg.channel === 'group' || msg.meta?.channel === 'group') return 'group';
  const kind = String(msg.kind || 'info');
  if (['rent_defer', 'move_threat', 'quest', 'gossip'].includes(kind)) return 'dm';
  const meta = msg.meta && typeof msg.meta === 'object' ? msg.meta : {};
  const text = String(msg.text || '');
  if (kind === 'info' && (meta.subKind === 'rent_default' || text.includes('ค้างไว้ก่อน') || text.includes('เบี้ยว'))) {
    return 'dm';
  }
  return 'group';
}

function isChatEntryPending(msg) {
  if (!msg || typeof msg !== 'object') return false;
  if (msg.kind === 'rent_defer') return msg.actionState === 'pending';
  if (msg.kind === 'quest') return msg.actionState === 'pending' || msg.actionState === 'accepted';
  if (isSystemChatNotice(msg)) return false;
  return msg.threadStatus !== 'resolved' && getChatActionProfile(msg) !== 'none';
}

/**
 * Prunes chat list with separate quotas for Group (20), DM (20), and Records (20)
 * to keep saves compact (<60KB) while never dropping pending/active DM or group threads before resolved ones.
 */
export function pruneChatList(list) {
  const src = Array.isArray(list) ? list : [];
  if (src.length === 0) return [];
  const keepIndices = new Set();
  const buckets = { group: [], dm: [], record: [] };
  for (let i = 0; i < src.length; i += 1) {
    const m = src[i];
    if (!m || typeof m !== 'object') continue;
    if (isChatRecordNotice(m)) {
      buckets.record.push(i);
    } else if (resolveChatChannel(m) === 'dm') {
      buckets.dm.push(i);
    } else {
      buckets.group.push(i);
    }
  }
  const selectBucket = (indices, limit) => {
    const pending = [];
    const settled = [];
    for (const idx of indices) {
      if (isChatEntryPending(src[idx])) pending.push(idx);
      else settled.push(idx);
    }
    const chosen = [...pending.slice(0, limit), ...settled.slice(0, Math.max(0, limit - Math.min(pending.length, limit)))];
    for (const idx of chosen) keepIndices.add(idx);
  };
  selectBucket(buckets.dm, CHAT_DM_LIMIT);
  selectBucket(buckets.group, CHAT_GROUP_LIMIT);
  for (const idx of buckets.record.slice(0, CHAT_RECORD_LIMIT)) keepIndices.add(idx);
  return src.filter((_, i) => keepIndices.has(i));
}

export function hasPinnedReviewThisWeek(state) {
  const curWeek = Math.max(1, Math.floor(safeNum(state?.week, 1)));
  if (safeNum(state?.stats?.pinnedReviewWeek, 0) === curWeek) return true;
  const chats = Array.isArray(state?.chats) ? state.chats : [];
  return chats.some((c) => Array.isArray(c?.replies) && c.replies.some(
    (r) => r && r.senderRole === 'juristic' && safeNum(r.week, 0) === curWeek && r.badge === 'ปักหมุดรีวิว'
  ));
}

export function getChatActionProfile(msg) {
  if (!msg || typeof msg !== 'object') return 'none';
  if (isSystemChatNotice(msg)) return 'none';
  if (msg.threadStatus === 'resolved') return 'none';
  const kind = String(msg.kind || 'info');
  if (kind === 'quest' || kind === 'rent_defer') return 'none';
  const curTurns = Math.max(0, Math.floor(safeNum(msg.replyTurns, 0)));
  if (curTurns >= CHAT_MAX_REPLY_TURNS) return 'none';

  const text = String(msg.text || '');
  const meta = msg.meta && typeof msg.meta === 'object' ? msg.meta : {};
  const zoneEventId = String(meta.zoneEventId || '');
  const subKind = String(meta.subKind || '');

  // Praise / positive threads (never allow warn or investigate)
  if (kind === 'praise' || kind === 'alumni_visit') return 'praise';
  if (
    kind === 'zone_drama'
    && (zoneEventId === 'zone_furn_aquarium_condo'
      || meta.tone === 'positive'
      || text.includes('ตู้ปลาคริสตัล')
      || text.includes('บรรยากาศหออบอุ่น'))
  ) {
    return 'praise';
  }
  if (
    kind === 'legacy_drama'
    && meta.legacyType !== 'cross_gen'
    && (meta.tone === 'positive' || text.includes('อบอุ่นใจ') || text.includes('(+2)'))
  ) {
    return 'praise';
  }

  // Gossip whisper threads
  if (kind === 'gossip') return 'gossip';

  // Maintenance / facility care threads (no warn)
  if (kind === 'complaint' && msg.chemId === 'laundry_vibe') return 'maintenance';
  if (kind === 'info' && (subKind === 'rain_leak' || text.includes('ฝนตกหนัก') || text.includes('ซึม'))) {
    return 'maintenance';
  }
  if (
    kind === 'zone_drama'
    && (['zone_f1_malfunction', 'zone_r_solar_birds', 'zone_b1_workshop_tools'].includes(zoneEventId)
      || text.includes('ตู้ส่วนกลางชั้น 1 รวน')
      || text.includes('แผงโซลาร์เซลล์')
      || text.includes('คลังช่าง B1'))
  ) {
    return 'maintenance';
  }

  // Mystery / theft / room_history / reveal / crisis
  if (kind === 'legacy_drama' && meta.legacyType !== 'cross_gen' && !text.includes('ฝากกุญแจ')) {
    return 'mystery';
  }
  if (kind === 'complaint' && msg.chemId === 'theft') return 'mystery';
  if (kind === 'reveal' || kind === 'crisis') return 'mystery';

  // Rule violation / housekeeping / rent default
  if (
    kind === 'zone_drama'
    && (['zone_b1_storage_leak', 'zone_b1_waste_sort', 'zone_r_koi_splash'].includes(zoneEventId)
      || text.includes('หน้าห้องเก็บของ B1')
      || text.includes('ห้องคัดแยกขยะ B1')
      || text.includes('บ่อปลาคาร์ป'))
  ) {
    return 'violation';
  }
  if (kind === 'info' && (subKind === 'rent_default' || text.includes('ค้างไว้ก่อน') || text.includes('เบี้ยว'))) {
    return 'violation';
  }

  // Remaining disputes: wall_noise, thin_wall_spy, smell_leak, heavy_footsteps, move_threat, cross_gen, remaining zone_drama
  if (kind === 'complaint' || kind === 'move_threat' || kind === 'legacy_drama' || kind === 'zone_drama') {
    return 'dispute';
  }
  return 'maintenance';
}

export function getChatActionSpecs(state, msg) {
  const profile = getChatActionProfile(msg);
  if (profile === 'none') return [];
  const cash = safeNum(state?.cash, 0);
  const kind = String(msg?.kind || '');
  const text = String(msg?.text || '');
  const meta = msg?.meta && typeof msg.meta === 'object' ? msg.meta : {};
  const zoneEventId = String(meta.zoneEventId || '');
  const isAlumniVisit = kind === 'alumni_visit';
  const isAlreadyTense = Boolean(msg?.threadStatus === 'tense' || msg?.escalated);
  const isWorkshopTools = kind === 'zone_drama' && (zoneEventId === 'zone_b1_workshop_tools' || text.includes('คลังช่าง B1'));
  const isRentDefault = kind === 'info' && (meta.subKind === 'rent_default' || text.includes('ค้างไว้ก่อน') || text.includes('เบี้ยว'));
  const isTheft = kind === 'complaint' && msg?.chemId === 'theft';
  const isRoomHistory = kind === 'legacy_drama' && meta.legacyType !== 'cross_gen' && !text.includes('ฝากกุญแจ');

  // Public communal/staff modifiers (never leaks hidden secretTrait or moleRoomId)
  const b1List = Array.isArray(state?.communal?.B1) ? state.communal.B1 : [];
  const rList = Array.isArray(state?.communal?.R) ? state.communal.R : [];
  const f1Amenities = Array.isArray(getFloorObj(state, 1)?.amenities) ? getFloorObj(state, 1).amenities : [];
  const hasShrine = rList.some((it) => it && it.id === 'shrine');
  const hasStorage = b1List.some((it) => it && it.id === 'storage');
  const hasParking = b1List.some((it) => it && it.id === 'parking');
  const hasF1Lounge = f1Amenities.includes('cafe') || f1Amenities.includes('study_lounge');
  const hasMaid = Boolean(state?.staff?.maid) || Boolean(getEquippedRelicBonuses(state).investigateBoost);

  const treatRiskDrop = hasShrine ? 2 : 1;
  const careMoodAdd = hasF1Lounge ? 4 : 3;
  const careRiskDrop = hasShrine ? 2 : 1;
  const voucherRiskDrop = 3 + (hasShrine ? 1 : 0);
  const warnHeatDrop = (hasStorage || hasParking) ? 3 : 2;
  const warnMoodPenalty = (hasStorage || hasParking) ? 3 : 4;
  const mediatePushRisk = hasShrine ? 1 : 2;
  const invHeatDrop = hasMaid ? 3 : 2;
  const invTheftRiskDrop = hasMaid ? 3 : 2;

  const mkVoucher = () => ({
    id: 'voucher',
    label: `สลิปปลอบใจ (${CHAT_VOUCHER_COST})`,
    effectText: `-${CHAT_VOUCHER_COST} บ. · อารมณ์ +8 · นักข่าว -${voucherRiskDrop}%`,
    cost: CHAT_VOUCHER_COST,
    tone: 'warm',
    disabled: cash < CHAT_VOUCHER_COST,
    disabledReason: cash < CHAT_VOUCHER_COST ? `เงินหอไม่พอ (${CHAT_VOUCHER_COST} บาท)` : '',
  });
  const mkInvestigate = () => ({
    id: 'investigate',
    label: `สืบต้นตอ (${CHAT_INVESTIGATE_COST})`,
    effectText: isTheft
      ? `-${CHAT_INVESTIGATE_COST} บ. · นักข่าว -${invTheftRiskDrop}% · อารมณ์ +1`
      : `-${CHAT_INVESTIGATE_COST} บ. · ตำรวจ -${invHeatDrop}% · นักข่าว -3%`,
    cost: CHAT_INVESTIGATE_COST,
    tone: 'warm',
    disabled: cash < CHAT_INVESTIGATE_COST,
    disabledReason: cash < CHAT_INVESTIGATE_COST ? `เงินหอไม่พอ (${CHAT_INVESTIGATE_COST} บาท)` : '',
  });
  const mkAck = () => ({
    id: 'ack',
    label: 'รับทราบ & ปิดเธรด',
    effectText: 'ปิดเธรด · ไม่เปลี่ยนค่า',
    cost: 0,
    tone: 'neutral',
    disabled: false,
    disabledReason: '',
  });
  const mkCareRoom = () => ({
    id: 'care_room',
    label: 'รับเรื่อง & ดูแลห้อง',
    effectText: `อารมณ์ +${careMoodAdd} · นักข่าว -${careRiskDrop}%`,
    cost: 0,
    tone: 'positive',
    disabled: false,
    disabledReason: '',
  });
  const mkRemind = () => ({
    id: 'remind',
    label: 'ประกาศเตือนในกลุ่ม',
    effectText: isRentDefault ? 'ตำรวจ -1%' : 'อารมณ์ +1 · นักข่าว -1%',
    cost: 0,
    tone: 'neutral',
    disabled: false,
    disabledReason: '',
  });
  const mkMediate = () => ({
    id: 'mediate',
    label: 'ไกล่เกลี่ย',
    effectText: isAlreadyTense
      ? `เรื่องตึงต่อ · นักข่าว +${mediatePushRisk}%`
      : `อารมณ์ +${careMoodAdd} · นักข่าว -${careRiskDrop}%`,
    cost: 0,
    tone: 'positive',
    disabled: false,
    disabledReason: '',
  });
  const mkWarn = () => ({
    id: 'warn',
    label: 'ออกใบเตือน',
    effectText: isAlreadyTense
      ? `ตำรวจ -${warnHeatDrop}% · นักข่าว +1% · อารมณ์ -${warnMoodPenalty}`
      : `ตำรวจ -${warnHeatDrop}% · อารมณ์ -${warnMoodPenalty}`,
    cost: 0,
    tone: 'danger',
    disabled: false,
    disabledReason: '',
  });

  if (profile === 'praise') {
    const pinned = hasPinnedReviewThisWeek(state);
    return [
      {
        id: 'thank',
        label: 'ขอบคุณ & กดใจ',
        effectText: isAlumniVisit ? 'นักข่าว -1%' : 'อารมณ์ +3 · นักข่าว -1%',
        cost: 0,
        tone: 'positive',
        disabled: false,
        disabledReason: '',
      },
      {
        id: 'treat',
        label: `เลี้ยงน้ำ/คูปอง (${CHAT_TREAT_COST})`,
        effectText: isAlumniVisit
          ? `-${CHAT_TREAT_COST} บ. · นักข่าว -${treatRiskDrop}%`
          : `-${CHAT_TREAT_COST} บ. · อารมณ์ +4 · นักข่าว -${treatRiskDrop}%`,
        cost: CHAT_TREAT_COST,
        tone: 'warm',
        disabled: cash < CHAT_TREAT_COST,
        disabledReason: cash < CHAT_TREAT_COST ? `เงินหอไม่พอ (${CHAT_TREAT_COST} บาท)` : '',
      },
      {
        id: 'pin_review',
        label: pinned ? 'ปักหมุดแล้ว (ส.นี้)' : 'ปักหมุดรีวิว',
        effectText: isAlumniVisit ? 'นักข่าว -2% (1 ครั้ง/ส.)' : 'อารมณ์ +2 · นักข่าว -2%',
        cost: 0,
        tone: 'positive',
        disabled: pinned,
        disabledReason: pinned ? 'ใช้สิทธิ์ปักหมุดรีวิวสัปดาห์นี้แล้ว (1 ครั้ง/สัปดาห์)' : '',
      },
      mkAck(),
    ];
  }

  if (profile === 'gossip') {
    return [
      mkInvestigate(),
      {
        id: 'thank',
        label: 'ขอบคุณ & กดใจ',
        effectText: 'อารมณ์สายข่าว +2',
        cost: 0,
        tone: 'positive',
        disabled: false,
        disabledReason: '',
      },
    ];
  }

  if (profile === 'maintenance') {
    const list = [mkCareRoom()];
    if (isWorkshopTools) list.push(mkRemind());
    list.push(mkVoucher(), mkAck());
    return list;
  }

  if (profile === 'mystery') {
    if (isTheft) {
      return [mkInvestigate(), mkCareRoom(), mkVoucher(), mkAck()];
    }
    if (isRoomHistory) {
      return [mkCareRoom(), mkInvestigate(), mkVoucher(), mkAck()];
    }
    return [mkMediate(), mkWarn(), mkVoucher(), mkInvestigate()];
  }

  if (profile === 'violation') {
    if (isRentDefault) {
      return [mkRemind(), mkWarn(), mkAck()];
    }
    return [mkRemind(), mkWarn(), mkVoucher(), mkAck()];
  }

  // Default: 'dispute'
  return [mkMediate(), mkWarn(), mkVoucher(), mkInvestigate()];
}

export const ROOM_PEEK_ITEM_IDS = Object.freeze(['sec_cctv', 'sec_peephole']);

export function hasRoomPeekAccess(state, room) {
  if (!room || typeof room !== 'object') return false;
  if (ROOM_PEEK_ITEM_IDS.includes(room.furniture?.security)) return true;
  if (safeNum(room.inspectedWeek, 0) > 0 && safeNum(room.inspectedWeek, 0) === safeNum(state?.week, 1)) return true;
  return false;
}

/**
 * Deterministic room privacy / lights-off state ('open' | 'lights_off' | 'curtain_shady').
 * - Rooms with sec_cctv or sec_peephole (or inspected this week) stay 'open' (peeking vision).
 * - At night, shady rooms pull curtains ('curtain_shady') and sleeping normal rooms turn lights off ('lights_off'),
 *   allowing the renderer to skip updating actors & pets inside darkened rooms (Zero Rebake, 0 RNG drift).
 */
export function getRoomCurtainState(state, room, timeOfDay = 'morning') {
  if (!state || !room || !room.householdId) return 'open';
  if (hasRoomPeekAccess(state, room)) return 'open';
  const hh = state.households?.[room.householdId];
  if (!hh || !Array.isArray(hh.memberIds) || hh.memberIds.length === 0) return 'open';
  const members = hh.memberIds
    .map((pid) => state.persons?.[pid])
    .filter((p) => p && p.status === 'active');
  if (members.length === 0) return 'open';
  const hasShady = members.some((p) => Boolean(p.secretTrait));

  if (timeOfDay === 'night') {
    if (hasShady) return 'curtain_shady';
    const isLotteryEve = state.majorEvent?.id === 'lottery_frenzy' && safeNum(state.majorEvent?.stage, 1) === 1;
    if (isLotteryEve) {
      const hasLotteryRitual = members.some((p) => p.trait === 'superstitious')
        || room.furniture?.decor === 'decor_amulet';
      if (hasLotteryRitual) return 'curtain_shady';
    }
    const isShareHostMid = state.majorEvent?.id === 'share_circle'
      && safeNum(state.majorEvent?.stage, 1) === 2
      && state.majorEvent?.hostRoomId === room.id;
    if (isShareHostMid) {
      return 'curtain_shady';
    }
    const jobs = getGameData()?.catalog?.JOBS || [];
    const anyNightWorker = members.some((p) => {
      if (!p.jobId) return false;
      const job = jobs.find((j) => j.id === p.jobId);
      return job?.shift === 'night';
    });
    return anyNightWorker ? 'open' : 'lights_off';
  }

  if (hasShady && room.furniture?.window) {
    return 'curtain_shady';
  }
  return 'open';
}

export function getOverdueRentRooms(state) {
  const rooms = state?.rooms && typeof state.rooms === 'object' ? Object.values(state.rooms) : [];
  const out = [];
  for (const room of rooms) {
    if (!room || !room.householdId) continue;
    const hh = state.households?.[room.householdId];
    if (!hh) continue;
    const arrears = Math.max(0, Math.floor(safeNum(hh.rentArrears, 0)));
    if (arrears <= 0) continue;
    const memberNames = (Array.isArray(hh.memberIds) ? hh.memberIds : [])
      .map((pid) => state.persons?.[pid])
      .filter((p) => p && p.status === 'active')
      .map((p) => p.name);
    out.push({
      roomId: room.id,
      floor: Math.max(1, Math.floor(safeNum(room.floor, 2))),
      slot: Math.max(0, Math.floor(safeNum(room.slot, 0))),
      level: Math.max(1, Math.floor(safeNum(room.level, 1))),
      arrears,
      memberNames,
      rent: getRoomRent(state, room.id),
      hasPendingDefer: Boolean(hh.pendingRentDefer),
    });
  }
  out.sort((a, b) => (b.arrears - a.arrears) || (a.floor - b.floor) || (a.slot - b.slot));
  return out;
}

export function canReplyJuristicChat(msg) {
  return getChatActionProfile(msg) !== 'none';
}

export function pushChat(state, opts) {
  const kind = String(opts?.kind || 'info');
  const isSysNotice = isSystemChatNotice({
    kind,
    senderName: String(opts?.senderName || ''),
    roomId: opts?.roomId || null,
    sourceRoomId: opts?.sourceRoomId || null,
    meta: opts?.meta || null,
  });
  const defaultStatus = !isSysNotice && ['complaint', 'gossip', 'move_threat', 'reveal', 'crisis', 'zone_drama', 'legacy_drama'].includes(kind)
    ? 'pending'
    : null;
  const entryBase = {
    id: nextId(state, 'msg'),
    week: state.week,
    kind,
    zoneId: ['B1', 'F1', 'R', 'FURN'].includes(opts?.zoneId) ? opts.zoneId : null,
    senderName: String(opts?.senderName || ''),
    roomId: opts?.roomId || null,
    sourceRoomId: opts?.sourceRoomId || null,
    chemId: opts?.chemId || null,
    text: String(opts?.text || ''),
    read: false,
    escalated: Boolean(opts?.escalated),
    actionState: opts?.actionState || null,
    threadStatus: isSysNotice ? null : (opts?.threadStatus || defaultStatus),
    replyTurns: Math.max(0, Math.floor(safeNum(opts?.replyTurns, 0))),
    replies: Array.isArray(opts?.replies) ? opts.replies.slice(-8) : [],
    meta: opts?.meta ? { ...opts.meta } : null,
  };
  const entry = {
    ...entryBase,
    channel: resolveChatChannel({ ...entryBase, channel: opts?.channel }),
  };
  const current = Array.isArray(state.chats) ? state.chats : (Array.isArray(state.chatNotices) ? state.chatNotices : []);
  state.chats = pruneChatList([entry, ...current]);
  state.chatNotices = state.chats;
  return entry;
}

function pushChatNotice(state, kind, text, extra = null) {
  const extraMeta = extra?.meta && typeof extra.meta === 'object' ? extra.meta : {};
  return pushChat(state, {
    kind,
    text,
    threadStatus: null,
    ...(extra || {}),
    meta: { ...extraMeta, systemNotice: true },
  });
}

export function markChatNoticesRead(state) {
  const next = cloneState(state);
  const list = Array.isArray(next.chats) ? next.chats : (Array.isArray(next.chatNotices) ? next.chatNotices : []);
  next.chats = list.map((m) => ({ ...m, read: true }));
  next.chatNotices = next.chats;
  return { ok: true, state: next };
}

const PET_BAN_ARC_IDS = new Set(['arc_duck_noise']);

function isPetRuleExempt(state, secretTrait) {
  return secretTrait === 'secret_pet' && Boolean(state?.dormRules?.allowPets);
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
  if (ruleKey === 'allowPets' && next.dormRules.allowPets) {
    if (next.activeArc && PET_BAN_ARC_IDS.has(next.activeArc.arcId)) {
      next.activeArc = null;
    }
    if (next.pendingEvent?.type === 'arc' && PET_BAN_ARC_IDS.has(next.pendingEvent.arcId)) {
      next.pendingEvent = null;
    }
    for (const r of Object.values(next.rooms || {})) {
      if (!r || !r.householdId || !r.lastClueWeek) continue;
      const hh = next.households?.[r.householdId];
      if (!hh) continue;
      const otherSecret = (hh.memberIds || []).some((pid) => {
        const p = next.persons?.[pid];
        return p && p.status === 'active' && hasActiveSecretTrait(p) && p.secretTrait !== 'secret_pet';
      });
      if (!otherSecret) r.lastClueWeek = 0;
    }
  }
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

/** Widest a dorm can be expanded to. Older saves that are already wider keep their full width. */
export function getMaxBuildingWidth() {
  return Math.max(5, Math.floor(safeNum(activeData.catalog.BUILDING.maxSlotsPerFloor, 10)));
}

export function canExpandBuildingWidth(state) {
  return getBuildingWidth(state) < getMaxBuildingWidth();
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
  if (!canExpandBuildingWidth(state)) return { ok: false, error: 'MAX_WIDTH', state };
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
      if (!Array.isArray(f.amenityLevels)) f.amenityLevels = [];
      while (f.amenityLevels.length < nextW) f.amenityLevels.push(1);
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

/**
 * Progressive Unlock Evaluator (v0.2.7):
 * Evaluates room tiers, family quota, and slot-based communal zones (B1/F1/R)
 * based on week/year, built rooms, elevator status, annual awards, and prerequisite structures.
 */
export function getUnlockStatus(state, targetId) {
  const id = String(targetId || '');
  const week = Math.max(1, Math.floor(safeNum(state?.week, 1)));
  const roomCount = Object.keys(state?.rooms || {}).length;
  const hasElevator = (state?.floors || []).some((f) => Boolean(f && f.hasElevator));
  const awardsCount = Array.isArray(state?.annualAwards) ? state.annualAwards.length : 0;
  const b1Items = Array.isArray(state?.communal?.B1) ? state.communal.B1 : [];
  const rItems = Array.isArray(state?.communal?.R) ? state.communal.R : [];
  const hasParking = b1Items.some((z) => z && z.id === 'parking');
  const hasDryingDeck = rItems.some((z) => z && z.id === 'drying_deck');

  const ok = () => ({ unlocked: true, reason: '', targetId: id });
  const locked = (reason) => ({ unlocked: false, reason, targetId: id });

  // Room Tiers & Advanced Family Quota
  if (id === 'room_lv1' || id === '1') return ok();
  if (id === 'room_lv2' || id === '2') {
    return (roomCount >= 3 || week >= 8)
      ? ok()
      : locked('ต้องมีห้องพักอย่างน้อย 3 ห้อง หรือบริหารครบปี 2');
  }
  if (id === 'room_lv3' || id === '3') {
    return (roomCount >= 6 && (hasElevator || week >= 20))
      ? ok()
      : locked('ต้องมีห้องพัก 6 ห้องขึ้นไป และมีลิฟต์หรือครบปี 5');
  }
  if (id === 'family_quota_adv') {
    return (roomCount >= 8 && (awardsCount >= 1 || hasElevator))
      ? ok()
      : locked('ต้องมีห้องพัก 8 ห้องขึ้นไป และมีลิฟต์หรือรางวัลประจำปี');
  }

  // F1 Amenities (5 slots)
  if (id === 'zone_F1' || id === 'coin_laundry' || id === 'vending_noodle' || id === 'parcel_desk') return ok();
  if (id === 'parcel_locker') {
    return roomCount >= 2 ? ok() : locked('ต้องมีห้องพักอย่างน้อย 2 ห้อง');
  }
  if (id === 'water_dispenser') {
    return roomCount >= 3 ? ok() : locked('ต้องมีห้องพักอย่างน้อย 3 ห้อง');
  }
  if (id === 'cafe') {
    return (roomCount >= 4 && week >= 8)
      ? ok()
      : locked('ต้องมีห้องพัก 4 ห้องขึ้นไป และครบปี 2');
  }
  if (id === 'study_lounge') {
    return (roomCount >= 5 && week >= 12)
      ? ok()
      : locked('ต้องมีห้องพัก 5 ห้องขึ้นไป และครบปี 3');
  }

  // B2 / B3: open once dug (B1 first, then one floor at a time)
  if (id === 'zone_B2' || id === 'zone_B3') {
    const depth = Number(id.slice(-1));
    if (getBasementDepth(state) >= depth) return ok();
    if (!getUnlockStatus(state, 'zone_B1').unlocked) return getUnlockStatus(state, 'zone_B1');
    return locked(getBasementDepth(state) === depth - 1
      ? `ยังไม่ได้ขุดชั้น B${depth}`
      : `ต้องขุดชั้น B${depth - 1} ก่อน`);
  }

  // B1 Underground Amenities (5 slots)
  if (id === 'zone_B1' || id === 'parking') {
    return (roomCount >= 4 && week >= 8)
      ? ok()
      : locked('ปลดเมื่อมี 4 ห้องขึ้นไป และครบปี 2');
  }
  if (id === 'storage') {
    return (hasParking && roomCount >= 5)
      ? ok()
      : locked('ปลดเมื่อสร้างลานจอดรถ B1 และมี 5 ห้องขึ้นไป');
  }
  if (id === 'waste') {
    return (hasParking && roomCount >= 6 && week >= 12)
      ? ok()
      : locked('ปลดเมื่อสร้างลานจอดรถ B1, มี 6 ห้อง และครบปี 3');
  }
  if (id === 'basement_gym' || id === 'tech_workshop') {
    return (roomCount >= 5 && week >= 8)
      ? ok()
      : locked('ปลดเมื่อมี 5 ห้องขึ้นไป และครบปี 2');
  }
  if (id === 'karaoke_lounge') {
    return (roomCount >= 6 && week >= 16)
      ? ok()
      : locked('ปลดเมื่อมี 6 ห้องขึ้นไป และครบปี 4');
  }

  // R Rooftop Amenities (5+ slots)
  if (id === 'zone_R' || id === 'drying_deck') {
    return (roomCount >= 6 && (hasElevator || week >= 20))
      ? ok()
      : locked('ต้องมีห้องพัก 6 ห้องขึ้นไป และมีลิฟต์หรือครบปี 5');
  }
  if (id === 'rooftop_garden') {
    return (hasDryingDeck && roomCount >= 8 && hasElevator)
      ? ok()
      : locked('ต้องสร้างลานตากผ้า (R) มี 8 ห้องขึ้นไป และติดลิฟต์อย่างน้อย 1 ชั้น');
  }
  if (id === 'shrine') {
    return (hasDryingDeck && roomCount >= 8 && (awardsCount >= 1 || week >= 48))
      ? ok()
      : locked('ต้องสร้างลานตากผ้า (R) มี 8 ห้องขึ้นไป และได้รางวัลประจำปีหรือครบปี 12');
  }
  if (id === 'solar_array' || id === 'mookata_deck') {
    return (roomCount >= 6 && (hasElevator || week >= 20))
      ? ok()
      : locked('ต้องมีห้องพัก 6 ห้องขึ้นไป และมีลิฟต์หรือครบปี 5');
  }
  if (id === 'koi_stargaze') {
    return (roomCount >= 8 && week >= 24)
      ? ok()
      : locked('ต้องมีห้องพัก 8 ห้องขึ้นไป และครบปี 6');
  }

  return ok();
}

/**
 * Basement floors B2/B3 share the communal.B1 list: items carry `depth` 2|3 (absent = B1), so every
 * effect that reads communal.B1 keeps working and saves without B2/B3 stay byte-identical.
 */
export const MAX_BASEMENT_DEPTH = 3;

export function getBasementDepth(state) {
  return clamp(Math.floor(safeNum(state?.communal?.basementDepth, 1)), 1, MAX_BASEMENT_DEPTH);
}

export function getBasementItemDepth(item) {
  return clamp(Math.floor(safeNum(item?.depth, 1)), 1, MAX_BASEMENT_DEPTH);
}

function parseCommunalZone(zone) {
  if (zone === 'B1' || zone === 'B2' || zone === 'B3') return { z: 'B1', depth: Number(zone.slice(1)) };
  if (zone === 'R' || zone === 'F1') return { z: zone, depth: 1 };
  return null;
}

function sortCommunalItems(list) {
  return list.sort((a, b) => (getBasementItemDepth(a) - getBasementItemDepth(b)) || (a.startSlot - b.startSlot));
}

function findCommunalItemIndex(list, depth, startSlot) {
  return list.findIndex((it) => it && it.startSlot === startSlot && getBasementItemDepth(it) === depth);
}

export function getBasementFloorUpkeep(state, depth) {
  const perSlot = safeNum(activeData.catalog.BUILDING?.basementUpkeepPerSlot?.[String(depth)], depth === 3 ? 900 : 600);
  return Math.round(perSlot * getCommunalMaxSlots(state, 'B1'));
}

/** Cost and monthly upkeep of digging B2 or B3. */
export function getBasementDigInfo(state, depth) {
  const cost = Math.round(safeNum(activeData.catalog.BUILDING?.basementDigCosts?.[String(depth)], depth === 3 ? 80000 : 35000));
  const dug = getBasementDepth(state) >= depth;
  const canDig = !dug && getBasementDepth(state) === depth - 1 && getUnlockStatus(state, 'zone_B1').unlocked;
  return { depth, cost, monthlyUpkeep: getBasementFloorUpkeep(state, depth), dug, canDig };
}

export function digBasementFloor(state) {
  const depth = getBasementDepth(state) + 1;
  if (depth > MAX_BASEMENT_DEPTH) return { ok: false, error: 'MAX_DEPTH', state };
  const unlock = getUnlockStatus(state, 'zone_B1');
  if (!unlock.unlocked) return { ok: false, error: 'LOCKED', reason: unlock.reason, state };
  const { cost } = getBasementDigInfo(state, depth);
  const next = cloneState(state);
  const pay = spendCash(next, cost);
  if (!pay.ok) return { ok: false, error: pay.error, state };
  if (!next.communal || typeof next.communal !== 'object') next.communal = { B1: [], R: [] };
  next.communal.basementDepth = depth;
  pushLog(next, `ขุดชั้นใต้ดิน B${depth} สำเร็จ (-${cost.toLocaleString()} บาท)`, 'build');
  return { ok: true, state: next, depth, zone: `B${depth}`, cost };
}

export function getCommunalCatalog(zone) {
  if (zone === 'B1' || zone === 'B2' || zone === 'B3') return activeData.catalog.B1_AMENITIES || [];
  if (zone === 'R') return activeData.catalog.R_AMENITIES || [];
  if (zone === 'F1') return activeData.catalog.F1_AMENITIES || [];
  return [];
}

export function getCommunalItemMeta(zone, amenityId) {
  return getCommunalCatalog(zone).find((item) => item.id === amenityId) || null;
}

export function getCommunalMaxSlots(state, zone) {
  const z = parseCommunalZone(zone)?.z || 'F1';
  if (z === 'F1') return COMMUNAL_MAX_SLOTS;
  return Math.max(COMMUNAL_MAX_SLOTS, getBuildingWidth(state));
}

export function getCommunalLevelStats(meta, level = 1) {
  if (!meta) return null;
  const lv = clamp(Math.floor(safeNum(level, 1)), 1, 3);
  const incMult = lv === 3 ? 1.95 : (lv === 2 ? 1.45 : 1);
  const moodMult = lv === 3 ? 1.7 : (lv === 2 ? 1.35 : 1);
  const riskMult = lv === 3 ? 1.75 : (lv === 2 ? 1.35 : 1);
  const pctMult = lv === 3 ? 1.5 : (lv === 2 ? 1.25 : 1);
  return {
    level: lv,
    weeklyIncome: Math.round(safeNum(meta.weeklyIncome, 0) * incMult),
    moodBonus: Math.round(safeNum(meta.moodBonus, 0) * moodMult),
    pageRiskReduce: Number((safeNum(meta.pageRiskReduce, 0) * riskMult).toFixed(1)),
    heatReduce: Number((safeNum(meta.heatReduce, 0) * riskMult).toFixed(1)),
    applicantBonus: safeNum(meta.applicantBonus, 0) + (lv === 3 && meta.applicantBonus ? 1 : 0),
    repairDiscountPct: Number((safeNum(meta.repairDiscountPct, 0) * pctMult).toFixed(3)),
    upkeepDiscountPct: Number((safeNum(meta.upkeepDiscountPct, 0) * pctMult).toFixed(3)),
    malfunctionReduce: clamp(safeNum(meta.malfunctionReduce, 0) * pctMult, 0, 0.85),
    coolBonusPct: safeNum(meta.coolBonusPct, 0),
    summerUpkeepNullify: Boolean(meta.summerUpkeepNullify),
    respectsQuietHours: Boolean(meta.respectsQuietHours),
  };
}

/** Money one B1-B3 or rooftop item makes in one week. The weekly tick and the monthly forecast both ask here. */
export function getCommunalWeeklyIncome(zone, item, season, isQuietHours) {
  const stats = getCommunalLevelStats(getCommunalItemMeta(zone, item?.id), item?.level);
  let income = safeNum(stats?.weeklyIncome, 0);
  if (stats?.coolBonusPct && season?.id === 'cool') income = Math.round(income * (1 + stats.coolBonusPct));
  if (stats?.respectsQuietHours && isQuietHours) income = Math.round(income * 0.92);
  return income;
}

export function getCommunalUpgradeCost(zone, amenityId, curLevel = 1) {
  const lv = clamp(Math.floor(safeNum(curLevel, 1)), 1, 3);
  if (lv >= 3) return null;
  const meta = getCommunalItemMeta(zone, amenityId);
  if (!meta) return null;
  if (Array.isArray(meta.upgradeCosts)) {
    const customCost = Number(meta.upgradeCosts[lv - 1]);
    if (Number.isFinite(customCost) && customCost > 0) return Math.round(customCost);
  }
  const baseCost = Math.max(0, Math.round(safeNum(meta.cost, 0)));
  if (lv === 1) return Math.max(2200, Math.round(baseCost * 0.75));
  return Math.max(4500, Math.round(baseCost * 1.35));
}

export function getCommunalZoneSummary(state, zone) {
  const { z, depth } = parseCommunalZone(zone) || { z: 'F1', depth: 1 };
  const zoneUnlock = getUnlockStatus(state, `zone_${z === 'B1' ? `B${depth}` : z}`);
  if (z === 'F1') {
    const f1 = getFloorObj(state, 1);
    const maxSlots = COMMUNAL_MAX_SLOTS;
    const rawArr = Array.isArray(f1?.amenities) ? f1.amenities : [];
    const items = [];
    for (let i = 0; i < Math.min(maxSlots, rawArr.length); i += 1) {
      if (rawArr[i]) {
        items.push({
          id: rawArr[i],
          startSlot: i,
          slots: 1,
          level: clamp(Math.floor(safeNum(f1?.amenityLevels?.[i], 1)), 1, 3),
        });
      }
    }
    const usedSlots = items.reduce((sum, it) => sum + it.slots, 0);
    return {
      zone: 'F1',
      maxSlots,
      usedSlots,
      freeSlots: Math.max(0, maxSlots - usedSlots),
      items,
      unlocked: zoneUnlock.unlocked,
      reason: zoneUnlock.reason,
    };
  }
  const maxSlots = getCommunalMaxSlots(state, z);
  const rawList = Array.isArray(state?.communal?.[z]) ? state.communal[z] : [];
  const items = rawList.filter((it) => it && typeof it.id === 'string' && getBasementItemDepth(it) === depth).map((it) => ({
    id: it.id,
    startSlot: Math.max(0, Math.floor(safeNum(it.startSlot, 0))),
    slots: clamp(Math.floor(safeNum(it.slots, 1)), 1, maxSlots),
    level: clamp(Math.floor(safeNum(it.level, 1)), 1, 3),
  }));
  const usedSlots = items.reduce((sum, it) => sum + it.slots, 0);
  return {
    zone: z === 'B1' ? `B${depth}` : z,
    maxSlots,
    usedSlots,
    freeSlots: Math.max(0, maxSlots - usedSlots),
    items,
    unlocked: zoneUnlock.unlocked,
    reason: zoneUnlock.reason,
  };
}

export function buildCommunalAmenity(state, zone, amenityId, preferredStartSlot = null) {
  const parsed = parseCommunalZone(zone);
  if (!parsed) return { ok: false, error: 'INVALID_ZONE', state };
  const { z, depth } = parsed;

  const unlock = getUnlockStatus(state, amenityId);
  if (!unlock.unlocked) {
    return { ok: false, error: 'LOCKED', reason: unlock.reason, state };
  }

  if (depth > getBasementDepth(state)) {
    return { ok: false, error: 'LOCKED', reason: getUnlockStatus(state, `zone_${zone}`).reason, state };
  }

  const item = getCommunalItemMeta(z, amenityId);
  if (!item) return { ok: false, error: 'UNKNOWN_AMENITY', state };
  const rawCost = Number(item.cost);
  if (!Number.isFinite(rawCost) || rawCost < 0) {
    return { ok: false, error: 'INVALID_COST', state };
  }
  const safeCost = Math.max(0, Math.round(rawCost));
  const maxSlots = getCommunalMaxSlots(state, z);
  const needSlots = clamp(Math.floor(safeNum(item.slots, 1)), 1, maxSlots);

  if (z === 'F1') {
    const f1 = getFloorObj(state, 1);
    if (!f1) return { ok: false, error: 'INVALID_F1_SLOT', state };
    const limit = Math.min(COMMUNAL_MAX_SLOTS, getFloorCapacity(f1, state));
    const arr = Array.isArray(f1.amenities) ? f1.amenities : [];
    let targetSlot = preferredStartSlot;
    if (targetSlot === null || targetSlot === undefined) {
      targetSlot = -1;
      for (let i = 0; i < limit; i += 1) {
        if (!arr[i]) { targetSlot = i; break; }
      }
    }
    if (targetSlot < 0 || targetSlot >= limit) {
      return { ok: false, error: 'INSUFFICIENT_SLOTS', state };
    }
    return buildF1Amenity(state, targetSlot, amenityId);
  }

  const summary = getCommunalZoneSummary(state, zone);
  if (summary.usedSlots + needSlots > maxSlots) {
    return { ok: false, error: 'INSUFFICIENT_SLOTS', state };
  }

  const occupied = new Set();
  for (const existing of summary.items) {
    for (let k = 0; k < existing.slots; k += 1) occupied.add(existing.startSlot + k);
  }

  const fitsAt = (start) => {
    if (start < 0 || start + needSlots > maxSlots) return false;
    for (let k = 0; k < needSlots; k += 1) {
      if (occupied.has(start + k)) return false;
    }
    return true;
  };

  let startSlot = null;
  if (preferredStartSlot !== null && preferredStartSlot !== undefined && fitsAt(preferredStartSlot)) {
    startSlot = preferredStartSlot;
  } else {
    for (let sIdx = 0; sIdx <= maxSlots - needSlots; sIdx += 1) {
      if (fitsAt(sIdx)) { startSlot = sIdx; break; }
    }
  }
  if (startSlot === null) {
    return { ok: false, error: 'INSUFFICIENT_SLOTS', state };
  }

  const next = cloneState(state);
  const pay = spendCash(next, safeCost);
  if (!pay.ok) return { ok: false, error: pay.error, state };
  next.cash = Math.max(0, Math.round(safeNum(next.cash, 0)));

  if (!next.communal || typeof next.communal !== 'object') next.communal = { B1: [], R: [] };
  if (!Array.isArray(next.communal[z])) next.communal[z] = [];
  next.communal[z].push({
    id: item.id,
    startSlot,
    slots: needSlots,
    level: 1,
    ...(depth > 1 ? { depth } : {}),
  });
  sortCommunalItems(next.communal[z]);
  if (z === 'B1' && item.id === 'parking') {
    autoAssignEligibleParking(next);
  }
  pushLog(next, `ติดตั้ง ${item.name} ที่ชั้น ${zone} (ใช้ ${needSlots} ช่อง)`, 'build');
  return { ok: true, state: next, amenity: item, startSlot, slots: needSlots };
}

export function upgradeCommunalAmenity(state, zone, startSlot) {
  const parsed = parseCommunalZone(zone);
  if (!parsed) return { ok: false, error: 'INVALID_ZONE', state };
  const { z, depth } = parsed;
  const slotNum = Number(startSlot);
  if (!Number.isFinite(slotNum) || slotNum < 0) return { ok: false, error: 'INVALID_SLOT', state };
  const cleanSlot = Math.floor(slotNum);
  if (z === 'F1') return upgradeF1Amenity(state, cleanSlot);

  const list = Array.isArray(state?.communal?.[z]) ? state.communal[z] : [];
  const idx = findCommunalItemIndex(list, depth, cleanSlot);
  if (idx === -1) return { ok: false, error: 'AMENITY_NOT_FOUND', state };

  const curItem = list[idx];
  const curLv = clamp(Math.floor(safeNum(curItem.level, 1)), 1, 3);
  if (curLv >= 3) return { ok: false, error: 'MAX_LEVEL', state };

  const cost = getCommunalUpgradeCost(z, curItem.id, curLv);
  if (cost === null) return { ok: false, error: 'UNKNOWN_AMENITY', state };

  const next = cloneState(state);
  const pay = spendCash(next, cost);
  if (!pay.ok) return { ok: false, error: pay.error, state };
  next.cash = Math.max(0, Math.round(safeNum(next.cash, 0)));

  const nextLv = curLv + 1;
  next.communal[z][idx] = { ...next.communal[z][idx], level: nextLv };
  if (z === 'B1' && curItem.id === 'parking') {
    autoAssignEligibleParking(next);
  }
  const meta = getCommunalItemMeta(z, curItem.id);
  pushLog(next, `อัปเกรด ${meta?.name || curItem.id} ชั้น ${zone} เป็น Lv.${nextLv} (-${cost.toLocaleString()} บาท)`, 'build');
  return { ok: true, state: next, amenity: meta, level: nextLv, cost };
}

export function demolishCommunalAmenity(state, zone, startSlot) {
  const parsed = parseCommunalZone(zone);
  if (!parsed) return { ok: false, error: 'INVALID_ZONE', state };
  const { z, depth } = parsed;
  const slotNum = Number(startSlot);
  if (!Number.isFinite(slotNum) || slotNum < 0) {
    return { ok: false, error: 'INVALID_SLOT', state };
  }
  const cleanSlot = Math.floor(slotNum);
  if (z === 'F1') return demolishF1Amenity(state, cleanSlot);

  const list = Array.isArray(state?.communal?.[z]) ? state.communal[z] : [];
  const idx = findCommunalItemIndex(list, depth, cleanSlot);
  if (idx === -1) return { ok: false, error: 'AMENITY_NOT_FOUND', state };

  const next = cloneState(state);
  const removed = next.communal[z].splice(idx, 1)[0];
  const meta = getCommunalItemMeta(z, removed.id);
  const metaCost = Math.max(0, safeNum(meta?.cost, 0));
  const lv = clamp(Math.floor(safeNum(removed.level, 1)), 1, 3);
  let invested = metaCost;
  if (lv >= 2) invested += safeNum(getCommunalUpgradeCost(z, removed.id, 1), 0);
  if (lv >= 3) invested += safeNum(getCommunalUpgradeCost(z, removed.id, 2), 0);
  const refund = Math.max(0, Math.round(invested * 0.5));
  next.cash = Math.max(0, Math.round(safeNum(next.cash, 0) + refund));
  if (z === 'B1' && removed.id === 'parking') {
    pruneParkingAssignments(next);
  }
  pushLog(next, `รื้อ ${meta?.name || removed.id} ชั้น ${zone} (คืนเงิน ${refund.toLocaleString()} บาท)`, 'build');
  return { ok: true, state: next, refund, removedId: removed.id };
}

export function buildF1Amenity(state, slotIndex, amenityId) {
  const unlock = getUnlockStatus(state, amenityId);
  if (!unlock.unlocked) return { ok: false, error: 'LOCKED', reason: unlock.reason, state };
  const next = cloneState(state);
  const f1 = getFloorObj(next, 1);
  const cap = f1 ? getFloorCapacity(f1, next) : 0;
  if (!f1 || slotIndex < 0 || slotIndex >= cap) return { ok: false, error: 'INVALID_F1_SLOT', state };
  if (!Array.isArray(f1.amenities)) f1.amenities = [];
  while (f1.amenities.length < cap) f1.amenities.push(null);
  if (!Array.isArray(f1.amenityLevels)) f1.amenityLevels = [];
  while (f1.amenityLevels.length < cap) f1.amenityLevels.push(1);
  if (f1.amenities[slotIndex]) return { ok: false, error: 'F1_SLOT_OCCUPIED', state };
  const item = (activeData.catalog.F1_AMENITIES || []).find((a) => a.id === amenityId);
  if (!item) return { ok: false, error: 'UNKNOWN_AMENITY', state };

  const pay = spendCash(next, item.cost);
  if (!pay.ok) return { ok: false, error: pay.error, state };

  f1.amenities[slotIndex] = item.id;
  f1.amenityLevels[slotIndex] = 1;
  pushLog(next, `ติดตั้ง ${item.name} ที่ชั้น 1 ช่อง ${slotIndex + 1}`, 'build');
  checkAndCompleteQuests(next);
  return { ok: true, state: next, amenity: item };
}

export function upgradeF1Amenity(state, slotIndex) {
  const next = cloneState(state);
  const f1 = getFloorObj(next, 1);
  const cap = f1 ? getFloorCapacity(f1, next) : 0;
  if (!f1 || slotIndex < 0 || slotIndex >= cap) return { ok: false, error: 'INVALID_F1_SLOT', state };
  const amenityId = f1.amenities?.[slotIndex];
  if (!amenityId) return { ok: false, error: 'F1_SLOT_EMPTY', state };
  if (!Array.isArray(f1.amenityLevels)) f1.amenityLevels = Array(cap).fill(1);
  while (f1.amenityLevels.length < cap) f1.amenityLevels.push(1);
  const curLv = clamp(Math.floor(safeNum(f1.amenityLevels[slotIndex], 1)), 1, 3);
  if (curLv >= 3) return { ok: false, error: 'MAX_F1_LEVEL', state };

  const nextLv = curLv + 1;
  const nextTier = getF1AmenityTier(amenityId, nextLv);
  const cost = safeNum(nextTier?.upgradeCost, nextLv === 2 ? 3500 : 6500);
  const pay = spendCash(next, cost);
  if (!pay.ok) return { ok: false, error: pay.error, state };

  f1.amenityLevels[slotIndex] = nextLv;
  pushLog(next, `อัปเกรดชั้น 1 ช่อง ${slotIndex + 1} เป็น ${nextTier.name} (Lv.${nextLv})`, 'build');
  checkAndCompleteQuests(next);
  return { ok: true, state: next, level: nextLv, tier: nextTier, cost };
}

export function demolishF1Amenity(state, slotIndex) {
  const next = cloneState(state);
  const f1 = getFloorObj(next, 1);
  const cap = f1 ? getFloorCapacity(f1, next) : 0;
  if (!f1 || slotIndex < 0 || slotIndex >= cap) return { ok: false, error: 'INVALID_F1_SLOT', state };
  const currentId = f1.amenities?.[slotIndex];
  if (!currentId) return { ok: false, error: 'F1_SLOT_EMPTY', state };
  const curLv = clamp(Math.floor(safeNum(f1.amenityLevels?.[slotIndex], 1)), 1, 3);
  const item = (activeData.catalog.F1_AMENITIES || []).find((a) => a.id === currentId);
  const totalInvested = safeNum(item?.cost, 0) + (curLv >= 2 ? 3500 : 0) + (curLv >= 3 ? 6500 : 0);
  const refund = Math.round(totalInvested * 0.5);
  f1.amenities[slotIndex] = null;
  if (Array.isArray(f1.amenityLevels)) f1.amenityLevels[slotIndex] = 1;
  next.cash = Math.round(next.cash + refund);
  pushLog(next, `รื้อ ${item?.name || currentId} ชั้น 1 ช่อง ${slotIndex + 1} (คืนเงิน ${refund.toLocaleString()})`, 'build');
  return { ok: true, state: next, refund, removedId: currentId };
}

export function buildRoom(state, floorNum, slot, level = 1) {
  const unlock = getUnlockStatus(state, `room_lv${level}`);
  if (!unlock.unlocked) return { ok: false, error: 'LOCKED', reason: unlock.reason, state };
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
    legacy: null,
    blessedEvents: 0,
    questRentBonus: 0,
  };
  pushLog(next, `สร้าง ${check.tier.label} ชั้น ${floorNum} ช่อง ${slot + 1} แล้ว`, 'build');
  ensureApplicantsForVacancy(next);
  return { ok: true, state: next, roomId, cost: check.tier.buildCost };
}

function resolveRoomRef(state, roomOrRef) {
  if (!state || !state.rooms || !roomOrRef) return null;
  if (typeof roomOrRef === 'string') return state.rooms[roomOrRef] || null;
  if (typeof roomOrRef === 'object') {
    if (typeof roomOrRef.id === 'string' && state.rooms[roomOrRef.id]) {
      return state.rooms[roomOrRef.id];
    }
    if (Number.isFinite(Number(roomOrRef.floor)) && Number.isFinite(Number(roomOrRef.slot))) {
      const f = Math.floor(Number(roomOrRef.floor));
      const c = Math.floor(Number(roomOrRef.slot));
      return Object.values(state.rooms).find((r) => r && r.floor === f && c >= r.slot && c < r.slot + (r.width || 1)) || null;
    }
  }
  return null;
}

/**
 * Computes 50% refund of invested room build + installed furniture + structural upgrades.
 * Never returns negative or NaN; never mutates RNG.
 */
export function getRoomDemolishRefund(state, roomOrRef) {
  const room = resolveRoomRef(state, roomOrRef);
  if (!room) return 0;
  const tier = activeData.catalog.ROOM_TIERS[String(room.level)] || activeData.catalog.ROOM_TIERS['1'];
  let totalInvested = Math.max(0, safeNum(tier?.buildCost, 3200));

  const furnCatalog = activeData.catalog.FURNITURE || [];
  if (room.furniture && typeof room.furniture === 'object') {
    for (const fid of Object.values(room.furniture)) {
      if (!fid) continue;
      const item = furnCatalog.find((f) => f && f.id === fid);
      if (item) totalInvested += Math.max(0, safeNum(item.cost, 0));
    }
  }

  const upgCatalog = activeData.catalog.ROOM_UPGRADES || [];
  if (room.upgrades && typeof room.upgrades === 'object') {
    for (const [uid, installed] of Object.entries(room.upgrades)) {
      if (!installed) continue;
      const u = upgCatalog.find((x) => x && x.id === uid);
      if (u) totalInvested += Math.max(0, safeNum(u.cost, 0));
    }
  }

  return Math.max(0, Math.round(totalInvested * 0.5));
}

export function canDemolishRoom(state, roomOrRef) {
  const room = resolveRoomRef(state, roomOrRef);
  if (!room) {
    return { ok: false, error: 'ROOM_NOT_FOUND', reason: 'ไม่พบห้องพักที่ต้องการรื้อ' };
  }
  const floorObj = getFloorObj(state, room.floor);
  if (!floorObj || floorObj.kind !== 'residential' || Number(room.floor) < 2) {
    return { ok: false, error: 'NOT_RESIDENTIAL_ROOM', reason: 'รื้อได้เฉพาะห้องพักชั้น 2 ขึ้นไปเท่านั้น' };
  }
  const hasHouseholdRef = Boolean(room.householdId)
    || Object.values(state.households || {}).some((hh) => hh && hh.roomId === room.id);
  if (hasHouseholdRef) {
    return { ok: false, error: 'ROOM_OCCUPIED', reason: 'รื้อได้เฉพาะห้องว่าง ต้องรอให้ผู้เช่าย้ายออกก่อน' };
  }
  const pe = state.pendingEvent;
  if (pe && (pe.roomId === room.id || pe.fromRoomId === room.id || pe.toRoomId === room.id)) {
    return { ok: false, error: 'ROOM_LOCKED_BY_EVENT', reason: 'ห้องนี้มีเหตุการณ์รอตัดสินใจอยู่ กรุณาจัดการให้เสร็จก่อนรื้อ' };
  }
  const freedCols = Math.max(1, Math.min(3, Math.floor(safeNum(room.width, room.level || 1))));
  const refund = getRoomDemolishRefund(state, room);
  return {
    ok: true,
    error: null,
    reason: '',
    roomId: room.id,
    floor: room.floor,
    slot: room.slot,
    width: freedCols,
    level: Math.max(1, Math.min(3, Math.floor(safeNum(room.level, 1)))),
    refund,
  };
}

/**
 * Atomic empty-room demolition:
 * - Validates via canDemolishRoom (never mutates state on failure)
 * - Frees 1/2/3 slots back to empty buildable slots on the same floor
 * - Clears any stale room references (moleRoomId, activeArcs, chats)
 * - Credits 50% refund to state.cash and writes build log (zero RNG mutation)
 */
export function demolishRoom(state, roomOrRef) {
  const check = canDemolishRoom(state, roomOrRef);
  if (!check.ok) {
    return {
      ok: false,
      error: check.error,
      reason: check.reason,
      refund: 0,
      freedCols: 0,
      floor: null,
      state,
    };
  }

  const next = cloneState(state);
  const room = next.rooms[check.roomId];
  if (!room) {
    return {
      ok: false,
      error: 'ROOM_NOT_FOUND',
      reason: 'ไม่พบห้องพักที่ต้องการรื้อ',
      refund: 0,
      freedCols: 0,
      floor: null,
      state,
    };
  }

  const { roomId, floor, slot, width: freedCols, level, refund } = check;
  delete next.rooms[roomId];

  if (next.moleRoomId === roomId) next.moleRoomId = null;
  if (Array.isArray(next.activeArcs)) {
    next.activeArcs = next.activeArcs.filter((a) => a && a.roomId !== roomId);
  }
  if (Array.isArray(next.chats)) {
    next.chats = next.chats.map((m) => {
      if (!m) return m;
      const hitsRoom = m.roomId === roomId || m.sourceRoomId === roomId || m.meta?.moleRoomId === roomId;
      if (!hitsRoom) return m;
      const nextMeta = m.meta && m.meta.moleRoomId === roomId
        ? { ...m.meta, moleRoomId: null }
        : m.meta;
      return {
        ...m,
        roomId: m.roomId === roomId ? null : m.roomId,
        sourceRoomId: m.sourceRoomId === roomId ? null : m.sourceRoomId,
        actionState: (m.roomId === roomId && m.actionState === 'pending') ? 'resolved' : m.actionState,
        meta: nextMeta,
      };
    });
    next.chatNotices = next.chats;
  }

  next.cash = Math.max(0, Math.round(safeNum(next.cash, 0) + refund));
  pushLog(next, `รื้อห้องว่าง Lv.${level} ชั้น ${floor} ช่อง ${slot + 1} คืน ${freedCols} ช่อง (ได้รับเงินคืน ${refund.toLocaleString()} บาท)`, 'build');
  return {
    ok: true,
    error: null,
    reason: '',
    state: next,
    refund,
    freedCols,
    floor,
    slot,
    level,
    roomId,
  };
}

/**
 * Inspects whether a room can expand Lv.1 -> Lv.2 -> Lv.3, and if blocked by an adjacent
 * empty room, identifies that empty room so the UI can offer a one-tap demolish shortcut.
 */
export function getUpgradeRoomPlan(state, roomId) {
  const room = state?.rooms?.[roomId];
  if (!room) return { ok: false, error: 'ROOM_NOT_FOUND', blockingEmptyRoom: null };
  const nextLevel = room.level + 1;
  const unlock = getUnlockStatus(state, `room_lv${nextLevel}`);
  if (!unlock.unlocked) {
    return { ok: false, error: 'LOCKED', reason: unlock.reason, blockingEmptyRoom: null };
  }
  const tier = activeData.catalog.ROOM_TIERS[String(nextLevel)];
  if (!tier) return { ok: false, error: 'MAX_ROOM_LEVEL', blockingEmptyRoom: null };

  const floorObj = getFloorObj(state, room.floor);
  const cap = getFloorCapacity(floorObj, state);
  const occupied = getOccupiedSlots(state, room.floor, roomId);
  const needed = tier.width - room.width;

  const canFitAt = (startSlot, occSet = occupied) => {
    if (startSlot < 0 || startSlot + tier.width > cap) return false;
    for (let i = 0; i < tier.width; i += 1) {
      if (occSet.has(startSlot + i)) return false;
    }
    return true;
  };

  if (canFitAt(room.slot)) {
    return { ok: true, targetSlot: room.slot, nextLevel, tier, blockingEmptyRoom: null };
  }
  if (canFitAt(room.slot - needed)) {
    return { ok: true, targetSlot: room.slot - needed, nextLevel, tier, blockingEmptyRoom: null };
  }

  // Check if demolishing a single adjacent empty room (right first, then left) unblocks expansion
  const floorRooms = Object.values(state.rooms || {}).filter((r) => r && r.floor === room.floor && r.id !== roomId);
  const candidates = [
    { startSlot: room.slot, direction: 'right' },
    { startSlot: room.slot - needed, direction: 'left' },
  ];
  for (const cand of candidates) {
    if (cand.startSlot < 0 || cand.startSlot + tier.width > cap) continue;
    const blockers = new Set();
    for (let s = cand.startSlot; s < cand.startSlot + tier.width; s += 1) {
      if (!occupied.has(s)) continue;
      const hit = floorRooms.find((r) => s >= r.slot && s < r.slot + (r.width || 1));
      if (hit) blockers.add(hit);
    }
    if (blockers.size === 1) {
      const [onlyBlocker] = Array.from(blockers);
      const demCheck = canDemolishRoom(state, onlyBlocker.id);
      if (demCheck.ok) {
        return {
          ok: false,
          error: 'ADJACENT_SLOT_OCCUPIED',
          nextLevel,
          tier,
          blockingEmptyRoom: {
            id: onlyBlocker.id,
            floor: onlyBlocker.floor,
            slot: onlyBlocker.slot,
            width: demCheck.width,
            level: demCheck.level,
            refund: demCheck.refund,
            direction: cand.direction,
          },
        };
      }
    }
  }

  return { ok: false, error: 'ADJACENT_SLOT_OCCUPIED', nextLevel, tier, blockingEmptyRoom: null };
}

/**
 * Upgrade room Lv.1 -> Lv.2 -> Lv.3: tries expanding right first, then left if right is blocked.
 */
export function upgradeRoom(state, roomId) {
  const plan = getUpgradeRoomPlan(state, roomId);
  if (!plan.ok) {
    return {
      ok: false,
      error: plan.error,
      reason: plan.reason,
      blockingEmptyRoom: plan.blockingEmptyRoom || null,
      state,
    };
  }
  const next = cloneState(state);
  const room = next.rooms[roomId];
  const { tier, targetSlot } = plan;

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
    if (hasActiveSecretTrait(p) && !p.hiddenRevealed) {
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

  if (item.id === 'decor_amulet' && room.legacy === 'haunted') {
    room.legacy = null;
    pushLog(next, `ติดยันต์ล้างประวัติเสียให้ห้อง ${formatRoomTag(room)} เรียบร้อย!`, 'event');
  }

  let revealed = [];
  if (item.id === 'sec_cctv') {
    revealed = revealRoomSecretsAndTraits(next, room, false);
    if (revealed.length > 0) {
      const msg = `กล้อง CCTV จับภาพผิดปกติในห้องชั้น ${room.floor} ได้แล้ว!`;
      pushLog(next, msg, 'event');
      pushChatNotice(next, 'reveal', msg);
    }
  }
  checkAndCompleteQuests(next);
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
 * List rooms eligible for bulk installation of a room furniture item or permanent structural upgrade.
 * Uses the same Single Source of Truth (FURN_SLOTS, ROOM_UPGRADE_KEYS, catalog) as single-room purchases.
 */
export function getBulkInstallEligibleRooms(state, category, itemId) {
  const cat = category === 'upgrade' ? 'upgrade' : 'furniture';
  let item = null;
  if (cat === 'furniture') {
    item = (activeData.catalog.FURNITURE || []).find((f) => f.id === itemId);
    if (!item || !FURN_SLOTS.includes(item.slot)) {
      return { ok: false, error: 'UNKNOWN_FURNITURE', category: cat, item: null, eligibleRooms: [], installedCount: 0, totalRooms: 0 };
    }
  } else {
    if (!ROOM_UPGRADE_KEYS.includes(itemId)) {
      return { ok: false, error: 'UNKNOWN_UPGRADE', category: cat, item: null, eligibleRooms: [], installedCount: 0, totalRooms: 0 };
    }
    const catalogList = activeData.catalog.ROOM_UPGRADES || DEFAULT_DATA.catalog.ROOM_UPGRADES;
    item = catalogList.find((u) => u.id === itemId);
    if (!item) {
      return { ok: false, error: 'UNKNOWN_UPGRADE', category: cat, item: null, eligibleRooms: [], installedCount: 0, totalRooms: 0 };
    }
  }

  const allRooms = Object.values(state?.rooms || {}).sort((a, b) => (a.floor - b.floor) || (a.slot - b.slot));
  const eligibleRooms = [];
  let installedCount = 0;
  for (const room of allRooms) {
    const alreadyHas = cat === 'furniture'
      ? room.furniture?.[item.slot] === item.id
      : Boolean(room.upgrades?.[item.id]);
    if (alreadyHas) {
      installedCount += 1;
    } else {
      eligibleRooms.push({
        id: room.id,
        floor: room.floor,
        slot: room.slot,
        level: room.level || 1,
        occupied: Boolean(room.householdId),
        replacesId: cat === 'furniture' ? (room.furniture?.[item.slot] || null) : null,
      });
    }
  }
  return {
    ok: true,
    category: cat,
    item,
    eligibleRooms,
    installedCount,
    totalRooms: allRooms.length,
  };
}

/**
 * Atomically install a furniture item or structural upgrade across multiple selected rooms at once.
 * Prevents duplicate installs, validates total cash upfront, keeps exact single-room effects, and never mutates RNG.
 */
export function bulkInstallRoomItem(state, category, itemId, roomIds) {
  const info = getBulkInstallEligibleRooms(state, category, itemId);
  if (!info.ok) return { ok: false, error: info.error, state };
  const { category: cat, item } = info;

  const eligibleSet = new Set(info.eligibleRooms.map((r) => r.id));
  const targetIds = [];
  const seen = new Set();
  for (const rid of (Array.isArray(roomIds) ? roomIds : [])) {
    if (typeof rid !== 'string' || seen.has(rid)) continue;
    if (!eligibleSet.has(rid)) continue;
    seen.add(rid);
    targetIds.push(rid);
  }
  if (targetIds.length === 0) {
    return { ok: false, error: 'NO_ELIGIBLE_ROOMS', state };
  }

  const totalCost = item.cost * targetIds.length;
  if (safeNum(state?.cash, 0) < totalCost) {
    return { ok: false, error: 'INSUFFICIENT_CASH', needed: totalCost, count: targetIds.length, state };
  }

  const next = cloneState(state);
  const pay = spendCash(next, totalCost);
  if (!pay.ok) return { ok: false, error: pay.error, needed: totalCost, count: targetIds.length, state };

  let revealedCount = 0;
  let hauntedClearedCount = 0;
  for (const rid of targetIds) {
    const room = next.rooms[rid];
    if (!room) continue;
    if (cat === 'furniture') {
      if (!room.furniture || typeof room.furniture !== 'object') room.furniture = {};
      room.furniture[item.slot] = item.id;
      if (item.id === 'decor_amulet' && room.legacy === 'haunted') {
        room.legacy = null;
        hauntedClearedCount += 1;
      }
      if (item.id === 'sec_cctv') {
        const revealed = revealRoomSecretsAndTraits(next, room, false);
        if (revealed.length > 0) {
          revealedCount += revealed.length;
          const msg = `กล้อง CCTV จับภาพผิดปกติในห้องชั้น ${room.floor} ได้แล้ว!`;
          pushLog(next, msg, 'event');
          pushChatNotice(next, 'reveal', msg);
        }
      }
    } else {
      if (!room.upgrades || typeof room.upgrades !== 'object') room.upgrades = makeEmptyUpgrades();
      room.upgrades[item.id] = true;
    }
  }

  if (hauntedClearedCount > 0) {
    pushLog(next, `ติดยันต์ล้างประวัติเสียให้ ${hauntedClearedCount} ห้องเรียบร้อย!`, 'event');
  }
  pushLog(
    next,
    `เหมาติด ${item.name} ให้ ${targetIds.length} ห้อง (-${totalCost.toLocaleString()} บาท)`,
    'build'
  );
  if (cat === 'furniture' && Array.isArray(next.activeQuests) && next.activeQuests.length > 0) {
    checkAndCompleteQuests(next);
  }
  return {
    ok: true,
    state: next,
    category: cat,
    item,
    installedRoomIds: targetIds,
    totalCost,
    revealedCount,
    hauntedClearedCount,
  };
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
  checkAndCompleteQuests(next);
  return { ok: true, state: next, item };
}

/**
 * Buy permanent floor elevator (6,500) on F2+: faster floor travel, softens heavy_footsteps,
 * boosts senior & high-floor mood, and mitigates soi_outage penalties.
 */
export function buyFloorElevator(state, floorNum) {
  const next = cloneState(state);
  const fl = getFloorObj(next, floorNum);
  if (!fl || fl.kind !== 'residential' || fl.floor < 2) return { ok: false, error: 'INVALID_FLOOR', state };
  if (fl.hasElevator) return { ok: false, error: 'ALREADY_INSTALLED', state };

  const catalogList = activeData.catalog.FLOOR_UPGRADES || DEFAULT_DATA.catalog.FLOOR_UPGRADES;
  const item = catalogList.find((u) => u.id === 'floor_elevator') || { id: 'floor_elevator', name: 'ลิฟต์เชื่อมชั้น', cost: 6500 };

  const pay = spendCash(next, item.cost);
  if (!pay.ok) return { ok: false, error: pay.error, state };

  fl.hasElevator = true;
  pushLog(next, `ติดตั้ง ${item.name} ชั้น ${floorNum} แล้ว (เดินข้ามชั้นไวขึ้น · อารมณ์ชั้นสูงดีขึ้น)`, 'build');
  checkAndCompleteQuests(next);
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
    .filter((p) => p && p.status === 'active' && hasActiveSecretTrait(p) && !p.hiddenRevealed && !isPetRuleExempt(next, p.secretTrait));

  if (hiddenSecrets.length === 0) {
    pushLog(next, `เคาะตรวจห้องชั้น ${room.floor} แล้ว ไม่พบสิ่งผิดปกติเพิ่มเติม`, 'info');
    return { ok: true, state: next, found: false };
  }

  const rand = createRand(next.rngState);
  const hasCctv = room.furniture?.security === 'sec_cctv';
  const hasClue = safeNum(room.lastClueWeek, 0) > 0;
  const detectChance = (hasCctv || hasClue) ? 1.0 : 0.65;
  const caught = rand.chance(detectChance);
  pruneParkingAssignments(next);
  next.rngState = rand.getState();

  if (caught) {
    const revealed = revealRoomSecretsAndTraits(next, room, true);
    for (const rp of revealed) {
      unlockTenantLegendForPerson(next, rp);
    }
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
    .find((p) => p && p.status === 'active' && hasActiveSecretTrait(p) && p.hiddenRevealed);
  if (!revealedSecret) return { ok: false, error: 'SHADY_NOT_REVEALED', state };

  const secretMeta = getSecretTraitMeta(revealedSecret.secretTrait);
  const isShady = secretMeta?.kind === 'shady';
  const hasEvidence = hasBindingEvidence(next, roomId);
  const stubbornBonus = hh.memberIds.some((pid) => (next.persons[pid]?.traits || []).includes('stubborn')) ? 3 : 0;

  if (action === 'extort') {
    if (!isShady) return { ok: false, error: 'NOT_SHADY_RESIDENT', state };
    if (hh.shadyDealActive) return { ok: false, error: 'DEAL_ALREADY_ACTIVE', state };
    if (safeNum(hh.shadyDealCooldownUntil, 0) > next.week) {
      return { ok: false, error: 'DEAL_LOCKED', state };
    }
    hh.shadyDealActive = true;
    hh.shadyDecision = 'extort';
    next.stats.shadyActionsCount = safeNum(next.stats.shadyActionsCount, 0) + 1;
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
    if (isPetRuleExempt(next, revealedSecret.secretTrait)) {
      return { ok: false, error: 'PETS_ALLOWED', state };
    }
    if (!hasEvidence && !isRuleBreakerSecret(revealedSecret.secretTrait)) {
      return { ok: false, error: 'NO_CONTRACT_FINE_BASIS', state };
    }
    if (hh.shadyFined) {
      return { ok: false, error: 'ALREADY_FINED', state };
    }
    next.cash = Math.round(next.cash + 800);
    next.monthlyFineIncome = Math.round(safeNum(next.monthlyFineIncome, 0) + 800);
    next.stats.totalFinesCollected = safeNum(next.stats.totalFinesCollected, 0) + 800;
    for (const pid of hh.memberIds) {
      const p = next.persons[pid];
      if (p && p.status === 'active') p.mood = clamp(p.mood - 10, 0, 100);
    }
    // Clear rule-breaker secret once fined if it's not a pet under allowPets;
    // for shady secrets, mark fined once so contract fine cannot be farmed infinitely.
    if (isRuleBreakerSecret(revealedSecret.secretTrait)) {
      revealedSecret.secretTrait = null;
      revealedSecret.hiddenRevealed = false;
      room.lastClueWeek = 0;
    } else if (isShady) {
      hh.shadyFined = true;
    }
    const msg = `ปรับตามสัญญาห้องชั้น ${room.floor} (+800 บาท)`;
    pushLog(next, msg, 'event');
    pushChatNotice(next, 'fine', msg);
    return { ok: true, state: next, action };
  }

  if (action === 'evict_breach') {
    if (isPetRuleExempt(next, revealedSecret.secretTrait)) {
      return { ok: false, error: 'PETS_ALLOWED', state };
    }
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

function pickFirstImpression(traits, secretTrait, state = null) {
  const map = activeData.interviews?.firstImpressions || {};
  if (secretTrait && isPetRuleExempt(state, secretTrait) && map.secret_pet_allowed) {
    return map.secret_pet_allowed;
  }
  if (secretTrait && map[secretTrait]) return map[secretTrait];
  for (const t of traits || []) {
    if (map[t]) return map[t];
  }
  return map.default || 'แต่งตัวเรียบร้อย ยืนรอคุยรายละเอียดสัญญาอย่างใจเย็น';
}

export function getApplicantFirstImpression(state, app) {
  if (!app) return '';
  if (!app.vipTag && !app.isLocalChild && app.secretTrait === 'secret_pet') {
    const map = activeData.interviews?.firstImpressions || {};
    if (isPetRuleExempt(state, app.secretTrait) && map.secret_pet_allowed) {
      return map.secret_pet_allowed;
    }
    if (!state?.dormRules?.allowPets && map.secret_pet) {
      return map.secret_pet;
    }
  }
  return app.firstImpression || '';
}

function collectUsedFullNames(state) {
  const used = new Set();
  for (const p of Object.values(state?.persons || {})) {
    if (p?.name) used.add(p.name.trim());
  }
  for (const al of state?.alumni || []) {
    if (al?.name) used.add(al.name.trim());
  }
  for (const app of state?.applicants || []) {
    if (app?.name) used.add(app.name.trim());
  }
  return used;
}

const FEMALE_NAME_PREFIXES = Object.freeze(['เจ๊', 'ป้า', 'แม่', 'นางสาว', 'นาง', 'สาว', 'คุณหญิง']);
const MALE_NAME_PREFIXES = Object.freeze(['เฮีย', 'ป๋า', 'ลุง', 'เสี่ย', 'นาย', 'หนุ่ม', 'ขุน', 'อาจารย์']);

/**
 * v0.3.6: Infer gender tag ('m' | 'f' | 'u' | null) from a Thai character name.
 * Checks catalog genderTags, pools.*.firstByGender, and gendered Thai honorific prefixes.
 */
export function inferGenderFromName(fullName, namesCatalog = activeData?.catalog?.NAMES) {
  const raw = String(fullName || '').trim();
  if (!raw) return null;
  const firstToken = raw.split(/\s+/)[0] || '';
  if (!firstToken) return null;

  const lookup = (tok) => {
    if (!tok || !namesCatalog) return null;
    const direct = namesCatalog.genderTags?.[tok];
    if (direct === 'm' || direct === 'f' || direct === 'u') return direct;
    const pools = namesCatalog.pools || {};
    for (const pool of Object.values(pools)) {
      const fbg = pool?.firstByGender;
      if (!fbg) continue;
      if (Array.isArray(fbg.f) && fbg.f.includes(tok)) return 'f';
      if (Array.isArray(fbg.m) && fbg.m.includes(tok)) return 'm';
      if (Array.isArray(fbg.u) && fbg.u.includes(tok)) return 'u';
    }
    return null;
  };

  const found = lookup(firstToken);
  if (found) return found;
  if (firstToken.startsWith('น้อง') && firstToken.length > 4) {
    const stripped = lookup(firstToken.slice(4));
    if (stripped) return stripped;
  }
  if (FEMALE_NAME_PREFIXES.some((pre) => firstToken.startsWith(pre))) return 'f';
  if (MALE_NAME_PREFIXES.some((pre) => firstToken.startsWith(pre))) return 'm';
  return null;
}

export function pickContextualThaiName(state, seedA, seedB, { forcedTone = null, inheritSurname = null, gender = null } = {}) {
  const names = activeData.catalog.NAMES || { first: ['ต้น'], last: ['สุขใจ'] };
  const pools = names.pools || null;
  const used = collectUsedFullNames(state);
  const targetGender = (gender === 'm' || gender === 'f') ? gender : null;

  let poolKey = forcedTone;
  if (!poolKey && pools) {
    const roll = Math.abs(Number(seedA) || 0) % 1;
    const wEvery = safeNum(pools.everyday?.weight, 0.74);
    const wFunny = safeNum(pools.funny?.weight, 0.12);
    if (roll < wEvery) poolKey = 'everyday';
    else if (roll < wEvery + wFunny) poolKey = 'funny';
    else poolKey = 'mystic_vip';
  }
  const activePool = (pools && poolKey && pools[poolKey]) ? pools[poolKey] : null;
  let firstList = (activePool?.first?.length ? activePool.first : names.first) || ['ต้น'];
  if (targetGender) {
    const fbg = activePool?.firstByGender;
    if (fbg && (Array.isArray(fbg[targetGender]) || Array.isArray(fbg.u))) {
      const merged = [
        ...(Array.isArray(fbg[targetGender]) ? fbg[targetGender] : []),
        ...(Array.isArray(fbg.u) ? fbg.u : []),
      ];
      if (merged.length > 0) firstList = merged;
    } else {
      const filtered = firstList.filter((fn) => {
        const tag = inferGenderFromName(fn, names);
        return !tag || tag === 'u' || tag === targetGender;
      });
      if (filtered.length > 0) firstList = filtered;
    }
  }
  const lastList = (activePool?.last?.length ? activePool.last : names.last) || ['สุขใจ'];

  const fStart = Math.floor(Math.abs(Number(seedA) || 0) * firstList.length) % firstList.length;
  const lStart = Math.floor(Math.abs(Number(seedB) || 0) * lastList.length) % lastList.length;
  const resolveGenderForFirst = (fn) => {
    if (targetGender) return targetGender;
    const tag = inferGenderFromName(fn, names);
    if (tag === 'm' || tag === 'f') return tag;
    return 'm';
  };

  if (inheritSurname) {
    const cleanSur = String(inheritSurname).trim();
    for (let i = 0; i < firstList.length; i += 1) {
      const f = firstList[(fStart + i) % firstList.length];
      const candidate = `${f} ${cleanSur}`;
      if (!used.has(candidate)) {
        return { name: candidate, tone: poolKey || 'everyday', first: f, last: cleanSur, gender: resolveGenderForFirst(f) };
      }
    }
    return { name: `${firstList[fStart]} ${cleanSur}`, tone: poolKey || 'everyday', first: firstList[fStart], last: cleanSur, gender: resolveGenderForFirst(firstList[fStart]) };
  }

  const maxFunnyLen = 18;
  const withinCap = (cand) => (poolKey !== 'funny' || cand.length <= maxFunnyLen);

  const maxTries = Math.min(firstList.length * lastList.length, 48);
  for (let t = 0; t < maxTries; t += 1) {
    const f = firstList[(fStart + t) % firstList.length];
    const l = lastList[(lStart + Math.floor(t / 2)) % lastList.length];
    const candidate = `${f} ${l}`;
    if (!used.has(candidate) && withinCap(candidate)) {
      return { name: candidate, tone: poolKey || 'everyday', first: f, last: l, gender: resolveGenderForFirst(f) };
    }
  }
  if (poolKey === 'funny') {
    const shortFirst = [...firstList].sort((a, b) => a.length - b.length)[0];
    const shortLast = [...lastList].sort((a, b) => a.length - b.length)[0];
    return {
      name: `${shortFirst} ${shortLast}`,
      tone: 'funny',
      first: shortFirst,
      last: shortLast,
      gender: resolveGenderForFirst(shortFirst),
    };
  }
  return {
    name: `${firstList[fStart]} ${lastList[lStart]}`,
    tone: poolKey || 'everyday',
    first: firstList[fStart],
    last: lastList[lStart],
    gender: resolveGenderForFirst(firstList[fStart]),
  };
}

function generateApplicant(state, hrRng, opts = {}) {
  // v0.3.6: Single Source of Truth — pick gender first, then sync both Thai name and look
  const gender = normalizeGender(opts.gender, hrRng.chance(0.5) ? 'f' : 'm');
  const nameSeedA = hrRng.next();
  const nameSeedB = hrRng.next();
  const basePick = pickContextualThaiName(state, nameSeedA, nameSeedB, { gender });
  const allNormal = activeData.traits.traits || [];
  const habits = allNormal.filter((t) => t.layer === 'roomHabit');
  const socials = allNormal.filter((t) => t.layer === 'socialTrait');
  const rules = state.dormRules || {};
  const identity = computeDormIdentity(state);

  // Rare VIP Applicant (~7% chance unless forced) — always matches mystic_vip tone pool & gender
  if (!opts.referredBy && (opts.forceVip || hrRng.chance(0.07))) {
    const vip = hrRng.pick(VIP_PROFILES);
    if (vip) {
      const vipPick = pickContextualThaiName(state, nameSeedA, nameSeedB, { forcedTone: 'mystic_vip', gender });
      const vipAppId = nextId(state, 'app');
      const vipAge = hrRng.int(24, 38);
      return {
        id: vipAppId,
        name: vipPick.name,
        gender,
        age: vipAge,
        jobId: vip.jobId,
        shift: vip.shift,
        vehicleType: deriveVehicleType(vipAppId, vip.jobId, vipAge),
        look: generateRandomLook(hrRng, gender),
        traits: [...vip.traits],
        revealedTraits: [vip.traits[0]],
        secretTrait: null,
        firstImpression: vip.firstImpression,
        publicHint: vip.vipTag,
        referredBy: null,
        vipId: vip.id,
        vipTag: vip.vipTag,
        vipRentBonus: vip.rentBonus,
        patience: 3,
        askedTopics: [],
        interviewLog: [],
        interviewNotes: [],
        lastTell: null,
        negotiatedDeposit: false,
        depositOffer: vip.depositOffer,
        expiresWeek: state.week + 5,
      };
    }
  }
  const first = basePick.first;
  const last = basePick.last;

  // Word-of-Mouth referral (20% chance when there is a happy resident mood >= 75)
  const happyResidents = Object.values(state.persons || {}).filter((p) => p && p.status === 'active' && p.mood >= 75);
  let referredBy = opts.referredBy || null;
  let referrer = null;
  if (!referredBy && happyResidents.length > 0 && hrRng.chance(0.2)) {
    referrer = hrRng.pick(happyResidents);
    referredBy = { personId: referrer.id, name: referrer.name };
  }

  // Layer 1: roomHabit (quietHours & warm_family boost 'quiet', mystic_hub boosts 'tidy')
  let habitId = null;
  if (habits.length > 0) {
    if ((rules.quietHours || identity.id === 'warm_family') && hrRng.chance(0.35) && habits.some((h) => h.id === 'quiet')) {
      habitId = 'quiet';
    } else if (referrer && (referrer.traits || []).includes('noisy') && hrRng.chance(0.45)) {
      habitId = 'noisy';
    } else {
      habitId = hrRng.pick(habits).id;
    }
  } else if (allNormal.length > 0) {
    habitId = hrRng.pick(allNormal).id;
  }

  // Layer 2: socialTrait (Dorm Identity influences applicant personality)
  let socialId = null;
  if (socials.length > 0) {
    if (identity.id === 'mystic_hub' && hrRng.chance(0.45) && socials.some((s) => s.id === 'superstitious')) {
      socialId = 'superstitious';
    } else if (identity.id === 'warm_family' && hrRng.chance(0.4) && socials.some((s) => s.id === 'romantic')) {
      socialId = 'romantic';
    } else {
      socialId = hrRng.pick(socials).id;
    }
  } else if (allNormal.length > 1 && hrRng.chance(0.45)) {
    socialId = hrRng.pick(allNormal).id;
  }
  const traits = Array.from(new Set([habitId, socialId].filter(Boolean)));

  // Job selection: night_owl prefers night shift; premium_soi favors high-income jobs
  const jobs = activeData.catalog.JOBS || DEFAULT_DATA.catalog.JOBS;
  const habitMeta = getTraitMeta(habitId);
  let job = null;
  if (habitMeta?.preferShift) {
    const preferredJobs = jobs.filter((j) => j.shift === habitMeta.preferShift);
    if (preferredJobs.length > 0 && hrRng.chance(0.75)) {
      job = hrRng.pick(preferredJobs);
    }
  }
  if (!job && identity.id === 'premium_soi' && hrRng.chance(0.5)) {
    const highJobs = jobs.filter((j) => safeNum(j.income, 0) >= 1650);
    if (highJobs.length > 0) job = hrRng.pick(highJobs);
  }
  if (!job) job = hrRng.pick(jobs) || DEFAULT_DATA.catalog.JOBS[0];

  // Layer 3: secretTrait (rule_breaker ~22% | shady ~18%, reduced 45% under strictScreen, boosted by shady_legend)
  const allSecrets = activeData.traits.secretTraits || [];
  const ruleBreakers = allSecrets.filter((s) => s.kind === 'rule_breaker');
  const shadys = allSecrets.filter((s) => s.kind === 'shady');
  let shadyChance = 0.18;
  if (identity.id === 'shady_legend') shadyChance += 0.12;
  if (rules.strictScreen) shadyChance *= 0.55;
  if (referrer && isShadySecret(referrer.secretTrait)) shadyChance = Math.min(0.5, shadyChance + 0.25);
  if (opts.cleanGuarantee) shadyChance = 0;

  let secretTrait = null;
  const roll = hrRng.next();
  if (shadys.length > 0 && roll < shadyChance) {
    secretTrait = hrRng.pick(shadys).id;
  } else if (!opts.cleanGuarantee && ruleBreakers.length > 0 && roll < shadyChance + 0.22) {
    secretTrait = hrRng.pick(ruleBreakers).id;
  }

  const revealedTraits = (referredBy || opts.cleanGuarantee) && traits.length > 0 ? [traits[0]] : [];
  const patience = traits.includes('stubborn') ? 2 : 3;

  const appId = nextId(state, 'app');
  const appAge = hrRng.int(21, 42);
  return {
    id: appId,
    name: `${first} ${last}`,
    gender,
    age: appAge,
    jobId: job.id,
    shift: job.shift,
    vehicleType: deriveVehicleType(appId, job.id, appAge),
    look: generateRandomLook(hrRng, gender),
    traits,
    revealedTraits,
    secretTrait,
    firstImpression: pickFirstImpression(traits, secretTrait, state),
    publicHint: '',
    referredBy,
    vipId: null,
    vipTag: null,
    vipRentBonus: 0,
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
  return Object.values(state.rooms || {})
    .filter((r) => !r.householdId)
    .sort(compareRoomsByFloorSlot);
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

  // Market Trend & F1 Lv.3 Noodle Cafe applicant modifiers
  const trendId = state.marketTrend?.id || 'transit_boom';
  if (trendId === 'transit_boom') baseDesired = Math.min(5, baseDesired + 1);
  if (trendId === 'new_dorm_rival') baseDesired = Math.max(1, baseDesired - 1);
  const f1 = getFloorObj(state, 1);
  if (f1 && Array.isArray(f1.amenities)) {
    const hasLv3Noodle = f1.amenities.some((aId, i) => aId === 'vending_noodle' && safeNum(f1.amenityLevels?.[i], 1) >= 3);
    if (hasLv3Noodle) baseDesired = Math.min(5, baseDesired + 1);
  }
  const mapRating = clamp(safeNum(state.mapRating, 4.2), state.buildingTheme === 'tycoon_mansion' ? 4.0 : 1.0, 5.0);
  if (mapRating >= 4.5) baseDesired = Math.min(5, baseDesired + 1);
  else if (mapRating < 3.0) baseDesired = Math.max(1, baseDesired - 1);
  if (state.buildingTheme === 'tycoon_mansion') baseDesired = Math.min(5, baseDesired + 1);
  const prestigeAppChance = getApplicantPrestigeChance(state);
  if (prestigeAppChance > 0 && hrRng.chance(prestigeAppChance)) baseDesired = Math.min(5, baseDesired + 1);
  const relicBonusesForApp = getEquippedRelicBonuses(state);
  if (relicBonusesForApp.applicantBonus > 0) baseDesired = Math.min(5, baseDesired + relicBonusesForApp.applicantBonus);
  baseDesired = Math.min(5, baseDesired + getSoi9Effects(state, activeData.soi9).applicants);

  const desired = safeNum(state.ratingPenaltyWeeks, 0) > 0 ? Math.max(1, baseDesired - 2) : baseDesired;
  while (state.applicants.length < desired) {
    state.applicants.push(generateApplicant(state, hrRng));
  }
  state.hrRngState = hrRng.getState();
  inviteGuestIfDue(state);
}

/** Guests from the first game knock one at a time; no RNG stream is touched. */
function inviteGuestIfDue(state) {
  const hash = chatStableHash(`${state.seed}:${state.week}:guest`);
  const guest = pickNextGuest(state, activeData.soi, hash);
  if (!guest) return;
  state.applicants.push(buildGuestApplicant(guest, state.week));
  state.lastGuestId = guest.id;
  state.nextGuestWeek = state.week + 10 + (hash % 8);
}

export function getGuestById(guestId) {
  return getGuestList(activeData.soi).find((g) => g.id === guestId) || null;
}

/** Collection rows for the guest page: who has moved in so far, and where they are now. */
export function getGuestCollection(state) {
  const items = getGuestList(activeData.soi).map((guest) => {
    const metWeek = safeNum(state?.guestsMet?.[guest.id], 0);
    const resident = Object.values(state?.persons || {}).find((p) => p && p.vipId === guest.id && p.status === 'active') || null;
    const roomId = resident?.householdId ? state.households?.[resident.householdId]?.roomId : null;
    return { guest, metWeek, met: metWeek > 0, resident, room: roomId ? state.rooms?.[roomId] || null : null };
  });
  return { items, metCount: items.filter((i) => i.met).length, totalCount: items.length };
}

function pushGuestChats(state) {
  for (const p of Object.values(state.persons || {})) {
    if (p?.status !== 'active' || !isGuestId(p.vipId)) continue;
    const text = getGuestChatLine(getGuestById(p.vipId), p, state.week);
    if (!text) continue;
    pushChat(state, {
      kind: 'info',
      senderName: p.name,
      roomId: state.households?.[p.householdId]?.roomId || null,
      text,
      meta: { subKind: 'guest', personId: p.id },
    });
  }
}

export function refreshApplicants(state) {
  const next = cloneState(state);
  const vacant = getVacantRooms(next);
  if (vacant.length === 0) return { ok: false, error: 'NO_VACANT_ROOMS', state };
  next.applicants = (next.applicants || []).filter((a) => (a.isLocalChild || isGuestId(a.vipId)) && safeNum(a.expiresWeek, 0) >= next.week);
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

  // Match secretTrait first (respecting allowPets exemption for secret_pet), then normal traits, else default
  const petExempt = isPetRuleExempt(next, app.secretTrait);
  let chosen = null;
  if (petExempt && respBank.secret_pet_allowed) {
    chosen = respBank.secret_pet_allowed;
  } else if (app.secretTrait && !petExempt && respBank[app.secretTrait]) {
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

  const flirtAnswer = getFlirtAnswer(next, app, topicId, activeData.secrets);
  if (flirtAnswer) chosen = { ...chosen, ...flirtAnswer };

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
    const isShady = isShadySecret(app.secretTrait) && !petExempt;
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
      const isShady = isShadySecret(app.secretTrait) && !isPetRuleExempt(next, app.secretTrait);
      tell = isShady ? 'shifty' : null;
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
    const appGender = normalizeGender(
      app.gender || app.look?.gender,
      inferGenderFromName(app.name) === 'f' ? 'f' : 'm'
    );
    const syncedLook = app.look ? { ...app.look, gender: appGender } : null;
    const newPerson = {
      id: personId,
      name: app.name,
      gender: appGender,
      age: app.age,
      ageWeeks: 0,
      birthWeek: next.week - app.age * weeksPerYear,
      jobId: app.jobId,
      shift: app.shift,
      vehicleType: app.vehicleType === null
        ? null
        : (VALID_VEHICLE_TYPES.includes(app.vehicleType) ? app.vehicleType : deriveVehicleType(personId, app.jobId, app.age)),
      look: syncedLook,
      traits: [...(app.traits || [])],
      revealedTraits: [...(app.revealedTraits || [])],
      interviewNotes: [...(app.interviewNotes || [])],
      depositPaid: safeNum(app.depositOffer, 0),
      secretTrait: app.secretTrait || null,
      hiddenRevealed: false,
      mood: next.mutator === 'haunted_dorm' ? 70 : 76,
      relationToHead: 'head',
      householdId: hhId,
      partnerId: null,
      parentIds: Array.isArray(app.parentIds) ? [...app.parentIds] : [],
      age20Resolved: app.age >= 20,
      status: 'active',
      moveInWeek: next.week,
      moveInProp: null,
      vipId: app.vipId || null,
      vipTag: app.vipTag || null,
      vipRentBonus: safeNum(app.vipRentBonus, 0),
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
    shadyFined: false,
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
  if (isGuestId(app.vipId)) {
    if (!next.guestsMet || typeof next.guestsMet !== 'object') next.guestsMet = {};
    next.guestsMet[app.vipId] = next.week;
    const welcome = getGuestById(app.vipId)?.text?.accepted;
    if (welcome) {
      pushChat(next, {
        kind: 'info',
        senderName: app.name,
        roomId,
        text: welcome,
        meta: { subKind: 'guest', personId },
      });
    }
  }
  unlockTenantLegendForPerson(next, next.persons[personId]);
  syncDynamicTitles(next);
  return { ok: true, state: next, personId, householdId: hhId };
}

export function rejectApplicant(state, applicantId) {
  const next = cloneState(state);
  const idx = (next.applicants || []).findIndex((a) => a.id === applicantId);
  if (idx === -1) return { ok: false, error: 'APPLICANT_NOT_FOUND', state };
  const [removed] = next.applicants.splice(idx, 1);
  let farewell = null;
  if (isGuestId(removed?.vipId)) {
    farewell = getGuestById(removed.vipId)?.text?.rejected || null;
    if (farewell) pushLog(next, `${removed.name}: "${farewell}"`, 'tenant');
    next.nextGuestWeek = next.week + 6;
  }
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
  return { ok: true, state: next, farewell };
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
  if (safeNum(room.questRentBonus, 0) > 0) {
    rent += safeNum(room.questRentBonus, 0);
  }
  const hh = room.householdId ? state.households[room.householdId] : null;
  if (hh) {
    const members = hh.memberIds.map((pid) => state.persons[pid]).filter((p) => p && p.status === 'active');
    const extraAdults = members.filter((p) => (p.age || 0) >= 20).length - 1;
    if (extraAdults > 0) rent += extraAdults * 350;

    // Wire tidy.rentMod (1.04) from traits.json + VIP rentBonus!
    let rentMod = 1;
    for (const m of members) {
      if (safeNum(m.vipRentBonus, 0) > 0) {
        rent += safeNum(m.vipRentBonus, 0);
      }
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
    const legacyPct = room.legacy === 'blessed' ? 0.08 : 0;
    const trendPct = state.marketTrend?.id === 'transit_boom' ? 0.06 : 0;
    const viralPct = safeNum(state.viralWeeks, 0) > 0 ? 0.20 : 0;
    const discountPct = safeNum(state.rentDiscountWeeks, 0) > 0 ? -0.15 : 0;
    const themeRentPct = state.buildingTheme === 'tycoon_mansion'
      ? 0.25
      : (state.buildingTheme === 'loft' ? 0.15 : 0);
    const colProg = getCollectionProgress(state);
    const colRentPct = safeNum(colProg.bonuses?.buildingRentBonusPct, 0);
    const relicRentPct = safeNum(getEquippedRelicBonuses(state).rentPct, 0);
    rent *= rentMod * Math.max(0.5, 1 + chemBonusPct + keycardPct + legacyPct + trendPct + viralPct + discountPct + themeRentPct + colRentPct + relicRentPct);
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
  pruneParkingAssignments(state);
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
        { label: `คืนมัดจำเต็ม (ซ่อมเอง -${repairBill.toLocaleString()} · เพจแฉ\u00A0-2%)`, cash: -repairBill },
        { label: `หักมัดจำตามจริง (${repairBill.toLocaleString()} บาท)${hasEvidence ? ' · มีหลักฐาน' : (isStubborn ? ' · เสี่ยงเพจแฉ\u00A0+4%' : '')}`, cash: 0 },
        { label: `หักเผื่อค่าเสื่อม (+400 · เสี่ยงเพจแฉ\u00A0+${isStubborn ? 14 : 8}%)`, cash: 0 },
      ],
    };
  }

  const unhappyExit = members.some((p) => safeNum(p.mood, 50) < 35);
  const happyExit = members.some((p) => safeNum(p.mood, 50) >= 70);
  for (const pid of [...hh.memberIds]) {
    const p = state.persons[pid];
    if (p && p.status === 'active') {
      archivePerson(state, p, reason, lastFloor, summaryText);
    }
  }
  if (unhappyExit && reason !== 'passed') {
    const drop = state.buildingTheme === 'minimal' ? 0.125 : 0.25;
    state.mapRating = clampMapRating(safeNum(state.mapRating, 4.2) - drop, state);
    pushLog(state, `ลูกบ้านย้ายออกด้วยความไม่พอใจ กดรีวิว 1 ดาวบนแอปแผนที่ (เรตติ้งเหลือ ${state.mapRating.toFixed(2)})`, 'event');
  }
  if (happyExit && reason !== 'passed') {
    const hDrop = chatStableHash(`${state.seed}:${state.week}:happy_exit:${hhId}`);
    if ((hDrop % 100) < 45) {
      const dropped = tryUnlockRandomRelic(state, hDrop);
      if (dropped) {
        pushLog(state, `ลูกบ้านย้ายออกอย่างประทับใจ ฝากของตกค้าง "${dropped.name}" ไว้ในตู้โชว์นิติ`, 'life');
      }
    }
  }
  if (room) {
    if (reason === 'arrested' || reason === 'crisis' || safeNum(room.wearScore, 0) >= 12) {
      room.legacy = 'haunted';
    }
    room.hadPriorTenant = true;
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

  // Children only develop/inherit adult secret traits upon turning 20 (never as newborns/kids)
  if (!person.secretTrait && Array.isArray(person.parentIds) && person.parentIds.length > 0) {
    const parentA = state.persons?.[person.parentIds[0]] || null;
    const parentB = state.persons?.[person.parentIds[1]] || null;
    person.secretTrait = inheritSecretTrait(parentA, parentB, activeData.traits, rng);
    person.hiddenRevealed = false;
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
      shadyFined: false,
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
      gender: normalizeGender(person.gender || person.look?.gender, inferGenderFromName(person.name) === 'f' ? 'f' : 'm'),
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

  const cleanupHouseholdAfterLeave = (hh, rm, departedWasHead) => {
    if (!hh) return false;
    if (hh.memberIds.length === 0) {
      if (rm) rm.householdId = null;
      delete state.households[hh.id];
      return true;
    }
    const hasHead = hh.memberIds.some((mid) => state.persons[mid]?.relationToHead === 'head');
    if (departedWasHead || !hasHead) {
      const nextHead = state.persons[hh.memberIds[0]];
      if (nextHead) nextHead.relationToHead = 'head';
    }
    return false;
  };

  const baseSingles = activePersons.filter(
    (p) => !p.partnerId && p.age >= 20 && p.age <= 55 && p.mood >= 55 && p.householdId
  );
  const maxPairsThisWeek = baseSingles.length >= 4 ? 2 : (baseSingles.length >= 2 ? 1 : 0);
  const matchedIds = new Set();

  for (let pairAttempt = 0; pairAttempt < maxPairsThisWeek; pairAttempt += 1) {
    const singles = Object.values(state.persons).filter(
      (p) => p && p.status === 'active'
        && !matchedIds.has(p.id)
        && !p.partnerId
        && p.age >= 20
        && p.age <= 55
        && p.mood >= 55
        && p.householdId
        && state.households[p.householdId]
    );
    if (singles.length < 2) break;

    const a = hrRng.pick(singles);
    const candidates = singles.filter(
      (b) => b.id !== a.id
        && b.householdId !== a.householdId
        && Math.abs(a.age - b.age) <= 18
        && !areRelated(state, a, b)
    );
    if (candidates.length === 0) continue;

    const b = hrRng.pick(candidates);
    let chance = 0.05;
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
    const season = getSeasonInfo(state.week, state.mutator);
    if (season.id === 'cool') chance *= 1.35;
    if (season.festivalId === 'valentine') chance *= 1.4;
    if (safeNum(state.bigEventLastWeek?.mookata, 0) > 0 && state.week - state.bigEventLastWeek.mookata <= 8) {
      chance *= 1.3;
    }

    if (!hrRng.chance(chance)) continue;

    const hhA = state.households[a.householdId];
    const hhB = state.households[b.householdId];
    const rmA = hhA?.roomId ? state.rooms[hhA.roomId] : null;
    const rmB = hhB?.roomId ? state.rooms[hhB.roomId] : null;
    if (!hhA || !hhB || !rmA || !rmB) continue;

    const capA = activeData.catalog.ROOM_TIERS[String(rmA.level)]?.maxOccupants || 3;
    const capB = activeData.catalog.ROOM_TIERS[String(rmB.level)]?.maxOccupants || 3;
    let targetRoom = null;

    if (hhA.memberIds.length + 1 <= capA) {
      // Move ONLY b into hhA (never drag b's parents/siblings)
      const bWasHead = b.relationToHead === 'head';
      const bHadShadyDeal = Boolean(hhB.shadyDealActive);
      hhB.memberIds = hhB.memberIds.filter((id) => id !== b.id);
      a.partnerId = b.id;
      b.partnerId = a.id;
      b.householdId = hhA.id;
      b.relationToHead = 'partner';
      if (!hhA.memberIds.includes(b.id)) hhA.memberIds.push(b.id);
      const hhBEmptied = cleanupHouseholdAfterLeave(hhB, rmB, bWasHead);
      if (hhBEmptied && bHadShadyDeal) {
        hhA.shadyDealActive = true;
      }
      targetRoom = rmA;
    } else if (hhB.memberIds.length + 1 <= capB) {
      // Fallback: move ONLY a into hhB
      const aWasHead = a.relationToHead === 'head';
      const aHadShadyDeal = Boolean(hhA.shadyDealActive);
      hhA.memberIds = hhA.memberIds.filter((id) => id !== a.id);
      a.partnerId = b.id;
      b.partnerId = a.id;
      a.householdId = hhB.id;
      a.relationToHead = 'partner';
      if (!hhB.memberIds.includes(a.id)) hhB.memberIds.push(a.id);
      const hhAEmptied = cleanupHouseholdAfterLeave(hhA, rmA, aWasHead);
      if (hhAEmptied && aHadShadyDeal) {
        hhB.shadyDealActive = true;
      }
      targetRoom = rmB;
    } else {
      // Both rooms full: if a vacant room exists, move ONLY a and b into a new household there
      const vacantRooms = getVacantRooms(state);
      if (vacantRooms.length > 0) {
        const vacantRm = vacantRooms[0];
        const aWasHead = a.relationToHead === 'head';
        const bWasHead = b.relationToHead === 'head';
        hhA.memberIds = hhA.memberIds.filter((id) => id !== a.id);
        hhB.memberIds = hhB.memberIds.filter((id) => id !== b.id);
        const newHhId = nextId(state, 'hh');
        a.partnerId = b.id;
        b.partnerId = a.id;
        a.householdId = newHhId;
        b.householdId = newHhId;
        a.relationToHead = 'head';
        b.relationToHead = 'partner';
        state.households[newHhId] = {
          id: newHhId,
          roomId: vacantRm.id,
          memberIds: [a.id, b.id],
          rentArrears: 0,
          shadyDealActive: false,
          shadyDecision: null,
          shadyFined: false,
          shadyDealCooldownUntil: 0,
          moveLockUntil: 0,
          pendingRentDefer: null,
          createdWeek: state.week,
        };
        vacantRm.householdId = newHhId;
        cleanupHouseholdAfterLeave(hhA, rmA, aWasHead);
        cleanupHouseholdAfterLeave(hhB, rmB, bWasHead);
        targetRoom = vacantRm;
      }
    }

    if (targetRoom) {
      matchedIds.add(a.id);
      matchedIds.add(b.id);
      state.stats.marriages += 1;
      targetRoom.blessedEvents = safeNum(targetRoom.blessedEvents, 0) + 1;
      if (targetRoom.blessedEvents >= 2 && targetRoom.legacy !== 'blessed') {
        targetRoom.legacy = 'blessed';
        pushLog(state, `ห้อง ${formatRoomTag(targetRoom)} กลายเป็น "ห้องมงคล" (ค่าเช่า +8%)!`, 'life');
      }
      const msg = `${a.name} กับ ${b.name} แต่งงานย้ายรวมห้องชั้น ${targetRoom.floor} แล้ว!`;
      pushLog(state, msg, 'life');
      if (Array.isArray(lifeNotices)) lifeNotices.push({ kind: 'marriage', text: msg });
    }
  }

  for (const hh of Object.values(state.households)) {
    const room = hh.roomId ? state.rooms[hh.roomId] : null;
    if (!room) continue;
    const cap = activeData.catalog.ROOM_TIERS[String(room.level)]?.maxOccupants || 3;
    if (hh.memberIds.length >= cap) continue;

    // Allow any active married couple inside the household (including grown adult children who stayed) to have children
    const checkedPairs = new Set();
    let head = null;
    let partner = null;
    for (const mid of hh.memberIds) {
      const m = state.persons[mid];
      if (!m || m.status !== 'active' || !m.partnerId) continue;
      const p2 = state.persons[m.partnerId];
      if (!p2 || p2.status !== 'active' || p2.householdId !== hh.id) continue;
      const key = m.id < p2.id ? `${m.id}:${p2.id}` : `${p2.id}:${m.id}`;
      if (checkedPairs.has(key)) continue;
      checkedPairs.add(key);
      if (m.age >= 22 && m.age <= 45 && p2.age >= 22 && p2.age <= 45 && m.mood >= 50 && p2.mood >= 50) {
        head = m;
        partner = p2;
        break;
      }
    }
    if (!head || !partner) continue;

    if (hrRng.chance(0.055)) {
      const childId = nextId(state, 'p');
      const childGender = hrRng.chance(0.5) ? 'f' : 'm';
      const childSeedA = hrRng.next();
      const childSeedB = hrRng.next();
      const headSur = (head.name || '').trim().split(/\s+/)[1] || 'สุขใจ';
      const partnerSur = (partner.name || '').trim().split(/\s+/)[1] || headSur;
      const inheritedSurname = (headSur !== partnerSur && childSeedA > 0.65) ? partnerSur : headSur;
      const childNamePick = pickContextualThaiName(state, childSeedA, childSeedB, {
        forcedTone: 'everyday',
        inheritSurname: inheritedSurname,
        gender: childGender,
      });
      const { traits } = inheritTraits(head, partner, activeData.traits, hrRng, { allowSecret: false });
      const secretTrait = null;
      const look = inheritLook(head, partner, hrRng, childGender);
      state.persons[childId] = {
        id: childId,
        name: childNamePick.name,
        gender: childGender,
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
      room.blessedEvents = safeNum(room.blessedEvents, 0) + 1;
      if (room.blessedEvents >= 2 && room.legacy !== 'blessed') {
        room.legacy = 'blessed';
        pushLog(state, `ห้อง ${formatRoomTag(room)} กลายเป็น "ห้องมงคล" (ค่าเช่า +8%)!`, 'life');
      }
      const msg = `ยินดีด้วย! ห้องชั้น ${room.floor} มีสมาชิกใหม่ชื่อ น้อง${childNamePick.first}`;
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
  if (Number.isFinite(choice.pageRisk)) applyPageRiskDelta(next, choice.pageRisk);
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
  if (bub.revealTrait) {
    const targetRoom = roomId ? next.rooms?.[roomId] : Object.values(next.rooms || {}).find((r) => r.householdId);
    const mems = targetRoom ? getRoomActiveMembers(next, targetRoom) : Object.values(next.persons || {}).filter((p) => p && p.status === 'active');
    const holder = mems.find((p) => (p.traits || []).includes(bub.revealTrait));
    if (holder) {
      const rev = new Set(Array.isArray(holder.revealedTraits) ? holder.revealedTraits : []);
      rev.add(bub.revealTrait);
      holder.revealedTraits = Array.from(rev);
    }
  }
  next.hrRngState = hrRng.getState();
  next.recentBubbles = [...(next.recentBubbles || []), bubbleId].slice(-6);
  next.stats.bubblesResolved += 1;
  if (next.pendingEvent?.type === 'bubble' && next.pendingEvent.id === bubbleId) {
    next.pendingEvent = null;
  }
  pushLog(next, `จัดการเรื่อง "${bub.title}" → ${bub.choices[choiceIndex].label}`, 'event');
  return { ok: true, state: next };
}

// ---------------------------------------------------------------------------
// "ซอยนี้มีเรื่อง" — branching arcs from data/soi.json
// ---------------------------------------------------------------------------

function applyTopFloorWear(state, wear) {
  // Highest floor that has rooms, so an empty top floor does not absorb the damage
  const topFloor = Math.max(...Object.values(state.rooms || {}).map((r) => safeNum(r?.floor, 1)));
  for (const room of Object.values(state.rooms || {})) {
    if (room?.floor !== topFloor) continue;
    room.wearScore = wear === 'clear'
      ? 0
      : Number(Math.max(0, safeNum(room.wearScore, 0) + wear).toFixed(1));
  }
}

function applySoiEffects(state, fx, cast) {
  if (!fx) return;
  if (Number.isFinite(fx.moodCast)) {
    const { roomA, roomB } = getSoiCastRooms(state, cast);
    const people = new Set([roomA, roomB].flatMap((r) => getRoomActiveMembers(state, r)));
    for (const p of people) p.mood = clamp(p.mood + fx.moodCast, 0, 100);
  }
  if (fx.wearTop === 'clear' || Number.isFinite(fx.wearTop)) applyTopFloorWear(state, fx.wearTop);
  if (fx.stat) state.stats[fx.stat] = safeNum(state.stats[fx.stat], 0) + 1;
  if (fx.installThickWall) {
    const { roomA } = getSoiCastRooms(state, cast);
    if (roomA) roomA.upgrades = { ...(roomA.upgrades || {}), thick_wall: true };
  }
  if (fx.castEnd === 'breakup') movePersonOutAfterBreakup(state, cast.aId);
  if (fx.castEnd === 'evictB') {
    const hhId = state.persons?.[cast.bId]?.householdId;
    if (hhId) {
      vacateHousehold(state, hhId, 'move_out', 'ย้ายออกหลังเคลียร์ศึกข้างห้อง');
      state.stats.earlyMoveOuts += 1;
    }
  }
}

function movePersonOutAfterBreakup(state, personId) {
  const person = state.persons?.[personId];
  const hh = person?.householdId ? state.households?.[person.householdId] : null;
  if (!person || person.status !== 'active' || !hh) return;
  const wasHead = person.relationToHead === 'head';
  hh.memberIds = hh.memberIds.filter((id) => id !== personId);
  const heir = state.persons?.[hh.memberIds.find((id) => safeNum(state.persons?.[id]?.age, 0) >= 20)] || state.persons?.[hh.memberIds[0]];
  if (wasHead && heir) {
    heir.relationToHead = 'head';
    hh.memberIds = [heir.id, ...hh.memberIds.filter((id) => id !== heir.id)];
  }
  const floor = safeNum(state.rooms?.[hh.roomId]?.floor, 2);
  archivePerson(state, person, 'move_out', floor, 'แยกทางกับคู่ แล้วย้ายออกไปเริ่มใหม่');
  pushLog(state, `${person.name} แยกทางกับคู่และย้ายออกจากหอ`, 'life');
}

/** Opens episode `epId` as the pending event and applies what happens on arrival (e.g. storm damage). */
function openSoiEpisode(state, arc, epId, cast, epIndex) {
  const def = arc.episodes.find((e) => e.id === epId);
  if (!def) return false;
  const episode = buildSoiEpisode(state, arc, epId, cast, formatRoomNumber);
  if (def.onEnter) {
    applyChoiceEffects(state, def.onEnter);
    applySoiEffects(state, def.onEnter, cast);
  }
  state.pendingEvent = {
    type: 'arc',
    soi: true,
    arcId: arc.id,
    arcTitle: arc.title,
    epIndex,
    epId,
    cast,
    episode,
    targetRoomId: getSoiCastRooms(state, cast).roomA?.id || null,
  };
  return true;
}

function endSoiArc(state, arc) {
  state.soiArcWeeks = { ...(state.soiArcWeeks || {}), [arc.id]: state.week };
  state.activeArc = null;
}

function advanceSoiArc(state) {
  const active = state.activeArc;
  const arc = getSoiArcs(activeData.soi).find((a) => a.id === active.arcId);
  if (!arc) {
    state.activeArc = null;
    return;
  }
  if (!isSoiCastIntact(state, arc, active.cast)) {
    endSoiArc(state, arc);
    pushLog(state, `เรื่อง "${arc.title}" จบไปเอง เพราะคนในเรื่องย้ายหรือแยกกันไปแล้ว`, 'event');
    return;
  }
  if (!openSoiEpisode(state, arc, active.step, active.cast, safeNum(active.epIndex, 0))) state.activeArc = null;
}

/** Tries to start a soi arc. Uses a stable hash only, so the core RNG stream stays as it was. */
function tryStartSoiArc(state) {
  const hash = chatStableHash(`${state.seed}:${state.week}:soi`);
  const legacyLeft = (activeData.arcs.arcs || []).some((a) => !(state.completedArcs || []).includes(a.id));
  if (legacyLeft && hash % 2 === 0) return false;
  const ready = listStartableSoiArcs(state, activeData.soi, {
    hash: hash >>> 3,
    isRainy: getSeasonInfo(state.week, state.mutator).isRainy,
  });
  if (ready.length === 0) return false;
  const { arc, cast } = ready[(hash >>> 5) % ready.length];
  return openSoiEpisode(state, arc, arc.episodes[0].id, cast, 0);
}

function resolveSoiArcChoice(next, ev, choiceIndex, original) {
  const arc = getSoiArcs(activeData.soi).find((a) => a.id === ev.arcId);
  const choice = arc?.episodes.find((e) => e.id === ev.epId)?.choices?.[choiceIndex];
  if (!choice) return { ok: false, error: 'INVALID_ARC_CHOICE', state: original };
  next.pendingEvent = null;
  applyChoiceEffects(next, choice);
  applySoiEffects(next, choice, ev.cast);
  if (choice.end || !choice.goto) {
    endSoiArc(next, arc);
    next.stats.arcsCompleted += 1;
    pushLog(next, `จบเรื่อง "${arc.title}"`, 'event');
  } else {
    next.activeArc = {
      arcId: arc.id,
      soi: true,
      step: choice.goto,
      epIndex: safeNum(ev.epIndex, 0) + 1,
      cast: ev.cast,
      targetRoomId: ev.targetRoomId,
      nextTriggerWeek: next.week + safeNum(arc.wait, 2),
    };
  }
  return { ok: true, state: next };
}

// ---------------------------------------------------------------------------
// "เรื่องลับในหอ" — data/secrets.json (rules in secrets.js)
// ---------------------------------------------------------------------------

const SECRET_GAP_WEEKS = 5;
const WRONG_ACCUSE_MOOD = -4;

export const getSecretsData = () => activeData.secrets || EMPTY_SECRETS_DATA;

function addMood(people, delta) {
  for (const p of people) if (p?.status === 'active') p.mood = clamp(safeNum(p.mood, 50) + delta, 0, 100);
}

const getFloorPeople = (state, floor) => Object.values(state.rooms).filter((r) => r.floor === floor).flatMap((r) => getRoomActiveMembers(state, r));

/** a leaves alone when another adult can keep the room, otherwise the whole room moves out. */
function movePersonOutAfterSecret(state, personId) {
  const person = state.persons[personId];
  const hh = state.households[person?.householdId];
  if (!hh || person.status !== 'active') return;
  const stays = hh.memberIds.some((id) => id !== personId && state.persons[id]?.status === 'active' && safeNum(state.persons[id].age, 0) >= 20);
  if (stays) {
    movePersonOutAfterBreakup(state, personId);
    return;
  }
  vacateHousehold(state, hh.id, 'move_out', 'ย้ายออกหลังเรื่องลับแตก');
  state.stats.earlyMoveOuts += 1;
}

function applySecretEffects(state, fx, cast, floor) {
  const people = [cast.aId, cast.bId, cast.cId].map((id) => state.persons[id]).filter(Boolean);
  applyChoiceEffects(state, { cash: fx.cash, mood: fx.mood, pageRisk: fx.pageRisk });
  if (fx.moodCast) addMood(people, fx.moodCast);
  if (fx.moodVictims) addMood(people.slice(1), fx.moodVictims);
  if (fx.moodA) addMood(people.slice(0, 1), fx.moodA);
  if (fx.moodFloor) addMood(getFloorPeople(state, floor), fx.moodFloor);
  const [hidden] = fx.revealSecret ? getHiddenTraits(state, cast.aId) : [];
  if (hidden) people[0].revealedTraits = [...(people[0].revealedTraits || []), hidden];
  if (fx.reform) state.secrets.flirts[cast.aId] = { level: 2, reformed: true };
  if (fx.feud && cast.bId) {
    const other = state.persons[cast.aId]?.householdId === state.persons[cast.cId]?.householdId || !cast.cId ? cast.aId : cast.cId;
    const feud = { aId: other, bId: cast.bId, until: state.week + FEUD_WEEKS };
    state.secrets.feuds = [feud, ...state.secrets.feuds.filter((x) => x.aId !== feud.aId || x.bId !== feud.bId)].slice(0, 4);
  }
  if (fx.castEnd === 'evictA') movePersonOutAfterSecret(state, cast.aId);
  if (fx.castEnd === 'breakup') movePersonOutAfterBreakup(state, cast.aId);
}

function openSecretScene(state, storyId, sceneId, cast, extra = {}) {
  const ev = buildSecretEvent(state, getSecretsData(), { storyId, sceneId, cast, ...extra }, formatRoomNumber);
  if (!ev) return false;
  state.pendingEvent = ev;
  return true;
}

/** Closes the story: next one waits a while, and a flirt moves one step on. */
function endSecretStory(state, story, cast) {
  const sc = state.secrets;
  sc.case = null;
  sc.storyWeeks = { ...sc.storyWeeks, [story.id]: state.week };
  sc.nextWeek = state.week + SECRET_GAP_WEEKS + (chatStableHash(`${state.seed}:${state.week}:gap`) % 4);
  if (story.cast === 'flirt') {
    const old = sc.flirts[cast.aId];
    sc.flirts = { ...sc.flirts, [cast.aId]: { level: Math.min(2, safeNum(story.flirtLevel, 0) + 1), reformed: Boolean(old?.reformed) } };
  }
}

function resolveSecretChoice(next, ev, choiceIndex, original, stage) {
  const data = getSecretsData();
  const story = findStory(data, ev.storyId);
  const scene = findScene(data, ev.sceneId);
  const choice = getSceneChoices(scene, ev.step)[choiceIndex];
  if (!story || !choice) {
    // The data changed under an old save: let the player go on instead of locking the game
    if (story && scene) return { ok: false, error: 'INVALID_ARC_CHOICE', state: original };
    next.pendingEvent = null;
    return { ok: true, state: next };
  }
  const { cast } = ev;
  const fill = (t) => fillSoiText(t, next, cast, formatRoomNumber);
  const floor = safeNum(next.rooms[ev.targetRoomId]?.floor, 2);
  const bonus = scene.lines && !ev.step ? getStageBonus(stage) : { pageRisk: 0, moodCast: 0 };
  const fx = choice.effects || {};
  const result = {
    title: fill(scene.title),
    label: fill(choice.label),
    text: fill(choice.result),
    summary: describeSecretChoice(next, choice, cast),
    bonus,
    storyId: story.id,
    sceneId: scene.id,
    choiceId: choice.id,
    isNew: false,
  };
  next.pendingEvent = null;
  applySecretEffects(next, { ...fx, pageRisk: safeNum(fx.pageRisk, 0) + bonus.pageRisk, moodCast: safeNum(fx.moodCast, 0) + bonus.moodCast }, cast, floor);

  if (choice.goto && openSecretScene(next, story.id, choice.goto, cast)) return { ok: true, state: next, result };
  if (choice.next && openSecretScene(next, story.id, scene.id, cast, { step: choice.id, stepText: result.text })) {
    return { ok: true, state: next, result };
  }

  const key = `${scene.id}.${choice.id}`;
  result.isNew = !next.secrets.endings[key];
  next.secrets.endings = { ...next.secrets.endings, [key]: next.week };
  endSecretStory(next, story, cast);
  if (scene.lines) {
    next.secrets.pickup = { until: next.week + PICKUP_WEEKS, floor, items: scene.props.slice(0, 3) };
    const talkers = getFloorPeople(next, floor).filter((p) => p.age >= 15 && !Object.values(cast).includes(p.id));
    (scene.aftermath || []).forEach((text, i) => {
      const p = talkers[(chatStableHash(`${next.seed}:${next.week}:after`) + i) % Math.max(1, talkers.length)];
      const roomId = p ? next.households[p.householdId]?.roomId : null;
      if (p && (i === 0 || talkers.length > 1)) pushChat(next, { kind: 'info', senderName: p.name, roomId, text: fill(text), meta: { subKind: 'secret', personId: p.id } });
    });
  }
  pushLog(next, `จบเรื่องลับ "${story.title}" → ${result.label}`, 'event');
  return { ok: true, state: next, result };
}

function tickSecrets(state) {
  const data = getSecretsData();
  if (data.stories.length === 0) return;
  if (!state.secrets) state.secrets = createSecretsState();
  const sc = state.secrets;
  if (!sc.nextWeek) sc.nextWeek = state.week + 2;

  sc.feuds = sc.feuds.filter((x) => x.until > state.week && isFeudAlive(state, x));
  for (const feud of sc.feuds) {
    addMood([feud.aId, feud.bId].flatMap((id) => getRoomActiveMembers(state, roomOfPerson(state, id))), -1);
  }
  // A known flirt keeps gloomy neighbours of the floor smiling
  const cheered = new Set();
  for (const id of Object.keys(sc.flirts)) {
    const floor = state.persons[id]?.status === 'active' && !sc.flirts[id].reformed ? roomOfPerson(state, id)?.floor : null;
    if (!floor || cheered.has(floor)) continue;
    cheered.add(floor);
    addMood(getFloorPeople(state, floor).filter((p) => p.id !== id && p.age >= 20 && p.mood < 60), 1);
  }
  if (sc.pickup && sc.pickup.until <= state.week) sc.pickup = null;

  if (sc.case) {
    const story = findStory(data, sc.case.id);
    if (!story || !isSecretCastValid(state, story, sc.case.cast)) {
      if (story) pushChatNotice(state, 'info', data.gone.replace('{title}', story.title));
      sc.case = null;
      sc.nextWeek = state.week + 3;
      return;
    }
    if (sc.case.leakWeek <= state.week && !state.pendingEvent) openSecretScene(state, story.id, story.leak, sc.case.cast);
    else sc.case.looks = LOOKS_PER_WEEK;
    return;
  }
  if (state.pendingEvent || state.week < 6) return;
  const due = getDueStory(state, data);
  if (!due) return;
  if (due.story.scene) {
    openSecretScene(state, due.story.id, due.story.scene, due.cast);
    return;
  }
  sc.case = {
    id: due.story.id,
    cast: due.cast,
    suspects: due.suspects,
    found: [],
    cleared: [],
    looks: LOOKS_PER_WEEK,
    startWeek: state.week,
    leakWeek: state.week + CASE_WEEKS,
  };
  const rumor = fillSoiText(due.story.rumor, state, due.cast, formatRoomNumber);
  pushChatNotice(state, 'info', `มีเรื่องลับในหอ: ${rumor}`);
  pushLog(state, `มีเรื่องลับในหอ "${due.story.title}"`, 'event');
}

function isFeudAlive(state, feud) {
  return [feud.aId, feud.bId].every((id) => state.persons[id]?.status === 'active' && roomOfPerson(state, id));
}

export const getSecretCase = (state) => getCaseView(state, getSecretsData(), formatRoomNumber);

/** Feuds and dropped things still waiting for the landlord. */
export function getSecretLeftovers(state) {
  const sc = getSecrets(state);
  return {
    feuds: sc.feuds.filter((x) => isFeudAlive(state, x)).map((x) => ({
      weeksLeft: Math.max(1, x.until - state.week),
      people: [x.aId, x.bId].map((id) => state.persons[id]),
      rooms: [x.aId, x.bId].map((id) => formatRoomNumber(roomOfPerson(state, id))),
    })),
    pickup: sc.pickup ? { ...sc.pickup, weeksLeft: Math.max(1, sc.pickup.until - state.week) } : null,
  };
}

export function lookForSecretClue(state, spotId) {
  const data = getSecretsData();
  const open = getSecrets(state).case;
  if (!open || !data.spots.some((s) => s.id === spotId)) return { ok: false, error: 'NO_CASE', state };
  if (open.found.includes(spotId)) return { ok: false, error: 'ALREADY_FOUND', state };
  if (open.looks <= 0) return { ok: false, error: 'NO_LOOKS_LEFT', state };
  const next = cloneState(state);
  next.secrets.case.looks -= 1;
  next.secrets.case.found.push(spotId);
  return { ok: true, state: next, clue: getClueText(next, data, spotId, formatRoomNumber) };
}

/** Right: a quiet talk opens. Wrong: that room is upset and the secret leaks one week sooner. */
export function accuseSecretSuspect(state, personId) {
  const data = getSecretsData();
  const open = getSecrets(state).case;
  if (state.pendingEvent) return { ok: false, error: 'EVENT_PENDING', state };
  if (!open || !open.suspects.includes(personId) || open.cleared.includes(personId)) return { ok: false, error: 'NOT_A_SUSPECT', state };
  const story = findStory(data, open.id);
  const next = cloneState(state);
  if (!story || !isSecretCastValid(next, story, open.cast)) return { ok: false, error: 'CAST_GONE', state };
  if (personId === open.cast.aId) {
    next.secrets.solved += 1;
    openSecretScene(next, story.id, story.solved, open.cast);
    pushLog(next, `จับได้ว่าใครอยู่เบื้องหลัง "${story.title}"`, 'event');
    return { ok: true, state: next, isRight: true };
  }
  next.secrets.wrong += 1;
  next.secrets.case.cleared.push(personId);
  next.secrets.case.leakWeek -= 1;
  addMood(getRoomActiveMembers(next, roomOfPerson(next, personId)), WRONG_ACCUSE_MOOD);
  const name = getFirstName(next, personId);
  const lines = data.wrong;
  const text = String(lines[chatStableHash(`${next.seed}:${personId}:${next.week}`) % lines.length] || '').replaceAll('{x}', name);
  if (next.secrets.case.leakWeek <= next.week) openSecretScene(next, story.id, story.leak, open.cast);
  return { ok: true, state: next, isRight: false, text, moodDelta: WRONG_ACCUSE_MOOD };
}

export function pickUpSecretItem(state, itemId) {
  const pickup = getSecrets(state).pickup;
  if (!pickup?.items.includes(itemId)) return { ok: false, error: 'NOT_HERE', state };
  const next = cloneState(state);
  const sc = next.secrets;
  const isNew = !sc.lost[itemId];
  sc.lost[itemId] = safeNum(sc.lost[itemId], 0) + 1;
  sc.pickup.items = sc.pickup.items.filter((x) => x !== itemId);
  if (sc.pickup.items.length === 0) sc.pickup = null;
  addMood(getFloorPeople(next, pickup.floor), 1);
  return { ok: true, state: next, isNew };
}

export function sootheSecretFeud(state, index) {
  const feud = getSecrets(state).feuds[index];
  if (!feud) return { ok: false, error: 'NO_FEUD', state };
  if (safeNum(state.cash, 0) < SOOTHE_COST) return { ok: false, error: 'NOT_ENOUGH_CASH', state };
  const next = cloneState(state);
  if (!spendCash(next, SOOTHE_COST).ok) return { ok: false, error: 'NOT_ENOUGH_CASH', state };
  next.secrets.feuds.splice(index, 1);
  addMood([feud.aId, feud.bId].flatMap((id) => getRoomActiveMembers(next, roomOfPerson(next, id))), 4);
  const data = getSecretsData();
  pushLog(next, `เลี้ยงหมูกระทะให้สองห้องคืนดีกัน (-${SOOTHE_COST.toLocaleString()} บาท)`, 'event');
  return { ok: true, state: next, text: data.soothe };
}

/** `stage` = what the player did while a fight played: { watchers, caught }. */
export function resolveArcChoice(state, choiceIndex, stage = null) {
  const next = cloneState(state);
  const ev = next.pendingEvent;
  if (!ev || ev.type !== 'arc') return { ok: false, error: 'NO_PENDING_ARC', state };
  if (ev.soi) return resolveSoiArcChoice(next, ev, choiceIndex, state);
  if (ev.secret) return resolveSecretChoice(next, ev, choiceIndex, state, stage);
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

export function formatRoomNumber(roomOrState, roomId = null) {
  let rm = roomOrState;
  if (roomOrState && typeof roomOrState === 'object' && roomOrState.rooms && roomId) {
    rm = roomOrState.rooms[roomId] || null;
  }
  if (rm && typeof rm === 'object' && Number.isFinite(Number(rm.floor))) {
    const fl = Math.max(1, Math.floor(Number(rm.floor)));
    const sl = Math.max(0, Math.floor(Number(rm.slot) || 0)) + 1;
    return `${fl}${String(sl).padStart(2, '0')}`;
  }
  return 'ซอย 9';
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
      // Rooms two floors apart can never touch: skip them first, tall dorms have thousands of such pairs
      if (Math.abs(a.floor - b.floor) > 1) continue;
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
            ensureMod(vic.id).pageRiskDelta += 0.48 * sealFactor(src);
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
            ensureMod(vic.id).pageRiskDelta += 0.4 * sealFactor(src);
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
            ensureMod(vic.id).pageRiskDelta += 0.32;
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

      // 6. heavy_footsteps (Up-Down: >=3 people OR child OR noisy above quiet) — 100% blocked by sound_floor on top OR bottom; softened 50% by floor elevator
      const checkFootsteps = (top, topMem, bot, botMem) => {
        if (!isVerticalPair(top, bot)) return;
        if (top.upgrades?.sound_floor || bot.upgrades?.sound_floor) return;
        const heavyTop = topMem.length >= 3 || roomHasChild(topMem) || roomHasTrait(topMem, 'noisy');
        if (heavyTop && roomHasTrait(botMem, 'quiet')) {
          const elevDamp = getFloorObj(state, top.floor)?.hasElevator ? 0.5 : 1;
          discoveredSet.add('heavy_footsteps');
          activeEffects.push({ id: 'heavy_footsteps', rooms: [bot.id, top.id] });
          ensureMod(bot.id).moodDelta -= 3 * elevDamp;
          ensureMod(bot.id).pageRiskDelta += 0.4 * sealFactor(top) * elevDamp;
          const rev = roomHasTrait(topMem, 'noisy') ? ['noisy'] : [];
          if (elevDamp === 1 || roomHasTrait(topMem, 'noisy')) {
            complaints.push({ chemId: 'heavy_footsteps', reporterRoomId: bot.id, sourceRoomId: top.id, revealTraits: rev });
          }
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
      let maxLaundryLv = 1;
      let aboveParcel = false;
      for (let sIdx = r.slot; sIdx < r.slot + (r.width || 1); sIdx += 1) {
        if (f1.amenities[sIdx] === 'coin_laundry') {
          aboveLaundry = true;
          maxLaundryLv = Math.max(maxLaundryLv, safeNum(f1.amenityLevels?.[sIdx], 1));
        }
        if (f1.amenities[sIdx] === 'parcel_desk') aboveParcel = true;
      }
      const laundryTier = getF1AmenityTier('coin_laundry', maxLaundryLv);
      const vibeMult = laundryTier ? safeNum(laundryTier.laundryVibeMult, 1) : 1;
      if (aboveLaundry && vibeMult > 0 && roomHasTrait(mem, 'quiet') && !r.upgrades?.sound_floor) {
        discoveredSet.add('laundry_vibe');
        activeEffects.push({ id: 'laundry_vibe', rooms: [r.id] });
        ensureMod(r.id).moodDelta -= 2 * vibeMult;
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
const LINE_CHAT_DEFAULT_REPLIES = {
  rent_defer: {
    juristic: 'ได้ รอบนี้ให้ผัดไปสัปดาห์หน้านะ',
    tenant: ['ขอบคุณมากนิติ อาทิตย์หน้าเงินออกแล้วโอนให้ทันทีเลย'],
    sticker: 'thanks',
    tone: 'accept',
    badge: 'รับทราบ',
    effectNote: 'อารมณ์ +5 · จ่ายสัปดาห์หน้า',
  },
  rent_fine: {
    juristic: 'เลื่อนได้ แต่ขอคิดค่าปรับช้า +250 บ. ตามกฎหอนะ',
    tenant: ['เข้าใจตามกฎ... เดี๋ยวรีบหามาเคลียร์ให้นะนิติ'],
    sticker: 'ok',
    tone: 'neutral',
    badge: 'ยอมรับปรับ',
    effectNote: '+250 บ. · อารมณ์ -8',
  },
  rent_ultimatum: {
    juristic: 'รอบนี้ผัดไม่ได้จริง ๆ ขอเก็บเต็มยอดวันนี้เลยนะ',
    tenant: ['โหดจังนิติ เดี๋ยวไปกดมาจ่ายให้เดี๋ยวนี้เลย'],
    sticker: null,
    tone: 'defiant',
    badge: 'จ่ายทันที',
    effectNote: 'เก็บเต็มทันที · เพจแฉ +4%',
  },
  quest_accept: {
    juristic: 'รับเรื่องไว้แล้ว เดี๋ยวจัดให้ทันภายใน {weeks} สัปดาห์นะ',
    tenant: ['ขอบคุณมากเลยนิติ เดี๋ยวสมทบให้ตามที่คุยไว้เลย!'],
    sticker: 'thanks',
    tone: 'accept',
    badge: 'ขอบคุณ',
    effectNote: 'รับคำขอแล้ว · เดดไลน์ ส.{deadline}',
  },
  quest_decline: {
    juristic: 'รอบนี้ขอผ่านก่อนนะ งบหอยังตึงอยู่',
    tenant: ['โอเค เข้าใจนะนิติ ไว้โอกาสหน้าค่อยว่ากัน'],
    sticker: 'ok',
    tone: 'neutral',
    badge: 'รับทราบ',
    effectNote: 'ปฏิเสธคำขอแล้ว',
  },
};

function resolveLineReplyTemplates(key, seedKey, vars = {}) {
  const dataReplies = getGameData()?.chats?.lineReplies;
  const src = (dataReplies && typeof dataReplies === 'object' && dataReplies[key]) || {};
  const def = LINE_CHAT_DEFAULT_REPLIES[key] || {};
  const fill = (raw) => String(raw || '')
    .replace(/\{weeks\}/g, String(vars.weeks ?? 4))
    .replace(/\{deadline\}/g, String(vars.deadline ?? ''))
    .replace(/\{amount\}/g, Number(vars.amount || 0).toLocaleString());
  const jText = fill(typeof src.juristic === 'string' && src.juristic.trim() ? src.juristic : def.juristic);
  const tPool = Array.isArray(src.tenant) && src.tenant.length > 0
    ? src.tenant
    : (typeof src.tenant === 'string' && src.tenant.trim() ? [src.tenant] : (def.tenant || []));
  let hash = 0;
  const k = String(seedKey || key);
  for (let i = 0; i < k.length; i += 1) hash = ((hash * 31) + k.charCodeAt(i)) % 997;
  const tRaw = tPool.length > 0 ? tPool[hash % tPool.length] : '';
  return {
    juristic: jText,
    tenant: fill(tRaw),
    sticker: src.sticker !== undefined ? src.sticker : (def.sticker || null),
    tone: src.tone || def.tone || 'neutral',
    badge: src.badge || def.badge || 'ตอบกลับ',
    effectNote: fill(src.effectNote || def.effectNote || ''),
  };
}

function appendLineReplyPair(msg, next, key, personId, vars = {}) {
  if (!Array.isArray(msg.replies)) msg.replies = [];
  const tpl = resolveLineReplyTemplates(key, `${msg.id || ''}:${key}`, vars);
  if (tpl.juristic) {
    msg.replies.push({
      senderRole: 'juristic',
      senderName: 'นิติหอพัก',
      text: tpl.juristic,
      week: next.week,
    });
  }
  if (tpl.tenant) {
    msg.replies.push({
      senderRole: 'tenant',
      senderName: msg.senderName || 'ลูกบ้าน',
      personId: personId || msg.meta?.personId || null,
      text: tpl.tenant,
      tone: tpl.tone,
      badge: tpl.badge,
      sticker: tpl.sticker || null,
      effectNote: tpl.effectNote || '',
      week: next.week,
    });
  }
}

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
  const headPid = members[0]?.id || msg.meta?.personId || null;

  if (action === 'defer') {
    msg.actionState = 'deferred';
    msg.threadStatus = 'resolved';
    msg.read = true;
    for (const m of members) m.mood = clamp(m.mood + 5, 0, 100);
    if (hh) {
      hh.pendingRentDefer = { amount, dueWeek: next.week + 1 };
    }
    appendLineReplyPair(msg, next, 'rent_defer', headPid, { amount });
    pushLog(next, `ยอมให้ ${msg.senderName || 'ลูกบ้าน'} ผัดค่าเช่า 1 สัปดาห์ (อารมณ์ +5)`, 'tenant');
    return { ok: true, state: next, action };
  }

  if (action === 'fine') {
    msg.actionState = 'fined';
    msg.threadStatus = 'resolved';
    msg.read = true;
    next.cash = Math.round(next.cash + amount + 250);
    next.monthlyFineIncome = Math.round(safeNum(next.monthlyFineIncome, 0) + 250);
    next.stats.totalRentCollected = safeNum(next.stats.totalRentCollected, 0) + amount;
    next.stats.totalFinesCollected = safeNum(next.stats.totalFinesCollected, 0) + 250;
    for (const m of members) m.mood = clamp(m.mood - 8, 0, 100);
    if (hh) hh.rentArrears = Math.max(0, hh.rentArrears - 1);
    appendLineReplyPair(msg, next, 'rent_fine', headPid, { amount });
    pushLog(next, `เก็บค่าเช่าพร้อมค่าปรับล่าช้า +250 จาก ${msg.senderName || 'ลูกบ้าน'}`, 'event');
    return { ok: true, state: next, action };
  }

  if (action === 'ultimatum') {
    msg.actionState = 'ultimatum';
    msg.threadStatus = 'resolved';
    msg.read = true;
    next.cash = Math.round(next.cash + amount);
    next.stats.totalRentCollected = safeNum(next.stats.totalRentCollected, 0) + amount;
    next.pageRisk = clamp(next.pageRisk + 4, 0, 100);
    if (hh) hh.rentArrears = Math.max(0, hh.rentArrears - 1);
    appendLineReplyPair(msg, next, 'rent_ultimatum', headPid, { amount });
    pushLog(next, `ยื่นคำขาดเก็บค่าเช่าทันทีจาก ${msg.senderName || 'ลูกบ้าน'} (เพจแฉ +4%)`, 'event');
    return { ok: true, state: next, action };
  }

  return { ok: false, error: 'UNKNOWN_RENT_ACTION', state };
}

/**
 * Proactive 1-on-1 rent chase in DM for any room with rentArrears > 0.
 * Zero RNG drift; reuses existing pending rent_defer thread if already open.
 */
export function startRentChaseDm(state, roomId) {
  const room = state?.rooms?.[roomId];
  if (!room || !room.householdId) {
    return { ok: false, error: 'ROOM_NOT_FOUND', state };
  }
  const hh = state.households?.[room.householdId];
  if (!hh) {
    return { ok: false, error: 'HOUSEHOLD_NOT_FOUND', state };
  }
  const arrears = Math.max(0, Math.floor(safeNum(hh.rentArrears, 0)));
  if (arrears <= 0) {
    return { ok: false, error: 'NO_ARREARS', state };
  }
  const existing = (Array.isArray(state.chats) ? state.chats : []).find(
    (m) => m && m.kind === 'rent_defer' && m.actionState === 'pending' && (m.roomId === roomId || m.meta?.householdId === hh.id)
  );
  if (existing) {
    return { ok: true, state, chatId: existing.id, alreadyOpen: true };
  }
  if (hh.pendingRentDefer) {
    return { ok: false, error: 'ALREADY_DEFERRED', state };
  }

  const next = cloneState(state);
  const head = (Array.isArray(hh.memberIds) ? hh.memberIds : [])
    .map((pid) => next.persons?.[pid])
    .find((p) => p && p.status === 'active');
  const senderName = head?.name || 'ลูกบ้าน';
  const amount = Math.max(0, Math.round(getRoomRent(next, roomId)));
  const text = arrears >= 2
    ? `นิติทักทวงค่าเช่าค้าง ${arrears} เดือน (${amount.toLocaleString()} บ.) · ${senderName}: "ขอโทษจริงๆ พี่ ช่วงนี้หมุนเงินไม่ทัน ขอคุยทางออกหน่อยได้ไหม"`
    : `นิติทักทวงค่าเช่าค้าง ${arrears} เดือน (${amount.toLocaleString()} บ.) · ${senderName}: "พอดีเงินเดือนยังไม่ออกเลย ขอผัดไปอีกนิดหรือให้พี่นิติตัดสินใจเลย"`;

  const entry = pushChat(next, {
    kind: 'rent_defer',
    channel: 'dm',
    senderName,
    roomId,
    text,
    actionState: 'pending',
    threadStatus: 'pending',
    meta: {
      householdId: hh.id,
      personId: head?.id || null,
      amount,
      arrears,
      initiatedByJuristic: true,
      channel: 'dm',
    },
  });
  return { ok: true, state: next, chatId: entry.id, alreadyOpen: false };
}

export const CHAT_VOUCHER_COST = 300;
export const CHAT_INVESTIGATE_COST = 150;
export const CHAT_TREAT_COST = 150;
export const CHAT_MAX_REPLY_TURNS = 3;

export function chatStableHash(str) {
  let h = 2166136261;
  const s = String(str || '');
  for (let i = 0; i < s.length; i += 1) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/**
 * v0.2.8: Interactive Juristic Chat Reply Loop with Investigate, Witness Bubbles, Turn Cap & Communal Context
 * action = 'mediate' | 'warn' | 'voucher' | 'investigate'
 * - Separates rent_defer from quest (quest threads remain interactive)
 * - Caps msg.replyTurns at CHAT_MAX_REPLY_TURNS (3) to prevent infinite tense loops
 * - Factors in real B1/F1/R communal zones (shrine, storage, parking, cafe/study_lounge)
 * - Appends witness bubble (senderRole: 'witness') when a 3rd active room exists on tense / zone_drama / complaint
 * - Deterministic via chatStableHash without consuming hrRngState/rngState.
 */
export function eavesdropBanter(state, payload = {}) {
  const next = cloneState(state);
  const weekNow = Math.max(1, Math.floor(safeNum(next.week, 1)));
  if (safeNum(next.lastEavesdropWeek, 0) !== weekNow) {
    next.eavesdropWeekCount = 0;
  }

  const pA = payload?.speakerAId ? next.persons?.[payload.speakerAId] || null : null;
  const pB = payload?.speakerBId ? next.persons?.[payload.speakerBId] || null : null;
  // Deterministic hash (strictly zero mutations to hrRngState / rngState)
  const hVal = chatStableHash(`${next.seed}:${weekNow}:${payload?.speakerAId || ''}:${payload?.speakerBId || ''}:${payload?.zone || ''}:${payload?.lineA || ''}`);

  // Priority 1: Reveal unrevealed secretTrait on speaker A or B immediately
  const hiddenCandidates = [pA, pB].filter((p) => p && p.status === 'active' && hasActiveSecretTrait(p) && !p.hiddenRevealed);
  if (hiddenCandidates.length > 0) {
    const targetP = hiddenCandidates[hVal % hiddenCandidates.length];
    targetP.hiddenRevealed = true;
    next.eavesdropCount = Math.max(0, Math.floor(safeNum(next.eavesdropCount, 0))) + 1;
    next.lastEavesdropWeek = weekNow;
    if (next.stats && typeof next.stats === 'object') {
      next.stats.shadyReveals = Math.max(0, Math.floor(safeNum(next.stats.shadyReveals, 0))) + 1;
    }
    unlockTenantLegendForPerson(next, targetP);
    pushLog(next, `แอบฟังบทสนทนาของ ${targetP.name} จนเปิดโปงพิรุธลับได้ทันที!`, 'event');
    return {
      ok: true,
      state: next,
      outcome: 'secret_revealed',
      revealedPersonId: targetP.id,
      resultText: 'แอบฟังเจอพิรุธลับ!',
    };
  }

  // Priority 2: Active moleRoomId clue (once per week)
  const moleRoom = next.moleRoomId ? next.rooms?.[next.moleRoomId] || null : null;
  if (moleRoom && safeNum(next.lastMoleEavesdropWeek, 0) < weekNow) {
    next.pageRisk = clamp(safeNum(next.pageRisk, 0) - 2, 0, 100);
    next.lastMoleEavesdropWeek = weekNow;
    next.eavesdropCount = Math.max(0, Math.floor(safeNum(next.eavesdropCount, 0))) + 1;
    next.lastEavesdropWeek = weekNow;
    const moleFloor = Math.max(2, Math.floor(safeNum(moleRoom.floor, 2)));
    pushLog(next, `แอบฟังได้เบาะแสหนอนบ่อนไส้! มีคนซุบซิบว่ามาจากแถวชั้น F${moleFloor} (เพจแฉ -2%)`, 'event');
    return {
      ok: true,
      state: next,
      outcome: 'mole_clue',
      moleFloor,
      resultText: 'ได้เบาะแสหนอนบ่อนไส้!',
    };
  }

  // Priority 3: General banter eavesdrop (max 2 times per week)
  const curWeekCount = Math.max(0, Math.floor(safeNum(next.eavesdropWeekCount, 0)));
  if (curWeekCount < 2) {
    next.eavesdropWeekCount = curWeekCount + 1;
    next.eavesdropCount = Math.max(0, Math.floor(safeNum(next.eavesdropCount, 0))) + 1;
    next.lastEavesdropWeek = weekNow;
    for (const sp of [pA, pB]) {
      if (sp && sp.status === 'active') {
        sp.mood = clamp(safeNum(sp.mood, 50) + 2, 0, 100);
      }
    }
    next.pageRisk = clamp(safeNum(next.pageRisk, 0) - 1, 0, 100);
    const snippet = payload?.lineA ? ` "${String(payload.lineA).slice(0, 26)}"` : '';
    pushLog(next, `แอบฟังบทซุบซิบในหอ${snippet} ได้ข้อมูลลูกบ้าน (อารมณ์ +2, เพจแฉ -1%)`, 'info');
    return {
      ok: true,
      state: next,
      outcome: 'gossip_info',
      resultText: 'แอบฟังได้ข้อมูลหอ!',
    };
  }

  return {
    ok: false,
    error: 'WEEKLY_QUOTA_REACHED',
    state,
    outcome: 'quota_full',
    resultText: 'สัปดาห์นี้แอบฟังครบโควตาแล้ว',
  };
}

export function replyJuristicChat(state, chatId, action) {
  const validActions = ['mediate', 'warn', 'voucher', 'investigate', 'thank', 'treat', 'pin_review', 'ack', 'care_room', 'remind'];
  if (!validActions.includes(action)) {
    return { ok: false, error: 'UNKNOWN_CHAT_ACTION', state };
  }
  const next = cloneState(state);
  const list = Array.isArray(next.chats) ? next.chats : [];
  const msg = list.find((m) => m && m.id === chatId);
  if (!msg) return { ok: false, error: 'CHAT_NOT_FOUND', state };
  if (isSystemChatNotice(msg)) {
    return { ok: false, error: 'SYSTEM_NOTICE_NOT_REPLYABLE', state };
  }
  if (msg.threadStatus === 'resolved') {
    return { ok: false, error: 'THREAD_ALREADY_RESOLVED', state };
  }
  if (msg.kind === 'rent_defer' || msg.kind === 'quest') {
    return { ok: false, error: 'USE_DEDICATED_ACTION', state };
  }
  const curTurns = Math.max(0, Math.floor(safeNum(msg.replyTurns, 0)));
  if (curTurns >= CHAT_MAX_REPLY_TURNS) {
    return { ok: false, error: 'MAX_REPLY_TURNS', state };
  }

  const profile = getChatActionProfile(msg);
  const allowedSpecs = getChatActionSpecs(next, msg);
  if (!allowedSpecs.some((sp) => sp.id === action)) {
    return { ok: false, error: 'ACTION_NOT_ALLOWED_FOR_THREAD', state };
  }
  if (action === 'pin_review' && hasPinnedReviewThisWeek(next)) {
    return { ok: false, error: 'PIN_REVIEW_WEEKLY_LIMIT', state };
  }
  if (action === 'voucher' && safeNum(next.cash, 0) < CHAT_VOUCHER_COST) {
    return { ok: false, error: 'INSUFFICIENT_CASH', state };
  }
  if (action === 'investigate' && safeNum(next.cash, 0) < CHAT_INVESTIGATE_COST) {
    return { ok: false, error: 'INSUFFICIENT_CASH', state };
  }
  if (action === 'treat' && safeNum(next.cash, 0) < CHAT_TREAT_COST) {
    return { ok: false, error: 'INSUFFICIENT_CASH', state };
  }

  if (!Array.isArray(msg.replies)) msg.replies = [];

  const msgText = String(msg.text || '');
  const meta = msg.meta && typeof msg.meta === 'object' ? msg.meta : {};
  const zoneEventId = String(meta.zoneEventId || '');
  const isAlumniVisit = msg.kind === 'alumni_visit';
  const isTheft = msg.kind === 'complaint' && msg.chemId === 'theft';
  const isRoomHistory = msg.kind === 'legacy_drama' && meta.legacyType !== 'cross_gen' && !msgText.includes('ฝากกุญแจ');
  const isCrossGen = msg.kind === 'legacy_drama' && (meta.legacyType === 'cross_gen' || msgText.includes('ฝากกุญแจ'));
  const isRentDefault = msg.kind === 'info' && (meta.subKind === 'rent_default' || msgText.includes('ค้างไว้ก่อน') || msgText.includes('เบี้ยว'));
  const isRainLeak = msg.kind === 'info' && (meta.subKind === 'rain_leak' || msgText.includes('ฝนตกหนัก') || msgText.includes('ซึม'));
  const isLaundryVibe = msg.kind === 'complaint' && msg.chemId === 'laundry_vibe';

  // Select responder based on msg.kind and action:
  // - gossip + investigate: MUST target sourceRoomId (suspect), never the tipster roomId
  // - gossip + thank / praise / zone_drama / legacy_drama / info: prefer original sender
  // - complaint / move_threat / reveal / crisis: prefer target room (sourceRoomId -> roomId)
  // - alumni_visit: NEVER fallback to a random active tenant
  const senderFirstKinds = ['praise', 'zone_drama', 'legacy_drama', 'info'];
  const preferSender = (msg.kind === 'gossip' && action !== 'investigate') || senderFirstKinds.includes(msg.kind);

  const getRoomIfOccupied = (rid) => (rid && next.rooms?.[rid]?.householdId ? rid : null);
  let targetRoomId = null;
  if (!isAlumniVisit) {
    if (msg.kind === 'gossip' && action === 'investigate') {
      targetRoomId = getRoomIfOccupied(msg.sourceRoomId) || getRoomIfOccupied(meta.moleRoomId) || null;
    } else if (preferSender) {
      targetRoomId = getRoomIfOccupied(msg.roomId) || getRoomIfOccupied(msg.sourceRoomId);
    } else {
      targetRoomId = getRoomIfOccupied(msg.sourceRoomId) || getRoomIfOccupied(msg.roomId);
    }
  }
  const targetRoom = targetRoomId ? next.rooms[targetRoomId] : null;
  const targetHh = targetRoom?.householdId ? next.households?.[targetRoom.householdId] : null;
  const targetMembers = targetHh
    ? targetHh.memberIds.map((pid) => next.persons?.[pid]).filter((p) => p && p.status === 'active')
    : [];

  let responder = null;
  if (!isAlumniVisit) {
    if (preferSender && meta.personId && next.persons?.[meta.personId]?.status === 'active') {
      responder = next.persons[meta.personId];
    }
    if (!responder) responder = targetMembers[0] || null;
    if (!responder && !(msg.kind === 'gossip' && action === 'investigate') && meta.personId && next.persons?.[meta.personId]) {
      responder = next.persons[meta.personId];
    }
    if (!responder && !(msg.kind === 'gossip' && action === 'investigate')) {
      const activeAll = Object.values(next.persons || {}).filter((p) => p && p.status === 'active');
      if (activeAll.length > 0) {
        const pickIdx = chatStableHash(`${next.seed}:${msg.id}:fallback`) % activeAll.length;
        responder = activeAll[pickIdx];
      }
    }
  }

  const otherRoomId = isAlumniVisit
    ? null
    : (preferSender
      ? (msg.sourceRoomId && msg.sourceRoomId !== targetRoomId ? getRoomIfOccupied(msg.sourceRoomId) : null)
      : (msg.roomId && msg.roomId !== targetRoomId ? getRoomIfOccupied(msg.roomId) : null));
  const callerRoom = otherRoomId ? next.rooms[otherRoomId] : null;
  const callerHh = callerRoom?.householdId ? next.households?.[callerRoom.householdId] : null;
  const callerMembers = callerHh
    ? callerHh.memberIds.map((pid) => next.persons?.[pid]).filter((p) => p && p.status === 'active')
    : [];

  const responderName = isAlumniVisit
    ? (msg.senderName || 'ศิษย์เก่าซอย 9')
    : (responder
      ? (targetRoom ? `${responder.name} (F${targetRoom.floor}-ช่อง ${targetRoom.slot + 1})` : responder.name)
      : (msg.senderName || 'ลูกบ้านในกลุ่ม'));
  const hVal = chatStableHash(`${next.seed}:${next.week}:${msg.id}:${action}:${responder?.id || (isAlumniVisit ? 'alumni' : '')}:${curTurns}`);

  // Real communal context from B1 / F1 / R
  const b1List = Array.isArray(next.communal?.B1) ? next.communal.B1 : [];
  const rList = Array.isArray(next.communal?.R) ? next.communal.R : [];
  const f1Amenities = Array.isArray(getFloorObj(next, 1)?.amenities) ? getFloorObj(next, 1).amenities : [];
  const hasShrine = rList.some((it) => it && it.id === 'shrine');
  const hasStorage = b1List.some((it) => it && it.id === 'storage');
  const hasParking = b1List.some((it) => it && it.id === 'parking');
  const hasF1Lounge = f1Amenities.includes('cafe') || f1Amenities.includes('study_lounge');

  const isShady = !isAlumniVisit && Boolean(targetHh?.shadyDealActive || targetMembers.some((p) => p.secretTrait));
  const isAlreadyTense = msg.threadStatus === 'tense' || msg.escalated;
  const avgMood = targetMembers.length > 0
    ? targetMembers.reduce((sum, p) => sum + safeNum(p.mood, 50), 0) / targetMembers.length
    : safeNum(responder?.mood, 55);

  const pickContextualJuristicLine = () => {
    if (action === 'thank') {
      if (isAlumniVisit) {
        return [
          'ขอบคุณมากเลยที่แวะมาเยี่ยมหอเก่า พร้อมของฝากและแนะนำเพื่อนดี ๆ มาให้ นิติยินดีต้อนรับเสมอ',
          'คิดถึงลูกบ้านเก่าเหมือนกัน ขอบคุณสำหรับขนมและคำแนะนำดี ๆ แวะมาเที่ยวซอย 9 ได้ตลอดนะ',
        ][hVal % 2];
      }
      if (msg.kind === 'gossip') {
        return [
          'ขอบคุณที่ช่วยเป็นหูเป็นตาให้หอพัก นิติจดข้อมูลไว้แล้ว เดี๋ยวคอยจับตาดูความเรียบร้อยให้',
          'รับทราบเบาะแสแล้ว ขอบคุณที่ช่วยกระซิบบอกนิติก่อนเรื่องบานปลายนะ',
        ][hVal % 2];
      }
      return [
        'ขอบคุณสำหรับคำชมดี ๆ นะ นิติและทีมงานจะช่วยดูแลบรรยากาศหอให้น่าอยู่แบบนี้ต่อไป',
        'ดีใจมากที่อยู่แล้วสบายใจ ขอบคุณที่ช่วยสร้างบรรยากาศอบอุ่นให้หอพักซอย 9 นะ',
      ][hVal % 2];
    }
    if (action === 'treat') {
      if (isAlumniVisit) {
        return `นิติขอเลี้ยงน้ำเย็น ๆ กับคูปองขนม (${CHAT_TREAT_COST} บาท) ตอบแทนที่แวะมาเยี่ยมหอเก่านะ`;
      }
      return `นิติส่งคูปองเครื่องดื่มปลอบขวัญและขอบคุณ (${CHAT_TREAT_COST} บาท) ให้ในแชท ขอบคุณที่รักหอเรานะ`;
    }
    if (action === 'pin_review') {
      if (isAlumniVisit) {
        return 'นิติขอปักหมุดโพสต์เยี่ยมหอของศิษย์เก่าไว้หน้าบอร์ดประชาสัมพันธ์หอให้ลูกบ้านรุ่นใหม่ได้อ่านกันนะ';
      }
      return 'นิติขอปักหมุดรีวิวดี ๆ นี้ไว้หน้าบอร์ดหอพักซอย 9 เพื่อเป็นกำลังใจให้ทั้งตึกเลยนะ';
    }
    if (action === 'ack') {
      if (profile === 'praise') return 'นิติรับทราบและกดรับข้อความไว้เรียบร้อย ขอบคุณมากนะ';
      if (isRentDefault) return 'นิติรับทราบและลงบันทึกยอดค้างชำระรอบนี้ไว้แล้ว รบกวนรีบเคลียร์ให้เรียบร้อยตามกำหนดนะ';
      if (isTheft) return 'นิติรับทราบเหตุของหายและลงบันทึกไว้ในสมุดเวรแล้ว จะเพิ่มความถี่ในการเดินตรวจโถงให้';
      return 'นิติรับทราบเรื่องและลงบันทึกเรียบร้อยแล้ว ขอบคุณที่แจ้งเข้ามาให้ทราบนะ';
    }
    if (action === 'care_room') {
      if (isRainLeak) return 'นิติรับแจ้งเรื่องฝ้าซึมแล้ว เดี๋ยวให้ช่างรีบขึ้นเช็กรอยรั่วดาดฟ้าและซับความชื้นให้ทันที';
      if (isLaundryVibe) return 'นิติรับเรื่องแรงสั่นจากเครื่องซักผ้าชั้น 1 แล้ว เดี๋ยวตรวจฐานยางรองเครื่องและแผนปูพื้นซับเสียงให้นะ';
      if (isTheft) return 'นิติรับเรื่องของหายหน้าห้องแล้ว เดี๋ยวช่วยไล่เช็กทางเดิน เพิ่มรอบตรวจ และแนะนำจุดติดกล้อง/คีย์การ์ดให้';
      if (isRoomHistory) return 'นิติรับเรื่องแล้ว เดี๋ยวส่งทีมเข้าไปช่วยเก็บของเก่าตกค้าง ทำความสะอาด และดูแลความเรียบร้อยให้สบายใจนะ';
      if (zoneEventId === 'zone_f1_malfunction') return 'นิติรับแจ้งตู้ส่วนกลางชั้น 1 รวนแล้ว เดี๋ยวส่งช่างลงไปรีเซ็ตระบบและเคลียร์คิวให้ทันที';
      if (zoneEventId === 'zone_r_solar_birds') return 'นิติรับเรื่องฝูงนกบนแผงโซลาร์เซลล์แล้ว เดี๋ยวขึ้นไปไล่นกและเช็ดแผงให้ไฟผลิตเต็มกำลัง';
      if (zoneEventId === 'zone_b1_workshop_tools') return 'นิติรับทราบเรื่องเครื่องมือคลังช่าง B1 แล้ว เดี๋ยวช่วยประกาศตามหาและจัดสมุดยืมคืนให้เป็นระบบ';
      return 'นิติรับเรื่องดูแลพื้นที่เรียบร้อยแล้ว เดี๋ยวรีบส่งทีมเข้าไปจัดการให้ทันทีนะ';
    }
    if (action === 'remind') {
      if (isRentDefault) return 'นิติขอเตือนรอบชำระค่าเช่าอย่างสุภาพ รบกวนโอนเคลียร์ยอดค้างภายในสัปดาห์นี้ด้วยนะ';
      if (zoneEventId === 'zone_b1_workshop_tools') return 'นิติขอประกาศในกลุ่ม ใครยืมไขควงกับประแจจากคลังช่าง B1 ไป รบกวนนำมาคืนเข้าที่ด้วยนะ';
      if (zoneEventId === 'zone_b1_storage_leak') return 'นิติขอความร่วมมือจัดวางลังหน้าห้องเก็บของ B1 ให้ชิดขอบ ไม่วางล้ำช่องทางเดินด้วยนะ';
      if (zoneEventId === 'zone_b1_waste_sort') return 'นิติขอความร่วมมือแยกกล่องอาหารกับขยะรีไซเคิลที่ห้องขยะ B1 ให้ถูกถังด้วยนะ';
      if (zoneEventId === 'zone_r_koi_splash') return 'นิติขอความร่วมมืองดโยนขนมปังลงบ่อปลาคาร์ปดาดฟ้า เพื่อรักษาความสะอาดของน้ำด้วยนะ';
      return 'นิติขอประกาศเตือนเรื่องระเบียบส่วนกลางในกลุ่ม ขอความร่วมมือทุกห้องปฏิบัติตามกฎหอด้วยนะ';
    }
    if (action === 'mediate') {
      if (msg.chemId === 'smell_leak') {
        return 'นิติรับเรื่องกลิ่นลอยข้ามห้องแล้ว ขอความร่วมมือช่วยจัดการขยะและกลิ่นในห้องให้เรียบร้อยด้วยนะ';
      }
      if (msg.chemId === 'thin_wall_spy') {
        return 'นิติรับเรื่องความเคลื่อนไหวช่วงดึกแล้ว ขอความร่วมมือระมัดระวังการเข้าออกไม่ให้รบกวนห้องข้างเคียงด้วยนะ';
      }
      if (msg.chemId === 'heavy_footsteps') {
        return 'นิติรับเรื่องเสียงเดินจากชั้นบนแล้ว ขอความร่วมมือเดินเบาลงช่วงดึกเพื่อความสงบของห้องด้านล่างนะ';
      }
      if (isCrossGen) {
        return 'นิติรับเรื่องช่วยไกล่เกลี่ยกติกาฝากกุญแจและยืมของข้ามห้องแล้ว มาตกลงเวลาและขอบเขตให้ลงตัวกันนะ';
      }
      const mediateLines = [
        'นิติรับเรื่องแล้ว ขอความร่วมมือทั้งสองฝั่งปรับจูนและถ้อยทีถ้อยอาศัยกันนะ',
        'นิติขอไกล่เกลี่ยกลางแชทก่อน ช่วยปรับเวลาใช้งานไม่ให้รบกวนห้องข้างเคียงกันด้วยนะ',
        'นิติได้รับแจ้งแล้ว เดี๋ยวช่วยประสานทั้งสองฝั่งให้คุยกันลงตัวแบบสบายใจ',
      ];
      return mediateLines[hVal % mediateLines.length];
    }
    if (action === 'warn') {
      if (isRentDefault) {
        return 'นิติขอออกใบเตือนเรื่องค้างชำระค่าเช่าอย่างเป็นทางการ หากค้างสะสมอาจต้องดำเนินการตามสัญญาหอพัก';
      }
      if (profile === 'violation') {
        return 'นิติออกใบเตือนทางการเรื่องระเบียบพื้นที่ส่วนกลางแล้ว ขอให้แก้ไขให้เรียบร้อยทันที';
      }
      const warnLines = [
        'นิติออกใบเตือนทางการรอบนี้แล้ว เดี๋ยวขอขึ้นไปตรวจความเรียบร้อยที่ห้องโดยตรง',
        'ขอแจ้งเตือนตามกฎหออย่างเป็นทางการ หากยังเกิดเหตุซ้ำนิติจำเป็นต้องดำเนินการขั้นเด็ดขาด',
        'นิติบันทึกใบเตือนลงทะเบียนหอแล้ว เตรียมขอตรวจพื้นที่ห้องในรอบนี้',
      ];
      return warnLines[hVal % warnLines.length];
    }
    if (action === 'voucher') {
      const voucherLines = [
        `นิติส่งสลิปส่วนลดปลอบใจ ${CHAT_VOUCHER_COST} บาทให้ในแชท ขอโทษในความไม่สะดวกที่เกิดขึ้น`,
        `นิติโอนส่วนลดค่าส่วนกลาง ${CHAT_VOUCHER_COST} บาทปลอบใจให้แล้ว ช่วยกันดูแลบรรยากาศหอด้วยนะ`,
      ];
      return voucherLines[hVal % voucherLines.length];
    }
    // investigate
    if (isTheft) {
      return 'นิติขอลงพื้นที่ไล่เช็กกล้องโถงทางเดินและตรวจสอบเบาะแสของหายหน้าห้องให้ชัดก่อน';
    }
    if (isRoomHistory) {
      return 'นิติขอเข้าไปตรวจเช็กที่มาของของเก่าตกค้างและประวัติห้องให้กระจ่างก่อนนะ';
    }
    return 'นิติขอลงพื้นที่เช็กกล้องวงจรปิดและสอบรายละเอียดต้นเรื่องให้ชัดก่อน';
  };

  const juristicActionLabelMap = {
    mediate: 'ไกล่เกลี่ย / เตือนนิ่ม',
    warn: 'ออกใบเตือน / ตรวจห้อง',
    voucher: `ส่งสลิปปลอบใจ (${CHAT_VOUCHER_COST})`,
    investigate: `สืบต้นตอ (${CHAT_INVESTIGATE_COST})`,
    thank: 'ขอบคุณ & กดใจ',
    treat: `เลี้ยงน้ำ/คูปอง (${CHAT_TREAT_COST})`,
    pin_review: 'ปักหมุดรีวิว',
    ack: 'รับทราบ & ปิดเธรด',
    care_room: 'รับเรื่อง & ดูแลห้อง',
    remind: 'ประกาศเตือนในกลุ่ม',
  };
  const juristicActionLabel = juristicActionLabelMap[action] || 'ตอบกลับนิติ';

  const juristicBubble = {
    id: nextId(next, 'rep'),
    senderRole: 'juristic',
    senderName: 'นิติหอพัก',
    personId: null,
    roomId: targetRoomId,
    text: pickContextualJuristicLine(),
    week: next.week,
    badge: juristicActionLabel,
    tone: 'juristic',
    effectNote: '',
  };

  let tenantText = '';
  let tenantBadge = 'ยอมรับ';
  let tenantTone = 'accept';
  let effectNote = '';
  let nextStatus = 'resolved';

  if (action === 'thank') {
    nextStatus = 'resolved';
    tenantBadge = 'ยิ้มแก้มปริ';
    tenantTone = 'accept';
    if (isAlumniVisit) {
      next.pageRisk = clamp(safeNum(next.pageRisk, 0) - 1, 0, 100);
      tenantText = 'ยินดีเลยนิติ หอนี้เหมือนบ้านหลังที่สอง ไว้มีโอกาสจะแวะซื้อขนมมาฝากอีกนะ!';
      effectNote = 'ขวัญกำลังใจหอดีขึ้น · เพจแฉ -1%';
    } else if (msg.kind === 'gossip') {
      for (const m of targetMembers) m.mood = clamp(safeNum(m.mood, 50) + 2, 0, 100);
      tenantText = 'ยินดีจ้านิติ มีอะไรแปลก ๆ เดี๋ยวกระซิบบอกอีกนะ เก็บไว้เป็นความลับล่ะ';
      tenantBadge = 'รับทราบ';
      effectNote = 'อารมณ์สายข่าว +2';
    } else {
      for (const m of targetMembers) m.mood = clamp(safeNum(m.mood, 50) + 3, 0, 100);
      next.pageRisk = clamp(safeNum(next.pageRisk, 0) - 1, 0, 100);
      tenantText = 'ดีใจที่นิติเข้ามาอ่านนะ อยู่หอนี้แล้วอบอุ่นจริง ๆ จะช่วยดูแลห้องให้ดีเลย';
      effectNote = 'อารมณ์ลูกบ้าน +3 · เพจแฉ -1%';
    }
  } else if (action === 'treat') {
    next.cash = Math.max(0, Math.round(safeNum(next.cash, 0) - CHAT_TREAT_COST));
    nextStatus = 'resolved';
    tenantBadge = 'ปลื้มมาก';
    tenantTone = 'accept';
    const riskDrop = hasShrine ? 2 : 1;
    next.pageRisk = clamp(safeNum(next.pageRisk, 0) - riskDrop, 0, 100);
    if (isAlumniVisit) {
      tenantText = 'โห นิติเลี้ยงน้ำด้วย ใจดีเหมือนเดิมไม่เปลี่ยนเลย เดี๋ยวไปบอกต่อเพื่อน ๆ ให้มาเช่าหอนี้เพียบแน่!';
      effectNote = `จ่าย ${CHAT_TREAT_COST} บาท · ศิษย์เก่าประทับใจ, เพจแฉ -${riskDrop}%`;
    } else {
      for (const m of targetMembers) m.mood = clamp(safeNum(m.mood, 50) + 4, 0, 100);
      tenantText = 'โห ได้คูปองน้ำจากนิติด้วย ขอบคุณมากเลยจ้า หอนี้ดูแลดีจนไม่อยากย้ายไปไหนเลย!';
      effectNote = `จ่าย ${CHAT_TREAT_COST} บาท · อารมณ์ +4, เพจแฉ -${riskDrop}%`;
    }
  } else if (action === 'pin_review') {
    if (!next.stats || typeof next.stats !== 'object') next.stats = {};
    next.stats.pinnedReviewWeek = Math.max(1, Math.floor(safeNum(next.week, 1)));
    nextStatus = 'resolved';
    tenantBadge = 'ปลื้มที่ได้ขึ้นบอร์ด';
    tenantTone = 'accept';
    next.pageRisk = clamp(safeNum(next.pageRisk, 0) - 2, 0, 100);
    if (isAlumniVisit) {
      tenantText = 'เขินเลย นิติเอาโพสต์ไปปักหมุดหน้าบอร์ดด้วย ขอให้หอซอย 9 เต็มทุกห้องตลอดไปนะ!';
      effectNote = 'ปักหมุดรีวิวประจำสัปดาห์ · เพจแฉ -2%';
    } else {
      for (const m of targetMembers) m.mood = clamp(safeNum(m.mood, 50) + 2, 0, 100);
      tenantText = 'เขินเลยได้ขึ้นบอร์ดหอด้วย ขอบคุณนิติที่เห็นคุณค่าความตั้งใจของลูกบ้านนะ!';
      effectNote = 'ปักหมุดรีวิวประจำสัปดาห์ · อารมณ์ +2, เพจแฉ -2%';
    }
  } else if (action === 'ack') {
    nextStatus = 'resolved';
    tenantBadge = 'รับทราบ';
    tenantTone = 'accept';
    if (isAlumniVisit) {
      tenantText = 'ไว้เจอกันใหม่รอบหน้านะนิติ ดูแลสุขภาพด้วย!';
      effectNote = 'ปิดเธรดเรียบร้อย';
    } else if (isRentDefault) {
      tenantText = 'ขอบคุณที่รับทราบนะนิติ เดี๋ยวเงินเข้าเมื่อไหร่จะรีบโอนเคลียร์ให้ทันทีเลย';
      effectNote = 'ลงบันทึกยอดค้างชำระ · ปิดเธรด';
    } else if (profile === 'praise') {
      tenantText = 'จ้านิติ แวะมาชมเฉย ๆ สบายใจแล้ว ปิดแชทได้เลย!';
      effectNote = 'ปิดเธรดเรียบร้อย';
    } else {
      tenantText = 'รับทราบจ้านิติ ขอบคุณที่เข้ามาอ่านและจดเรื่องไว้นะ';
      effectNote = 'รับทราบและปิดเธรด';
    }
  } else if (action === 'care_room') {
    nextStatus = 'resolved';
    tenantBadge = 'อุ่นใจขึ้นเยอะ';
    tenantTone = 'accept';
    const moodAdd = hasF1Lounge ? 4 : 3;
    const riskDrop = hasShrine ? 2 : 1;
    for (const m of targetMembers) m.mood = clamp(safeNum(m.mood, 50) + moodAdd, 0, 100);
    next.pageRisk = clamp(safeNum(next.pageRisk, 0) - riskDrop, 0, 100);
    if (isRainLeak) {
      tenantText = 'ขอบคุณนิติที่รีบส่งช่างมาดูฝ้าให้นะ ค่อยโล่งใจหน่อย กลัวน้ำหยดใส่เตียงอยู่พอดี';
    } else if (isLaundryVibe) {
      tenantText = 'ขอบคุณนิติที่รับเรื่องไปดูเครื่องซักผ้าให้นะ ถ้าช่วยรองฐานหรือซับเสียงได้จะดีมากเลย';
    } else if (isTheft) {
      tenantText = 'ขอบคุณนิติที่รีบช่วยเช็กโถงให้ รู้สึกปลอดภัยขึ้นเยอะเลย ฝากดูเรื่องคีย์การ์ดด้วยนะ';
    } else if (isRoomHistory) {
      tenantText = 'ขอบคุณนิติที่ช่วยเข้ามาจัดการของเก่าตกค้างให้ คืนนี้คงนอนหลับสบายขึ้นเยอะเลย';
    } else {
      tenantText = 'ขอบคุณนิติที่รับเรื่องไวมาก เดี๋ยวรอทีมช่างมาดูแลให้เรียบร้อยนะ';
    }
    effectNote = `อารมณ์ผู้แจ้ง +${moodAdd} · เพจแฉ -${riskDrop}%`;
  } else if (action === 'remind') {
    nextStatus = 'resolved';
    tenantBadge = 'รับทราบประกาศ';
    tenantTone = 'accept';
    if (isRentDefault) {
      next.heat = clamp(safeNum(next.heat, 0) - 1, 0, 100);
      tenantText = 'รับทราบจ้านิติ เดี๋ยวภายในสัปดาห์นี้จะรีบจัดการโอนค่าเช่าที่ค้างให้ครบเลย';
      effectNote = 'เตือนชำระอย่างสุภาพ · เพ่งเล็ง -1%';
    } else {
      next.pageRisk = clamp(safeNum(next.pageRisk, 0) - 1, 0, 100);
      for (const m of targetMembers) m.mood = clamp(safeNum(m.mood, 50) + 1, 0, 100);
      tenantText = 'ดีเลยนิติ ประกาศเตือนรวมในกลุ่มแบบนี้จะได้ช่วยกันรักษาความเรียบร้อยทั้งตึก';
      effectNote = 'จัดระเบียบส่วนกลาง · อารมณ์ +1, เพจแฉ -1%';
    }
  } else if (action === 'mediate') {
    if (isShady || isAlreadyTense || avgMood < 46) {
      const pushbackLines = [
        'ไม่ได้ทำอะไรผิดสักหน่อย ห้องข้าง ๆ คิดไปเองทั้งนั้นแหละ นิติอย่าฟังความข้างเดียวสิ',
        'โห เตือนแต่ห้องนี้ ห้องอื่นทำหนักกว่านี้นิติไม่เห็นพูดอะไรเลยนะ',
        'แค่เรื่องเล็กน้อยเอง ทำไมต้องทำให้เป็นเรื่องใหญ่ เดี๋ยวมีคนเอาไปเมาท์นอกหอหรอก',
      ];
      tenantText = pushbackLines[(hVal >> 3) % pushbackLines.length];
      tenantBadge = (hVal & 1) === 0 ? 'แถต่อ' : 'ประชด';
      tenantTone = 'defiant';
      nextStatus = 'tense';
      if (isShady) {
        next.heat = clamp(safeNum(next.heat, 0) + 1, 0, 100);
        effectNote = 'เพ่งเล็ง +1% · เรื่องยังตึงต่อ';
      } else {
        const riskAdd = hasShrine ? 1 : 2;
        next.pageRisk = clamp(safeNum(next.pageRisk, 0) + riskAdd, 0, 100);
        effectNote = hasShrine
          ? 'เพจแฉ +1% (ศาลพระภูมิช่วยผ่อน) · เรื่องยังตึงต่อ'
          : 'เพจแฉ +2% · เรื่องยังตึงต่อ';
      }
      for (const m of callerMembers) m.mood = clamp(safeNum(m.mood, 50) - 2, 0, 100);
    } else {
      const acceptLines = msg.chemId === 'smell_leak'
        ? [
            'รับทราบจ้า เดี๋ยวรีบเก็บขยะและปิดประตูให้มิดชิดไม่ให้กลิ่นลอยออกไปอีก',
            'โอเคเลยนิติ เดี๋ยวทำความสะอาดและระบายอากาศในห้องให้เรียบร้อยเลย',
          ]
        : (msg.chemId === 'thin_wall_spy'
          ? [
              'รับทราบจ้า เดี๋ยวจะระวังไม่ให้เพื่อนแวะมาดึก ๆ รบกวนห้องข้าง ๆ อีก',
              'เข้าใจแล้วนิติ เดี๋ยวดูแลความเรียบร้อยหน้าห้องช่วงกลางคืนให้มากขึ้นนะ',
            ]
          : (isCrossGen
            ? [
                'โอเคเลยนิติ เดี๋ยวครอบครัวเราจะตกลงเวลารับส่งของกับกุญแจให้เป็นระบบมากขึ้นนะ',
              ]
            : (hasF1Lounge
              ? [
                  'รับทราบจ้า เดี๋ยวลงไปคุยกันดี ๆ ที่มุมส่วนกลางชั้น 1 ให้สบายใจเลย',
                  'โอเคเลยนิติ เดี๋ยวปรับพฤติกรรมและลงไปนั่งพักชั้น 1 แทน ขอบคุณที่ช่วยคุยให้นิ่ม ๆ นะ',
                ]
              : [
                  'รับทราบจ้า ขอโทษเพื่อนข้างห้องด้วย เดี๋ยวรีบจัดการให้เรียบร้อยเลย',
                  'โอเคเลยนิติ เดี๋ยวระมัดระวังให้มากขึ้น ขอบคุณที่ช่วยคุยให้นิ่ม ๆ นะ',
                  'เข้าใจแล้ว เดี๋ยวคืนนี้จะเก็บของให้เป็นระเบียบไม่ให้รบกวนใครอีก',
                ])));
      tenantText = acceptLines[(hVal >> 3) % acceptLines.length];
      tenantBadge = 'ยอมรับ';
      tenantTone = 'accept';
      nextStatus = 'resolved';
      const moodAdd = hasF1Lounge ? 4 : 3;
      const riskDrop = hasShrine ? 2 : 1;
      for (const m of targetMembers) m.mood = clamp(safeNum(m.mood, 50) + moodAdd, 0, 100);
      for (const m of callerMembers) m.mood = clamp(safeNum(m.mood, 50) + moodAdd + 1, 0, 100);
      next.pageRisk = clamp(safeNum(next.pageRisk, 0) - riskDrop, 0, 100);
      const bonusBits = [];
      if (hasF1Lounge) bonusBits.push('ส่วนกลาง F1 ช่วยผ่อนคลาย');
      if (hasShrine) bonusBits.push('ศาลพระภูมิลดเพจแฉเพิ่ม');
      effectNote = `อารมณ์ลูกบ้านดีขึ้น · เพจแฉ -${riskDrop}%${bonusBits.length ? ` (${bonusBits.join(', ')})` : ''}`;
    }
  } else if (action === 'warn') {
    const hiddenShady = targetMembers.find((p) => p.secretTrait && !p.hiddenRevealed);
    if (hiddenShady && (hVal % 2 === 0)) {
      hiddenShady.hiddenRevealed = true;
      tenantText = hasStorage
        ? 'เฮ้ย นิติจะตรวจห้องรวมถึงของที่ฝากห้องเก็บของ B1 ด้วยเหรอ... อย่าเพิ่งบอกใครนะ เดี๋ยวคุยกันข้างหลัง'
        : 'เฮ้ย นิติจะขึ้นมาตรวจห้องตอนนี้เลยเหรอ... อย่าเพิ่งบอกใครนะ เดี๋ยวคุยกันข้างหลังก็ได้';
      tenantBadge = 'จับพิรุธได้';
      tenantTone = 'scrutiny';
      nextStatus = 'tense';
      next.heat = clamp(safeNum(next.heat, 0) + (hasParking || hasStorage ? 1 : 2), 0, 100);
      for (const m of targetMembers) m.mood = clamp(safeNum(m.mood, 50) - 6, 0, 100);
      effectNote = (hasParking || hasStorage)
        ? 'เปิดโปงพิรุธลับในห้อง · เพ่งเล็ง +1% (พื้นที่ B1 ช่วยคุมระเบียบ)'
        : 'เปิดโปงพิรุธลับในห้อง · เพ่งเล็ง +2%';
    } else if (isShady && !isAlreadyTense) {
      tenantText = 'ออกใบเตือนกันแรงขนาดนี้ เดี๋ยวมีคนส่งเรื่องให้นักข่าวซอย 9 ดูนะว่าหอนี้คุมยังไง';
      tenantBadge = 'ขู่แฉ';
      tenantTone = 'scrutiny';
      nextStatus = 'tense';
      const riskAdd = hasShrine ? 2 : 3;
      next.pageRisk = clamp(safeNum(next.pageRisk, 0) + riskAdd, 0, 100);
      next.heat = clamp(safeNum(next.heat, 0) + 1, 0, 100);
      for (const m of targetMembers) m.mood = clamp(safeNum(m.mood, 50) - 5, 0, 100);
      effectNote = hasShrine
        ? 'เพจแฉ +2% (ศาลพระภูมิช่วยลดแรงปะทะ) · เพ่งเล็ง +1%'
        : 'เพจแฉ +3% · เพ่งเล็ง +1%';
    } else {
      const b1OrderNote = hasStorage
        ? 'รับใบเตือนแล้ว เดี๋ยวขนของส่วนเกินลงห้องเก็บของ B1 ให้เรียบร้อยตามที่นิติแจ้ง'
        : (hasParking
          ? 'รับใบเตือนแล้ว เดี๋ยวจัดการรถและของหน้าทางเดินลงลานจอด B1 ให้เป็นระเบียบเลย'
          : null);
      const warnAcceptLines = isRentDefault
        ? ['รับใบเตือนแล้ว เดี๋ยวจะรีบหาเงินมาเคลียร์ค่าเช่าที่ค้างให้เร็วที่สุด อย่าเพิ่งเชิญออกเลยนะ']
        : (b1OrderNote
          ? [b1OrderNote, 'ยอมรับผิดตามใบเตือน เดี๋ยวเคลียร์ห้องให้เรียบร้อยตามที่นิติแจ้ง']
          : [
              'รับใบเตือนแล้ว เดี๋ยวรีบแก้ทันที อย่าเพิ่งถึงขั้นปรับหรือเชิญออกเลยนะ',
              'ยอมรับผิดตามใบเตือน เดี๋ยวเคลียร์ห้องให้เรียบร้อยตามที่นิติแจ้ง',
            ]);
      tenantText = warnAcceptLines[(hVal >> 3) % warnAcceptLines.length];
      tenantBadge = 'ยอมจำนน';
      tenantTone = 'accept';
      nextStatus = 'resolved';
      const heatDrop = (hasStorage || hasParking) ? 3 : 2;
      const moodPenalty = (hasStorage || hasParking) ? 3 : 4;
      next.heat = clamp(safeNum(next.heat, 0) - heatDrop, 0, 100);
      next.pageRisk = clamp(safeNum(next.pageRisk, 0) + (isAlreadyTense ? 1 : 0), 0, 100);
      for (const m of targetMembers) m.mood = clamp(safeNum(m.mood, 50) - moodPenalty, 0, 100);
      for (const m of callerMembers) m.mood = clamp(safeNum(m.mood, 50) + 3, 0, 100);
      const b1Tag = (hasStorage || hasParking) ? ' · B1 ช่วยจัดระเบียบ' : '';
      effectNote = isAlreadyTense
        ? `เคลียร์เธรดเด็ดขาด · เพ่งเล็ง -${heatDrop}%, เพจแฉ +1%${b1Tag}`
        : `เพ่งเล็ง -${heatDrop}% · ลูกบ้านยอมรับใบเตือน${b1Tag}`;
    }
  } else if (action === 'voucher') {
    next.cash = Math.max(0, Math.round(safeNum(next.cash, 0) - CHAT_VOUCHER_COST));
    const shrineExtra = hasShrine ? 1 : 0;
    if (isShady && isAlreadyTense) {
      tenantText = 'ได้สลิปปลอบใจแล้ว รอบนี้ถือว่านิติใจป้ำนะ จะยอมเงียบให้ก่อนแล้วกัน';
      tenantBadge = 'ประชดแต่ยอม';
      tenantTone = 'sarcasm';
      nextStatus = 'resolved';
      next.pageRisk = clamp(safeNum(next.pageRisk, 0) - (2 + shrineExtra), 0, 100);
      next.heat = clamp(safeNum(next.heat, 0) + 1, 0, 100);
      for (const m of targetMembers) m.mood = clamp(safeNum(m.mood, 50) + 5, 0, 100);
      for (const m of callerMembers) m.mood = clamp(safeNum(m.mood, 50) + 6, 0, 100);
      effectNote = `จ่าย ${CHAT_VOUCHER_COST} บาท · เพจแฉ -${2 + shrineExtra}%, เพ่งเล็ง +1%${hasShrine ? ' (ศาลพระภูมิช่วยเสริม)' : ''}`;
    } else {
      const voucherLines = [
        'ขอบคุณมากเลยนิติ ใจดีสุด ๆ เรื่องนี้จบกันด้วยดีเลยจ้า',
        'โห ได้สลิปปลอบใจด้วย นิติหอนี้ดูแลไวจริง เดี๋ยวช่วยกันรักษาความสงบให้นะ',
      ];
      tenantText = voucherLines[(hVal >> 3) % voucherLines.length];
      tenantBadge = 'ยอมรับ';
      tenantTone = 'accept';
      nextStatus = 'resolved';
      next.pageRisk = clamp(safeNum(next.pageRisk, 0) - (3 + shrineExtra), 0, 100);
      for (const m of targetMembers) m.mood = clamp(safeNum(m.mood, 50) + 8, 0, 100);
      for (const m of callerMembers) m.mood = clamp(safeNum(m.mood, 50) + 8, 0, 100);
      effectNote = `จ่าย ${CHAT_VOUCHER_COST} บาท · อารมณ์ +8, เพจแฉ -${3 + shrineExtra}%${hasShrine ? ' (ศาลพระภูมิช่วยเสริม)' : ''}`;
    }
  } else if (action === 'investigate') {
    next.cash = Math.max(0, Math.round(safeNum(next.cash, 0) - CHAT_INVESTIGATE_COST));
    if (!next.stats || typeof next.stats !== 'object') next.stats = {};
    next.stats.chatInvestigateCount = safeNum(next.stats.chatInvestigateCount, 0) + 1;
    const hasMaid = Boolean(next.staff?.maid) || Boolean(getEquippedRelicBonuses(next).investigateBoost);
    const linkedRooms = [targetRoomId, msg.sourceRoomId, msg.roomId, meta.moleRoomId].filter(Boolean);
    const caughtMole = Boolean(next.moleRoomId && linkedRooms.includes(next.moleRoomId));
    if (caughtMole) {
      next.moleRoomId = null;
      next.pageRisk = clamp(safeNum(next.pageRisk, 0) - 8, 0, 100);
      for (const p of Object.values(next.persons || {})) {
        if (p && p.status === 'active') {
          p.mood = clamp(safeNum(p.mood, 50) + 3, 0, 100);
        }
      }
      for (const m of targetMembers) {
        if (hasActiveSecretTrait(m) && !m.hiddenRevealed) {
          m.hiddenRevealed = true;
          next.stats.shadyReveals = safeNum(next.stats.shadyReveals, 0) + 1;
          unlockTenantLegendForPerson(next, m);
        }
      }
      next.stats.molesCaught = safeNum(next.stats.molesCaught, 0) + 1;
      unlockCollectionItem(next, 'tenants', 't_mole_insider');
      unlockCollectionItem(next, 'events', 'e_mole_hunt');
      unlockCollectionItem(next, 'titles', 'title_mole_hunter');
      nextStatus = 'resolved';
      tenantBadge = 'จับหนอนบ่อนไส้ได้แล้ว';
      tenantTone = 'scrutiny';
      tenantText = 'จับหนอนบ่อนไส้ได้คาหนังคาเขาแล้ว นิติเคลียร์หลักฐานและตักเตือนเด็ดขาด ทั้งตึกโล่งอกขึ้นเยอะ';
      effectNote = `จ่าย ${CHAT_INVESTIGATE_COST} บาท · จับหนอนบ่อนไส้สำเร็จ! เพจแฉ -8%, อารมณ์ +3 ทั้งตึก`;
    } else if (isTheft) {
      // Never blame or penalize the theft victim when no mole is found
      const riskDrop = hasMaid ? 3 : 2;
      next.pageRisk = clamp(safeNum(next.pageRisk, 0) - riskDrop, 0, 100);
      for (const m of targetMembers) m.mood = clamp(safeNum(m.mood, 50) + 1, 0, 100);
      nextStatus = 'resolved';
      tenantBadge = 'เช็กโถงเรียบร้อย';
      tenantTone = 'accept';
      tenantText = 'นิติไล่เช็กกล้องทางเดินให้แล้ว น่าจะเป็นคนนอกแอบเดินขึ้นมา เดี๋ยวเพิ่มรอบตรวจให้สบายใจนะ';
      effectNote = `จ่าย ${CHAT_INVESTIGATE_COST} บาท · เพจแฉ -${riskDrop}%, อารมณ์ผู้เสียหาย +1${hasMaid ? ' (ป้าแม่บ้านช่วยเช็ก)' : ''}`;
    } else if (isShady) {
      let newlyRevealed = 0;
      for (const m of targetMembers) {
        if (hasActiveSecretTrait(m) && !m.hiddenRevealed) {
          m.hiddenRevealed = true;
          newlyRevealed += 1;
          unlockTenantLegendForPerson(next, m);
        }
      }
      if (newlyRevealed > 0) {
        next.stats.shadyReveals = safeNum(next.stats.shadyReveals, 0) + newlyRevealed;
        unlockCollectionItem(next, 'tenants', 't_private_detective');
      }
      const heatDrop = hasMaid ? 3 : 2;
      next.pageRisk = clamp(safeNum(next.pageRisk, 0) - 3, 0, 100);
      next.heat = clamp(safeNum(next.heat, 0) - heatDrop, 0, 100);
      nextStatus = 'resolved';
      tenantBadge = 'จับมือปล่อยข่าวได้';
      tenantTone = 'scrutiny';
      tenantText = 'เจอหลักฐานคาตาแล้ว ที่แท้แอบทำเรื่องลับหลังห้องนี้เอง นิติสั่งยุติและเก็บกวาดเรื่องเรียบร้อย';
      effectNote = `จ่าย ${CHAT_INVESTIGATE_COST} บาท · เปิดโปงพิรุธลับ, เพจแฉ -3%, เพ่งเล็ง -${heatDrop}%${hasMaid ? ' (ป้าแม่บ้านช่วยชี้เป้า)' : ''}`;
    } else {
      const riskDrop = hasMaid ? 3 : 2;
      next.pageRisk = clamp(safeNum(next.pageRisk, 0) - riskDrop, 0, 100);
      for (const m of targetMembers) m.mood = clamp(safeNum(m.mood, 50) - 2, 0, 100);
      if (hasMaid || hVal % 2 === 0) {
        nextStatus = 'resolved';
        tenantBadge = 'เคลียร์ข่าวลือ';
        tenantTone = 'accept';
        tenantText = 'เช็กกล้องแล้วไม่พบพิรุธ เป็นแค่เรื่องเข้าใจผิดกันเอง ฝั่งห้องต้นเรื่องฝากบอกว่ารอบหน้าอย่าเพิ่งด่วนสงสัย';
        effectNote = `จ่าย ${CHAT_INVESTIGATE_COST} บาท · เพจแฉ -${riskDrop}%, อารมณ์ห้องต้นเรื่อง -2${hasMaid ? ' (ป้าแม่บ้านช่วยยืนยัน)' : ''}`;
      } else {
        nextStatus = 'tense';
        tenantBadge = 'ไม่พอใจที่ถูกสงสัย';
        tenantTone = 'defiant';
        tenantText = 'ตรวจแล้วไม่เจออะไร แต่เจ้าของห้องไม่พอใจหนักมากที่โดนนิติมาไล่เช็กเหมือนผู้ต้องสงสัย';
        effectNote = `จ่าย ${CHAT_INVESTIGATE_COST} บาท · เพจแฉ -2%, อารมณ์ห้องต้นเรื่อง -2 · เรื่องยังตึงต่อ`;
      }
    }
  }

  const nextTurns = curTurns + 1;
  if (nextTurns >= CHAT_MAX_REPLY_TURNS && nextStatus !== 'resolved') {
    nextStatus = 'resolved';
    effectNote = `${effectNote} · ปิดเธรดครบ ${CHAT_MAX_REPLY_TURNS} รอบ`;
  }

  const tenantBubble = {
    id: nextId(next, 'rep'),
    senderRole: 'tenant',
    senderName: responderName,
    personId: responder?.id || null,
    roomId: targetRoomId,
    text: tenantText,
    week: next.week,
    badge: tenantBadge,
    tone: tenantTone,
    effectNote,
  };

  // v0.2.8 / v0.3.20: Witness bubble injection (blocked on praise, maintenance, non-tense gossip, and room_history/theft mystery)
  let witnessBubble = null;
  const blockWitness = profile === 'praise'
    || profile === 'maintenance'
    || (profile === 'gossip' && nextStatus !== 'tense')
    || (profile === 'mystery' && (isRoomHistory || isTheft));
  const shouldTryWitness = !blockWitness && (nextStatus === 'tense' || msg.kind === 'zone_drama' || msg.kind === 'complaint');
  if (shouldTryWitness) {
    const witnessRooms = Object.values(next.rooms || {}).filter((rm) => {
      if (!rm || !rm.householdId) return false;
      if (rm.id === targetRoomId || rm.id === otherRoomId) return false;
      return getRoomActiveMembers(next, rm).length > 0;
    });
    if (witnessRooms.length > 0) {
      const wHash = chatStableHash(`${next.seed}:${next.week}:${msg.id}:${action}:witness:${curTurns}`);
      const wRoom = witnessRooms[wHash % witnessRooms.length];
      const wMembers = getRoomActiveMembers(next, wRoom);
      const wPerson = wMembers[0];
      if (wPerson) {
        const isSupportive = (wHash % 2) === 0;
        const wBadge = ((wHash >> 1) % 2) === 0 ? 'พยานข้างห้อง' : 'สายข่าว';
        let wText = '';
        let wEffect = '';
        if (isSupportive) {
          next.pageRisk = clamp(safeNum(next.pageRisk, 0) - 1, 0, 100);
          const moodTargets = callerMembers.length > 0 ? callerMembers : targetMembers;
          for (const m of moodTargets) m.mood = clamp(safeNum(m.mood, 50) + 2, 0, 100);
          wText = 'อยู่ห้องข้างๆ เห็นเหตุการณ์ตลอด นิติเข้ามาจัดการไวแล้ว ช่วยกันใจเย็นคุยกันดีกว่า';
          wEffect = 'พยานเข้าข้างนิติ · เพจแฉ -1%, อารมณ์ผู้ร้อง +2';
        } else {
          next.pageRisk = clamp(safeNum(next.pageRisk, 0) + 2, 0, 100);
          wText = 'เมื่อกี้มีคนยืนถ่ายคลิปจากระเบียงไว้หมดแล้ว ถ้าเคลียร์ไม่จบคืนนี้ได้เห็นลงเพจแฉแน่';
          wEffect = 'พยานปั่นกระแส · เพจแฉ +2%';
        }
        witnessBubble = {
          id: nextId(next, 'rep'),
          senderRole: 'witness',
          senderName: `${wPerson.name} (F${wRoom.floor}-ช่อง ${wRoom.slot + 1})`,
          personId: wPerson.id,
          roomId: wRoom.id,
          text: wText,
          week: next.week,
          badge: wBadge,
          tone: isSupportive ? 'support' : 'stir',
          effectNote: wEffect,
        };
      }
    }
  }

  const appended = witnessBubble ? [juristicBubble, tenantBubble, witnessBubble] : [juristicBubble, tenantBubble];
  msg.replies = [...msg.replies, ...appended].slice(-8);
  msg.replyTurns = nextTurns;
  msg.threadStatus = nextStatus;
  msg.read = true;
  next.chatNotices = next.chats;

  const statusText = nextStatus === 'resolved' ? 'เคลียร์แล้ว' : 'ตึงต่อ';
  pushLog(next, `แชทนิติ: ${juristicActionLabel} → ${responderName} (${tenantBadge} · ${statusText})`, 'tenant');
  return {
    ok: true,
    state: next,
    action,
    profile,
    replyTurns: nextTurns,
    threadStatus: nextStatus,
    juristicBubble,
    tenantBubble,
    witnessBubble,
  };
}

const DEFAULT_BUILDING_STAFF = [
  {
    id: 'guard',
    name: 'ลุงยามกะดึก',
    hireCost: 6000,
    weeklySalary: 450,
    desc: 'เฝ้าหน้าหอทั้งคืน ลดสายตาเพ่งเล็งรายสัปดาห์ และปรามพวกเบิ้ลเครื่องหรือคนแปลกหน้า',
    quitMsg: 'เงินหอไม่พอจ่ายเงินเดือน ลุงยามกะดึกขอลาออกไปเฝ้าซอยอื่นก่อน',
  },
  {
    id: 'maid',
    name: 'ป้าแม่บ้านสายเม้าท์',
    hireCost: 5000,
    weeklySalary: 400,
    desc: 'เก็บกวาดเนี๊ยบพร้อมเก็บข่าวไว ช่วยให้อารมณ์ตึกดีขึ้นและสืบต้นตอแม่นขึ้น',
    quitMsg: 'เงินหอไม่พอจ่ายเงินเดือน ป้าแม่บ้านสายเม้าท์ขอเก็บไม้กวาดลาออก',
  },
  {
    id: 'tech',
    name: 'ช่างซ่อมประจำหอ',
    hireCost: 7500,
    weeklySalary: 550,
    desc: 'ซ่อมตู้ส่วนกลางทันใจ ลดผลกระทบเครื่องรวน และช่วยลดค่าเครื่องสูบน้ำยามน้ำท่วม',
    quitMsg: 'เงินหอไม่พอจ่ายเงินเดือน ช่างซ่อมประจำหอขอเก็บกล่องเครื่องมือลาออก',
  },
];

const DEFAULT_MAJOR_EVENTS = [
  {
    id: 'flood_soi9',
    title: 'น้ำท่วมซอย 9',
    desc: 'ฝนตกหนักจนน้ำเอ่อหน้าซอยและเริ่มไหลลงทางลาดชั้นล่าง ลูกบ้านลุ้นหนักว่านิติจะรับมือยังไง',
    maxStages: 2,
  },
  {
    id: 'youtuber_raid',
    title: 'ยูทูบเบอร์สายแฉบุกขอถ่ายรีวิว',
    desc: 'ทีมกล้องมาจอดหน้าหอขอเดินถ่ายรีวิวชีวิตลูกบ้าน ถ้าตึกใสสะอาดได้ยอดดังพุ่ง แต่ถ้ามีแผลลับโดนแฉยับแน่',
    maxStages: 2,
  },
  {
    id: 'rooftop_festival',
    title: 'เทศกาลใหญ่ดาดฟ้า',
    desc: 'ลูกบ้านรวมตัวชวนจัดงานเลี้ยงดาดฟ้าประจำปี ทั้งตึกกำลังรอดูงบจากนิติว่าจะจัดเล็กหรือจัดใหญ่',
    maxStages: 2,
  },
  {
    id: 'rival_dorm',
    title: 'หอคู่แข่งเปิดใหม่ปากซอยตัดราคา',
    desc: 'ตึกใหม่ปากซอยติดป้ายลดค่าเช่าล่อตาลูกบ้าน เริ่มมีคนแอบถามเรื่องย้ายออกในแชทกลุ่มแล้ว',
    maxStages: 2,
  },
  {
    id: 'lottery_frenzy',
    title: 'วันหวยออกซอย 9 (หอแตก!)',
    desc: 'โค้งสุดท้ายก่อนบ่ายสามครึ่ง ลูกบ้านแห่ตีเลขเด็ดจากของจริงในหอ แชทกลุ่มคึกคักแถมมีเจ้ามือแอบส่งซองหลังไมค์',
    maxStages: 2,
  },
  {
    id: 'share_circle',
    title: 'วงแชร์บ้านซอย 9',
    desc: 'ลูกบ้านตั้งวงแชร์ 3 สัปดาห์ในแชทกลุ่ม ต้นวงหวานเจี๊ยบแต่ต้องจับตาดูว่าท้าวแชร์จะจ่ายครบหรือหอบเงินหนีตอนตีสาม!',
    maxStages: 3,
  },
  {
    id: 'pha_pa_unity',
    title: 'ทอดผ้าป่าสามัคคีซอย 9',
    desc: 'ลูกบ้านชวนตั้งพุ่มผ้าป่าหน้าหอ 2 สัปดาห์ หวังทำบุญเสริมดวงทั้งตึก แถมช่วยให้ภาพลักษณ์หอดูใสสะอาดขึ้นทันตา',
    maxStages: 2,
  },
  {
    id: 'alley_market',
    title: 'ตลาดนัดหน้าตึกซอย 9',
    desc: 'ลูกบ้านชวนเปิดลานหน้าหอตั้งแผงขายของวันหยุด ทั้งลูกชิ้นปิ้ง ยำมาม่า เสื้อผ้ามือสอง เก็บค่าแผงถูกกฎหมายแถมคึกคักทั้งซอย',
    maxStages: 2,
  },
];

export const PHAPA_JOIN_COST = 800;
export const PHAPA_LEAD_COST = 2500;
export const ALLEY_MARKET_BOOST_COST = 450;

function pickWhiteEventHost(next, tag) {
  const occupied = Object.values(next.rooms || {})
    .filter((r) => r && r.householdId && isShareHostRoomActive(next, r.id))
    .sort((a, b) => String(a.id).localeCompare(String(b.id)));
  if (occupied.length === 0) return { roomId: null, roomNo: null, name: 'ลูกบ้านซอย 9' };
  const h = chatStableHash(`${next.seed}:${next.week}:${tag}`);
  const rm = occupied[h % occupied.length];
  const roomNo = formatRoomNumber(rm);
  const hh = next.households?.[rm.householdId];
  const lead = hh?.memberIds?.map((pid) => next.persons?.[pid]).find((p) => p && p.status === 'active') || null;
  return {
    roomId: rm.id,
    roomNo,
    name: lead ? `${lead.name} (ห้อง ${roomNo})` : `ลูกบ้านห้อง ${roomNo}`,
  };
}

function initPhaPaUnityStage1(next, majorObj) {
  const host = pickWhiteEventHost(next, 'phapa_init');
  majorObj.hostRoomId = host.roomId;
  majorObj.hostRoomNo = host.roomNo;
  majorObj.outcome = null;
  majorObj.committedRoll = chatStableHash(`${next.seed}:${next.week}:phapa_commit`) % 100;
  majorObj.desc = host.roomNo
    ? `ห้อง ${host.roomNo} ชวนลูกบ้านตั้งพุ่มผ้าป่าหน้าหอ 2 สัปดาห์ หวังทำบุญเสริมดวงทั้งตึก แถมช่วยให้ภาพลักษณ์หอดูใสสะอาดขึ้นทันตา`
    : 'ลูกบ้านชวนตั้งพุ่มผ้าป่าหน้าหอ 2 สัปดาห์ หวังทำบุญเสริมดวงทั้งตึก แถมช่วยให้ภาพลักษณ์หอดูใสสะอาดขึ้นทันตา';

  pushChat(next, {
    channel: 'group',
    kind: 'praise',
    senderName: host.name,
    roomId: host.roomId,
    text: 'ชวนชาวซอย 9 ร่วมบุญผ้าป่าสามัคคีจ้า ตั้งพุ่มไว้โถงชั้น 1 แล้ว แบงก์ยี่สิบ แบงก์ร้อย เสียบได้หมดตามกำลังศรัทธาเลย',
    threadStatus: null,
    meta: { whiteEdition: true, eventId: 'pha_pa_unity', stage: 1 },
  });
  const neighborLines = [
    'ขอเสียบแบงก์แดงก่อนเลย สาธุ ขอให้งวดนี้ไม่ค้างค่าเช่า',
    'นิติร่วมด้วยไหม เผื่อหอเราจะได้ดูเป็นหอสายบุญกับเขาบ้าง',
  ];
  const nIdx = chatStableHash(`${next.seed}:${next.week}:phapa_nb`) % neighborLines.length;
  pushChat(next, {
    channel: 'group',
    kind: 'note',
    senderName: 'ลูกบ้านซอย 9',
    roomId: null,
    text: neighborLines[nIdx],
    threadStatus: null,
    meta: { whiteEdition: true, eventId: 'pha_pa_unity', stage: 1 },
  });
}

function resolvePhaPaUnityStage2(next) {
  const ev = next.majorEvent;
  if (!ev || ev.id !== 'pha_pa_unity') return;
  const chosen = ev.chosen || 'allow_phapa';
  const roll = Number.isInteger(ev.committedRoll)
    ? ev.committedRoll
    : (chatStableHash(`${next.seed}:${next.week}:phapa_commit_fb`) % 100);
  const activePersons = Object.values(next.persons || {}).filter((p) => p && p.status === 'active');
  const hostRoomLabel = ev.hostRoomNo || (ev.hostRoomId ? formatRoomNumber(next, ev.hostRoomId) : 'ซอย 9');

  let outcome = 'phapa_warm';
  let summary = '';
  let chatText = '';

  if (chosen === 'lead_phapa') {
    if (roll < 65) {
      outcome = 'phapa_blessed';
      next.heat = clamp(safeNum(next.heat, 0) - 5, 0, 100);
      next.pageRisk = clamp(safeNum(next.pageRisk, 0) - 5, 0, 100);
      next.mapRating = clampMapRating(safeNum(next.mapRating, 4.2) + 0.15, next);
      for (const p of activePersons) p.mood = clamp(safeNum(p.mood, 50) + 5, 0, 100);
      summary = 'ยอดผ้าป่าซอย 9 ทะลุเป้า! ทั้งซอยชื่นชมหอพักใจบุญ ตำรวจและนักข่าวลดความเพ่งเล็งลงฮวบ (เพ่งเล็ง -5%, เพจแฉ -5%, อารมณ์ +5, เรตติ้ง +0.15)';
      chatText = 'แห่พุ่มสนุกมาก! ชาวบ้านแถวนี้ชมใหญ่เลยว่าหอเราสามัคคี';
    } else {
      outcome = 'phapa_chaotic';
      next.heat = clamp(safeNum(next.heat, 0) - 3, 0, 100);
      next.pageRisk = clamp(safeNum(next.pageRisk, 0) - 3, 0, 100);
      for (const p of activePersons) p.mood = clamp(safeNum(p.mood, 50) + 8, 0, 100);
      summary = 'ขบวนกลองยาวคึกเกินเบอร์จนแมวหน้าหอตกใจวิ่งหนี แต่ชาวซอยหัวเราะชอบใจ จบงานแบบอิ่มบุญแถมขำทั้งตึก (เพ่งเล็ง -3%, เพจแฉ -3%, อารมณ์ +8)';
      chatText = `ขำไม่ไหว พี่ห้อง ${hostRoomLabel} รำเพลินจนรองเท้าแตะหลุดไปข้างนึง`;
    }
  } else if (chosen === 'join_phapa') {
    if (roll < 55) {
      outcome = 'phapa_blessed';
      next.heat = clamp(safeNum(next.heat, 0) - 4, 0, 100);
      next.pageRisk = clamp(safeNum(next.pageRisk, 0) - 4, 0, 100);
      for (const p of activePersons) p.mood = clamp(safeNum(p.mood, 50) + 4, 0, 100);
      summary = 'ยอดผ้าป่าซอย 9 ทะลุเป้า! ทั้งซอยชื่นชมหอพักใจบุญ ตำรวจและนักข่าวลดความเพ่งเล็งลงฮวบ (เพ่งเล็ง -4%, เพจแฉ -4%, อารมณ์ +4)';
      chatText = 'ทำบุญเสร็จรู้สึกดวงดีขึ้นเยอะเลย เดี๋ยวโอนค่าเช่าตรงเวลาให้เลยนะ';
    } else {
      outcome = 'phapa_warm';
      next.heat = clamp(safeNum(next.heat, 0) - 2, 0, 100);
      next.pageRisk = clamp(safeNum(next.pageRisk, 0) - 2, 0, 100);
      for (const p of activePersons) p.mood = clamp(safeNum(p.mood, 50) + 4, 0, 100);
      summary = 'ส่งมอบพุ่มผ้าป่าเรียบร้อย บรรยากาศในหออบอุ่นและเป็นกันเองมากขึ้น (เพ่งเล็ง -2%, เพจแฉ -2%, อารมณ์ +4)';
      chatText = 'ส่งพุ่มเรียบร้อยจ้า อนุโมทนาบุญกับทุกห้องนะ';
    }
  } else {
    outcome = 'phapa_warm';
    next.heat = clamp(safeNum(next.heat, 0) - 1, 0, 100);
    next.pageRisk = clamp(safeNum(next.pageRisk, 0) - 2, 0, 100);
    for (const p of activePersons) p.mood = clamp(safeNum(p.mood, 50) + 3, 0, 100);
    summary = 'ส่งมอบพุ่มผ้าป่าเรียบร้อย บรรยากาศในหออบอุ่นและเป็นกันเองมากขึ้น (เพ่งเล็ง -1%, เพจแฉ -2%, อารมณ์ +3)';
    chatText = 'ส่งพุ่มเรียบร้อยจ้า อนุโมทนาบุญกับทุกห้องนะ';
  }

  next.majorEvent = {
    ...ev,
    stage: 2,
    pendingChoice: false,
    outcome,
    desc: summary,
    summary,
  };
  pushChat(next, {
    channel: 'group',
    kind: 'praise',
    senderName: ev.hostRoomNo ? `ห้อง ${ev.hostRoomNo}` : (ev.hostRoomId ? `ห้อง ${formatRoomNumber(next, ev.hostRoomId)}` : 'ลูกบ้านซอย 9'),
    roomId: ev.hostRoomId || null,
    text: chatText,
    threadStatus: null,
    meta: { whiteEdition: true, eventId: 'pha_pa_unity', stage: 2, outcome },
  });
  pushLog(next, `หอซอย 9 น้ำใจงาม! จัดทอดผ้าป่าสามัคคีสุดคึกคัก: ${summary}`, 'event');
}

function initAlleyMarketStage1(next, majorObj) {
  const host = pickWhiteEventHost(next, 'market_init');
  majorObj.hostRoomId = host.roomId;
  majorObj.hostRoomNo = host.roomNo;
  majorObj.outcome = null;
  majorObj.marketIncome = 0;
  majorObj.committedRoll = chatStableHash(`${next.seed}:${next.week}:market_commit`) % 100;
  majorObj.desc = host.roomNo
    ? `ลูกบ้านห้อง ${host.roomNo} ชวนเปิดลานหน้าหอตั้งแผงขายของวันหยุด ทั้งลูกชิ้นปิ้ง ยำมาม่า เสื้อผ้ามือสอง เก็บค่าแผงถูกกฎหมายแถมคึกคักทั้งซอย`
    : 'ลูกบ้านชวนเปิดลานหน้าหอตั้งแผงขายของวันหยุด ทั้งลูกชิ้นปิ้ง ยำมาม่า เสื้อผ้ามือสอง เก็บค่าแผงถูกกฎหมายแถมคึกคักทั้งซอย';

  pushChat(next, {
    channel: 'group',
    kind: 'note',
    senderName: host.name,
    roomId: host.roomId,
    text: 'นิติ! เสาร์-อาทิตย์นี้ขอเปิดตลาดนัดเล็กๆ หน้าตึกได้ไหม มีคนอยากขายลูกชิ้นปิ้ง น้ำลำไย กับเสื้อผ้ามือสองเพียบเลย',
    threadStatus: null,
    meta: { whiteEdition: true, eventId: 'alley_market', stage: 1 },
  });
  const neighborLines = [
    'ขอจอง 1 ล็อกจ้า จะเอายำวุ้นเส้นสูตรเด็ดมาขาย หารายได้เสริมจ่ายค่าเช่า',
    'ดีเลย ไม่ต้องเดินไกลไปปากซอย ของกินหน้าหอคือสวรรค์',
  ];
  const nIdx = chatStableHash(`${next.seed}:${next.week}:market_nb`) % neighborLines.length;
  pushChat(next, {
    channel: 'group',
    kind: 'note',
    senderName: 'ลูกบ้านซอย 9',
    roomId: null,
    text: neighborLines[nIdx],
    threadStatus: null,
    meta: { whiteEdition: true, eventId: 'alley_market', stage: 1 },
  });
}

function resolveAlleyMarketStage2(next) {
  const ev = next.majorEvent;
  if (!ev || ev.id !== 'alley_market') return;
  const chosen = ev.chosen || 'open_market';
  if (chosen === 'decline_market') {
    next.majorEvent = null;
    next.majorEventCooldown = Math.max(8, Math.floor(safeNum(next.majorEventCooldown, 0)));
    return;
  }

  const roll = Number.isInteger(ev.committedRoll)
    ? ev.committedRoll
    : (chatStableHash(`${next.seed}:${next.week}:market_commit_fb`) % 100);
  const activePersons = Object.values(next.persons || {}).filter((p) => p && p.status === 'active');
  const occupiedCount = Object.values(next.rooms || {}).filter((r) => r && r.householdId).length;
  const baseFee = Math.min(2400, Math.max(800, occupiedCount * 240));

  let outcome = 'market_chill';
  let income = baseFee;
  let summary = '';
  let chatText = '';

  if (chosen === 'boost_market') {
    if (roll < 65) {
      outcome = 'market_boom';
      income = Math.round(baseFee * 2.1);
      next.mapRating = clampMapRating(safeNum(next.mapRating, 4.2) + 0.15, next);
      next.pageRisk = clamp(safeNum(next.pageRisk, 0) - 2, 0, 100);
      for (const p of activePersons) p.mood = clamp(safeNum(p.mood, 50) + 6, 0, 100);
      summary = `ตลาดนัดหน้าตึกคนแน่นซอย! ลูกบ้านขายเกลี้ยงแผง นิติรับส่วนแบ่งค่าแผงถูกกฎหมาย ${income.toLocaleString()} บาท แถมมีคนแอบปิ๊งกันหน้าแผงลูกชิ้น (อารมณ์ +6, เพจแฉ -2%, เรตติ้ง +0.15)`;
      chatText = 'ลูกชิ้นหมดตั้งแต่สองทุ่ม! ขอบคุณนิติมาก เดือนนี้มีเงินจ่ายค่าเช่าสบายเลย';
    } else if (roll < 85) {
      outcome = 'market_chill';
      income = Math.round(baseFee * 1.4);
      for (const p of activePersons) p.mood = clamp(safeNum(p.mood, 50) + 4, 0, 100);
      summary = `ขายได้เรื่อยๆ บรรยากาศเป็นกันเอง นิติรับค่าแผง ${income.toLocaleString()} บาท และทุกคนแฮปปี้กับของกินหน้าหอ (อารมณ์ +4)`;
      chatText = 'ไฟราวหน้าตึกสวยมาก คนซอยข้างๆ ยังมาเดินเลย';
    } else {
      outcome = 'market_rain';
      income = Math.round(baseFee * 0.8);
      for (const p of activePersons) p.mood = clamp(safeNum(p.mood, 50) + 9, 0, 100);
      summary = `ฝนดันตกตอนทุ่มตรง! ทุกคนรีบช่วยกันขนแผงหลบเข้าโถงชั้น 1 กลายเป็นวงกินลูกชิ้นกับน้ำลำไยร่วมกัน (รับค่าแผง ${income.toLocaleString()} บ., อารมณ์ +9 ทั้งตึก)`;
      chatText = 'เปียกหมดเลยแต่โคตรสนุก! นั่งกินยำมาม่าหน้าโถงชั้น 1 กันทั้งหอ อบอุ่นเฉย';
    }
  } else {
    if (roll < 30) {
      outcome = 'market_boom';
      income = Math.round(baseFee * 1.35);
      for (const p of activePersons) p.mood = clamp(safeNum(p.mood, 50) + 5, 0, 100);
      summary = `ตลาดนัดหน้าตึกคนแน่นซอย! ลูกบ้านขายเกลี้ยงแผง นิติรับส่วนแบ่งค่าแผงถูกกฎหมาย ${income.toLocaleString()} บาท (อารมณ์ +5)`;
      chatText = 'ลูกชิ้นหมดตั้งแต่สองทุ่ม! ขอบคุณนิติมาก เดือนนี้มีเงินจ่ายค่าเช่าสบายเลย';
    } else if (roll < 80) {
      outcome = 'market_chill';
      income = baseFee;
      for (const p of activePersons) p.mood = clamp(safeNum(p.mood, 50) + 3, 0, 100);
      summary = `ขายได้เรื่อยๆ บรรยากาศเป็นกันเอง นิติรับค่าแผง ${income.toLocaleString()} บาท และทุกคนแฮปปี้กับของกินหน้าหอ (อารมณ์ +3)`;
      chatText = 'ได้ค่าขนมกรุบกริบ แถมได้นั่งเม้าท์กับข้างห้อง สนุกดี';
    } else {
      outcome = 'market_rain';
      income = Math.round(baseFee * 0.5);
      for (const p of activePersons) p.mood = clamp(safeNum(p.mood, 50) + 7, 0, 100);
      summary = `ฝนดันตกตอนทุ่มตรง! ทุกคนรีบช่วยกันขนแผงหลบเข้าโถงชั้น 1 กลายเป็นวงกินลูกชิ้นกับน้ำลำไยร่วมกัน (รับค่าแผง ${income.toLocaleString()} บ., อารมณ์ +7 ทั้งตึก)`;
      chatText = 'เปียกหมดเลยแต่โคตรสนุก! นั่งกินยำมาม่าหน้าโถงชั้น 1 กันทั้งหอ อบอุ่นเฉย';
    }
  }

  // Legal stall rent income (never touches bribePool)
  next.cash = Math.round(safeNum(next.cash, 0) + income);
  next.monthlyF1Income = Math.round(safeNum(next.monthlyF1Income, 0) + income);

  next.majorEvent = {
    ...ev,
    stage: 2,
    pendingChoice: false,
    outcome,
    marketIncome: income,
    desc: summary,
    summary,
  };
  pushChat(next, {
    channel: 'group',
    kind: 'praise',
    senderName: ev.hostRoomNo ? `ห้อง ${ev.hostRoomNo}` : (ev.hostRoomId ? `ห้อง ${formatRoomNumber(next, ev.hostRoomId)}` : 'ลูกบ้านซอย 9'),
    roomId: ev.hostRoomId || null,
    text: chatText,
    threadStatus: null,
    meta: { whiteEdition: true, eventId: 'alley_market', stage: 2, outcome, income },
  });
  pushLog(next, `คึกคักทั้งซอย! ตลาดนัดหน้าหอพักซอย 9: ${summary}`, 'event');
}

const SHARE_CIRCLE_INSTALLMENT = 600;
const SHARE_CIRCLE_PAYOUT = 2400;

function isShareHostRoomActive(state, hostRoomId) {
  if (!hostRoomId) return false;
  const rm = state?.rooms?.[hostRoomId];
  if (!rm || !rm.householdId) return false;
  const hh = state?.households?.[rm.householdId];
  if (!hh || !Array.isArray(hh.memberIds)) return false;
  return hh.memberIds.some((pid) => state?.persons?.[pid]?.status === 'active');
}

function initShareCircleStage1(next, majorObj) {
  const occupied = Object.values(next.rooms || {})
    .filter((r) => r && r.householdId && isShareHostRoomActive(next, r.id))
    .sort((a, b) => String(a.id).localeCompare(String(b.id)));
  const h = chatStableHash(`${next.seed}:${next.week}:share_init`);
  const hostRoom = occupied.length > 0 ? occupied[h % occupied.length] : null;
  majorObj.hostRoomId = hostRoom?.id || null;
  majorObj.shareInstallment = SHARE_CIRCLE_INSTALLMENT;
  majorObj.sharePaid = 0;
  majorObj.sharePayout = SHARE_CIRCLE_PAYOUT;
  majorObj.shareForfeited = false;
  majorObj.sharePeekCaught = false;
  majorObj.outcome = null;
  // Pre-commit collapse risk at Stage 1 (anti-save-scum, 0 RNG drift)
  majorObj.committedRoll = chatStableHash(`${next.seed}:${next.week}:share_commit`) % 100;
  majorObj.desc = hostRoom
    ? `ห้อง ${hostRoom.id} เปิดวงแชร์บ้านซอย 9 (3 สัปดาห์ · ส่งงวดละ ${SHARE_CIRCLE_INSTALLMENT.toLocaleString()} บ. รวม 2 งวด ลุ้นเปีย ${SHARE_CIRCLE_PAYOUT.toLocaleString()} บ.) ต้นวงหวานเจี๊ยบแต่ต้องระวังท้าวชิ่ง!`
    : 'ลูกบ้านตั้งวงแชร์บ้านซอย 9 ในแชทกลุ่ม ต้นวงหวานเจี๊ยบแต่ต้องจับตาดูว่าท้าวแชร์จะจ่ายครบหรือไม่';

  pushChat(next, {
    channel: 'group',
    kind: 'note',
    senderName: hostRoom ? `ท้าวแชร์ (ห้อง ${hostRoom.id})` : 'ท้าวแชร์ประจำตึก',
    roomId: hostRoom?.id || null,
    text: 'เปิดวงแชร์บ้านซอย 9 จ้า ส่งตรงรับไว ไม่มีล่มแน่นอน ใครสนลงชื่อเลย!',
    threadStatus: null,
    meta: { shareCircle: true, stage: 1, hostRoomId: hostRoom?.id || null },
  });
}

function dissolveShareCircleHostGone(next) {
  const ev = next.majorEvent;
  const hostLabel = ev?.hostRoomId ? `ห้อง ${ev.hostRoomId}` : 'ท้าวแชร์';
  const paid = Math.max(0, Math.round(safeNum(ev?.sharePaid, 0)));
  const refund = Math.round(paid * 0.5);
  if (refund > 0) {
    next.cash = Math.round(safeNum(next.cash, 0) + refund);
  }
  const summary = `${hostLabel} ย้ายออก/ไม่อยู่ในหอแล้ว วงแชร์บ้านซอย 9 ยุบวงทันที${refund > 0 ? ` (ตามเงินคืนได้ ${refund.toLocaleString()} บ.)` : ''}`;
  next.majorEvent = {
    ...ev,
    stage: safeNum(ev?.maxStages, 3),
    pendingChoice: false,
    outcome: 'host_gone',
    desc: summary,
    summary,
  };
  pushChat(next, {
    channel: 'group',
    kind: 'note',
    senderName: 'นิติบุคคลซอย 9',
    text: `แจ้งยุบวงแชร์บ้านซอย 9 เนื่องจาก ${hostLabel} ไม่อยู่ในหอแล้ว ปิดบัญชีไม่ให้ค้างคา`,
    threadStatus: null,
    meta: { shareCircle: true, outcome: 'host_gone' },
  });
  pushLog(next, `วงแชร์บ้านซอย 9: ${summary}`, 'event');
}

function advanceShareCircleStage2(next) {
  const ev = next.majorEvent;
  if (!ev || ev.id !== 'share_circle') return;
  if (!isShareHostRoomActive(next, ev.hostRoomId)) {
    dissolveShareCircleHostGone(next);
    return;
  }

  let sharePaid = Math.max(0, Math.round(safeNum(ev.sharePaid, 0)));
  let shareForfeited = Boolean(ev.shareForfeited);
  let installmentNote = '';
  if (ev.chosen === 'join_hand' && !shareForfeited) {
    const inst = Math.max(100, Math.round(safeNum(ev.shareInstallment, SHARE_CIRCLE_INSTALLMENT)));
    if (safeNum(next.cash, 0) >= inst) {
      next.cash = Math.max(0, Math.round(safeNum(next.cash, 0) - inst));
      sharePaid += inst;
      installmentNote = ` (หักงวดที่ 2 อีก ${inst.toLocaleString()} บ. รวมส่งแล้ว ${sharePaid.toLocaleString()} บ.)`;
    } else {
      shareForfeited = true;
      installmentNote = ' (เงินสดไม่พอส่งงวดที่ 2 นิติหลุดวงและเสียมือแรก)';
    }
  }

  const hostRoom = next.rooms?.[ev.hostRoomId] || null;
  const roll = Number.isInteger(ev.committedRoll) && ev.committedRoll >= 0 && ev.committedRoll < 100
    ? ev.committedRoll
    : (chatStableHash(`${next.seed}:${next.week}:share_commit:${ev.startedWeek || 0}`) % 100);
  const hostPlanningFlee = roll < 45;
  const peekCaught = Boolean(hostRoom && hasRoomPeekAccess(next, hostRoom) && hostPlanningFlee);

  if (peekCaught) {
    next.majorEvent = {
      ...ev,
      stage: 2,
      pendingChoice: true,
      sharePaid,
      shareForfeited,
      sharePeekCaught: true,
      desc: `ตาแมว/กล้องจับพิรุธได้! ห้อง ${ev.hostRoomId} รูดม่านแอบเก็บกระเป๋าเตรียมชิ่งตอนตีสาม${installmentNote} นิติจะบุกอายัดวงเลยไหม?`,
      summary: '',
    };
    pushChat(next, {
      channel: 'dm',
      kind: 'reveal',
      senderName: 'แจ้งเตือนตาแมว/กล้องหอ',
      roomId: ev.hostRoomId,
      text: `จับภาพห้อง ${ev.hostRoomId} กำลังเก็บกระเป๋าเงียบๆ คาดว่าท้าวแชร์เตรียมชิ่ง! เปิดการ์ดวงแชร์เพื่อสั่งอายัดวงได้ทันที`,
      threadStatus: null,
      meta: { shareCircle: true, stage: 2, peekCaught: true },
    });
    pushLog(next, `วงแชร์บ้านซอย 9: ตาแมว/กล้องจับพิรุธห้อง ${ev.hostRoomId} เตรียมชิ่ง!`, 'event');
    return;
  }

  next.majorEvent = {
    ...ev,
    stage: 2,
    pendingChoice: false,
    sharePaid,
    shareForfeited,
    sharePeekCaught: false,
    desc: `กลางวงแชร์เริ่มตึง ห้อง ${ev.hostRoomId} รูดม่านปิดไฟเงียบผิดปกติ${installmentNote} รอลุ้นปิดวงสัปดาห์หน้า!`,
    summary: `เข้าสู่สัปดาห์ 2/3 ของวงแชร์${installmentNote}`,
  };
  pushChat(next, {
    channel: 'group',
    kind: 'note',
    senderName: 'ลูกบ้านในวงแชร์',
    roomId: ev.hostRoomId,
    text: `ช่วงนี้ห้อง ${ev.hostRoomId} รูดม่านเงียบผิดปกติเลยนะ หวังว่าสัปดาห์หน้าปิดวงจะจ่ายครบทุกคนนะ...`,
    threadStatus: null,
    meta: { shareCircle: true, stage: 2 },
  });
  pushLog(next, `วงแชร์บ้านซอย 9 (สัปดาห์ 2/3): กลางวงเริ่มตึง${installmentNote}`, 'event');
}

function resolveShareCircleStage3(next) {
  const ev = next.majorEvent;
  if (!ev || ev.id !== 'share_circle') return;
  if (!isShareHostRoomActive(next, ev.hostRoomId)) {
    dissolveShareCircleHostGone(next);
    return;
  }

  const roll = Number.isInteger(ev.committedRoll) && ev.committedRoll >= 0 && ev.committedRoll < 100
    ? ev.committedRoll
    : (chatStableHash(`${next.seed}:${next.week}:share_commit:${ev.startedWeek || 0}`) % 100);
  const hostFled = roll < 45;
  const activePersons = Object.values(next.persons || {}).filter((p) => p && p.status === 'active');
  const sharePaid = Math.max(0, Math.round(safeNum(ev.sharePaid, 0)));
  const shareForfeited = Boolean(ev.shareForfeited);
  const payout = Math.max(0, Math.round(safeNum(ev.sharePayout, SHARE_CIRCLE_PAYOUT)));

  if (!hostFled) {
    let landlordNote = '';
    if (ev.chosen === 'join_hand' && !shareForfeited && sharePaid > 0) {
      next.cash = Math.round(safeNum(next.cash, 0) + payout);
      landlordNote = ` · นิติรับเงินเปีย +${payout.toLocaleString()} บ.`;
    }
    for (const p of activePersons) {
      p.mood = clamp(safeNum(p.mood, 50) + 6, 0, 100);
    }
    next.mapRating = clampMapRating(safeNum(next.mapRating, 4.2) + 0.1, next);
    const summary = `ปิดวงแชร์บ้านซอย 9 จบสวย! ห้อง ${ev.hostRoomId} จ่ายครบทุกมือ อารมณ์ทั้งหอ +6${landlordNote}`;
    next.majorEvent = {
      ...ev,
      stage: 3,
      pendingChoice: false,
      outcome: 'payout_clean',
      desc: summary,
      summary,
    };
    pushChat(next, {
      channel: 'group',
      kind: 'praise',
      senderName: `ท้าวแชร์ (ห้อง ${ev.hostRoomId})`,
      roomId: ev.hostRoomId,
      text: `ปิดวงแชร์บ้านซอย 9 ครบทุกมือจ้า! โอนครบทุกคนแล้ว ไว้เจอกันวงหน้า${landlordNote ? ' ขอบคุณนิติที่ร่วมวงด้วยนะ!' : '!'}`,
      threadStatus: null,
      meta: { shareCircle: true, stage: 3, outcome: 'payout_clean' },
    });
    pushLog(next, `วงแชร์บ้านซอย 9: ${summary}`, 'event');
    return;
  }

  // Host fled at 3 AM! (capped arrears guardrail to protect small dorms)
  for (const p of activePersons) {
    p.mood = clamp(safeNum(p.mood, 50) - 5, 0, 100);
  }
  applyPageRiskDelta(next, 6);
  next.heat = clamp(safeNum(next.heat, 0) + 3, 0, 100);

  const occupied = Object.values(next.rooms || {})
    .filter((r) => r && r.id !== ev.hostRoomId && r.householdId && next.households?.[r.householdId])
    .sort((a, b) => String(a.id).localeCompare(String(b.id)));
  const maxArrears = occupied.length <= 6
    ? 1
    : Math.min(2, Math.max(1, Math.floor(occupied.length * 0.15)));
  const eligible = occupied.filter((r) => safeNum(next.households?.[r.householdId]?.rentArrears, 0) < 1);
  const affected = [];
  const hPick = chatStableHash(`${next.seed}:${next.week}:share_fled_pick`);
  for (let i = 0; i < Math.min(maxArrears, eligible.length); i += 1) {
    const idx = (hPick + i * 5) % eligible.length;
    const rm = eligible.splice(idx, 1)[0];
    if (!rm) break;
    next.households[rm.householdId].rentArrears = 1;
    affected.push(rm);
  }

  const landlordLostNote = (ev.chosen === 'join_hand' && sharePaid > 0)
    ? ` · นิติโดนชิ่งไปด้วย (-${sharePaid.toLocaleString()} บ.)`
    : '';
  const summary = `วงแชร์ล่ม! ท้าวแชร์ห้อง ${ev.hostRoomId} หอบเงินหนีตอนตีสาม (เพจแฉ +6%, อารมณ์ -5${affected.length > 0 ? `, ช็อตค่าเช่า ${affected.length} ห้อง` : ''}${landlordLostNote})`;
  next.majorEvent = {
    ...ev,
    stage: 3,
    pendingChoice: false,
    outcome: 'host_fled',
    desc: summary,
    summary,
  };
  pushChat(next, {
    channel: 'group',
    kind: 'crisis',
    senderName: affected[0] ? `ห้อง ${affected[0].id}` : 'ลูกบ้านในวงแชร์',
    roomId: affected[0]?.id || null,
    text: `นิติ!! ไปเคาะห้อง ${ev.hostRoomId} เงียบกริบเลย โทรไปปิดเครื่องแล้ว วงแชร์ล่มแล้วใช่ไหม!!`,
    threadStatus: null,
    meta: { shareCircle: true, stage: 3, outcome: 'host_fled' },
  });
  pushChat(next, {
    channel: 'dm',
    kind: 'note',
    senderName: `ท้าวแชร์ (ห้อง ${ev.hostRoomId})`,
    roomId: ev.hostRoomId,
    text: 'ขอโทษทุกคนจริงๆ นะ ช่วงนี้หมุนไม่ทัน เดี๋ยวมีเมื่อไหร่จะทยอยคืนให้ครบทุกคนเลย... (ออกจากกลุ่มแล้ว)',
    threadStatus: null,
    meta: { shareCircle: true, stage: 3, outcome: 'host_fled' },
  });
  pushLog(next, `วงแชร์บ้านซอย 9: ${summary}`, 'crisis');
}

const LOTTERY_BOOKIE_BONUS = 2400;

export const LOTTERY_BET_TIERS = Object.freeze([
  {
    id: 'ticket_100',
    mode: 'official',
    cost: 100,
    payout: 2000,
    heatDelta: 0,
    pageRiskDelta: 0,
    title: 'สลากหน้าซอย 1 ใบ',
  },
  {
    id: 'ticket_500',
    mode: 'official',
    cost: 500,
    payout: 4500,
    heatDelta: 0,
    pageRiskDelta: 0,
    title: 'สลากชุดเล็ก',
  },
  {
    id: 'bookie_500',
    mode: 'underground',
    cost: 500,
    payout: 5000,
    heatDelta: 3,
    pageRiskDelta: 2,
    title: 'ฝากโพยเจ้ามือในหอ',
  },
]);

export function getLotteryBetOptions(state) {
  const mev = state?.majorEvent;
  if (!mev || mev.id !== 'lottery_frenzy') return [];
  const stage = safeNum(mev.stage, 1);
  const lucky = typeof mev.luckyNumber === 'string' && mev.luckyNumber
    ? mev.luckyNumber
    : deriveDormLuckyNumber(state).luckyNumber;
  const alreadyBet = Boolean(mev.playerBet && mev.playerBet.tierId);
  const bookieBanned = mev.chosen === 'ban_bets';
  const cash = safeNum(state?.cash, 0);

  return LOTTERY_BET_TIERS.map((t) => {
    let disabledReason = null;
    if (stage !== 1) disabledReason = 'LOTTERY_BET_CLOSED';
    else if (alreadyBet) disabledReason = 'ALREADY_BET';
    else if (t.mode === 'underground' && bookieBanned) disabledReason = 'BOOKIE_BANNED';
    else if (cash < t.cost) disabledReason = 'INSUFFICIENT_CASH';
    const tagText = t.mode === 'underground'
      ? `เสี่ยงชิ่ง · เพ่งเล็ง +${t.heatDelta}%, เพจแฉ +${t.pageRiskDelta}%`
      : 'ปลอดภัย';
    return {
      ...t,
      number: lucky,
      disabled: Boolean(disabledReason),
      disabledReason,
      label: `${t.title} เลข ${lucky} (${t.cost.toLocaleString()} บ. · ลุ้น ${t.payout.toLocaleString()} บ. · ${tagText})`,
    };
  });
}

/**
 * Landlord joins the lottery round (1 bet/round, fixed tiers, 0 RNG drift, pre-committed draw anti-save-scum).
 */
export function placeLotteryBet(state, tierId) {
  const mev = state?.majorEvent;
  if (!mev || mev.id !== 'lottery_frenzy' || safeNum(mev.stage, 1) !== 1) {
    return { ok: false, error: 'LOTTERY_BET_CLOSED', state };
  }
  if (mev.playerBet && mev.playerBet.tierId) {
    return { ok: false, error: 'ALREADY_BET', state };
  }
  const tier = LOTTERY_BET_TIERS.find((t) => t.id === tierId);
  if (!tier) {
    return { ok: false, error: 'UNKNOWN_BET_TIER', state };
  }
  if (tier.mode === 'underground' && mev.chosen === 'ban_bets') {
    return { ok: false, error: 'BOOKIE_BANNED', state };
  }
  if (safeNum(state.cash, 0) < tier.cost) {
    return { ok: false, error: 'INSUFFICIENT_CASH', state };
  }

  const next = cloneState(state);
  next.cash = Math.max(0, Math.round(safeNum(next.cash, 0) - tier.cost));
  const lucky = typeof next.majorEvent.luckyNumber === 'string' && next.majorEvent.luckyNumber
    ? next.majorEvent.luckyNumber
    : deriveDormLuckyNumber(next).luckyNumber;

  if (tier.mode === 'underground') {
    next.heat = clamp(safeNum(next.heat, 0) + tier.heatDelta, 0, 100);
    applyPageRiskDelta(next, tier.pageRiskDelta);
    if (!next.stats || typeof next.stats !== 'object') next.stats = {};
    next.stats.shadyActionsCount = safeNum(next.stats.shadyActionsCount, 0) + 1;
  }

  const bet = {
    tierId: tier.id,
    mode: tier.mode,
    number: lucky,
    cost: tier.cost,
    payout: tier.payout,
    result: 'pending',
    wonAmount: 0,
  };
  next.majorEvent = {
    ...next.majorEvent,
    luckyNumber: lucky,
    playerBet: bet,
  };

  const occupied = Object.values(next.rooms || {})
    .filter((r) => r && r.householdId)
    .sort((a, b) => String(a.id).localeCompare(String(b.id)));
  const teaserRoom = occupied.length > 0
    ? occupied[chatStableHash(`${next.seed}:${next.week}:bet_tease`) % occupied.length]
    : null;
  const teaseText = tier.mode === 'underground'
    ? `วงในเห็นนิติแอบฝากโพยเจ้ามือเลข ${lucky} ด้วย งวดนี้หอแตกแน่!`
    : `เฮ้ย! เห็นนิติแอบไปดึงใบสลากหน้าซอยแล้ว เลข ${lucky} แน่เลย ขอตามด้วยคน!`;
  pushChat(next, {
    channel: 'group',
    kind: 'note',
    senderName: teaserRoom ? `ห้อง ${teaserRoom.id}` : 'สายข่าวประจำตึก',
    roomId: teaserRoom?.id || null,
    text: teaseText,
    threadStatus: null,
    meta: { lotteryEvent: true, stage: 1, landlordBet: true, luckyNumber: lucky },
  });
  pushLog(next, `นิติลงโพยวันหวยออก: ${tier.title} เลข ${lucky} (-${tier.cost.toLocaleString()} บาท)`, 'event');
  return { ok: true, state: next, bet };
}

export function deriveDormLuckyNumber(state) {
  const occupied = Object.values(state?.rooms || {})
    .filter((r) => r && r.householdId)
    .sort((a, b) => String(a.id).localeCompare(String(b.id)));
  const h = chatStableHash(`${safeNum(state?.seed, 1)}:${safeNum(state?.week, 1)}:lottery_lucky`);
  if (occupied.length > 0) {
    const pickRoom = occupied[h % occupied.length];
    const digits = String(pickRoom.id || '').replace(/\D+/g, '');
    const numVal = digits.length >= 2
      ? Number(digits.slice(-2))
      : ((safeNum(pickRoom.floor, 2) * 10 + (h % 10)) % 100);
    const luckyNumber = String(Math.abs(numVal) % 100).padStart(2, '0');
    return {
      luckyNumber,
      luckySourceLabel: `เลขห้อง ${pickRoom.id} ที่กำลังเป็นกระแสในหอ`,
      sourceRoomId: pickRoom.id,
    };
  }
  const vehicleCount = Object.keys(state?.parkingAssignments || {}).length;
  if (vehicleCount > 0) {
    const luckyNumber = String((vehicleCount * 11 + (h % 9)) % 100).padStart(2, '0');
    return {
      luckyNumber,
      luckySourceLabel: `เลขรถจอดในโรงรถชั้น B1 (${vehicleCount} คัน)`,
      sourceRoomId: null,
    };
  }
  const fallbackNum = String(((safeNum(state?.week, 1) * 7 + (h % 13)) % 100)).padStart(2, '0');
  return {
    luckyNumber: fallbackNum,
    luckySourceLabel: 'เลขตึกซอย 9 ประจำงวดนี้',
    sourceRoomId: null,
  };
}

function initLotteryFrenzyStage1(next, majorObj) {
  const clue = deriveDormLuckyNumber(next);
  majorObj.luckyNumber = clue.luckyNumber;
  majorObj.luckySourceLabel = clue.luckySourceLabel;
  majorObj.drawNumber = null;
  majorObj.outcome = null;
  majorObj.winnerRoomId = null;
  majorObj.bookieBonus = LOTTERY_BOOKIE_BONUS;
  // Pre-commit deterministic roll at Stage 1 (independent of playerBet) to prevent save-scum
  majorObj.committedRoll = chatStableHash(`${next.seed}:${next.week}:lottery_commit`) % 100;
  majorObj.playerBet = null;
  majorObj.desc = `โค้งสุดท้ายก่อนบ่ายสามครึ่ง ลูกบ้านแห่ตีเลขเด็ด ${clue.luckyNumber} จาก${clue.luckySourceLabel} แถมเจ้ามือประจำซอยแอบส่งซองหลังไมค์`;

  const occupied = Object.values(next.rooms || {})
    .filter((r) => r && r.householdId)
    .sort((a, b) => String(a.id).localeCompare(String(b.id)));
  const hChat = chatStableHash(`${next.seed}:${next.week}:lottery_s1_chat`);
  const chatterRoom = occupied.length > 0 ? occupied[hChat % occupied.length] : null;
  const chatterHh = chatterRoom ? next.households?.[chatterRoom.householdId] : null;
  const chatterPerson = chatterHh?.memberIds?.map((pid) => next.persons?.[pid]).find((p) => p && p.status === 'active') || null;
  const senderLabel = chatterPerson ? `${chatterPerson.name} (ห้อง ${chatterRoom.id})` : 'สายลุ้นประจำตึก';

  pushChat(next, {
    channel: 'group',
    kind: 'note',
    senderName: senderLabel,
    roomId: chatterRoom?.id || null,
    text: `งวดนี้เลข ${clue.luckyNumber} มาแรงมาก! ตีมาจาก${clue.luckySourceLabel} นิติจะร่วมวงใบ้เลขหรือสั่งห้ามรับโพยดี?`,
    threadStatus: null,
    meta: { lotteryEvent: true, stage: 1, luckyNumber: clue.luckyNumber },
  });
  pushChat(next, {
    channel: 'dm',
    kind: 'note',
    senderName: 'เจ้ามือประจำซอย',
    text: `นิติ... งวดนี้ลูกบ้านฝากโพยกันแน่นมาก ขอเปิดห้องรับเงียบๆ สักวัน มีค่าน้ำชาฝากไว้ ${LOTTERY_BOOKIE_BONUS.toLocaleString()} บาท (กดเลือกในป้ายเหตุการณ์ใหญ่ได้เลย)`,
    threadStatus: null,
    meta: { lotteryEvent: true, stage: 1, shady: true },
  });
}

function settleLandlordLotteryBet(next, drawNumber, outcome) {
  const ev = next.majorEvent;
  const bet = ev?.playerBet;
  if (!bet || !bet.tierId || bet.result !== 'pending') return '';

  const occupied = Object.values(next.rooms || {})
    .filter((r) => r && r.householdId)
    .sort((a, b) => String(a.id).localeCompare(String(b.id)));
  const hTease = chatStableHash(`${next.seed}:${next.week}:bet_settle`);
  const teaserRoom = occupied.length > 0 ? occupied[hTease % occupied.length] : null;
  const senderName = teaserRoom ? `ห้อง ${teaserRoom.id}` : 'ลูกบ้านสายแซว';

  let nextBet;
  let note = '';
  let chatText = '';
  if (bet.mode === 'underground' && outcome === 'bookie_fled') {
    nextBet = { ...bet, result: 'scammed', wonAmount: 0 };
    note = `โพยนิติ (${bet.cost.toLocaleString()} บ.) โดนเจ้ามือชิ่งไปด้วย!`;
    chatText = 'นิติก็โดนเจ้ามือชิ่งไปด้วยเหรอ! งั้นเดือนนี้เรากินมาม่าเป็นเพื่อนกันนะ';
  } else if (bet.number === drawNumber) {
    const wonAmount = Math.max(0, Math.round(safeNum(bet.payout, 0)));
    next.cash = Math.round(safeNum(next.cash, 0) + wonAmount);
    nextBet = { ...bet, result: 'won', wonAmount };
    note = `โพยนิติถูกเลข ${drawNumber}! รับเงินรางวัล +${wonAmount.toLocaleString()} บาท`;
    chatText = `ได้ยินเสียงกรี๊ดมาจากเคาน์เตอร์นิติ! ถูกเลข ${drawNumber} รับไป ${wonAmount.toLocaleString()} บาท เลี้ยงหมูกระทะทั้งหอเลยไหม!`;
  } else {
    nextBet = { ...bet, result: 'lost', wonAmount: 0 };
    note = `โพยนิติเลข ${bet.number} โดนกินเรียบ (-${bet.cost.toLocaleString()} บ.)`;
    chatText = 'เฉียดแต้มเดียวเหมือนกันเลยนิติ วางมาม่าไว้หน้าเคาน์เตอร์ให้ซองนึงนะ';
  }

  next.majorEvent = {
    ...next.majorEvent,
    playerBet: nextBet,
    summary: next.majorEvent.summary ? `${next.majorEvent.summary} · ${note}` : note,
  };
  pushChat(next, {
    channel: 'group',
    kind: nextBet.result === 'won' ? 'praise' : 'note',
    senderName,
    roomId: teaserRoom?.id || null,
    text: chatText,
    threadStatus: null,
    meta: { lotteryEvent: true, stage: 2, landlordBetResult: nextBet.result, drawNumber },
  });
  pushLog(next, `ผลโพยนิติ: ${note}`, 'event');
  return note;
}

function resolveLotteryDrawStage(next) {
  const ev = next.majorEvent;
  if (!ev || ev.id !== 'lottery_frenzy') return;
  const chosen = ev.chosen || 'ban_bets';
  const lucky = typeof ev.luckyNumber === 'string' && ev.luckyNumber ? ev.luckyNumber : deriveDormLuckyNumber(next).luckyNumber;
  const hDraw = chatStableHash(`${next.seed}:${next.week}:lottery_draw:${ev.startedWeek || 0}:${chosen}`);
  const roll = Number.isInteger(ev.committedRoll) && ev.committedRoll >= 0 && ev.committedRoll < 100
    ? ev.committedRoll
    : (hDraw % 100);

  let outcome = 'wiped_out';
  if (chosen === 'take_bookie_cut') {
    if (roll < 45) outcome = 'bookie_fled';
    else if (roll < 80) outcome = 'wiped_out';
    else outcome = 'big_winner';
  } else if (chosen === 'share_number') {
    outcome = roll < 45 ? 'big_winner' : 'wiped_out';
  } else {
    outcome = roll < 35 ? 'big_winner' : 'wiped_out';
  }

  const luckyInt = Number.parseInt(lucky, 10) || 0;
  const nearMiss = (luckyInt + (roll % 2 === 0 ? 1 : 99)) % 100;
  const drawNumber = outcome === 'big_winner'
    ? String(luckyInt % 100).padStart(2, '0')
    : String(nearMiss).padStart(2, '0');

  const occupied = Object.values(next.rooms || {})
    .filter((r) => r && r.householdId && next.households?.[r.householdId])
    .sort((a, b) => String(a.id).localeCompare(String(b.id)));
  const activePersons = Object.values(next.persons || {}).filter((p) => p && p.status === 'active');

  if (outcome === 'big_winner' && occupied.length > 0) {
    const winRoom = occupied[hDraw % occupied.length];
    const winHh = next.households[winRoom.householdId];
    const winLead = winHh.memberIds?.map((pid) => next.persons?.[pid]).find((p) => p && p.status === 'active') || null;
    winHh.rentArrears = 0;
    const baseRent = Math.max(1200, Math.round(safeNum(winRoom.rent, 2400)));
    const advanceBonus = Math.min(4500, baseRent);
    next.cash = Math.round(safeNum(next.cash, 0) + advanceBonus);

    const moodAll = chosen === 'share_number' ? 10 : 6;
    for (const p of activePersons) {
      const pHh = next.households?.[p.householdId];
      const pRoom = pHh ? next.rooms?.[pHh.roomId] : null;
      const bonus = pRoom && pRoom.floor === winRoom.floor ? moodAll + 4 : moodAll;
      p.mood = clamp(safeNum(p.mood, 50) + bonus, 0, 100);
    }
    const ratingDelta = chosen === 'share_number' ? 0.15 : 0.1;
    next.mapRating = clampMapRating(safeNum(next.mapRating, 4.2) + ratingDelta, next);

    const summary = `บ่ายสามครึ่งออก ${drawNumber}! ห้อง ${winRoom.id} ถูกเต็มๆ โอนค่าเช่าล่วงหน้า +${advanceBonus.toLocaleString()} บาท อารมณ์ทั้งหอพุ่ง`;
    next.majorEvent = {
      ...ev,
      stage: 2,
      pendingChoice: false,
      drawNumber,
      outcome: 'big_winner',
      winnerRoomId: winRoom.id,
      desc: `ผลสลากออก ${drawNumber} ตรงเป๊ะ! ห้อง ${winRoom.id} ถูกรางวัลใหญ่ชวนเลี้ยงหมูกระทะทั้งชั้น`,
      summary,
    };
    pushChat(next, {
      channel: 'group',
      kind: 'praise',
      senderName: `ห้อง ${winRoom.id}`,
      roomId: winRoom.id,
      text: `ออก ${drawNumber} เต็มๆ จ้า! เย็นนี้ห้อง ${winRoom.id} เหมาหมูกระทะเลี้ยงทั้งชั้น${chosen === 'share_number' ? ' เลขนิติแม่นจัด!' : '!'}`,
      threadStatus: null,
      meta: { lotteryEvent: true, stage: 2, outcome: 'big_winner', drawNumber },
    });
    pushChat(next, {
      channel: 'dm',
      kind: 'praise',
      senderName: winLead ? `${winLead.name} (ห้อง ${winRoom.id})` : `ลูกบ้านห้อง ${winRoom.id}`,
      roomId: winRoom.id,
      text: `นิติ อย่าเพิ่งบอกยอดใครในกลุ่มนะ! งวดนี้เข้าเต็มๆ โอนค่าเช่าล่วงหน้าให้แล้ว ${advanceBonus.toLocaleString()} บาท ช่วยเก็บเงียบๆ ด้วย`,
      threadStatus: null,
      meta: { lotteryEvent: true, stage: 2, outcome: 'big_winner', drawNumber },
    });
    pushLog(next, `วันหวยออกซอย 9: ${summary}`, 'event');
    settleLandlordLotteryBet(next, drawNumber, 'big_winner');
    return;
  }

  if (outcome === 'bookie_fled') {
    next.heat = clamp(safeNum(next.heat, 0) + 4, 0, 100);
    applyPageRiskDelta(next, 6);
    for (const p of activePersons) {
      p.mood = clamp(safeNum(p.mood, 50) - 4, 0, 100);
    }
    next.majorEvent = {
      ...ev,
      stage: 2,
      pendingChoice: true,
      drawNumber,
      outcome: 'bookie_fled',
      winnerRoomId: null,
      desc: `บ่ายสามครึ่งออก ${drawNumber} แต่เจ้ามือหอบโพยหนีหายไปแล้ว! ลูกบ้านโวยลั่นโถงขู่ลงเพจแฉ นิติต้องรีบตัดสินใจ`,
      summary: '',
    };
    pushChat(next, {
      channel: 'group',
      kind: 'crisis',
      senderName: 'ลูกบ้านรวมตัวหน้าโถง',
      text: `ออก ${drawNumber} แต่เจ้ามือหอบโพยหนีไปแล้ว! นิติปล่อยให้มารับโพยในหอได้ยังไง เตรียมลงเพจแฉเลย!`,
      threadStatus: null,
      meta: { lotteryEvent: true, stage: 2, outcome: 'bookie_fled', drawNumber },
    });
    pushLog(next, `วันหวยออกซอย 9: เจ้ามือหอบโพยหนีหลังออก ${drawNumber}! เปิดแชทนิติเพื่อรับมือด่วน`, 'crisis');
    settleLandlordLotteryBet(next, drawNumber, 'bookie_fled');
    return;
  }

  // Default: wiped_out (capped arrears guardrail to protect small dorms from bankruptcy)
  const moodDrop = chosen === 'share_number' ? -7 : -5;
  for (const p of activePersons) {
    p.mood = clamp(safeNum(p.mood, 50) + moodDrop, 0, 100);
  }
  const maxArrearsRooms = occupied.length <= 6
    ? 1
    : Math.min(3, Math.max(1, Math.floor(occupied.length * 0.15)));
  const eligibleForArrears = occupied.filter((r) => safeNum(next.households?.[r.householdId]?.rentArrears, 0) < 1);
  const affectedRooms = [];
  for (let i = 0; i < Math.min(maxArrearsRooms, eligibleForArrears.length); i += 1) {
    const idx = (hDraw + i * 7) % eligibleForArrears.length;
    const rm = eligibleForArrears.splice(idx, 1)[0];
    if (!rm) break;
    next.households[rm.householdId].rentArrears = 1;
    affectedRooms.push(rm);
  }

  const summary = `บ่ายสามครึ่งออก ${drawNumber} เฉียดแต้มเดียว! โดนกินเรียบทั้งหอ (อารมณ์ ${moodDrop}${affectedRooms.length > 0 ? `, ช็อตค่าเช่า ${affectedRooms.length} ห้อง` : ''})`;
  next.majorEvent = {
    ...ev,
    stage: 2,
    pendingChoice: false,
    drawNumber,
    outcome: 'wiped_out',
    winnerRoomId: null,
    desc: `ผลสลากออก ${drawNumber} เฉียด ${lucky} ไปแต้มเดียว! ทั้งหอเงียบกริบเตรียมต้มมาม่า`,
    summary,
  };
  pushChat(next, {
    channel: 'group',
    kind: 'note',
    senderName: affectedRooms[0] ? `ห้อง ${affectedRooms[0].id}` : 'ลูกบ้านสายลุ้น',
    roomId: affectedRooms[0]?.id || null,
    text: `ออก ${drawNumber}... เฉียด ${lucky} แต้มเดียว มาม่าทั้งเดือนอีกแล้วจ้า${chosen === 'share_number' ? ' ใครเห็นนิติบ้าง กระเป๋าเบาหวิวเลย!' : ''}`,
    threadStatus: null,
    meta: { lotteryEvent: true, stage: 2, outcome: 'wiped_out', drawNumber },
  });
  if (affectedRooms[0]) {
    const rm0 = affectedRooms[0];
    const hh0 = next.households[rm0.householdId];
    const lead0 = hh0?.memberIds?.map((pid) => next.persons?.[pid]).find((p) => p && p.status === 'active') || null;
    pushChat(next, {
      channel: 'dm',
      kind: 'rent_defer',
      senderName: lead0 ? `${lead0.name} (ห้อง ${rm0.id})` : `ลูกบ้านห้อง ${rm0.id}`,
      roomId: rm0.id,
      text: `นิติ โดนกินเรียบเลยบ่ายนี้... ค่าเช่าเดือนนี้ขอผัดไปก่อนนะ อย่าเพิ่งล็อกห้องล่ะ`,
      threadStatus: null,
      meta: { lotteryEvent: true, stage: 2, outcome: 'wiped_out', drawNumber },
    });
  }
  pushLog(next, `วันหวยออกซอย 9: ${summary}`, 'event');
  settleLandlordLotteryBet(next, drawNumber, 'wiped_out');
}

function clampMapRating(val, state = null) {
  const minRating = state?.buildingTheme === 'tycoon_mansion' ? 4.0 : 1.0;
  return Math.round(clamp(safeNum(val, 4.2), minRating, 5.0) * 100) / 100;
}

export function getStaffCatalog() {
  const list = Array.isArray(activeData.catalog?.BUILDING_STAFF) && activeData.catalog.BUILDING_STAFF.length > 0
    ? activeData.catalog.BUILDING_STAFF
    : DEFAULT_BUILDING_STAFF;
  return list;
}

export function hireStaff(state, role) {
  const meta = getStaffCatalog().find((s) => s && s.id === role);
  if (!meta) return { ok: false, error: 'UNKNOWN_STAFF_ROLE', state };
  const next = cloneState(state);
  if (!next.staff || typeof next.staff !== 'object') {
    next.staff = { guard: false, maid: false, tech: false };
  }
  if (next.staff[role]) return { ok: false, error: 'ALREADY_HIRED', state };
  const colProg = getCollectionProgress(next);
  const discountPct = safeNum(colProg.bonuses?.staffHireDiscountPct, 0);
  const cost = Math.max(0, Math.round(safeNum(meta.hireCost, 0) * (1 - discountPct)));
  if (safeNum(next.cash, 0) < cost) return { ok: false, error: 'INSUFFICIENT_CASH', state };
  next.cash = Math.max(0, Math.round(safeNum(next.cash, 0) - cost));
  next.staff[role] = true;
  if (!next.stats || typeof next.stats !== 'object') next.stats = {};
  next.stats.staffHired = safeNum(next.stats.staffHired, 0) + 1;
  pushLog(next, `จ้างพนักงานหอ: ${meta.name} (ค่าแรกเข้า ${cost.toLocaleString()} บาท · เงินเดือน ${meta.weeklySalary}/สัปดาห์)`, 'info');
  return { ok: true, state: next, role, staff: meta, paidCost: cost };
}

export function fireStaff(state, role) {
  const meta = getStaffCatalog().find((s) => s && s.id === role);
  if (!meta) return { ok: false, error: 'UNKNOWN_STAFF_ROLE', state };
  const next = cloneState(state);
  if (!next.staff || !next.staff[role]) return { ok: false, error: 'NOT_HIRED', state };
  next.staff[role] = false;
  pushLog(next, `เลิกจ้างพนักงานหอ: ${meta.name}`, 'info');
  return { ok: true, state: next, role, staff: meta };
}

export function manageMapReview(state, mode) {
  if (!['boost', 'apologize'].includes(mode)) {
    return { ok: false, error: 'UNKNOWN_REVIEW_MODE', state };
  }
  const next = cloneState(state);
  const cost = mode === 'boost' ? 1200 : 2000;
  if (safeNum(next.cash, 0) < cost) {
    return { ok: false, error: 'INSUFFICIENT_CASH', state };
  }
  next.cash = Math.max(0, Math.round(safeNum(next.cash, 0) - cost));
  if (mode === 'boost') {
    next.mapRating = clampMapRating(safeNum(next.mapRating, 4.2) + 0.4);
    applyPageRiskDelta(next, 4);
    next.stats.shadyActionsCount = safeNum(next.stats.shadyActionsCount, 0) + 1;
    pushLog(next, `จ้างหน้าม้าปั่นรีวิว 5 ดาว (-1,200 บาท · เรตติ้งแผนที่เป็น ${next.mapRating.toFixed(2)}, เพจแฉ +4%)`, 'event');
  } else {
    next.mapRating = clampMapRating(safeNum(next.mapRating, 4.2) + 0.3);
    next.pageRisk = clamp(safeNum(next.pageRisk, 0) - 2, 0, 100);
    pushLog(next, `ทักขอโทษพร้อมคืนมัดจำแก้รีวิว (-2,000 บาท · เรตติ้งแผนที่เป็น ${next.mapRating.toFixed(2)}, เพจแฉ -2%)`, 'event');
  }
  return { ok: true, state: next, mode, mapRating: next.mapRating };
}

export function getMajorEventChoices(state, eventId) {
  const hasTech = Boolean(state?.staff?.tech);
  if (eventId === 'flood_soi9') {
    const pumpCost = hasTech ? 1200 : 2500;
    return [
      { id: 'pump', label: `ซื้อเครื่องสูบน้ำ (${pumpCost.toLocaleString()} บาท)${hasTech ? ' · ลดราคาโดยช่างหอ' : ''}`, cost: pumpCost, cls: 'btn-sage' },
      { id: 'evacuate', label: 'อพยพรถขึ้นหน้าซอย (ฟรี · เพจแฉ +3%, เพ่งเล็ง +2%)', cost: 0, cls: 'btn-primary' },
      { id: 'ignore', label: 'ปล่อยจอย (ฟรี · อารมณ์ -8 ทั้งตึก, เพจแฉ +4%)', cost: 0, cls: 'btn-ghost' },
    ];
  }
  if (eventId === 'youtuber_raid') {
    return [
      { id: 'welcome', label: 'เปิดรับถ่ายทำ (หอสะอาดได้ไวรัล +20% ค่าเช่า / มีพิรุธโดนแฉ)', cost: 0, cls: 'btn-sage' },
      { id: 'decline', label: 'ปฏิเสธสุภาพ (ฟรี · เพจแฉ +2%)', cost: 0, cls: 'btn-ghost' },
      { id: 'hush', label: 'จ่ายค่าปิดปาก (3,000 บาท · เพ่งเล็ง +4%, เพจแฉ -2%)', cost: 3000, cls: 'btn-primary' },
    ];
  }
  if (eventId === 'rooftop_festival') {
    return [
      { id: 'budget', label: 'งบประหยัด (1,500 บาท · อารมณ์ +5 ทั้งตึก)', cost: 1500, cls: 'btn-sage' },
      { id: 'grand', label: 'จัดเต็มหมอลำ (5,000 บาท · อารมณ์ +12, เพจแฉ -5%, เรตติ้ง +0.2)', cost: 5000, cls: 'btn-primary' },
      { id: 'skip', label: 'งดจัดปีนี้ (ฟรี · อารมณ์ -3)', cost: 0, cls: 'btn-ghost' },
    ];
  }
  if (eventId === 'rival_dorm') {
    return [
      { id: 'discount', label: 'ลดค่าเช่าสู้ 15% นาน 4 สัปดาห์ (ฟรี)', cost: 0, cls: 'btn-sage' },
      { id: 'promo', label: 'จัดโปรส่วนกลางฟรี (2,000 บาท · คงค่าเช่า, อารมณ์ +4)', cost: 2000, cls: 'btn-primary' },
      { id: 'spy', label: 'ส่งสายข่าวสืบจุดอ่อน (1,200 บาท · ลุ้นเรตติ้ง +0.3 หรือเพจแฉ +4%)', cost: 1200, cls: 'btn-ghost' },
    ];
  }
  if (eventId === 'lottery_frenzy') {
    const mev = state?.majorEvent;
    if (mev && mev.id === 'lottery_frenzy' && safeNum(mev.stage, 1) >= 2 && mev.outcome === 'bookie_fled') {
      return [
        { id: 'compensate_tenants', label: 'ควักเงินปลอบใจทั้งชั้น (1,500 บาท · เพจแฉ -6%, อารมณ์ +5)', cost: 1500, cls: 'btn-sage' },
        { id: 'abandon_bookie', label: 'ตัดหางปล่อยวัดไม่รับรู้ (ฟรี · เพจแฉ +6%, อารมณ์ -5)', cost: 0, cls: 'btn-ghost' },
      ];
    }
    const lucky = typeof mev?.luckyNumber === 'string' && mev.luckyNumber ? mev.luckyNumber : deriveDormLuckyNumber(state).luckyNumber;
    const bonus = Math.max(0, Math.round(safeNum(mev?.bookieBonus, LOTTERY_BOOKIE_BONUS)));
    return [
      { id: 'ban_bets', label: 'ประกาศห้ามรับโพยเด็ดขาด (ฟรี · เพจแฉ -2%, เพ่งเล็ง -2%, อารมณ์ -2)', cost: 0, cls: 'btn-sage' },
      { id: 'share_number', label: `ร่วมวงใบ้เลขนิติ ${lucky} (ฟรี · อารมณ์ +6 · ลุ้นหวยออกสัปดาห์หน้า)`, cost: 0, cls: 'btn-primary' },
      { id: 'take_bookie_cut', label: `รับซองเจ้ามือปล่อยผ่าน (+${bonus.toLocaleString()} บาท · เพ่งเล็ง +5%, เพจแฉ +4% · เสี่ยงชิ่ง)`, cost: 0, cls: 'btn-ghost' },
    ];
  }
  if (eventId === 'share_circle') {
    const mev = state?.majorEvent;
    if (mev && mev.id === 'share_circle' && safeNum(mev.stage, 1) === 2 && mev.sharePeekCaught) {
      return [
        { id: 'freeze_circle', label: 'บุกเคาะห้องอายัดวงก่อนท้าวชิ่ง (ฟรี · คืนเงินที่ลง, เพจแฉ -3%, อารมณ์ +4)', cost: 0, cls: 'btn-sage' },
        { id: 'let_run', label: 'รอดูท่าทีต่อถึงวันปิดวง (ฟรี · ลุ้นปิดวงสัปดาห์หน้า)', cost: 0, cls: 'btn-ghost' },
      ];
    }
    const inst = Math.max(100, Math.round(safeNum(mev?.shareInstallment, SHARE_CIRCLE_INSTALLMENT)));
    const pay = Math.max(200, Math.round(safeNum(mev?.sharePayout, SHARE_CIRCLE_PAYOUT)));
    return [
      { id: 'ban_circle', label: 'สั่งห้ามตั้งวงแชร์ในหอ (ฟรี · ปิดวงทันที, เพจแฉ -2%, เพ่งเล็ง -2%, อารมณ์ -2)', cost: 0, cls: 'btn-sage' },
      { id: 'allow_circle', label: 'ปล่อยลูกบ้านเล่นกันเอง (ฟรี · อารมณ์ +3 · จับตาดูท้าวแชร์)', cost: 0, cls: 'btn-primary' },
      { id: 'join_hand', label: `นิติลงร่วมวง 1 มือ (งวดแรก ${inst.toLocaleString()} บ. · รวม 2 งวด ลุ้นเปีย ${pay.toLocaleString()} บ.)`, cost: inst, cls: 'btn-ghost' },
    ];
  }
  if (eventId === 'pha_pa_unity') {
    return [
      { id: 'allow_phapa', label: 'ให้ตั้งพุ่มเฉยๆ (ฟรี · ได้ภาพลักษณ์ดีเบาๆ)', cost: 0, cls: 'btn-ghost' },
      { id: 'join_phapa', label: `ร่วมสมทบทุนสร้างบุญ (${PHAPA_JOIN_COST.toLocaleString()} บ. · ลดสายตาตำรวจและนักข่าว)`, cost: PHAPA_JOIN_COST, cls: 'btn-sage' },
      { id: 'lead_phapa', label: `เป็นเจ้าภาพ + กลองยาว (${PHAPA_LEAD_COST.toLocaleString()} บ. · ล้างสายตาตำรวจแรง + อารมณ์พุ่ง)`, cost: PHAPA_LEAD_COST, cls: 'btn-primary' },
    ];
  }
  if (eventId === 'alley_market') {
    return [
      { id: 'decline_market', label: 'งดจัด กลัวขวางทางรถ (ฟรี · ถนนโล่ง แต่ลูกบ้านเสียดายนิดหน่อย)', cost: 0, cls: 'btn-ghost' },
      { id: 'open_market', label: 'อนุมัติ เก็บค่าแผงเบาๆ (ฟรี · รับค่าแผงถูกกฎหมาย + อารมณ์ลูกบ้านเพิ่ม)', cost: 0, cls: 'btn-sage' },
      { id: 'boost_market', label: `ติดไฟราว + โปรโมทซอย (${ALLEY_MARKET_BOOST_COST.toLocaleString()} บ. · ลุ้นค่าแผงก้อนโต + สปาร์กคู่รัก)`, cost: ALLEY_MARKET_BOOST_COST, cls: 'btn-primary' },
    ];
  }
  return [];
}

/**
 * v0.2.9: Resolve Major Multi-Week Event choice (deterministic, never consumes hrRngState/rngState)
 */
export function resolveMajorEvent(state, choiceId) {
  const ev = state?.majorEvent;
  if (!ev || !ev.id) return { ok: false, error: 'NO_MAJOR_EVENT', state };
  if (!ev.pendingChoice) return { ok: false, error: 'ALREADY_RESOLVED', state };

  const choices = getMajorEventChoices(state, ev.id);
  const picked = choices.find((c) => c.id === choiceId);
  if (!picked) return { ok: false, error: 'UNKNOWN_CHOICE', state };

  const next = cloneState(state);
  const cost = Math.max(0, Math.round(safeNum(picked.cost, 0)));
  if (cost > 0 && safeNum(next.cash, 0) < cost) {
    return { ok: false, error: 'INSUFFICIENT_CASH', state };
  }
  if (cost > 0) {
    next.cash = Math.max(0, Math.round(safeNum(next.cash, 0) - cost));
  }

  const activePersons = Object.values(next.persons || {}).filter((p) => p && p.status === 'active');
  let summary = '';

  if (ev.id === 'flood_soi9') {
    if (choiceId === 'pump') {
      summary = next.staff?.tech
        ? 'ช่างประจำหอช่วยติดตั้งเครื่องสูบน้ำราคาพิเศษ (1,200 บาท) หอรอดพ้นน้ำท่วมปลอดภัย'
        : 'ซื้อเครื่องสูบน้ำ (2,500 บาท) สูบน้ำออกทันเวลา หอรอดพ้นความเสียหาย';
    } else if (choiceId === 'evacuate') {
      applyPageRiskDelta(next, 3);
      next.heat = clamp(safeNum(next.heat, 0) + 2, 0, 100);
      summary = 'อพยพรถขึ้นหน้าซอยกันวุ่นวาย (เพจแฉ +3%, เพ่งเล็ง +2%)';
    } else {
      for (const p of activePersons) p.mood = clamp(safeNum(p.mood, 50) - 8, 0, 100);
      applyPageRiskDelta(next, 4);
      summary = 'ปล่อยน้ำขังจนลูกบ้านเดือดร้อนทั่วตึก (อารมณ์ -8 ทั้งตึก, เพจแฉ +4%)';
    }
  } else if (ev.id === 'youtuber_raid') {
    if (choiceId === 'welcome') {
      const hasActiveShadyDeal = Object.values(next.households || {}).some((h) => h && h.shadyDealActive);
      const hasActiveMole = Boolean(next.moleRoomId && next.rooms?.[next.moleRoomId]?.householdId);
      const hasUnrevealedRiskSecret = activePersons.some((p) => {
        if (!hasActiveSecretTrait(p) || p.hiddenRevealed) return false;
        const meta = getSecretTraitMeta(p.secretTrait);
        return isShadySecret(p.secretTrait) || safeNum(meta?.pageRiskPerWeek, 0) > 0;
      });
      const hasHiddenOrShady = hasActiveShadyDeal || hasActiveMole || hasUnrevealedRiskSecret;
      const isCleanBuilding = !hasHiddenOrShady && safeNum(next.heat, 0) < 35;
      if (isCleanBuilding) {
        next.viralWeeks = Math.max(safeNum(next.viralWeeks, 0), 4);
        next.stats.viralEventsWon = safeNum(next.stats.viralEventsWon, 0) + 1;
        next.mapRating = clampMapRating(safeNum(next.mapRating, 4.2) + 0.3);
        summary = 'คลิปออกมาดีเกินคาด! หอติดกระแสไวรัล 4 สัปดาห์ (ค่าเช่า +20%, เรตติ้งแผนที่ +0.3)';
      } else {
        applyPageRiskDelta(next, 10);
        next.heat = clamp(safeNum(next.heat, 0) + 5, 0, 100);
        summary = 'ทีมกล้องจับพิรุธลับในหอได้ โดนทำคลิปแฉสนั่นซอย (เพจแฉ +10%, เพ่งเล็ง +5%)';
      }
    } else if (choiceId === 'decline') {
      applyPageRiskDelta(next, 2);
      summary = 'ปฏิเสธการถ่ายทำอย่างสุภาพ แต่ช่องแอบแซะเล็กน้อย (เพจแฉ +2%)';
    } else {
      next.heat = clamp(safeNum(next.heat, 0) + 4, 0, 100);
      next.pageRisk = clamp(safeNum(next.pageRisk, 0) - 2, 0, 100);
      next.stats.shadyActionsCount = safeNum(next.stats.shadyActionsCount, 0) + 1;
      summary = 'จ่ายค่าปิดปาก 3,000 บาท คลิปไม่ลงแต่มีคนเริ่มจับตา (เพ่งเล็ง +4%, เพจแฉ -2%)';
    }
  } else if (ev.id === 'rooftop_festival') {
    if (choiceId === 'budget') {
      for (const p of activePersons) p.mood = clamp(safeNum(p.mood, 50) + 5, 0, 100);
      summary = 'จัดงานเลี้ยงดาดฟ้าแบบอบอุ่นประหยัดงบ (อารมณ์ +5 ทั้งตึก)';
    } else if (choiceId === 'grand') {
      for (const p of activePersons) p.mood = clamp(safeNum(p.mood, 50) + 12, 0, 100);
      next.pageRisk = clamp(safeNum(next.pageRisk, 0) - 5, 0, 100);
      next.mapRating = clampMapRating(safeNum(next.mapRating, 4.2) + 0.2);
      summary = 'จัดเต็มหมอลำดาดฟ้าสุดเหวี่ยง ลูกบ้านปลื้มทั้งตึก (อารมณ์ +12, เพจแฉ -5%, เรตติ้งแผนที่ +0.2)';
    } else {
      for (const p of activePersons) p.mood = clamp(safeNum(p.mood, 50) - 3, 0, 100);
      summary = 'งดจัดงานเทศกาลดาดฟ้า ลูกบ้านแอบเสียดาย (อารมณ์ -3)';
    }
  } else if (ev.id === 'rival_dorm') {
    if (choiceId === 'discount') {
      next.rentDiscountWeeks = Math.max(safeNum(next.rentDiscountWeeks, 0), 4);
      summary = 'ประกาศลดค่าเช่าสู้คู่แข่ง 15% นาน 4 สัปดาห์ รักษาฐานลูกบ้านไว้ได้';
    } else if (choiceId === 'promo') {
      for (const p of activePersons) p.mood = clamp(safeNum(p.mood, 50) + 4, 0, 100);
      summary = 'จัดโปรส่วนกลางฟรี 2,000 บาท คงค่าเช่าเดิมและเพิ่มความพอใจ (อารมณ์ +4)';
    } else {
      next.stats.shadyActionsCount = safeNum(next.stats.shadyActionsCount, 0) + 1;
      const hSpy = chatStableHash(`${next.seed}:${next.week}:rival_spy:${ev.startedWeek || 0}`);
      if ((hSpy % 2) === 0) {
        next.mapRating = clampMapRating(safeNum(next.mapRating, 4.2) + 0.3);
        summary = 'สายข่าวสืบจุดอ่อนหอคู่แข่งสำเร็จ ชื่อเสียงหอเราพุ่งขึ้น (เรตติ้งแผนที่ +0.3)';
      } else {
        applyPageRiskDelta(next, 4);
        summary = 'สายข่าวโดนจับได้ หอคู่แข่งเอาไปโพสต์แฉกลับ (เพจแฉ +4%)';
      }
    }
  } else if (ev.id === 'lottery_frenzy') {
    if (choiceId === 'ban_bets') {
      next.pageRisk = clamp(safeNum(next.pageRisk, 0) - 2, 0, 100);
      next.heat = clamp(safeNum(next.heat, 0) - 2, 0, 100);
      for (const p of activePersons) p.mood = clamp(safeNum(p.mood, 50) - 2, 0, 100);
      summary = 'ติดป้ายห้ามรับโพยเด็ดขาด หอปลอดภัยไร้ดราม่า แต่สายลุ้นแอบบ่นนิดหน่อย (เพจแฉ -2%, เพ่งเล็ง -2%, อารมณ์ -2)';
    } else if (choiceId === 'share_number') {
      const lucky = ev.luckyNumber || deriveDormLuckyNumber(next).luckyNumber;
      for (const p of activePersons) p.mood = clamp(safeNum(p.mood, 50) + 6, 0, 100);
      summary = `นิติร่วมวงใบ้เลข ${lucky} แชทกลุ่มคึกคักทั้งหอ (อารมณ์ +6) รอลุ้นบ่ายสามครึ่งสัปดาห์หน้า!`;
    } else if (choiceId === 'take_bookie_cut') {
      const bonus = Math.max(0, Math.round(safeNum(ev.bookieBonus, LOTTERY_BOOKIE_BONUS)));
      next.cash = Math.round(safeNum(next.cash, 0) + bonus);
      next.bribePool = Math.round(safeNum(next.bribePool, 0) + bonus);
      next.monthlyBribeIncome = Math.round(safeNum(next.monthlyBribeIncome, 0) + bonus);
      next.heat = clamp(safeNum(next.heat, 0) + 5, 0, 100);
      applyPageRiskDelta(next, 4);
      next.stats.shadyActionsCount = safeNum(next.stats.shadyActionsCount, 0) + 1;
      summary = `รับซองค่าน้ำชาเจ้ามือ +${bonus.toLocaleString()} บาท ปล่อยผ่านเงียบๆ (เพ่งเล็ง +5%, เพจแฉ +4%) รอลุ้นสัปดาห์หน้าว่าจะรอดไหม`;
    } else if (choiceId === 'compensate_tenants') {
      next.pageRisk = clamp(safeNum(next.pageRisk, 0) - 6, 0, 100);
      for (const p of activePersons) p.mood = clamp(safeNum(p.mood, 50) + 5, 0, 100);
      summary = 'ควักเงินปลอบใจลูกบ้าน 1,500 บาท เคลียร์กระแสก่อนหลุดเพจแฉได้ทัน (เพจแฉ -6%, อารมณ์ +5)';
    } else if (choiceId === 'abandon_bookie') {
      applyPageRiskDelta(next, 6);
      for (const p of activePersons) p.mood = clamp(safeNum(p.mood, 50) - 5, 0, 100);
      summary = 'ตัดหางปล่อยวัดไม่รับรู้ ลูกบ้านเดือดหนักพากันไปเม้นต์แฉ (เพจแฉ +6%, อารมณ์ -5)';
    }
  } else if (ev.id === 'share_circle') {
    if (choiceId === 'ban_circle') {
      next.pageRisk = clamp(safeNum(next.pageRisk, 0) - 2, 0, 100);
      next.heat = clamp(safeNum(next.heat, 0) - 2, 0, 100);
      for (const p of activePersons) p.mood = clamp(safeNum(p.mood, 50) - 2, 0, 100);
      summary = 'สั่งห้ามตั้งวงแชร์ในหอเด็ดขาด ตัดไฟแต่ต้นลมไม่มีวงล่ม (เพจแฉ -2%, เพ่งเล็ง -2%, อารมณ์ -2)';
      next.majorEvent = { ...next.majorEvent, stage: safeNum(next.majorEvent.maxStages, 3), outcome: 'banned' };
    } else if (choiceId === 'allow_circle') {
      for (const p of activePersons) p.mood = clamp(safeNum(p.mood, 50) + 3, 0, 100);
      summary = 'ปล่อยลูกบ้านตั้งวงแชร์กันเอง (อารมณ์ +3) ติดตามดูความเคลื่อนไหวในสัปดาห์หน้า';
    } else if (choiceId === 'join_hand') {
      const paidNow = Math.max(0, Math.round(safeNum(next.majorEvent.sharePaid, 0))) + cost;
      next.majorEvent = { ...next.majorEvent, sharePaid: paidNow };
      for (const p of activePersons) p.mood = clamp(safeNum(p.mood, 50) + 3, 0, 100);
      summary = `นิติลงร่วมวงแชร์ 1 มือ ส่งงวดแรกแล้ว ${cost.toLocaleString()} บาท (รอลุ้นงวด 2 และวันปิดวง)`;
    } else if (choiceId === 'freeze_circle') {
      const refund = Math.max(0, Math.round(safeNum(next.majorEvent.sharePaid, 0)));
      if (refund > 0) next.cash = Math.round(safeNum(next.cash, 0) + refund);
      next.pageRisk = clamp(safeNum(next.pageRisk, 0) - 3, 0, 100);
      for (const p of activePersons) p.mood = clamp(safeNum(p.mood, 50) + 4, 0, 100);
      summary = `บุกเคาะห้อง ${ev.hostRoomId} อายัดวงแชร์ได้ทันก่อนท้าวชิ่ง!${refund > 0 ? ` คืนเงินนิติ ${refund.toLocaleString()} บ.` : ''} (เพจแฉ -3%, อารมณ์ +4)`;
      next.majorEvent = { ...next.majorEvent, stage: safeNum(next.majorEvent.maxStages, 3), outcome: 'frozen_saved' };
    } else if (choiceId === 'let_run') {
      summary = 'นิติเลือกรอดูท่าทีต่อจนถึงวันปิดวงสัปดาห์หน้า';
    }
  } else if (ev.id === 'pha_pa_unity') {
    const replySender = ev.hostRoomId ? `ห้อง ${ev.hostRoomId}` : 'ลูกบ้านซอย 9';
    if (choiceId === 'allow_phapa') {
      next.pageRisk = clamp(safeNum(next.pageRisk, 0) - 2, 0, 100);
      next.heat = clamp(safeNum(next.heat, 0) - 1, 0, 100);
      for (const p of activePersons) p.mood = clamp(safeNum(p.mood, 50) + 2, 0, 100);
      summary = 'อนุญาตให้ตั้งพุ่มผ้าป่าตรงโถงชั้น 1 (เพจแฉ -2%, เพ่งเล็ง -1%, อารมณ์ +2) รอสรุปยอดบุญสัปดาห์หน้า';
      pushChat(next, { channel: 'group', kind: 'praise', senderName: replySender, roomId: ev.hostRoomId || null, text: 'รับทราบจ้า เดี๋ยวจัดวางพุ่มให้เรียบร้อยไม่บังทางเดินเลย', threadStatus: null, meta: { whiteEdition: true, eventId: 'pha_pa_unity', choiceId } });
    } else if (choiceId === 'join_phapa') {
      next.pageRisk = clamp(safeNum(next.pageRisk, 0) - 5, 0, 100);
      next.heat = clamp(safeNum(next.heat, 0) - 4, 0, 100);
      for (const p of activePersons) p.mood = clamp(safeNum(p.mood, 50) + 5, 0, 100);
      summary = `นิติร่วมสมทบทุนผ้าป่า ${cost.toLocaleString()} บาท พุ่มแน่นขึ้นทันตา (เพจแฉ -5%, เพ่งเล็ง -4%, อารมณ์ +5)`;
      pushChat(next, { channel: 'group', kind: 'praise', senderName: replySender, roomId: ev.hostRoomId || null, text: 'อนุโมทนาบุญกับนิติด้วย! พุ่มดูแน่นขึ้นทันตาเลย', threadStatus: null, meta: { whiteEdition: true, eventId: 'pha_pa_unity', choiceId } });
    } else if (choiceId === 'lead_phapa') {
      next.pageRisk = clamp(safeNum(next.pageRisk, 0) - 8, 0, 100);
      next.heat = clamp(safeNum(next.heat, 0) - 7, 0, 100);
      next.mapRating = clampMapRating(safeNum(next.mapRating, 4.2) + 0.15, next);
      for (const p of activePersons) p.mood = clamp(safeNum(p.mood, 50) + 8, 0, 100);
      summary = `นิติเป็นเจ้าภาพพุ่มใหญ่ + กลองยาว (${cost.toLocaleString()} บาท) ทั้งซอยฮือฮา (เพจแฉ -8%, เพ่งเล็ง -7%, อารมณ์ +8, เรตติ้ง +0.15)`;
      pushChat(next, { channel: 'group', kind: 'praise', senderName: replySender, roomId: ev.hostRoomId || null, text: 'โอ้โห นิติสายเปย์สายบุญ! เดี๋ยวเตรียมผ้าขาวม้าออกมารำหน้าพุ่มเลย', threadStatus: null, meta: { whiteEdition: true, eventId: 'pha_pa_unity', choiceId } });
    }
  } else if (ev.id === 'alley_market') {
    const replySender = ev.hostRoomId ? `ห้อง ${ev.hostRoomId}` : 'ลูกบ้านซอย 9';
    if (choiceId === 'decline_market') {
      for (const p of activePersons) p.mood = clamp(safeNum(p.mood, 50) - 2, 0, 100);
      summary = 'งดจัดตลาดนัดหน้าตึกรอบนี้ ถนนหน้าหอโล่งแต่ลูกบ้านแอบเสียดาย (อารมณ์ -2)';
      next.majorEvent = { ...next.majorEvent, stage: safeNum(next.majorEvent.maxStages, 2), outcome: 'declined' };
      pushChat(next, { channel: 'group', kind: 'note', senderName: replySender, roomId: ev.hostRoomId || null, text: 'เสียดายจัง ไว้รอบหน้าค่อยขอใหม่นะนิติ', threadStatus: null, meta: { whiteEdition: true, eventId: 'alley_market', choiceId } });
    } else if (choiceId === 'open_market') {
      for (const p of activePersons) p.mood = clamp(safeNum(p.mood, 50) + 3, 0, 100);
      summary = 'อนุมัติเปิดตลาดนัดหน้าตึก เก็บค่าแผงเบาๆ (อารมณ์ +3) รอสรุปยอดค่าแผงสัปดาห์หน้า';
      pushChat(next, { channel: 'group', kind: 'praise', senderName: replySender, roomId: ev.hostRoomId || null, text: 'เย้! ขอบคุณนิติ เดี๋ยวแถมลูกชิ้นปิ้งให้ไม้หนึ่งเลย', threadStatus: null, meta: { whiteEdition: true, eventId: 'alley_market', choiceId } });
    } else if (choiceId === 'boost_market') {
      next.pageRisk = clamp(safeNum(next.pageRisk, 0) - 2, 0, 100);
      for (const p of activePersons) p.mood = clamp(safeNum(p.mood, 50) + 5, 0, 100);
      summary = `นิติลงทุนติดไฟราว + โปรโมทซอย (${cost.toLocaleString()} บาท · อารมณ์ +5, เพจแฉ -2%) รอลุ้นยอดขายเกลี้ยงแผงสัปดาห์หน้า!`;
      pushChat(next, { channel: 'group', kind: 'praise', senderName: replySender, roomId: ev.hostRoomId || null, text: 'โห นิติมืออาชีพมาก! อย่างนี้ขายดีเทน้ำเทท่าแน่', threadStatus: null, meta: { whiteEdition: true, eventId: 'alley_market', choiceId } });
    }
  }

  next.majorEventCooldown = 8;
  // v0.3.0: Unlock Legend Book events & titles on major events
  const majorEventLegendMap = {
    flood_soi9: 'e_flood_soi9',
    youtuber_raid: 'e_youtuber_raid',
    rooftop_festival: 'e_rooftop_festival',
    rival_dorm: 'e_rival_dorm',
  };
  if (majorEventLegendMap[ev.id]) {
    unlockCollectionItem(next, 'events', majorEventLegendMap[ev.id]);
  }
  if (ev.id === 'flood_soi9' && choiceId === 'pump') {
    unlockCollectionItem(next, 'titles', 'title_flood_survivor');
  }
  if (ev.id === 'youtuber_raid' && choiceId === 'welcome' && safeNum(next.viralWeeks, 0) > 0) {
    unlockCollectionItem(next, 'titles', 'title_viral_hot');
    unlockCollectionItem(next, 'titles', 'title_live_queen');
  }
  syncDynamicTitles(next);
  if (safeNum(next.majorEvent.stage, 1) >= safeNum(next.majorEvent.maxStages, 2)) {
    next.majorEvent = null;
  } else {
    next.majorEvent = {
      ...next.majorEvent,
      pendingChoice: false,
      chosen: choiceId,
      summary,
    };
  }
  pushLog(next, `เหตุการณ์ใหญ่ (${ev.title}): ${summary}`, 'event');
  return { ok: true, state: next, eventId: ev.id, choiceId, summary };
}

// =========================================================================
// v0.3.0: Soi 9 Legend Book (54 Items), Relic Loadout, 7 Building Themes & 3 Prestige Props
// =========================================================================

const FORBIDDEN_DORM_NAME_PATTERNS = [
  /\bheat\b/gi,
  /\brisk\b/gi,
  /\bclean\b/gi,
  /\bdirty\b/gi,
  /\bswap\b/gi,
  /\bbuff\b/gi,
  /\bdebuff\b/gi,
  /\bcooldown\b/gi,
  /\bsynergy\b/gi,
  /what['’]?s\s+new/gi,
  /ซองเทา/g,
  /ครับ/g,
  /ค่ะ/g,
  /คะ/g,
  /โยม/g,
];

const DEFAULT_DORM_NAME_PRESETS = Object.freeze([
  'หอสุขใจซอย 9',
  'หอพักอุ่นใจการช่าง',
  'บ้านเช่าหน้าปากซอย',
  'อพาร์ตเมนต์ป้าแดง',
  'หอแมวกวักนำโชค',
  'ซอยเก้าพลาซ่า',
  'หอพักสี่แยกไฟแดง',
  'เรือนรับรองคลองแสนแสบ',
  'หอนี้มีแมวคุม',
  'แมนชั่นท้ายซอย',
  'บ้านพักคนนอนดึก',
  'หอพักข้างร้านหมูกระทะ',
  'อพาร์ตเมนต์สายมู',
  'หอพักวินมอไซค์',
  'ซอยเก้าแกรนด์วิลล่า',
  'หอพักก๊อกน้ำซึม',
  'บ้านเช่ารวยไม่รู้เรื่อง',
  'หอพักรวมพลคนซอยเก้า',
]);

let dormNameSegmenter = null;
function splitDormNameGraphemes(str) {
  const text = String(str || '');
  if (!text) return [];
  try {
    if (!dormNameSegmenter && typeof Intl !== 'undefined' && typeof Intl.Segmenter === 'function') {
      dormNameSegmenter = new Intl.Segmenter('th', { granularity: 'grapheme' });
    }
    if (dormNameSegmenter) {
      return Array.from(dormNameSegmenter.segment(text), (seg) => seg.segment);
    }
  } catch {}
  return Array.from(text);
}

export function countDormNameChars(rawName) {
  return splitDormNameGraphemes(String(rawName || '')).length;
}

export function sanitizeDormName(rawName, { fallback = DEFAULT_DORM_NAME } = {}) {
  let str = String(rawName ?? '');
  // Remove HTML tags and stray angle brackets safely (plain text only)
  str = str.replace(/<[^>]*>/g, ' ').replace(/[<>]/g, '');
  // Replace newlines and ASCII/Unicode control chars with space
  str = str.replace(/[\u0000-\u001F\u007F-\u009F]/g, ' ');
  // Strip all emoji codepoints, variation selectors, ZWJ, and keycap combiners
  str = str.replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0E}\u{FE0F}\u{200D}\u{20E3}]/gu, '');
  for (const pat of FORBIDDEN_DORM_NAME_PATTERNS) {
    str = str.replace(pat, '');
  }
  str = str.replace(/\s+/g, ' ').trim();
  const capped = splitDormNameGraphemes(str).slice(0, DORM_NAME_MAX_LEN).join('').trim();
  return capped || (fallback ?? '');
}

export function sanitizeCustomDormName(rawName) {
  return sanitizeDormName(rawName, { fallback: DEFAULT_DORM_NAME });
}

export function getDormDisplayName(state) {
  return sanitizeDormName(state?.customDormName, { fallback: DEFAULT_DORM_NAME });
}

export function getDormNamePresets() {
  const list = activeData.catalog?.DORM_NAME_PRESETS;
  return Array.isArray(list) && list.length > 0 ? list : [...DEFAULT_DORM_NAME_PRESETS];
}

export function getApplicantPrestigeChance(state) {
  const pp = state?.prestigeProps || {};
  const base = (pp.gateArch ? 0.35 : 0) + (pp.customSign ? 0.05 : 0);
  return clamp(base, 0, 1);
}

export function getLegendCatalog() {
  const cat = activeData.catalog?.LEGEND_CATALOG;
  if (cat && Array.isArray(cat.tenants) && Array.isArray(cat.events) && Array.isArray(cat.titles) && Array.isArray(cat.relics)) {
    return cat;
  }
  return { tenants: [], events: [], titles: [], relics: [] };
}

export function getBuildingThemesCatalog() {
  return Array.isArray(activeData.catalog?.BUILDING_THEMES) ? activeData.catalog.BUILDING_THEMES : [];
}

export function getPrestigePropsCatalog() {
  return Array.isArray(activeData.catalog?.PRESTIGE_PROPS) ? activeData.catalog.PRESTIGE_PROPS : [];
}

function ensureCollectionObj(state) {
  if (!state.collection || typeof state.collection !== 'object') {
    state.collection = { tenants: {}, events: {}, titles: {}, relics: {} };
  }
  for (const k of ['tenants', 'events', 'titles', 'relics']) {
    if (!state.collection[k] || typeof state.collection[k] !== 'object') {
      state.collection[k] = {};
    }
  }
  return state.collection;
}

export function unlockCollectionItem(state, category, itemId) {
  if (!state || !['tenants', 'events', 'titles', 'relics'].includes(category) || !itemId) return false;
  const catalog = getLegendCatalog();
  const list = catalog[category] || [];
  if (!list.some((it) => it && it.id === itemId)) return false;
  const col = ensureCollectionObj(state);
  if (col[category][itemId]) return false;
  col[category][itemId] = { unlockedWeek: Math.max(1, Math.floor(safeNum(state.week, 1))) };
  // Auto-unlock golden 'ตำนานซอย 9' when all other 53 items are unlocked
  if (itemId !== 'title_soi9_legend' && !col.titles.title_soi9_legend) {
    const totalNow = ['tenants', 'events', 'titles', 'relics']
      .reduce((acc, k) => acc + Object.keys(col[k] || {}).length, 0);
    const totalCat = ['tenants', 'events', 'titles', 'relics']
      .reduce((acc, k) => acc + (catalog[k]?.length || 0), 0);
    if (totalCat > 0 && totalNow >= totalCat - 1) {
      col.titles.title_soi9_legend = { unlockedWeek: Math.max(1, Math.floor(safeNum(state.week, 1))) };
    }
  }
  return true;
}

function unlockTenantLegendForPerson(state, person) {
  if (!state || !person) return;
  const jobMap = {
    office_clerk: 't_morning_clerk',
    delivery_rider: 't_soi9_rider',
    freelance_dev: 't_night_student',
    live_seller: 't_live_seller_3am',
    fortune_teller: 't_true_mystic',
    barista: 't_freelance_photo',
    street_chef: 't_midnight_hotpot',
    night_guard: 't_neighbor_dj',
  };
  if (person.jobId && jobMap[person.jobId]) {
    unlockCollectionItem(state, 'tenants', jobMap[person.jobId]);
  }
  if (!isGuestId(person.vipId) && (person.vipId || safeNum(person.vipRentBonus, 0) > 0)) {
    unlockCollectionItem(state, 'tenants', 't_disguised_tycoon');
  }
  const traits = Array.isArray(person.traits) ? person.traits : [];
  if (traits.includes('stubborn') || traits.includes('gossip')) {
    unlockCollectionItem(state, 'tenants', 't_faded_influencer');
  }
  if (traits.includes('noisy')) {
    unlockCollectionItem(state, 'tenants', 't_neighbor_dj');
  }
  if (traits.includes('mystic') || person.jobId === 'fortune_teller') {
    unlockCollectionItem(state, 'tenants', 't_amulet_guru');
  }
  if (person.hiddenRevealed && person.secretTrait) {
    if (person.secretTrait === 'mule_account') unlockCollectionItem(state, 'tenants', 't_mule_owner');
    if (person.secretTrait === 'secret_gamble' || person.secretTrait === 'powder_dealer') {
      unlockCollectionItem(state, 'tenants', 't_loan_shark');
    }
    unlockCollectionItem(state, 'tenants', 't_private_detective');
  }
}

function tryUnlockRandomRelic(state, seedNum = 0) {
  const catalog = getLegendCatalog();
  const relics = catalog.relics || [];
  if (relics.length === 0) return null;
  const col = ensureCollectionObj(state);
  const locked = relics.filter((r) => r && !col.relics[r.id]);
  if (locked.length === 0) return null;
  const idx = Math.abs(Math.floor(safeNum(seedNum, 0))) % locked.length;
  const picked = locked[idx];
  if (unlockCollectionItem(state, 'relics', picked.id)) {
    return picked;
  }
  return null;
}

function syncDynamicTitles(state) {
  if (!state) return;
  const hasShrine = Array.isArray(state.communal?.R) && state.communal.R.some((it) => it && it.id === 'shrine');
  if (hasShrine || state.buildingTheme === 'mu_gold') {
    unlockCollectionItem(state, 'titles', 'title_national_mystic');
  }
  if (safeNum(state.cash, 0) >= 1000000 || safeNum(state.stats?.totalRentCollected, 0) >= 200000) {
    unlockCollectionItem(state, 'titles', 'title_millionaire');
  }
  if (safeNum(state.mapRating, 4.2) >= 4.8) {
    unlockCollectionItem(state, 'titles', 'title_five_star');
  }
  if (safeNum(state.stats?.molesCaught, 0) >= 1) {
    unlockCollectionItem(state, 'titles', 'title_mole_hunter');
  }
  if (safeNum(state.stats?.births, 0) >= 4) {
    unlockCollectionItem(state, 'titles', 'title_4gen_dynasty');
  }
  if (safeNum(state.stats?.marriages, 0) >= 1) {
    unlockCollectionItem(state, 'tenants', 't_moving_couple');
  }
  if (safeNum(state.stats?.births, 0) >= 2) {
    unlockCollectionItem(state, 'events', 'e_family_3gen');
  }
  if (safeNum(state.stats?.chatInvestigateCount, 0) >= 3) {
    unlockCollectionItem(state, 'titles', 'title_master_mediator');
  }
  const hasB1 = Array.isArray(state.communal?.B1) && state.communal.B1.length > 0;
  const hasR = Array.isArray(state.communal?.R) && state.communal.R.length > 0;
  const f1 = getFloorObj(state, 1);
  const hasF1 = Boolean(f1 && Array.isArray(f1.amenities) && f1.amenities.some(Boolean));
  if (hasB1 && hasF1 && hasR) {
    unlockCollectionItem(state, 'titles', 'title_communal_king');
  }
  const hasElevator = (state.floors || []).some((fl) => fl && fl.hasElevator);
  if (hasElevator || state.buildingTheme === 'cyber_soi9') {
    unlockCollectionItem(state, 'titles', 'title_hitech_soi9');
  }
  if (safeNum(state.viralWeeks, 0) > 0) {
    unlockCollectionItem(state, 'titles', 'title_live_queen');
  }
}

export function getCollectionProgress(state) {
  const catalog = getLegendCatalog();
  const col = state?.collection || {};
  let totalCount = 0;
  let unlockedCount = 0;
  for (const catKey of ['tenants', 'events', 'titles', 'relics']) {
    const items = Array.isArray(catalog[catKey]) ? catalog[catKey] : [];
    totalCount += items.length;
    const bag = col[catKey] && typeof col[catKey] === 'object' ? col[catKey] : {};
    for (const it of items) {
      if (it && bag[it.id]) unlockedCount += 1;
    }
  }
  const safeTotal = Math.max(1, totalCount || 54);
  const pct = Math.min(100, Math.floor((unlockedCount / safeTotal) * 100));
  const maxRelicSlots = pct >= 50 ? 3 : 2;
  const bonuses = {
    staffHireDiscountPct: pct >= 25 ? 0.15 : 0,
    extraRelicSlot: pct >= 50,
    buildingRentBonusPct: pct >= 75 ? 0.05 : 0,
    legendGoldSign: pct >= 100,
  };
  return { unlockedCount, totalCount: totalCount || 54, pct, maxRelicSlots, bonuses };
}

export function getEquippedRelicBonuses(state) {
  const catalog = getLegendCatalog();
  const relics = catalog.relics || [];
  const equipped = Array.isArray(state?.equippedRelics) ? state.equippedRelics : [];
  const out = {
    rentPct: 0,
    upkeepPct: 0,
    investigateBoost: false,
    pageRiskReduce: 0,
    heatReduce: 0,
    weeklyCash: 0,
    weeklyMood: 0,
    applicantBonus: 0,
  };
  for (const rid of equipped) {
    const meta = relics.find((r) => r && r.id === rid);
    if (!meta || !meta.effect) continue;
    const eff = meta.effect;
    if (eff.rentPct) out.rentPct += safeNum(eff.rentPct, 0);
    if (eff.upkeepPct) out.upkeepPct += safeNum(eff.upkeepPct, 0);
    if (eff.investigateBoost) out.investigateBoost = true;
    if (eff.pageRiskReduce) out.pageRiskReduce += safeNum(eff.pageRiskReduce, 0);
    if (eff.heatReduce) out.heatReduce += safeNum(eff.heatReduce, 0);
    if (eff.weeklyCash) out.weeklyCash += safeNum(eff.weeklyCash, 0);
    if (eff.weeklyMood) out.weeklyMood += safeNum(eff.weeklyMood, 0);
    if (eff.applicantBonus) out.applicantBonus += safeNum(eff.applicantBonus, 0);
  }
  return out;
}

export function equipRelic(state, relicId) {
  const catalog = getLegendCatalog();
  const meta = (catalog.relics || []).find((r) => r && r.id === relicId);
  if (!meta) return { ok: false, error: 'UNKNOWN_RELIC', state };
  if (!state?.collection?.relics?.[relicId]) return { ok: false, error: 'RELIC_LOCKED', state };
  const equipped = Array.isArray(state.equippedRelics) ? state.equippedRelics : [];
  if (equipped.includes(relicId)) return { ok: false, error: 'ALREADY_EQUIPPED', state };
  const prog = getCollectionProgress(state);
  if (equipped.length >= prog.maxRelicSlots) return { ok: false, error: 'RELIC_SLOTS_FULL', state };
  const next = cloneState(state);
  next.equippedRelics = [...equipped, relicId];
  pushLog(next, `ตั้งโชว์ของตกค้าง "${meta.name}" ในตู้โชว์นิติ (${meta.effectText})`, 'info');
  return { ok: true, state: next, relic: meta };
}

export function unequipRelic(state, relicId) {
  const equipped = Array.isArray(state?.equippedRelics) ? state.equippedRelics : [];
  if (!equipped.includes(relicId)) return { ok: false, error: 'NOT_EQUIPPED', state };
  const next = cloneState(state);
  next.equippedRelics = equipped.filter((id) => id !== relicId);
  return { ok: true, state: next, relicId };
}

export function equipTitle(state, titleId) {
  if (titleId === null || titleId === '') {
    const next = cloneState(state);
    next.equippedTitleId = null;
    return { ok: true, state: next, title: null };
  }
  const catalog = getLegendCatalog();
  const meta = (catalog.titles || []).find((t) => t && t.id === titleId);
  if (!meta) return { ok: false, error: 'UNKNOWN_TITLE', state };
  const unlocked = Boolean(state?.collection?.titles?.[titleId])
    || (titleId === 'title_soi9_legend' && getCollectionProgress(state).bonuses.legendGoldSign);
  if (!unlocked) return { ok: false, error: 'TITLE_LOCKED', state };
  const next = cloneState(state);
  next.equippedTitleId = titleId;
  pushLog(next, `ติดป้ายฉายาหน้าตึก: "${meta.name}"`, 'info');
  return { ok: true, state: next, title: meta };
}

export function buyOrSelectTheme(state, themeId) {
  const themes = getBuildingThemesCatalog();
  const meta = themes.find((t) => t && t.id === themeId);
  if (!meta) return { ok: false, error: 'UNKNOWN_THEME', state };
  const next = cloneState(state);
  if (!Array.isArray(next.unlockedThemes)) next.unlockedThemes = ['classic'];
  const alreadyUnlocked = next.unlockedThemes.includes(themeId);
  if (!alreadyUnlocked) {
    const cost = Math.max(0, Math.round(safeNum(meta.cost, 0)));
    if (safeNum(next.cash, 0) < cost) return { ok: false, error: 'INSUFFICIENT_CASH', state };
    next.cash = Math.max(0, Math.round(safeNum(next.cash, 0) - cost));
    next.unlockedThemes = Array.from(new Set([...next.unlockedThemes, themeId]));
    if (!next.stats || typeof next.stats !== 'object') next.stats = {};
    next.stats.themesBought = safeNum(next.stats.themesBought, 0) + 1;
    pushLog(next, `รีโนเวตตึกเป็นธีม "${meta.name}" (-${cost.toLocaleString()} บาท)`, 'info');
  } else {
    pushLog(next, `สลับธีมตึกเป็น "${meta.name}"`, 'info');
  }
  next.buildingTheme = themeId;
  if (themeId === 'tycoon_mansion') {
    next.mapRating = clampMapRating(safeNum(next.mapRating, 4.2), next);
  }
  syncDynamicTitles(next);
  return { ok: true, state: next, theme: meta, purchased: !alreadyUnlocked };
}

export function buyPrestigeProp(state, propId) {
  const props = getPrestigePropsCatalog();
  const meta = props.find((p) => p && p.id === propId);
  if (!meta) return { ok: false, error: 'UNKNOWN_PROP', state };
  const next = cloneState(state);
  if (!next.prestigeProps || typeof next.prestigeProps !== 'object') {
    next.prestigeProps = { gateArch: false, luckyCat: false, customSign: false };
  }
  if (next.prestigeProps[propId]) return { ok: false, error: 'ALREADY_OWNED', state };
  const cost = Math.max(0, Math.round(safeNum(meta.cost, 0)));
  if (safeNum(next.cash, 0) < cost) return { ok: false, error: 'INSUFFICIENT_CASH', state };
  next.cash = Math.max(0, Math.round(safeNum(next.cash, 0) - cost));
  next.prestigeProps[propId] = true;
  if (!next.stats || typeof next.stats !== 'object') next.stats = {};
  next.stats.propsBought = safeNum(next.stats.propsBought, 0) + 1;
  pushLog(next, `ติดตั้งของแต่งหน้าตึก "${meta.name}" (-${cost.toLocaleString()} บาท)`, 'info');
  return { ok: true, state: next, prop: meta };
}

export function setCustomDormName(state, name) {
  const cleanName = sanitizeDormName(name, { fallback: DEFAULT_DORM_NAME });
  const next = cloneState(state);
  next.customDormName = cleanName;
  pushLog(next, `อัปเดตชื่อหอพักเป็น "${cleanName}"`, 'info');
  return { ok: true, state: next, name: cleanName };
}

/**
 * Landlord Milestones (Manual Claim + Retroactive Progress Scan). IDs live in saves: add only, never remove.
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
  { id: 'guest_1', title: 'รับแขกรับเชิญเข้าหอ 1 คน', rewardText: '+1,500 บาท', cash: 1500, target: 1 },
  { id: 'tenants_12', title: 'มีผู้เช่าครบ 12 ห้อง', rewardText: '+3,000 บาท', cash: 3000, target: 12 },
  { id: 'storm_ready', title: 'เตรียมหอเต็มที่ก่อนพายุเข้า 1 ครั้ง', rewardText: '+2,000 บาท', cash: 2000, target: 1 },
  { id: 'floor_8', title: 'ต่อตึกถึงชั้น F8', rewardText: '+4,000 บาท', cash: 4000, target: 8 },
  { id: 'soi_4', title: 'ผ่านเรื่องใหญ่ในซอยครบ 4 แบบ', rewardText: '+5,000 บาท', cash: 5000, target: 4 },
  { id: 'couples_5', title: 'มีคู่รักแต่งงานในหอครบ 5 คู่', rewardText: '+2,500 บาท', cash: 2500, target: 5 },
  { id: 'year10_rating', title: 'ถึงปีที่ 10 โดยเรตติ้งแผนที่ 4.5 ขึ้นไป', rewardText: '+4,000 บาท', cash: 4000, target: 1 },
  { id: 'year20_calm', title: 'ถึงปีที่ 20 โดยเพ่งเล็ง < 50% และเพจแฉ < 50%', rewardText: '+6,000 บาท', cash: 6000, target: 1 },
  { id: 'child_rent_5', title: 'รับลูกหลานในหอเข้าห้องแยกครบ 5 คน', rewardText: '+4,000 บาท', cash: 4000, target: 5 },
  { id: 'room_lv2_8', title: 'อัปเกรดห้องเป็น Lv.2+ ครบ 8 ห้อง', rewardText: '+5,000 บาท', cash: 5000, target: 8 },
  { id: 'guests_all', title: 'รับแขกรับเชิญครบทุกคน', rewardText: '+6,000 บาท', cash: 6000, target: 6 },
  { id: 'soi9_shop', title: 'เปิดร้านแรกในซอย 9', rewardText: '+3,000 บาท', cash: 3000, target: 1 },
  { id: 'soi9_projects', title: 'ทำงานใหญ่ของซอย 9 ครบ 4 อย่าง', rewardText: '+15,000 บาท', cash: 15000, target: 4 },
  { id: 'secret_1', title: 'จับได้ว่าใครเป็นต้นเรื่อง 1 ครั้ง', rewardText: '+1,500 บาท', cash: 1500, target: 1 },
  { id: 'secret_lost_6', title: 'เก็บของหล่นหลังศึกครบ 6 แบบ', rewardText: '+2,000 บาท', cash: 2000, target: 6 },
  { id: 'secret_ends_12', title: 'เจอตอนจบของเรื่องลับครบ 12 แบบ', rewardText: '+5,000 บาท', cash: 5000, target: 12 },
  { id: 'endless_full', title: 'หลังจบปีที่ 60: มี 15 ห้องขึ้นไปและไม่มีห้องว่าง', rewardText: '+8,000 บาท', cash: 8000, target: 1 },
  { id: 'endless_year70', title: 'หลังจบปีที่ 60: บริหารต่อถึงปีที่ 70', rewardText: '+10,000 บาท', cash: 10000, target: 70 },
  { id: 'endless_year100', title: 'หลังจบปีที่ 60: บริหารต่อถึงปีที่ 100', rewardText: '+20,000 บาท', cash: 20000, target: 100 },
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

  const year = Math.floor((Math.max(1, safeNum(state?.week, 1)) - 1) / WEEKS_PER_YEAR) + 1;
  const guestsMet = Object.keys(state?.guestsMet || {}).length;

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
    guest_1: guestsMet,
    guests_all: guestsMet,
    tenants_12: occupiedCount,
    storm_ready: safeNum(state?.stats?.stormReady, 0),
    floor_8: floorsCount,
    soi_4: Object.keys(state?.soiArcWeeks || {}).length,
    couples_5: marriages,
    year10_rating: year >= 10 && safeNum(state?.mapRating, 0) >= 4.5 ? 1 : 0,
    year20_calm: year >= 20 && safeNum(state?.heat, 0) < 50 && safeNum(state?.pageRisk, 0) < 50 ? 1 : 0,
    child_rent_5: localChildren,
    room_lv2_8: lv2Rooms,
    soi9_shop: getSoi9Shops(state).length,
    soi9_projects: (state?.soi9?.projects || []).length,
    secret_1: getSecrets(state).solved,
    secret_lost_6: Object.keys(getSecrets(state).lost).length,
    secret_ends_12: Object.keys(getSecrets(state).endings).length,
    endless_full: state?.endlessMode && rooms.length >= 15 && occupiedCount === rooms.length ? 1 : 0,
    endless_year70: state?.endlessMode ? year : 0,
    endless_year100: state?.endlessMode ? year : 0,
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

/**
 * Special Tenant Quests in Juristic Chat (4-week deadline)
 */
function checkQuestCondition(state, q) {
  if (!q || q.status !== 'accepted') return false;
  if (q.questType === 'quest_ac') {
    const rm = state.rooms?.[q.roomId];
    return Boolean(rm && rm.furniture?.cooling === 'cool_ac');
  }
  if (q.questType === 'quest_keycard') {
    const fl = getFloorObj(state, q.floor || 2);
    return Boolean(fl && fl.hasKeycard);
  }
  if (q.questType === 'quest_noodle') {
    const f1 = getFloorObj(state, 1);
    return Boolean(f1 && Array.isArray(f1.amenities) && f1.amenities.includes('vending_noodle'));
  }
  return false;
}

export function checkAndCompleteQuests(state) {
  if (!Array.isArray(state.activeQuests)) state.activeQuests = [];
  const hrRng = createHrRng(state.hrRngState);
  let completedAny = false;
  for (const q of state.activeQuests) {
    if (q.status !== 'accepted') continue;
    if (checkQuestCondition(state, q)) {
      q.status = 'completed';
      completedAny = true;
      state.stats.questsCompleted = safeNum(state.stats.questsCompleted, 0) + 1;
      const chat = (state.chats || []).find((c) => c.id === q.chatId);
      if (chat) chat.actionState = 'completed';

      if (q.questType === 'quest_ac') {
        const rm = state.rooms?.[q.roomId];
        if (rm) rm.questRentBonus = safeNum(rm.questRentBonus, 0) + 200;
        state.cash = Math.round(state.cash + 1200);
        for (const m of getRoomActiveMembers(state, rm)) m.mood = clamp(m.mood + 12, 0, 100);
        pushLog(state, `ทำคำขอติดแอร์ของ ${q.senderName} สำเร็จ! (+1,200 บาท · ค่าเช่าห้อง +200/ด.)`, 'event');
      } else if (q.questType === 'quest_keycard') {
        state.cash = Math.round(state.cash + 1000);
        const refApp = generateApplicant(state, hrRng, {
          referredBy: { personId: q.personId || '', name: q.senderName },
          cleanGuarantee: true,
        });
        state.applicants = [refApp, ...(state.applicants || [])].slice(0, 6);
        pushLog(state, `ทำคำขอติดคีย์การ์ดชั้น ${q.floor} สำเร็จ! (+1,000 บาท · ${q.senderName} ชวนเพื่อนมาสมัคร)`, 'event');
      } else if (q.questType === 'quest_noodle') {
        state.cash = Math.round(state.cash + 900);
        state.pageRisk = clamp(state.pageRisk - 5, 0, 100);
        for (const p of Object.values(state.persons || {})) {
          if (p.status === 'active') p.mood = clamp(p.mood + 8, 0, 100);
        }
        pushLog(state, `ทำคำขอตั้งตู้กดบะหมี่ 24 ชม. สำเร็จ! (+900 บาท · อารมณ์ทั้งตึก +8 · เพจแฉ -5%)`, 'event');
      }
    }
  }
  state.hrRngState = hrRng.getState();
  state.activeQuests = state.activeQuests.filter((q) => q.status === 'accepted');
  return completedAny;
}

export function acceptTenantQuest(state, chatId) {
  const next = cloneState(state);
  const chat = (next.chats || []).find((c) => c.id === chatId && c.kind === 'quest');
  if (!chat || chat.actionState !== 'pending') return { ok: false, error: 'QUEST_NOT_PENDING', state };
  const meta = chat.meta || {};
  const deadlineWeek = Math.max(next.week + 4, Math.floor(safeNum(meta.deadlineWeek, next.week + 4)));
  const remainWeeks = Math.max(1, deadlineWeek - next.week);
  chat.actionState = 'accepted';
  chat.read = true;
  chat.meta = { ...meta, deadlineWeek };
  if (!Array.isArray(next.activeQuests)) next.activeQuests = [];
  next.activeQuests.push({
    id: nextId(next, 'qst'),
    chatId: chat.id,
    questType: meta.questType || 'quest_noodle',
    roomId: meta.roomId || null,
    floor: safeNum(meta.floor, 2),
    personId: meta.personId || null,
    senderName: chat.senderName || 'ลูกบ้าน',
    deadlineWeek,
    status: 'accepted',
  });
  appendLineReplyPair(chat, next, 'quest_accept', meta.personId || null, {
    weeks: remainWeeks,
    deadline: deadlineWeek,
    amount: safeNum(meta.rewardCash, 1000),
  });
  pushLog(next, `รับคำขอพิเศษจาก ${chat.senderName || 'ลูกบ้าน'} (กำหนดเสร็จสัปดาห์ที่ ${deadlineWeek})`, 'event');
  checkAndCompleteQuests(next);
  return { ok: true, state: next, deadlineWeek, remainWeeks };
}

export function declineTenantQuest(state, chatId) {
  const next = cloneState(state);
  const chat = (next.chats || []).find((c) => c.id === chatId && c.kind === 'quest');
  if (!chat || chat.actionState !== 'pending') return { ok: false, error: 'QUEST_NOT_PENDING', state };
  chat.actionState = 'declined';
  chat.threadStatus = 'resolved';
  chat.read = true;
  appendLineReplyPair(chat, next, 'quest_decline', chat.meta?.personId || null, {});
  pushLog(next, `ปฏิเสธคำขอพิเศษจาก ${chat.senderName || 'ลูกบ้าน'}`, 'info');
  return { ok: true, state: next };
}

/**
 * Big Building-Wide Events (1x per 48 weeks per event)
 */
export function hostBigEvent(state, eventId) {
  const def = BIG_EVENTS.find((e) => e.id === eventId);
  if (!def) return { ok: false, error: 'UNKNOWN_BIG_EVENT', state };
  const next = cloneState(state);
  if (!next.bigEventLastWeek || typeof next.bigEventLastWeek !== 'object') {
    next.bigEventLastWeek = { merit: 0, mookata: 0, repaint: 0 };
  }
  const lastW = safeNum(next.bigEventLastWeek[eventId], 0);
  if (lastW > 0 && (next.week - lastW) < 48) {
    return { ok: false, error: 'EVENT_ONCE_PER_YEAR', remainWeeks: 48 - (next.week - lastW), state };
  }
  const pay = spendCash(next, def.cost);
  if (!pay.ok) return { ok: false, error: pay.error, state };

  next.bigEventLastWeek[eventId] = next.week;
  next.stats.bigEventsHosted = safeNum(next.stats.bigEventsHosted, 0) + 1;

  if (eventId === 'merit') {
    let cleansed = 0;
    for (const r of Object.values(next.rooms || {})) {
      if (r.legacy === 'haunted') {
        r.legacy = null;
        cleansed += 1;
      }
    }
    for (const p of Object.values(next.persons || {})) {
      if (p.status === 'active') p.mood = clamp(p.mood + 10, 0, 100);
    }
    next.pageRisk = clamp(next.pageRisk - 8, 0, 100);
    next.heat = clamp(next.heat - 5, 0, 100);
    pushLog(next, `จัดงาน "${def.name}" แล้ว! ล้างประวัติเสีย ${cleansed} ห้อง · อารมณ์ทั้งตึก +10`, 'event');
  } else if (eventId === 'mookata') {
    for (const p of Object.values(next.persons || {})) {
      if (p.status === 'active') p.mood = clamp(p.mood + 14, 0, 100);
    }
    next.pageRisk = clamp(next.pageRisk - 5, 0, 100);
    pushLog(next, `จัดงาน "${def.name}" สุดคึกคัก! อารมณ์ทั้งตึก +14 และเร่งความหวานในตึก`, 'event');
  } else if (eventId === 'repaint') {
    for (const r of Object.values(next.rooms || {})) {
      r.wearScore = 0;
    }
    for (const p of Object.values(next.persons || {})) {
      if (p.status === 'active') p.mood = clamp(p.mood + 8, 0, 100);
    }
    next.pageRisk = clamp(next.pageRisk - 12, 0, 100);
    ensureApplicantsForVacancy(next);
    pushLog(next, `จัดงาน "${def.name}" ตึกใหม่เอี่ยม! ล้างความโทรมทุกห้องและลดเพจแฉ -12%`, 'event');
  }

  return { ok: true, state: next, event: def };
}

const DEFAULT_GIFT_CODES = Object.freeze([
  {
    id: 'SOI9BOOM',
    code: 'SOI9BOOM',
    cash: 3500,
    heatReduce: 10,
    pageRiskReduce: 10,
    badgeId: 'soi9_launch_crash',
    badgeName: 'รุ่นบุกเบิกซอย 9 เว็บล่ม',
    badgeDesc: 'ที่ระลึกช่วงคนแห่เข้าซอย 9 จนระบบจองห้องแทบแตก',
    toast: 'ขอบคุณที่แห่เข้าซอย 9 จนระบบจองห้องแทบแตก รับขวัญถุง 3,500 บาท และตราที่ระลึกเรียบร้อยแล้ว',
  },
  {
    id: 'BOTHKLON1K',
    code: 'BOTHKLON1K',
    cash: 1000,
    heatReduce: 10,
    pageRiskReduce: 10,
    badgeId: 'bothklon_1k_pioneer',
    badgeName: 'ทีมบุกเบิก Bothklon 1K',
    badgeDesc: 'ที่ระลึกฉลองเพจ Bothklon ครบ 1,000 ผู้ติดตาม',
    toast: 'ขอบคุณที่อยู่ด้วยกันจนครบ 1,000 ผู้ติดตาม รับขวัญถุง 1,000 บาท และตราที่ระลึกเรียบร้อยแล้ว',
  },
  {
    id: 'SAVE1M7K',
    code: 'SAVE1M7K',
    cash: 1000000,
    asCapital: true,
    toast: 'เงินก้อนตั้งต้นใหม่ 1,000,000 บาท เข้าหอเรียบร้อยแล้ว ขอบคุณที่กลับมาซอย 9',
  },
  {
    id: 'SAVE5M4R',
    code: 'SAVE5M4R',
    cash: 5000000,
    asCapital: true,
    toast: 'เงินก้อนตั้งต้นใหม่ 5,000,000 บาท เข้าหอเรียบร้อยแล้ว ขอบคุณที่กลับมาซอย 9',
  },
  {
    id: 'SAVE16M9T',
    code: 'SAVE16M9T',
    cash: 16000000,
    asCapital: true,
    toast: 'เงินก้อนตั้งต้นใหม่ 16,000,000 บาท เข้าหอเรียบร้อยแล้ว ขอบคุณที่กลับมาซอย 9',
  },
]);

export function normalizeGiftCode(rawCode) {
  return String(rawCode ?? '').replace(/[\u0000-\u001F\u007F\s]+/g, '').trim().toUpperCase();
}

export function getGiftCodesCatalog() {
  const list = activeData?.catalog?.GIFT_CODES;
  return Array.isArray(list) && list.length > 0 ? list : DEFAULT_GIFT_CODES;
}

export function getCommemorativeBadges(state) {
  const rawIds = Array.isArray(state?.commemorativeBadges) ? state.commemorativeBadges : [];
  if (rawIds.length === 0) return [];
  const catalog = getGiftCodesCatalog();
  const seen = new Set();
  const out = [];
  for (const raw of rawIds) {
    const id = typeof raw === 'string' ? raw.trim() : String(raw?.id || '').trim();
    if (!id || seen.has(id)) continue;
    seen.add(id);
    const meta = catalog.find((c) => c && c.badgeId === id);
    out.push({
      id,
      name: meta?.badgeName || (typeof raw === 'object' && raw?.name ? String(raw.name) : id),
      desc: meta?.badgeDesc || (typeof raw === 'object' && raw?.desc ? String(raw.desc) : ''),
    });
  }
  return out;
}

export function redeemGiftCode(state, rawCode) {
  const normalized = normalizeGiftCode(rawCode);
  const invalidMsg = 'ไม่พบโค้ดนี้ กรุณาตรวจสอบอีกครั้ง';
  if (!normalized || normalized.length > 32) {
    return { ok: false, error: 'INVALID_CODE', message: invalidMsg, state };
  }
  const catalog = getGiftCodesCatalog();
  const entry = catalog.find((c) => c && normalizeGiftCode(c.code) === normalized);
  if (!entry) {
    return { ok: false, error: 'INVALID_CODE', message: invalidMsg, state };
  }
  const existing = Array.isArray(state?.redeemedCodes)
    ? state.redeemedCodes.map((c) => normalizeGiftCode(c)).filter(Boolean)
    : [];
  if (existing.includes(normalized)) {
    return { ok: false, error: 'ALREADY_REDEEMED', message: 'เซฟนี้รับโค้ดนี้ไปแล้ว', state };
  }

  const next = cloneState(state);
  next.redeemedCodes = Array.from(new Set([...existing, normalized]));
  const grant = Math.max(0, Math.round(safeNum(entry.cash, 0)));
  if (grant > 0) {
    next.cash = Math.round(safeNum(next.cash, 0) + grant);
    // asCapital: make-up money for a lost dorm, so the monthly report does not count it as ground-floor income
    if (!entry.asCapital) next.monthlyF1Income = Math.round(safeNum(next.monthlyF1Income, 0) + grant);
  }
  const heatCut = Math.max(0, safeNum(entry.heatReduce, 0));
  if (heatCut > 0) {
    next.heat = clamp(safeNum(next.heat, 0) - heatCut, 0, 100);
  }
  const riskCut = Math.max(0, safeNum(entry.pageRiskReduce, 0));
  if (riskCut > 0) {
    next.pageRisk = clamp(safeNum(next.pageRisk, 0) - riskCut, 0, 100);
  }
  const badgeId = typeof entry.badgeId === 'string' && entry.badgeId.trim() ? entry.badgeId.trim() : null;
  if (badgeId) {
    const prevBadges = Array.isArray(next.commemorativeBadges)
      ? next.commemorativeBadges.filter((b) => typeof b === 'string' && b.trim())
      : [];
    next.commemorativeBadges = Array.from(new Set([...prevBadges, badgeId]));
  }
  const badgeLabel = entry.badgeName ? ` · ตรา "${entry.badgeName}"` : '';
  pushLog(next, `รับโค้ดของขวัญ ${normalized} (+${grant.toLocaleString()} บาท${badgeLabel})`, 'info');
  return {
    ok: true,
    state: next,
    code: normalized,
    cashAdded: grant,
    badge: badgeId ? { id: badgeId, name: entry.badgeName || badgeId, desc: entry.badgeDesc || '' } : null,
    message: entry.toast || `รับโค้ดของขวัญ ${normalized} เรียบร้อยแล้ว`,
  };
}

export function petAlleyMascot(state, mascotId) {
  if (!state || typeof state !== 'object') {
    return { ok: false, error: 'INVALID_STATE', state };
  }
  const mascot = ALLEY_MASCOTS.find((m) => m.id === mascotId) || ALLEY_MASCOTS[0];
  const curWeek = Math.max(1, Math.floor(safeNum(state.week, 1)));
  const prevWeek = Math.floor(safeNum(state.alleyPetWeek, 0));
  const usedThisWeek = prevWeek === curWeek ? Math.max(0, Math.floor(safeNum(state.alleyPetCount, 0))) : 0;

  if (usedThisWeek >= ALLEY_PET_QUOTA_PER_WEEK) {
    return {
      ok: false,
      error: 'QUOTA_REACHED',
      state,
      mascotName: mascot.name,
      remainingQuota: 0,
      message: `${mascot.name}อิ่มพุงกางแล้ว สัปดาห์นี้ลูบครบ ${ALLEY_PET_QUOTA_PER_WEEK} ครั้งแล้วนะ`,
    };
  }

  const next = cloneState(state);
  next.alleyPetWeek = curWeek;
  next.alleyPetCount = usedThisWeek + 1;

  const moodGain = next.dormRules?.allowPets ? 2 : 1;
  let boosted = 0;
  for (const p of Object.values(next.persons || {})) {
    if (p && p.status === 'active') {
      p.mood = clamp(safeNum(p.mood, 60) + moodGain, 0, 100);
      boosted += 1;
    }
  }

  const quips = Array.isArray(mascot.quips) && mascot.quips.length > 0 ? mascot.quips : [`ลูบ${mascot.name}แล้วอารมณ์ดีขึ้น!`];
  const idx = (curWeek * 7 + next.alleyPetCount + (mascot.id === 'mascot_dog' ? 3 : 0)) % quips.length;
  const quip = quips[idx];
  const remaining = Math.max(0, ALLEY_PET_QUOTA_PER_WEEK - next.alleyPetCount);
  const moodTag = boosted > 0 ? ` (อารมณ์ +${moodGain} · เหลือโควตา ${remaining}/${ALLEY_PET_QUOTA_PER_WEEK})` : ` (เหลือโควตา ${remaining}/${ALLEY_PET_QUOTA_PER_WEEK})`;

  return {
    ok: true,
    state: next,
    mascotId: mascot.id,
    mascotName: mascot.name,
    moodGain,
    remainingQuota: remaining,
    message: `${quip}${moodTag}`,
  };
}

export const BUILDING_EVENT_IDS = Object.freeze([
  'lottery_day',
  'dorm_reviewer',
  'soi_outage',
  'server_boom',
  'alley_mascot_gift',
  'cat_blocks_f1',
  'soi9_pet_contest',
  'night_market_soi9',
  'tv_legend_dorm',
  'series_shoot_floor',
  'landlord_assoc_contest',
  'summer_brownout_crisis',
  'ac_tech_shortage',
  'alumni_homecoming',
]);

export function buildBuildingEventPayload(bEvType, state = null) {
  if (bEvType === 'alley_mascot_gift') {
    return {
      type: 'building_event',
      eventId: 'alley_mascot_gift',
      title: 'เจ้าถิ่นซอย 9 คาบของฝากมาวางหน้าหอ',
      text: 'เช้านี้เจ้าส้มกับเจ้าตูบประจำซอยคาบถุงขนมจากร้านปากซอยพร้อมพวงกุญแจนำโชคมาวางเรียงหน้าประตูหอ ลูกบ้านเดินผ่านถ่ายรูปกันใหญ่',
      choices: [
        { label: 'ซื้ออาหารเม็ดและน้ำสะอาดเลี้ยงเจ้าถิ่น (-350 บาท · อารมณ์ +6 · เพจแฉ -4%)', cash: -350, mood: 6, pageRisk: -4 },
        { label: 'ลูบหัวขอบใจและติดป้ายมุมเจ้าถิ่นประจำหอ (ฟรี · อารมณ์ +3 · เพจแฉ -2%)', cash: 0, mood: 3, pageRisk: -2 },
      ],
    };
  }
  if (bEvType === 'cat_blocks_f1') {
    return {
      type: 'building_event',
      eventId: 'cat_blocks_f1',
      title: 'แมวส้มนั่งขวางประตูร้าน F1 เรียกลูกค้า',
      text: 'เจ้าส้มอ้วนหน้าหอนอนแผ่พุงตรงหน้าประตูร้านชั้น 1 จนคนเดินผ่านซอยหยุดแวะถ่ายรูปและเดินเข้าร้านกันคึกคักผิดปกติ!',
      choices: [
        { label: 'วางเบาะนุ่ม + ป้าย "หอนี้มีแมวคุม" (-400 บาท · รับทิปร้าน +1,100 · ได้ผู้สมัครเพิ่ม)', cash: 700, mood: 6, pageRisk: -4, bonusApplicant: true },
        { label: 'ปล่อยเจ้าส้มนอนรับแขกชิล ๆ (+450 บาท · อารมณ์ +4)', cash: 450, mood: 4, pageRisk: -1 },
      ],
    };
  }
  if (bEvType === 'soi9_pet_contest') {
    return {
      type: 'building_event',
      eventId: 'soi9_pet_contest',
      title: 'ศึกประกวดสัตว์เลี้ยงขวัญใจซอย 9',
      text: 'ชุมชนท้ายซอยจัดงานประกวดความน่ารักสัตว์เลี้ยงประจำปี ลูกบ้านที่มีน้องประจำห้องและแฟนคลับเจ้าถิ่นชวนส่งตัวแทนหอไปร่วมสนุก!',
      choices: [
        { label: 'ส่งทีมหอเข้าประกวดพร้อมซุ้มขนมสัตว์เลี้ยง (-600 บาท · อารมณ์ +9 · เพจแฉ -6%)', cash: -600, mood: 9, pageRisk: -6, bonusApplicant: true },
        { label: 'จัดมุมถ่ายรูปน้อง ๆ หน้าหอแทน (+500 บาท · อารมณ์ +4)', cash: 500, mood: 4, pageRisk: -2 },
      ],
    };
  }
  if (bEvType === 'night_market_soi9') {
    return {
      type: 'building_event',
      eventId: 'night_market_soi9',
      title: 'ตลาดกลางคืนบุกปากซอย 9',
      text: 'ปากซอยเปิดตลาดนัดกลางคืนสุดคึกคัก ของกินเพียบแต่คนเดินพลุกพล่านหน้าหอ ลูกบ้านถามว่านิติจะรับมือยังไงดี',
      choices: [
        { label: 'เปิดมุมฝากของ & ไฟส่องสว่างหน้าซุ้ม (-900 บาท · อารมณ์ +7 · ได้ผู้สมัครเพิ่ม)', cash: -900, mood: 7, pageRisk: -4, bonusApplicant: true },
        { label: 'เพิ่มรอบตรวจประตูหน้าหอเข้มงวด (-300 บาท · เพจแฉ -5%)', cash: -300, mood: 2, pageRisk: -5 },
      ],
    };
  }
  if (bEvType === 'tv_legend_dorm') {
    return {
      type: 'building_event',
      eventId: 'tv_legend_dorm',
      title: 'รายการทีวีขอถ่ายหอในตำนานซอย 9',
      text: 'ทีมรายการสารคดีชีวิตคนเมืองติดต่อขอมาสัมภาษณ์เจ้าหอและลูกบ้านที่อยู่กันมาหลายปี หากออกอากาศดีชื่อหอจะดังข้ามอำเภอ!',
      choices: [
        { label: 'เลี้ยงรับรองทีมงานและจัดมุมถ่ายสวย ๆ (-1,500 บาท · เพจแฉ -10% · อารมณ์ +6 · ได้ผู้สมัครเพิ่ม)', cash: -1500, mood: 6, pageRisk: -10, bonusApplicant: true },
        { label: 'อนุญาตให้ถ่ายเฉพาะภายนอกตึก (+1,200 บาท · อารมณ์ +2 · เพจแฉ -3%)', cash: 1200, mood: 2, pageRisk: -3 },
      ],
    };
  }
  if (bEvType === 'series_shoot_floor') {
    return {
      type: 'building_event',
      eventId: 'series_shoot_floor',
      title: 'กองถ่ายซีรีส์ขอเหมาโถงถ่ายทำ 1 วัน',
      text: 'ผู้กำกับซีรีส์วัยรุ่นถูกใจสไตล์ตึกซอย 9 ขอเช่ามุมโถงและหน้าตึกถ่ายฉากสำคัญหนึ่งวันเต็มพร้อมจ่ายค่าสถานที่งาม ๆ',
      choices: [
        { label: 'รับค่าเช่าสถานที่เต็มจำนวน (+3,800 บาท · อารมณ์ -2 · เพจแฉ -3%)', cash: 3800, mood: -2, pageRisk: -3 },
        { label: 'ขอให้กองถ่ายเลี้ยงข้าวลูกบ้านทั้งตึกแทน (+1,600 บาท · อารมณ์ +7 · เพจแฉ -5%)', cash: 1600, mood: 7, pageRisk: -5 },
      ],
    };
  }
  if (bEvType === 'landlord_assoc_contest') {
    return {
      type: 'building_event',
      eventId: 'landlord_assoc_contest',
      title: 'สมาคมเจ้าหอชวนประกวดหอพักดีเด่น',
      text: 'สมาคมผู้ประกอบการหอพักประจำเขตส่งจดหมายเชิญหอซอย 9 เข้ารอบชิงรางวัลหอพักน่าอยู่ประจำทศวรรษ!',
      choices: [
        { label: 'ปรับภูมิทัศน์และทาสีรั้วรับกรรมการ (-2,200 บาท · อารมณ์ +8 · เพจแฉ -8% · ได้ผู้สมัครเพิ่ม)', cash: -2200, mood: 8, pageRisk: -8, bonusApplicant: true },
        { label: 'ส่งแฟ้มผลงานตามจริงแบบประหยัด (-450 บาท · อารมณ์ +3 · เพจแฉ -3%)', cash: -450, mood: 3, pageRisk: -3 },
      ],
    };
  }
  if (bEvType === 'summer_brownout_crisis') {
    const hasSolar = Array.isArray(state?.communal?.R) && state.communal.R.some((it) => it && it.id === 'solar_array');
    return {
      type: 'building_event',
      eventId: 'summer_brownout_crisis',
      title: 'วิกฤตไฟตกช่วงหน้าร้อนซอย 9',
      text: hasSolar
        ? 'อากาศร้อนจัดจนไฟทั้งซอยตกวูบวาบ แต่แผงโซลาร์เซลล์บนดาดฟ้าของหอช่วยพยุงระบบไฟสำรองไว้ได้ทันเวลา!'
        : 'อากาศร้อนจัดจนแอร์เปิดพร้อมกันทั้งซอย ไฟตกวูบวาบจนลูกบ้านเริ่มทักมาถามในแชทกันรัว ๆ',
      choices: hasSolar
        ? [
            { label: 'สลับจ่ายไฟจากแผงโซลาร์เซลล์ดาดฟ้าทันที (ฟรี · อารมณ์ +8 · เพจแฉ -6%)', cash: 0, mood: 8, pageRisk: -6 },
            { label: 'เปิดโถง F1 แจกน้ำแข็งใสคลายร้อนเพิ่ม (-500 บาท · อารมณ์ +11 · เพจแฉ -8%)', cash: -500, mood: 11, pageRisk: -8 },
          ]
        : [
            { label: 'เช่าเครื่องปั่นไฟสำรองแก้ขัด (-1,800 บาท · อารมณ์ +6 · เพจแฉ -5%)', cash: -1800, mood: 6, pageRisk: -5 },
            { label: 'ประกาศสลับเวลาใช้ไฟรอซ่อมสาย (ฟรี · อารมณ์ -5 · เพจแฉ +3%)', cash: 0, mood: -5, pageRisk: 3 },
          ],
    };
  }
  if (bEvType === 'ac_tech_shortage') {
    const hasWorkshop = Array.isArray(state?.communal?.B1) && state.communal.B1.some((it) => it && it.id === 'tech_workshop');
    const techCost = hasWorkshop ? 800 : 1600;
    return {
      type: 'building_event',
      eventId: 'ac_tech_shortage',
      title: 'ช่างแอร์ขาดตลาดกลางฤดูร้อน',
      text: hasWorkshop
        ? 'คิวล้างแอร์ทั้งซอยยาวเหยียด แต่หอเรามีคลังช่าง B1 พร้อมอะไหล่ครบ ทำให้เรียกช่างมาดูแลได้ในราคาครึ่งเดียว!'
        : 'คิวช่างล้างแอร์ยาวไปสองสัปดาห์ แอร์หลายห้องเริ่มไม่เย็นจนลูกบ้านเริ่มเหงื่อตก',
      choices: [
        { label: `เหมาช่างล้างแอร์ด่วนรอบนอกเวลา (-${techCost.toLocaleString()} บาท · อารมณ์ +7 · เพจแฉ -4%)`, cash: -techCost, mood: 7, pageRisk: -4 },
        { label: 'แจกน้ำสมุนไพรเย็นปลอบใจระหว่างรอคิว (-350 บาท · อารมณ์ +1)', cash: -350, mood: 1, pageRisk: 0 },
      ],
    };
  }
  if (bEvType === 'alumni_homecoming') {
    return {
      type: 'building_event',
      eventId: 'alumni_homecoming',
      title: 'ศิษย์เก่ารวมตัวคืนสู่เหย้าซอย 9',
      text: 'อดีตลูกบ้านหลายรุ่นนัดรวมตัวกลับมาเยี่ยมหอเก่าพร้อมหิ้วของฝากมาเต็มมือ ชวนจัดมินิปาร์ตี้หน้าลานหอ!',
      choices: [
        { label: 'จัดโต๊ะเลี้ยงต้อนรับศิษย์เก่าทั้งตึก (-1,400 บาท · อารมณ์ +10 · เพจแฉ -7% · ได้ผู้สมัครเพิ่ม)', cash: -1400, mood: 10, pageRisk: -7, bonusApplicant: true },
        { label: 'เปิดโถงให้ถ่ายรูปและรับเงินสมทบกองกลาง (+900 บาท · อารมณ์ +5 · เพจแฉ -3%)', cash: 900, mood: 5, pageRisk: -3 },
      ],
    };
  }
  if (bEvType === 'lottery_day') {
    return {
      type: 'building_event',
      eventId: 'lottery_day',
      title: 'วันหวยออกซอย 9!',
      text: 'บ่ายสี่โมงเสียงเฮลั่นตึก! ลูกบ้านชั้นบนถูกเลขท้ายสองตัวเหมาขนมมาเลี้ยง แต่บางห้องช็อตหนักขอให้ช่วยปลอบใจ',
      choices: [
        { label: 'จัดน้ำหวานฉลองร่วมกับลูกบ้าน (-300 · อารมณ์ +8 · เพจแฉ -3%)', cash: -300, mood: 8, pageRisk: -3 },
        { label: 'รับขนมและทิปช่วยค่าส่วนกลาง (+600 · อารมณ์ +3)', cash: 600, mood: 3, pageRisk: 0 },
      ],
    };
  }
  if (bEvType === 'dorm_reviewer') {
    const goodReputation = safeNum(state?.pageRisk, 0) < 35;
    return {
      type: 'building_event',
      eventId: 'dorm_reviewer',
      title: 'สายรีวิวหอพักแวะมาถ่ายคอนเทนต์!',
      text: goodReputation
        ? 'อินฟลูสายรีวิวหอพักมาเดินชมตึกและชมว่าสะอาดน่าอยู่ ถ้าต้อนรับดีอาจได้รีวิว 5 ดาวติดเทรนด์ซอย!'
        : 'สายรีวิวหอพักมาซูมถ่ายมุมโทรมหน้าตึก เตรียมลงคลิปวิจารณ์ถ้าไม่รีบชี้แจง',
      choices: [
        { label: 'พาเดินชมและเลี้ยงกาแฟ (-450 · เพจแฉ -8% · ได้ผู้สมัครเพิ่ม)', cash: -450, mood: 4, pageRisk: -8, bonusApplicant: true },
        { label: 'ปล่อยรีวิวตามจริง (ไม่เสียเงิน)', cash: 0, mood: goodReputation ? 2 : -4, pageRisk: goodReputation ? -3 : 6 },
      ],
    };
  }
  if (bEvType === 'server_boom') {
    return {
      type: 'building_event',
      eventId: 'server_boom',
      title: 'ซอย 9 คนแน่นจนตู้ไฟล่ม',
      text: 'เพจรีวิวหอเพิ่งลงโพสต์แนะนำซอย 9 ไปหยก ๆ คนแห่ทักแชทจองห้องจนระบบจองแทบแตก แถมตู้ไฟชั้นล่างโหลดหนักจนตัดพรึ่บ ช่างกำลังรีบวิ่งเข้ามาขยายระบบให้',
      choices: [
        {
          label: 'เรียกช่างขยายตู้ไฟด่วน (-2,400 · อารมณ์ +8 · เพจแฉ -5%)',
          title: 'เรียกช่างขยายตู้ไฟด่วน',
          subLabel: '(-2,400 · อารมณ์ +8 · เพจแฉ -5%)',
          cash: -2400,
          mood: 8,
          pageRisk: -5,
        },
        {
          label: 'ติดป้ายขอโทษ + แจกลูกชิ้นทอด (-650 · อารมณ์ +4 · ได้ผู้สมัครเพิ่ม)',
          title: 'ติดป้ายขอโทษ + แจกลูกชิ้นทอด',
          subLabel: '(-650 · อารมณ์ +4 · ได้ผู้สมัครเพิ่ม)',
          cash: -650,
          mood: 4,
          pageRisk: -1,
          bonusApplicant: true,
        },
      ],
    };
  }
  return {
    type: 'building_event',
    eventId: 'soi_outage',
    title: 'ไฟดับ/น้ำไม่ไหลทั้งซอย!',
    text: 'หม้อแปลงปากซอยช็อตพร้อมท่อประปาซ่อมด่วน ลูกบ้านเริ่มทักถามในแชทกันรัว ๆ',
    choices: [
      { label: 'เหมารถน้ำ/ไฟสำรองแก้ด่วน (-1,200 · อารมณ์ +6 · เพจแฉ -4%)', cash: -1200, mood: 6, pageRisk: -4 },
      { label: 'รอการไฟฟ้าซ่อมตามคิว (อารมณ์ -8 · เพจแฉ +5%)', cash: 0, mood: -8, pageRisk: 5 },
    ],
  };
}

/**
 * Resolve Building-Wide Events (lottery_day, dorm_reviewer, soi_outage, server_boom)
 */
export function resolveBuildingEvent(state, choiceIndex) {
  const next = cloneState(state);
  const ev = next.pendingEvent;
  if (!ev || ev.type !== 'building_event') return { ok: false, error: 'NO_BUILDING_EVENT', state };
  const choice = ev.choices?.[choiceIndex];
  if (!choice) return { ok: false, error: 'INVALID_CHOICE', state };

  if (safeNum(choice.cash, 0) < 0) {
    const cost = Math.abs(Math.round(choice.cash));
    const pay = spendCash(next, cost);
    if (!pay.ok) next.cash = Math.max(0, next.cash - Math.min(next.cash, cost));
  } else if (safeNum(choice.cash, 0) > 0) {
    next.cash = Math.round(next.cash + choice.cash);
  }
  const hasAnyElevator = (next.floors || []).some((f) => f.hasElevator);
  const outageMitigation = (ev.eventId === 'soi_outage' && hasAnyElevator) ? 0.6 : 1;

  if (safeNum(choice.mood, 0) !== 0) {
    const adjMood = choice.mood < 0 ? Math.round(choice.mood * outageMitigation) : choice.mood;
    for (const p of Object.values(next.persons || {})) {
      if (p.status === 'active') p.mood = clamp(p.mood + adjMood, 0, 100);
    }
  }
  if (safeNum(choice.pageRisk, 0) !== 0) {
    const adjRisk = choice.pageRisk > 0 ? Math.round(choice.pageRisk * outageMitigation) : choice.pageRisk;
    applyPageRiskDelta(next, adjRisk);
  }
  if (choice.bonusApplicant) {
    const hrRng = createHrRng(next.hrRngState);
    next.applicants = [generateApplicant(next, hrRng, { cleanGuarantee: true }), ...(next.applicants || [])].slice(0, 6);
    next.hrRngState = hrRng.getState();
  }
  pushLog(next, `เหตุการณ์ทั้งตึก "${ev.title}" → ${choice.label}`, 'event');
  next.pendingEvent = null;
  return { ok: true, state: next };
}

export function resolveAnnualAward(state) {
  const next = cloneState(state);
  if (!next.pendingEvent || next.pendingEvent.type !== 'annual_award') {
    return { ok: false, error: 'NO_ANNUAL_AWARD', state };
  }
  unlockCollectionItem(next, 'events', 'e_annual_award');
  next.pendingEvent = null;
  return { ok: true, state: next };
}

export function formatDeductionSummary(deductions) {
  const list = Array.isArray(deductions)
    ? deductions.filter((d) => d && Number(d.amount) > 0)
    : [];
  if (list.length === 0) return null;
  const total = Math.round(list.reduce((s, d) => s + Number(d.amount), 0));
  if (list.length === 1) {
    const d = list[0];
    return {
      total,
      count: 1,
      toastText: `${d.reason}: -${total.toLocaleString()} บาท`,
      floatText: `-${total.toLocaleString()} บ.`,
    };
  }
  const primary = list[list.length - 1];
  return {
    total,
    count: list.length,
    toastText: `${primary.reason} และอีก ${list.length - 1} รายการ: รวม -${total.toLocaleString()} บาท`,
    floatText: `-${total.toLocaleString()} บ.`,
  };
}

export function computeMonthlyUpkeep(state) {
  const cfg = activeData.catalog.BUILDING;
  const baseW = Math.max(5, Math.floor(safeNum(cfg.baseSlotsPerFloor, 5)));
  const extraCols = Math.max(0, getBuildingWidth(state) - baseW);
  const perExtraSlot = safeNum(cfg.upkeepPerFloorPerExtraSlot, 220);
  const basePerFloor = safeNum(cfg.upkeepPerFloor, 820);
  const progStep = safeNum(cfg.progressiveFloorStep, 2150);
  let floorBaseUpkeep = 0;
  let floorProgressiveUpkeep = 0;
  for (const f of (state.floors || [])) {
    floorBaseUpkeep += basePerFloor + extraCols * perExtraSlot;
    floorProgressiveUpkeep += Math.max(0, f.floor - 2) * progStep;
  }
  const floorUpkeep = floorBaseUpkeep + floorProgressiveUpkeep;
  let basementUpkeep = 0;
  for (let depth = 2; depth <= getBasementDepth(state); depth += 1) basementUpkeep += getBasementFloorUpkeep(state, depth);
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
  const roomBaseUpkeep = roomCount * safeNum(cfg.upkeepPerRoom, 700);
  const furnUpkeep = furnCount * safeNum(cfg.upkeepPerFurniture, 110);
  const roomUpkeep = roomBaseUpkeep + furnUpkeep + hiddenRoommateUpkeep;
  const baseRepairCost = safeNum(cfg.monthlyRepairBase, 350)
    + roomCount * safeNum(cfg.monthlyRepairPerRoom, 140)
    + extraCols * 180;
  let workshopRepairDiscount = 0;
  for (const it of (state.communal?.B1 || [])) {
    if (!it || it.id !== 'tech_workshop') continue;
    const st = getCommunalLevelStats(getCommunalItemMeta('B1', it.id), it.level);
    workshopRepairDiscount += safeNum(st?.repairDiscountPct, 0);
  }
  const repairCost = Math.max(0, Math.round(baseRepairCost * (1 - clamp(workshopRepairDiscount, 0, 0.45))));

  let solarUpkeepDiscount = 0;
  let hasSolarNullifySummer = false;
  for (const it of (state.communal?.R || [])) {
    if (!it || it.id !== 'solar_array') continue;
    const st = getCommunalLevelStats(getCommunalItemMeta('R', it.id), it.level);
    solarUpkeepDiscount += safeNum(st?.upkeepDiscountPct, 0);
    if (st?.summerUpkeepNullify) hasSolarNullifySummer = true;
  }

  const season = getSeasonInfo(state.week, state.mutator);
  const seasonSurcharge = (season.id === 'summer' && !hasSolarNullifySummer)
    ? Math.round((floorUpkeep + roomUpkeep) * 0.12)
    : 0;
  const themeUpkeepMult = state.buildingTheme === 'minimal'
    ? 1.15
    : (state.buildingTheme === 'cyber_soi9' ? 0.80 : 1.0);
  const relicUpkeepPct = clamp(safeNum(getEquippedRelicBonuses(state).upkeepPct, 0) - clamp(solarUpkeepDiscount, 0, 0.35), -0.55, 0.5);
  const adjFloorUpkeep = Math.max(0, Math.round(floorUpkeep * themeUpkeepMult));
  const rawTotal = adjFloorUpkeep + basementUpkeep + roomUpkeep + repairCost + seasonSurcharge;
  const mutatorSurcharge = state.mutator === 'permanent_flood' ? Math.round(rawTotal * 0.2) : 0;
  const soi9Upkeep = getSoi9MonthlyUpkeep(state, activeData.soi9);
  const total = Math.max(0, Math.round((rawTotal + mutatorSurcharge) * (1 + relicUpkeepPct))) + soi9Upkeep;
  return {
    soi9Upkeep,
    floorBaseUpkeep: Math.round(floorBaseUpkeep * themeUpkeepMult),
    floorProgressiveUpkeep: Math.round(floorProgressiveUpkeep * themeUpkeepMult),
    floorUpkeep: adjFloorUpkeep,
    basementUpkeep,
    roomBaseUpkeep,
    furnUpkeep,
    hiddenRoommateUpkeep,
    roomUpkeep,
    repairCost,
    seasonSurcharge,
    mutatorSurcharge,
    total,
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
  const trendMult = state.marketTrend?.id === 'crackdown_week' ? 2 : 1;
  const chem = evaluateBuildingChemistry(state); // once for the whole dorm, not once per room

  for (const room of Object.values(state.rooms || {})) {
    if (!room.householdId) continue;
    const hh = state.households?.[room.householdId];
    if (!hh) continue;
    rentTotal += getRoomRent(state, room.id, chem);
    if (hh.shadyDealActive) {
      activeBribeRooms += 1;
      for (const pid of hh.memberIds) {
        const p = state.persons?.[pid];
        if (p && p.status === 'active' && hasActiveSecretTrait(p) && isShadySecret(p.secretTrait)) {
          const sm = getSecretTraitMeta(p.secretTrait);
          const offer = safeNum(sm?.weeklyBribeOffer, 1400);
          bribeProjected += Math.round(offer * 0.6 * 4);
          heatPerWeekProjected += safeNum(sm?.heatPerWeek, 3) * 0.6 * trendMult;
        }
      }
    }
  }
  if (activeBribeRooms >= 2) {
    heatPerWeekProjected += (activeBribeRooms - 1) * 1.1 * trendMult;
  }

  const season = getSeasonInfo(state.week, state.mutator);
  const f1 = getFloorObj(state, 1);
  let f1Weekly = Math.max(0, safeNum(getEquippedRelicBonuses(state).weeklyCash, 0));
  if (f1 && Array.isArray(f1.amenities)) {
    f1.amenities.forEach((aId, i) => {
      if (!aId) return;
      const lv = safeNum(f1.amenityLevels?.[i], 1);
      const tier = getF1AmenityTier(aId, lv);
      if (tier) {
        let inc = safeNum(tier.weeklyIncome, 0);
        if (aId === 'coin_laundry' && season.isRainy) inc = Math.round(inc * 1.3);
        f1Weekly += inc;
      }
    });
  }
  for (const z of ['B1', 'R']) {
    for (const it of (state.communal?.[z] || [])) {
      f1Weekly += getCommunalWeeklyIncome(z, it, season, Boolean(state.dormRules?.quietHours));
    }
  }
  const f1Monthly = f1Weekly * 4;
  let staffWeekly = 0;
  if (state.staff && typeof state.staff === 'object') {
    for (const stMeta of getStaffCatalog()) {
      if (state.staff[stMeta.id]) staffWeekly += Math.max(0, Math.round(safeNum(stMeta.weeklySalary, 0)));
    }
  }
  const staffMonthly = staffWeekly * 4;
  const upkeep = computeMonthlyUpkeep(state);
  const soi9Monthly = getSoi9Effects(state, activeData.soi9, getSeasonInfo(state.week, state.mutator)).income * 4;
  const netNormal = Math.round(rentTotal + f1Monthly + soi9Monthly - upkeep.total);
  const netWithBribe = Math.round(netNormal + bribeProjected);
  const willShortfall = safeNum(state.cash, 0) + netNormal < 0;

  return {
    rentTotal: Math.round(rentTotal),
    f1Monthly: Math.round(f1Monthly),
    soi9Monthly,
    bribeProjected: Math.round(bribeProjected),
    staffMonthly,
    upkeep,
    netNormal,
    netWithBribe,
    willShortfall,
    activeBribeRooms,
    heatPerWeekProjected: Number(heatPerWeekProjected.toFixed(1)),
  };
}

/* ---------- Soi 9 neighbourhood (rules live in soi9.js) ---------- */

export function getSoi9Data() {
  return activeData.soi9;
}

function withSoi9(state) {
  const next = cloneState(state);
  if (!next.soi9) next.soi9 = createSoi9State();
  return next;
}

/** Buys the land of one plot and opens the shop that belongs there. */
export function buySoi9Plot(state, plotIndex) {
  const i = Number(plotIndex);
  const meta = getShopMeta(activeData.soi9, SOI9_SHOP_IDS[i]);
  if (!Number.isInteger(i) || !meta) return { ok: false, error: 'INVALID_PLOT', state };
  if (getSoi9Plots(state)[i]) return { ok: false, error: 'ALREADY_OWNED', state };
  if (meta.comingSoon) return { ok: false, error: 'NOT_OPEN', state };
  const cost = getPlotPrice(state, activeData.soi9, i);
  const next = withSoi9(state);
  const pay = spendCash(next, cost);
  if (!pay.ok) return { ok: false, error: pay.error, state };
  next.soi9.plots[i] = createShopPlot(activeData.soi9, meta.id);
  refreshSoi9Wish(next, i);
  pushLog(next, `ซื้อที่ดินเปิด${meta.name}ในซอย 9 (-${cost.toLocaleString()} บาท)`, 'build');
  return { ok: true, state: next, cost, shop: meta };
}

/** Puts an item into a shop slot (null = back to storage). A new item is paid once, moving is free. */
export function placeSoi9Item(state, plotIndex, slot, itemId = null) {
  const i = Number(plotIndex);
  const plot = getSoi9Plots(state)[i];
  if (!plot) return { ok: false, error: 'NOT_OWNED', state };
  const layout = arrangeLayout(activeData.soi9, plot, Number(slot), itemId);
  if (!layout) return { ok: false, error: 'INVALID_SLOT', state };
  const item = itemId === null ? null : getShopItem(activeData.soi9, plot.shopId, itemId);
  const next = withSoi9(state);
  const target = next.soi9.plots[i];
  let cost = 0;
  if (item && !target.owned.includes(item.id)) {
    cost = item.cost;
    const pay = spendCash(next, cost);
    if (!pay.ok) return { ok: false, error: pay.error, state };
    target.owned.push(item.id);
    pushLog(next, `ซื้อ${item.name}ไว้ใน${getShopMeta(activeData.soi9, plot.shopId).name} (-${cost.toLocaleString()} บาท)`, 'build');
  }
  target.layout = layout;
  return { ok: true, state: next, cost, item, ...(item ? settleSoi9Play(next, target) : {}) };
}

function cheerDorm(next, amount) {
  for (const p of Object.values(next.persons || {})) {
    if (p?.status === 'active') p.mood = clamp(safeNum(p.mood, 50) + amount, 0, 100);
  }
}

/** After a move: notes new pairs in the book and serves the person whose stall just came out. */
function settleSoi9Play(next, plot) {
  const data = activeData.soi9;
  const meta = getPlayMeta(data, plot.shopId);
  if (!meta) return {};
  plot.play = getPlay(plot);
  const themesBefore = getThemeList(data, plot).filter((t) => t.isOpen).map((t) => t.id);
  const found = getActivePairs(data, plot).filter((x) => !plot.play.finds.includes(x.id));
  for (const pair of found) {
    plot.play.finds.push(pair.id);
    pushLog(next, `เจอคู่เด็ดในตลาด: ${pair.name}`, 'event');
  }
  if (found.length > 0) cheerDorm(next, meta.findMood);
  const wish = getShopWish(next, data, plot);
  const served = wish && getPlacedItems(data, plot).includes(wish.item.id) ? wish : null;
  if (served) {
    served.person.mood = clamp(safeNum(served.person.mood, 50) + meta.wishMood, 0, 100);
    plot.play.served += getServedStep(next, data, plot);
    plot.play.wish = null;
    pushLog(next, `${served.person.name}ได้${served.item.name}สมใจ`, 'event');
  }
  const themes = getThemeList(data, plot).filter((t) => t.isOpen && !themesBefore.includes(t.id));
  return { found, served, themes };
}

/** A wish waits until it is served or too old. The next one comes with a new week. */
function refreshSoi9Wish(next, plotIndex) {
  const plot = next.soi9.plots[plotIndex];
  if (!getPlayMeta(activeData.soi9, plot?.shopId) || !isWishOver(next, activeData.soi9, plot)) return;
  plot.play = getPlay(plot);
  plot.play.wish = pickShopWish(next, activeData.soi9, plot, chatStableHash(`${next.seed}:${next.week}:wish:${plot.shopId}`));
}

export function getSoi9DartsFriend(state) {
  return getDartsFriend(state, chatStableHash(`${state.seed}:${state.week}:darts`));
}

/** Ends the balloon game of this week. The prize is a good mood and a doll, never cash. */
export function finishSoi9Darts(state, plotIndex, hits) {
  const i = Number(plotIndex);
  const status = getDartsStatus(state, activeData.soi9, getSoi9Plots(state)[i]);
  if (!status.ok) return { ok: false, error: status.reason, state };
  const next = withSoi9(state);
  const plot = next.soi9.plots[i];
  const { dolls } = getPlayMeta(activeData.soi9, plot.shopId);
  const darts = getDartsRules(next, activeData.soi9, plot);
  const score = clamp(Math.floor(safeNum(hits, 0)), 0, darts.throws);
  plot.play = getPlay(plot);
  const themesBefore = getThemeList(activeData.soi9, plot).filter((t) => t.isOpen).map((t) => t.id);
  plot.play.playWeek = next.week;
  const friend = getSoi9DartsFriend(next);
  if (friend) friend.mood = clamp(safeNum(friend.mood, 50) + darts.mood, 0, 100);
  if (score === darts.throws) cheerDorm(next, darts.perfectMood);
  const doll = score >= darts.dollAt ? dolls.find((d) => !plot.play.dolls.includes(d.id)) || null : null;
  if (doll) {
    plot.play.dolls.push(doll.id);
    pushLog(next, `ปาโป่งได้ตุ๊กตา${doll.name}`, 'event');
  }
  const themes = getThemeList(activeData.soi9, plot).filter((t) => t.isOpen && !themesBefore.includes(t.id));
  return { ok: true, state: next, score, friend, doll, themes };
}

/** Runs one change of the play record and tells which looks it opened. */
function changeSoi9Play(state, plotIndex, change) {
  const next = withSoi9(state);
  const plot = next.soi9.plots[Number(plotIndex)];
  plot.play = { ...getPlay(plot) };
  const openThemes = () => getThemeList(activeData.soi9, plot).filter((t) => t.isOpen);
  const before = openThemes().map((t) => t.id);
  const extra = change(next, plot, plot.play);
  return { ok: true, state: next, ...extra, themes: openThemes().filter((t) => !before.includes(t.id)) };
}

/** Ends a grill round. Every round can set a new best, a good one is shared with the dorm once a week. */
export function finishSoi9Grill(state, plotIndex, points) {
  const status = getGrillStatus(state, activeData.soi9, getSoi9Plots(state)[Number(plotIndex)]);
  if (!status.ok) return { ok: false, error: status.reason, state };
  return changeSoi9Play(state, plotIndex, (next, plot, play) => {
    const { grill } = getPlayMeta(activeData.soi9, plot.shopId);
    const score = clamp(Math.floor(safeNum(points, 0)), 0, maxCookScore(grill));
    const isBest = score > play.grillBest;
    const isShared = status.canShare && score >= grill.shareAt;
    if (isBest) play.grillBest = score;
    if (isShared) {
      play.grillWeek = next.week;
      cheerDorm(next, grill.mood);
      pushLog(next, 'ย่างหมูปิ้งแจกทั้งหอ', 'event');
    }
    return { score, isBest, isShared };
  });
}

export function getSoi9FortuneOptions(state, plotIndex) {
  return getFortuneOptions(state, activeData.soi9, getSoi9Plots(state)[Number(plotIndex)], chatStableHash);
}

/** Turns one of the three cards. Its help lasts for this week. */
export function drawSoi9Card(state, plotIndex, spot) {
  const status = getFortuneStatus(state, activeData.soi9, getSoi9Plots(state)[Number(plotIndex)]);
  if (!status.ok) return { ok: false, error: status.reason, state };
  const options = getSoi9FortuneOptions(state, plotIndex);
  const card = options[Number(spot)];
  if (!card) return { ok: false, error: 'INVALID_CARD', state };
  return changeSoi9Play(state, plotIndex, (next, plot, play) => {
    const isNew = !play.cards.includes(card.id);
    if (isNew) play.cards = [...play.cards, card.id];
    play.card = { week: next.week, id: card.id };
    if (card.effect.mood) cheerDorm(next, card.effect.mood);
    pushLog(next, `หมอดูเปิดไพ่${card.name}: ${card.use}`, 'event');
    return { card, options, isNew };
  });
}

/** Listens to the next story in the market. A story about a habit is noted on the resident. */
export function hearSoi9News(state, plotIndex) {
  const data = activeData.soi9;
  const current = getSoi9Plots(state)[Number(plotIndex)];
  if (getNewsStatus(state, data, current).left <= 0) return { ok: false, error: 'NO_NEWS', state };
  return changeSoi9Play(state, plotIndex, (next, plot, play) => {
    const teller = getNewsTeller(data, plot);
    const { person = null, ...story } = pickNews(next, data, plot, chatStableHash(`${next.seed}:${next.week}:news:${play.news}`), {
      isHiding: (p) => hasActiveSecretTrait(p) && !p.hiddenRevealed && !isPetRuleExempt(next, p.secretTrait) && Boolean(getSecretTraitMeta(p.secretTrait)),
      secretMeta: getSecretTraitMeta,
      traitMeta: (id) => (activeData.traits?.traits || []).find((t) => t.id === id) || null,
      floorOf: (p) => next.rooms[next.households[p.householdId]?.roomId]?.floor || null,
    });
    if (story.traitId) person.revealedTraits = [...(person.revealedTraits || []), story.traitId];
    play.newsCount = getNewsStatus(next, data, plot).heard + 1;
    play.newsWeek = next.week;
    play.news += 1;
    pushLog(next, `ข่าวในตลาด: ${story.text}`, 'event');
    return { news: { ...story, teller, personId: person?.id || null } };
  });
}

export function setSoi9Theme(state, plotIndex, themeId) {
  const i = Number(plotIndex);
  const theme = getThemeList(activeData.soi9, getSoi9Plots(state)[i]).find((t) => t.id === themeId);
  if (!theme?.isOpen) return { ok: false, error: 'THEME_LOCKED', state };
  const next = withSoi9(state);
  next.soi9.plots[i].play = { ...getPlay(next.soi9.plots[i]), theme: theme.id };
  return { ok: true, state: next, theme };
}

export function upgradeSoi9Shop(state, plotIndex) {
  const plot = getSoi9Plots(state)[Number(plotIndex)];
  if (!plot?.shopId) return { ok: false, error: 'NO_SHOP', state };
  if (plot.level >= SOI9_MAX_LEVEL) return { ok: false, error: 'MAX_LEVEL', state };
  const level = plot.level + 1;
  const meta = getShopMeta(activeData.soi9, plot.shopId);
  const cost = getShopLevelCost(activeData.soi9, plot.shopId, level);
  const next = withSoi9(state);
  const pay = spendCash(next, cost);
  if (!pay.ok) return { ok: false, error: pay.error, state };
  next.soi9.plots[Number(plotIndex)].level = level;
  pushLog(next, `ขยาย${meta.name}เป็นขั้น ${level} (-${cost.toLocaleString()} บาท)`, 'build');
  return { ok: true, state: next, cost, shop: meta, level };
}

export function buySoi9Project(state, projectId) {
  const meta = (activeData.soi9.projects || []).find((p) => p.id === projectId);
  if (!meta) return { ok: false, error: 'UNKNOWN_PROJECT', state };
  if (hasSoi9Project(state, projectId)) return { ok: false, error: 'ALREADY_OWNED', state };
  const next = withSoi9(state);
  const pay = spendCash(next, meta.cost);
  if (!pay.ok) return { ok: false, error: pay.error, state };
  next.soi9.projects.push(projectId);
  pushLog(next, `ทำ${meta.name}เสร็จแล้ว (-${meta.cost.toLocaleString()} บาท)`, 'build');
  return { ok: true, state: next, project: meta };
}

export function holdSoi9Festival(state, festivalId) {
  const meta = (activeData.soi9.festivals || []).find((x) => x.id === festivalId);
  if (!meta) return { ok: false, error: 'UNKNOWN_FESTIVAL', state };
  if (!getFestivalStatus(state, WEEKS_PER_YEAR).ready) return { ok: false, error: 'FESTIVAL_NOT_READY', state };
  const next = withSoi9(state);
  const pay = spendCash(next, meta.cost);
  if (!pay.ok) return { ok: false, error: pay.error, state };
  cheerDorm(next, safeNum(meta.mood, 0));
  applyPageRiskDelta(next, safeNum(meta.pageRisk, 0));
  if (meta.bonusApplicant) {
    const hrRng = createHrRng(next.hrRngState);
    next.applicants = [generateApplicant(next, hrRng, { cleanGuarantee: true }), ...(next.applicants || [])].slice(0, 6);
    next.hrRngState = hrRng.getState();
  }
  next.soi9.festivalWeek = next.week;
  next.soi9.festivalId = meta.id;
  next.soi9.festivalCount += 1;
  pushLog(next, `จัด${meta.name}ในซอย 9 (-${meta.cost.toLocaleString()} บาท)`, 'event');
  return { ok: true, state: next, festival: meta };
}

export function getSoi9Visitors(state, timeOfDay, max) {
  return pickSoi9Visitors(state, activeData.soi9, timeOfDay, chatStableHash, max);
}

/** Weekly shop income and effects. Uses no RNG, so games without shops play out exactly as before. */
function applySoi9Week(next, season) {
  const fx = getSoi9Effects(next, activeData.soi9, season);
  if (getSoi9Shops(next).length === 0) return fx;
  next.cash = Math.round(next.cash + fx.income);
  next.soi9.monthIncome = Math.round(safeNum(next.soi9.monthIncome, 0) + fx.income);
  next.soi9.plots.forEach((plot, i) => { if (plot) refreshSoi9Wish(next, i); });
  if (fx.pageRisk !== 0) applyPageRiskDelta(next, fx.pageRisk);
  for (const p of Object.values(next.persons || {})) {
    if (p?.status !== 'active') continue;
    const d = getSoi9MoodDelta(p, fx);
    if (d !== 0) p.mood = clamp(safeNum(p.mood, 50) + d, 0, 100);
  }
  return fx;
}

function tryStartSoi9Event(next) {
  const ev = pickSoi9Event(next, activeData.soi9, chatStableHash(`${next.seed}:${next.week}:soi9`));
  if (!ev) return;
  next.pendingEvent = ev;
  next.soi9.lastEventWeek = next.week;
  const id = ev.eventId.slice('soi9_'.length);
  next.soi9.recentEvents = [id, ...(next.soi9.recentEvents || []).filter((x) => x !== id)].slice(0, 5);
}

export function tickWeek(state) {
  const next = cloneState(state);
  const rand = createRand(next.rngState);
  const hrRng = createHrRng(next.hrRngState);

  next.week = safeNum(next.week, 1) + 1;
  next.eavesdropWeekCount = 0;
  if (safeNum(next.ratingPenaltyWeeks, 0) > 0) {
    next.ratingPenaltyWeeks = Math.max(0, next.ratingPenaltyWeeks - 1);
  }
  if (safeNum(next.viralWeeks, 0) > 0) {
    next.viralWeeks = Math.max(0, Math.floor(safeNum(next.viralWeeks, 0)) - 1);
  }
  if (safeNum(next.rentDiscountWeeks, 0) > 0) {
    next.rentDiscountWeeks = Math.max(0, Math.floor(safeNum(next.rentDiscountWeeks, 0)) - 1);
  }

  // v0.2.9: Weekly Building Staff payroll & passive effects (auto-quit if cash < salary to prevent softlock)
  const deductions = [];
  if (next.staff && typeof next.staff === 'object') {
    for (const stMeta of getStaffCatalog()) {
      if (!next.staff[stMeta.id]) continue;
      const salary = Math.max(0, Math.round(safeNum(stMeta.weeklySalary, 0)));
      if (safeNum(next.cash, 0) < salary) {
        next.staff[stMeta.id] = false;
        pushChat(next, {
          kind: 'note',
          senderName: stMeta.name,
          text: stMeta.quitMsg,
        });
        pushLog(next, stMeta.quitMsg, 'crisis');
      } else {
        next.cash = Math.max(0, Math.round(safeNum(next.cash, 0) - salary));
        next.monthlyStaffPaid = Math.round(safeNum(next.monthlyStaffPaid, 0) + salary);
        if (salary > 0) {
          deductions.push({ category: 'staff', reason: `ค่าแรง${stMeta.name}`, amount: salary });
        }
        if (stMeta.id === 'guard') {
          next.heat = clamp(safeNum(next.heat, 0) - 1, 0, 100);
        } else if (stMeta.id === 'maid') {
          for (const p of Object.values(next.persons || {})) {
            if (p && p.status === 'active') {
              p.mood = clamp(safeNum(p.mood, 50) + 1, 0, 100);
            }
          }
        }
      }
    }
  }

  const roomOutputs = {};
  const lifeNotices = [];
  const weeksPerYear = getWeeksPerAgeYear();
  const season = getSeasonInfo(next.week, next.mutator);

  // 0.5 Rotate Soi 9 Market Trend every 6-10 weeks
  if (!next.marketTrend || next.week >= safeNum(next.marketTrend.untilWeek, 0)) {
    const trendIds = Object.keys(MARKET_TRENDS);
    const prevId = next.marketTrend?.id || '';
    const candidates = trendIds.filter((id) => id !== prevId);
    const nextIdTrend = rand.pick(candidates) || 'transit_boom';
    const dur = rand.int(6, 10);
    next.marketTrend = { id: nextIdTrend, untilWeek: next.week + dur };
    const tInfo = MARKET_TRENDS[nextIdTrend];
    pushLog(next, `ข่าวซอย 9: ${tInfo.name} (${tInfo.effect})`, 'info');
  }
  const isCrackdown = next.marketTrend?.id === 'crackdown_week';

  // 1. F1 Social Hub Amenities weekly income & bonuses (Lv.1-3 + Rainy +30% laundry bonus)
  const f1 = getFloorObj(next, 1);
  let f1Income = 0;
  let f1Mood = 0;
  let f1PageReduce = 0;
  let f1PreventsTheft = false;
  let f1ShadyScanBoost = 0;
  if (f1 && Array.isArray(f1.amenities)) {
    f1.amenities.forEach((aId, idx) => {
      if (!aId) return;
      const lv = safeNum(f1.amenityLevels?.[idx], 1);
      const tier = getF1AmenityTier(aId, lv);
      if (!tier) return;
      let inc = safeNum(tier.weeklyIncome, 0);
      if (aId === 'coin_laundry' && season.isRainy) inc = Math.round(inc * 1.3);
      f1Income += inc;
      f1Mood += safeNum(tier.moodBonus, 0);
      f1PageReduce += safeNum(tier.pageRiskReduce, 0);
      if (tier.preventTheft) f1PreventsTheft = true;
      if (tier.shadyScanBoost > f1ShadyScanBoost) f1ShadyScanBoost = tier.shadyScanBoost;
      roomOutputs[`F1_${idx}`] = { label: `+${inc}`, kind: 'clean' };
    });
  }
  let communalHeatReduce = 0;
  let communalApplicantBonus = 0;
  for (const z of ['B1', 'R']) {
    for (const it of (next.communal?.[z] || [])) {
      const meta = getCommunalItemMeta(z, it?.id);
      if (!meta) continue;
      const st = getCommunalLevelStats(meta, it?.level);
      f1Income += getCommunalWeeklyIncome(z, it, season, Boolean(next.dormRules?.quietHours));
      f1Mood += safeNum(st?.moodBonus, 0);
      let prRed = safeNum(st?.pageRiskReduce, 0);
      if (it.id === 'shrine' && next.buildingTheme === 'mu_gold') {
        prRed *= 2;
      }
      f1PageReduce += prRed;
      communalHeatReduce += safeNum(st?.heatReduce, 0);
      communalApplicantBonus += safeNum(st?.applicantBonus, 0);
    }
  }
  if (communalApplicantBonus > 0 && getVacantRooms(next).length > 0 && (next.applicants || []).length < 6 && rand.chance(0.28)) {
    next.applicants = [generateApplicant(next, hrRng), ...(next.applicants || [])].slice(0, 6);
  }
  // v0.3.0: Equipped Relics + Theme + Lucky Cat weekly bonuses
  const relicBonuses = getEquippedRelicBonuses(next);
  if (relicBonuses.weeklyCash > 0) f1Income += relicBonuses.weeklyCash;
  if (relicBonuses.pageRiskReduce > 0) f1PageReduce += relicBonuses.pageRiskReduce;
  if (relicBonuses.heatReduce > 0) communalHeatReduce += relicBonuses.heatReduce;
  if (next.prestigeProps?.luckyCat && next.week % 4 === 0) {
    next.cash = Math.round(safeNum(next.cash, 0) + 500);
    pushLog(next, 'แมวกวักยักษ์หน้าหอเรียกทรัพย์ โบนัส +500 บาท', 'info');
  }
  if (next.prestigeProps?.customSign && next.week % 4 === 0) {
    next.cash = Math.round(safeNum(next.cash, 0) + 800);
    next.monthlyF1Income = Math.round(safeNum(next.monthlyF1Income, 0) + 800);
    pushLog(next, 'ป้ายไฟหอสั่งทำ (รุ่นใหญ่) เรียกลูกค้า โบนัส +800 บาท', 'info');
  }
  if (next.buildingTheme === 'minimal') {
    for (const p of Object.values(next.persons || {})) {
      if (p && p.status === 'active') p.mood = clamp(safeNum(p.mood, 50) + 3, 0, 100);
    }
  }
  if (relicBonuses.weeklyMood > 0) {
    for (const p of Object.values(next.persons || {})) {
      if (p && p.status === 'active') p.mood = clamp(safeNum(p.mood, 50) + relicBonuses.weeklyMood, 0, 100);
    }
  }
  const soi9Fx = applySoi9Week(next, season);
  // v0.3.0: B1 storage weekly chance to discover a locked relic
  const hasB1Storage = Array.isArray(next.communal?.B1) && next.communal.B1.some((it) => it && it.id === 'storage');
  if (hasB1Storage && rand.chance(0.12)) {
    const foundRelic = tryUnlockRandomRelic(next, rand.int(0, 999));
    if (foundRelic) {
      pushLog(next, `ห้องเก็บของ B1 พบของตกค้าง "${foundRelic.name}" เก็บเข้าสมุดตำนานซอย 9 แล้ว`, 'life');
    }
  }
  if (f1Income > 0) {
    next.cash = Math.round(next.cash + f1Income);
    next.monthlyF1Income = Math.round(safeNum(next.monthlyF1Income, 0) + f1Income);
  }
  if (f1PageReduce > 0) {
    next.pageRisk = clamp(next.pageRisk - f1PageReduce, 0, 100);
  }
  if (communalHeatReduce > 0) {
    next.heat = clamp(next.heat - communalHeatReduce, 0, 100);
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
    applyPageRiskDelta(next, clamp(weeklyChemPageRisk, -1.5, 1.8));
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
        applyPageRiskDelta(next, 1.5 * sealMult);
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

  // Hallway Theft Event (when >= 5 built rooms, on floor without floor_keycard, room without sec_cctv, and no F1 Lv.2+ parcel locker)
  const allRoomsList = Object.values(next.rooms || {});
  if (allRoomsList.length >= 5 && !f1PreventsTheft) {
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
      applyPageRiskDelta(next, 6);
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
          meta: { subKind: 'rent_default', personId: head?.id || null },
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
      // Seasonal room effects: summer heat without cooling, cool mood boost, room.legacy aura, floor elevator comfort
      if (season.id === 'summer' && !room.furniture?.cooling && !room.furniture?.window) moodDelta -= 1.5;
      if (season.id === 'cool') moodDelta += 1.5;
      if (room.legacy === 'blessed') moodDelta += 1;
      if (room.legacy === 'haunted') moodDelta -= 2;
      if (getFloorObj(next, room.floor)?.hasElevator) {
        if (room.floor >= 3) moodDelta += 1;
        if (p.age >= 55) moodDelta += 1.2;
      }

      if (room.furniture?.security === 'sec_cctv' && hasActiveSecretTrait(p) && !p.hiddenRevealed) {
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
        if (season.id === 'summer' && item?.summerMoodBonus) moodDelta += Math.ceil(item.summerMoodBonus / 2);
        if (item?.heatReduce) next.heat = clamp(next.heat - item.heatReduce * 0.25, 0, 100);
        if (item?.pageRiskReduce) next.pageRisk = clamp(next.pageRisk - item.pageRiskReduce * 0.25, 0, 100);
      }
    }

    for (const tId of p.traits || []) {
      const tm = getTraitMeta(tId);
      if (!tm) continue;
      if (tm.moodDelta) moodDelta += tm.moodDelta * 0.5;
      if (tm.pageRiskDelta && tm.pageRiskDelta > 0 && rand.chance(0.16)) {
        applyPageRiskDelta(next, tm.pageRiskDelta);
      } else if (tm.pageRiskDelta && tm.pageRiskDelta < 0) {
        applyPageRiskDelta(next, tm.pageRiskDelta);
      }
      // Wire superstitious.amuletBonus (+5) & amuletPageReduce when decor_amulet is installed!
      if (tm.amuletBonus && room?.furniture?.decor === 'decor_amulet') {
        moodDelta += safeNum(tm.amuletBonus, 5);
        next.pageRisk = clamp(next.pageRisk - safeNum(tm.amuletPageReduce, 0.4), 0, 100);
      }
      // Wire tidy.needsBasicFurn
      if (tm.needsBasicFurn && room && !room.furniture?.bed && !room.furniture?.cooling && !room.furniture?.window) {
        moodDelta -= 1;
      }
      // Wire wearPerWeek (messy / home_cook)
      if (tm.wearPerWeek && room) {
        room.wearScore = Number((safeNum(room.wearScore, 0) + tm.wearPerWeek).toFixed(1));
      }
    }
    p.mood = clamp(p.mood + moodDelta - 0.5, 0, 100);

    // Layer 3: secretTrait behavior (shady vs rule_breaker — adults >= 20 only)
    if (hasActiveSecretTrait(p) && room) {
      const sm = getSecretTraitMeta(p.secretTrait);
      const flObj = getFloorObj(next, room.floor);
      const cctvNeighborBoost = safeNum(chem.roomModifiers?.[room.id]?.clueBoost, 0);
      const peepholeBoost = room.furniture?.security === 'sec_peephole' ? 0.12 : 0;
      const keycardBoost = flObj?.hasKeycard ? 0.2 : 0;
      const clueChance = clamp(0.45 + (gossipFloors.has(room.floor) ? 0.18 : 0) + cctvNeighborBoost + peepholeBoost + keycardBoost + f1ShadyScanBoost, 0, 0.98);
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
            const heatGain = safeNum(sm.heatPerWeek, 3) * (isCrackdown ? 2 : 1);
            next.heat = clamp(next.heat + heatGain, 0, 100);
            applyPageRiskDelta(next, safeNum(sm.pageRiskPerWeek, 1.5));
            room.lastClueWeek = next.week;
            roomOutputs[room.id] = { label: `+${offer} สินบน`, kind: 'dirty' };
          }
        } else if (rand.chance(clueChance)) {
          room.lastClueWeek = next.week;
          next.heat = clamp(next.heat + 0.38, 0, 100);
        }
      } else if (sm?.kind === 'rule_breaker') {
        if (sm.wearPerWeek) {
          let wearAdd = sm.wearPerWeek;
          if (p.secretTrait === 'secret_pet' && room.furniture?.pet === 'pet_condo') {
            const petFurn = (activeData.catalog.FURNITURE || []).find((f) => f.id === 'pet_condo');
            const reduce = clamp(safeNum(petFurn?.wearReduce, 0.45), 0, 0.8);
            wearAdd = Number((wearAdd * (1 - reduce)).toFixed(2));
          }
          room.wearScore = Number((safeNum(room.wearScore, 0) + wearAdd).toFixed(1));
        }
        if (sm.pageRiskPerWeek && rand.chance(0.4)) {
          applyPageRiskDelta(next, sm.pageRiskPerWeek);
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
    const extraHeat = (activeBribeRooms - 1) * 1.1 * (isCrackdown ? 2 : 1);
    next.heat = clamp(next.heat + extraHeat, 0, 100);
  }

  // Seasonal events: Rainy top-floor leak, Songkran (week 14), Valentine (week 39), Countdown (week 48)
  if (season.isRainy && allRoomsList.length > 0 && rand.chance(0.1)) {
    const topFloorNum = Math.max(...(next.floors || []).map((f) => f.floor));
    const topRooms = allRoomsList.filter((r) => r.floor === topFloorNum && r.householdId);
    if (topRooms.length > 0) {
      const leakRm = rand.pick(topRooms);
      leakRm.wearScore = Number((safeNum(leakRm.wearScore, 0) + 0.8).toFixed(1));
      const lMems = getRoomActiveMembers(next, leakRm);
      for (const m of lMems) m.mood = clamp(m.mood - 3, 0, 100);
      pushChat(next, {
        kind: 'info',
        senderName: lMems[0]?.name || `ห้อง ${formatRoomTag(leakRm)}`,
        roomId: leakRm.id,
        text: `ฝนตกหนักจนฝ้าชั้น ${topFloorNum} ซึมอับชื้นเล็กน้อย นิติช่วยดูดาดฟ้าให้ด้วยนะ`,
        meta: { subKind: 'rain_leak', personId: lMems[0]?.id || null },
      });
    }
  }
  if (season.weekInYear === 14 && activeIds.length > 0) {
    for (const pid of activeIds) {
      if (next.persons[pid]?.status === 'active') next.persons[pid].mood = clamp(next.persons[pid].mood + 3, 0, 100);
    }
    pushLog(next, 'เทศกาลสงกรานต์ซอย 9! ลูกบ้านสาดน้ำหน้าตึกกันสนุกสนาน (อารมณ์ +3)', 'event');
  } else if (season.weekInYear === 39 && activeIds.length > 0) {
    for (const pid of activeIds) {
      if (next.persons[pid]?.status === 'active') next.persons[pid].mood = clamp(next.persons[pid].mood + 3, 0, 100);
    }
    pushLog(next, 'สัปดาห์วาเลนไทน์! โถงทางเดินหอมกลิ่นกุหลาบและช็อกโกแลต (อารมณ์ +3)', 'event');
  } else if (season.weekInYear === 48 && activeIds.length > 0) {
    const occCount = Object.keys(next.households || {}).length;
    const yearEndBonus = occCount * 150;
    next.cash = Math.round(next.cash + yearEndBonus);
    if (next.dormRules?.quietHours) {
      const noisyCount = activeIds.filter((pid) => (next.persons[pid]?.traits || []).includes('noisy')).length;
      if (noisyCount > 0) {
        const fine = noisyCount * 200;
        next.cash = Math.round(next.cash + fine);
        next.monthlyFineIncome = Math.round(safeNum(next.monthlyFineIncome, 0) + fine);
        pushLog(next, `คืนเคานต์ดาวน์: คุมกฎงดเสียงหลัง 4 ทุ่ม ปรับสายปาร์ตี้ +${fine.toLocaleString()} · โบนัสสิ้นปี +${yearEndBonus.toLocaleString()}`, 'event');
      } else {
        pushLog(next, `คืนเคานต์ดาวน์สงบเรียบร้อย! รับโบนัสสิ้นปี +${yearEndBonus.toLocaleString()}`, 'event');
      }
    } else {
      for (const pid of activeIds) {
        if (next.persons[pid]?.status === 'active') next.persons[pid].mood = clamp(next.persons[pid].mood + 5, 0, 100);
      }
      next.pageRisk = clamp(next.pageRisk + 2, 0, 100);
      pushLog(next, `ปาร์ตี้เคานต์ดาวน์ทั้งตึก! อารมณ์ +5 · โบนัสสิ้นปี +${yearEndBonus.toLocaleString()}`, 'event');
    }
  }

  // Expire / Complete Active Tenant Quests + Spawn new Tenant Quest in Juristic Chat
  checkAndCompleteQuests(next);
  if (!Array.isArray(next.activeQuests)) next.activeQuests = [];
  next.activeQuests = next.activeQuests.filter((q) => {
    if (q.status === 'accepted' && next.week > safeNum(q.deadlineWeek, 0)) {
      const chat = (next.chats || []).find((c) => c.id === q.chatId);
      if (chat) chat.actionState = 'expired';
      pushLog(next, `คำขอพิเศษของ ${q.senderName} หมดเวลาแล้ว`, 'info');
      return false;
    }
    return q.status === 'accepted';
  });

  const pendingQuestChats = (next.chats || []).filter((c) => c.kind === 'quest' && c.actionState === 'pending').length;
  if (next.activeQuests.length + pendingQuestChats < 2 && allRoomsList.some((r) => r.householdId) && rand.chance(0.1)) {
    const occupiedRooms = allRoomsList.filter((r) => r.householdId);
    const noAcRooms = occupiedRooms.filter((r) => !r.furniture?.cooling || r.furniture.cooling !== 'cool_ac');
    const noKeycardFloors = (next.floors || []).filter((f) => f.kind === 'residential' && !f.hasKeycard);
    const hasNoodle = Boolean(f1 && Array.isArray(f1.amenities) && f1.amenities.includes('vending_noodle'));
    const questPool = [];
    if (noAcRooms.length > 0) questPool.push('quest_ac');
    if (noKeycardFloors.length > 0) questPool.push('quest_keycard');
    if (!hasNoodle) questPool.push('quest_noodle');
    if (questPool.length > 0) {
      const qType = rand.pick(questPool);
      const qRoom = qType === 'quest_ac' ? rand.pick(noAcRooms) : rand.pick(occupiedRooms);
      const qHead = qRoom ? getRoomActiveMembers(next, qRoom)[0] : null;
      const deadlineWeek = next.week + 4;
      let qText = '';
      if (qType === 'quest_ac') {
        qText = `นิติ ช่วยติดแอร์ให้ห้อง ${formatRoomTag(qRoom)} ภายใน 4 สัปดาห์หน่อย ยอมเพิ่มค่าเช่า +200/ด. และให้โบนัส +1,200 เลย!`;
      } else if (qType === 'quest_keycard') {
        const targetFl = noKeycardFloors[0]?.floor || qRoom?.floor || 2;
        qText = `นิติ ติดคีย์การ์ดชั้น ${targetFl} ภายใน 4 สัปดาห์ได้ไหม เดี๋ยวชวนเพื่อนเกรดดีมาเช่าและช่วยสมทบ +1,000!`;
      } else {
        qText = `นิติ ตั้งตู้กดบะหมี่ 24 ชม. ที่ชั้น 1 ภายใน 4 สัปดาห์ที ดึก ๆ หิวมาก เพื่อนทั้งตึกช่วยโบนัส +900!`;
      }
      pushChat(next, {
        kind: 'quest',
        senderName: qHead?.name || 'ลูกบ้าน',
        roomId: qRoom?.id || null,
        text: qText,
        actionState: 'pending',
        meta: {
          questType: qType,
          roomId: qRoom?.id || null,
          floor: qType === 'quest_keycard' ? (noKeycardFloors[0]?.floor || qRoom?.floor || 2) : (qRoom?.floor || 2),
          personId: qHead?.id || null,
          deadlineWeek,
        },
      });
    }
  }

  // Alumni Visit in Juristic Chat (~8% chance/week when living alumni exist; 2x with retro90 theme)
  const livingAlumni = (next.alumni || []).filter((a) => a.reason !== 'passed');
  const alumniVisitChance = next.buildingTheme === 'retro90' ? 0.16 : 0.08;
  if (livingAlumni.length > 0 && rand.chance(alumniVisitChance)) {
    const al = rand.pick(livingAlumni);
    const giftCash = rand.int(4, 9) * 100;
    next.cash = Math.round(next.cash + giftCash);
    next.stats.alumniVisits = safeNum(next.stats.alumniVisits, 0) + 1;
    const refApp = generateApplicant(next, hrRng, {
      referredBy: { personId: al.personId || '', name: al.name },
      cleanGuarantee: true,
    });
    if (getVacantRooms(next).length > 0) {
      next.applicants = [refApp, ...(next.applicants || [])].slice(0, 6);
    }
    pushChat(next, {
      kind: 'alumni_visit',
      senderName: `${al.name} (ศิษย์เก่า)`,
      text: `แวะมาเยี่ยมหอเก่าที่เคยอยู่ชั้น ${al.lastFloor}! ฝากขนมกับของฝากไว้ +${giftCash.toLocaleString()} บาท และแนะนำเพื่อนนิสัยดีมาสมัครด้วยนะ`,
      meta: { alumniPersonId: al.personId || '', giftCash, lastFloor: al.lastFloor },
    });
    pushLog(next, `ศิษย์เก่า ${al.name} แวะเยี่ยมหอ ฝากของขวัญ +${giftCash.toLocaleString()} บาท`, 'life');
  }

  // v0.2.8: Zone-Specific Drama Events (B1 / F1 / R) — only for actually installed zones, 20% chance when cooldown === 0
  let triggeredParkingZoneDramaThisWeek = false;
  const occupiedRoomsNow = allRoomsList.filter((r) => r.householdId);
  if (safeNum(next.zoneDramaCooldown, 0) > 0) {
    next.zoneDramaCooldown = Math.max(0, Math.floor(safeNum(next.zoneDramaCooldown, 0)) - 1);
  } else if (occupiedRoomsNow.length > 0) {
    const b1Items = Array.isArray(next.communal?.B1) ? next.communal.B1 : [];
    const rItems = Array.isArray(next.communal?.R) ? next.communal.R : [];
    const f1Am = Array.isArray(f1?.amenities) ? f1.amenities : [];
    const zoneDefs = Array.isArray(activeData.arcs?.zoneDramas) && activeData.arcs.zoneDramas.length > 0
      ? activeData.arcs.zoneDramas
      : [
          {
            id: 'zone_b1_revving',
            zoneId: 'B1',
            requires: ['parking'],
            text: 'ลานจอด B1 มีคนเบิ้ลเครื่องตอนดึก แถมจอดขวางทางลงจนเข็นรถออกไม่ได้ ชั้นสองสะดุ้งตื่นกันหมดแล้ว',
            moodDelta: -4,
            pageRiskDelta: 2,
            heatDelta: 0,
          },
          {
            id: 'zone_f1_malfunction',
            zoneId: 'F1',
            requires: ['parcel_locker', 'water_dispenser'],
            text: 'ตู้ส่วนกลางชั้น 1 รวนอีกแล้ว ทั้งคิวรอรับของทั้งคนต่อแถวกดน้ำยืนออกันเต็มล็อบบี้ ช่วยมาดูที',
            moodDelta: -3,
            pageRiskDelta: 1,
            heatDelta: 0,
          },
          {
            id: 'zone_r_clash',
            zoneId: 'R',
            requires: ['drying_deck', 'rooftop_garden'],
            text: 'บนดาดฟ้ามีคนยึดราวตากผ้าล้ำเส้นข้ามเขต แถมวางกระถางขวางทางเดิน เถียงกันเสียงดังลั่นชั้นบนแล้ว',
            moodDelta: -4,
            pageRiskDelta: 2,
            heatDelta: 1,
          },
        ];

    const eligibleZoneEvents = zoneDefs.filter((zd) => {
      if (zd.id === 'zone_f1_malfunction' && next.buildingTheme === 'cyber_soi9') return false;
      if (zd.skipWhenQuietHours && next.dormRules?.quietHours) return false;
      const reqs = Array.isArray(zd.requires) ? zd.requires : [];
      if (zd.zoneId === 'B1') return b1Items.some((it) => it && reqs.includes(it.id));
      if (zd.zoneId === 'F1') return f1Am.some((aId) => aId && reqs.includes(aId));
      if (zd.zoneId === 'R') return rItems.some((it) => it && reqs.includes(it.id));
      if (zd.zoneId === 'FURN') {
        return occupiedRoomsNow.some((rm) => FURN_SLOTS.some((sl) => reqs.includes(rm.furniture?.[sl])));
      }
      return false;
    });

    if (eligibleZoneEvents.length > 0 && rand.chance(0.2)) {
      const recentZD = Array.isArray(next.recentZoneDramas) ? next.recentZoneDramas : [];
      const freshZD = eligibleZoneEvents.filter((e) => !recentZD.includes(e.id));
      const zdPool = freshZD.length > 0 ? freshZD : eligibleZoneEvents;
      const chosen = (season.isRainy && zdPool.some((e) => e.id === 'zone_f1_malfunction') && rand.chance(0.5))
        ? zdPool.find((e) => e.id === 'zone_f1_malfunction')
        : rand.pick(zdPool);
      // Guard reduces zone_b1_revving chance by 50%; tech_workshop reduces zone_f1_malfunction chance
      const hasWorkshop = b1Items.some((it) => it && it.id === 'tech_workshop');
      const blockedByGuard = Boolean(chosen && chosen.id === 'zone_b1_revving' && next.staff?.guard && rand.chance(0.5));
      const blockedByWorkshop = Boolean(chosen && chosen.id === 'zone_f1_malfunction' && hasWorkshop && rand.chance(0.5));
      if (chosen && !blockedByGuard && !blockedByWorkshop) {
        if (chosen.id === 'zone_b1_revving') triggeredParkingZoneDramaThisWeek = true;
        next.recentZoneDramas = [chosen.id, ...recentZD.filter((x) => x !== chosen.id)].slice(0, 5);
        let callerPool = occupiedRoomsNow;
        if (chosen.zoneId === 'B1') {
          const f2Rooms = occupiedRoomsNow.filter((r) => r.floor === 2);
          if (f2Rooms.length > 0) callerPool = f2Rooms;
        } else if (chosen.zoneId === 'R') {
          const maxFl = Math.max(...occupiedRoomsNow.map((r) => r.floor));
          const topRooms = occupiedRoomsNow.filter((r) => r.floor === maxFl);
          if (topRooms.length > 0) callerPool = topRooms;
        }
        const callerRm = rand.pick(callerPool);
        const callerMems = callerRm ? getRoomActiveMembers(next, callerRm) : [];
        const callerHead = callerMems[0] || null;
        const techMitigated = Boolean(chosen.id === 'zone_f1_malfunction' && next.staff?.tech);
        const effMoodDelta = techMitigated ? Math.ceil(safeNum(chosen.moodDelta, -3) / 2) : safeNum(chosen.moodDelta, -3);
        const effRiskDelta = techMitigated ? Math.floor(safeNum(chosen.pageRiskDelta, 0) / 2) : safeNum(chosen.pageRiskDelta, 0);
        for (const m of callerMems) {
          m.mood = clamp(safeNum(m.mood, 50) + effMoodDelta, 0, 100);
        }
        if (effRiskDelta) {
          applyPageRiskDelta(next, effRiskDelta);
        }
        if (chosen.heatDelta) {
          next.heat = clamp(safeNum(next.heat, 0) + safeNum(chosen.heatDelta, 0), 0, 100);
        }
        const zoneText = techMitigated
          ? `${chosen.text} (ช่างประจำหอรีบมาช่วยซ่อมให้แล้ว ผลกระทบน้อยลงครึ่งหนึ่ง)`
          : chosen.text;
        pushChat(next, {
          kind: 'zone_drama',
          zoneId: chosen.zoneId,
          senderName: callerHead
            ? `${callerHead.name} (F${callerRm.floor}-ช่อง ${callerRm.slot + 1})`
            : `ห้อง ${formatRoomTag(callerRm)}`,
          roomId: callerRm?.id || null,
          text: zoneText,
          threadStatus: 'pending',
          meta: {
            personId: callerHead?.id || null,
            zoneEventId: chosen.id,
            zoneId: chosen.zoneId,
            techMitigated,
            ...(chosen.id === 'zone_furn_aquarium_condo' ? { tone: 'positive' } : {}),
          },
        });
        next.zoneDramaCooldown = 3;
        next.stats.zoneDramaCount = safeNum(next.stats.zoneDramaCount, 0) + 1;
        const zoneEventLegendMap = {
          zone_b1_revving: 'e_zone_b1_revving',
          zone_f1_malfunction: 'e_zone_f1_malfunction',
          zone_r_clash: 'e_zone_r_clash',
        };
        if (zoneEventLegendMap[chosen.id]) {
          unlockCollectionItem(next, 'events', zoneEventLegendMap[chosen.id]);
        }
        pushLog(next, `เหตุเฉพาะโซน ${chosen.zoneId}: ลูกบ้านแจ้งเรื่องเข้ามาในแชทนิติ`, 'event');
      }
    }
  }

  // Phase 2: B1 Parking Auto-Sync & Curb-Parked Overflow Loop (weekly, aligned with tickWeek)
  pruneParkingAssignments(next);
  const parkAmenity = getParkingAmenity(next);
  if (parkAmenity) {
    const parkLv = getMaxParkingLevel(next);
    const curFee = clamp(Math.round(safeNum(next.parking.monthlyFee, DEFAULT_PARKING_FEE)), 0, 2000);
    for (const [sKey, pid] of Object.entries({ ...next.parking.assignments })) {
      if (!pid) continue;
      const p = next.persons?.[pid];
      if (!p) continue;
      const cap = getParkingBudgetCap(p, parkLv);
      if (curFee > cap + 150) {
        if (sKey.endsWith('b')) delete next.parking.assignments[sKey];
        else next.parking.assignments[sKey] = null;
        pushLog(next, `${p.name} ถอนตัวจากลานจอด B1 ไปจอดหน้าหอ (ค่าจอด ${curFee.toLocaleString()} บ. เกินงบที่รับได้)`, 'info');
      }
    }
    pruneParkingAssignments(next);
    autoAssignEligibleParking(next);
  }

  const curbListNow = getCurbParkedList(next);
  const overflowCount = parkAmenity ? Math.max(0, curbListNow.length - CURB_GRACE_QUOTA) : 0;
  if (!parkAmenity || overflowCount === 0) {
    next.parking.curbPressureWeeks = Math.max(0, next.parking.curbPressureWeeks - 1);
    if (next.parking.curbCooldownWeeks > 0) {
      next.parking.curbCooldownWeeks = Math.max(0, next.parking.curbCooldownWeeks - 1);
    }
    next.parking.curbRisk = clamp(Number((next.parking.curbRisk - 6).toFixed(1)), 0, 100);
  } else {
    next.parking.curbPressureWeeks += 1;
    const pol = next.parking.curbPolicy;
    const guardMult = next.staff?.guard ? 0.65 : 1;
    let rawRiskAdd = pol === 'fine'
      ? Math.min(MAX_WEEKLY_CURB_RISK_ADD, 6 + overflowCount * 2)
      : (pol === 'allow'
        ? Math.min(10, 2 + overflowCount)
        : Math.min(MAX_WEEKLY_CURB_RISK_ADD - 3, 3 + overflowCount * 2));
    const riskAdd = Math.max(1, Math.round((rawRiskAdd + soi9Fx.curbRisk) * guardMult));
    next.parking.curbRisk = clamp(Number((next.parking.curbRisk + riskAdd).toFixed(1)), 0, 100);

    if (pol === 'fine') {
      const finedCount = Math.min(overflowCount, MAX_WEEKLY_CURB_FINE_VEHICLES);
      const curbFine = finedCount * 150;
      next.cash = Math.round(safeNum(next.cash, 0) + curbFine);
      next.monthlyFineIncome = Math.round(safeNum(next.monthlyFineIncome, 0) + curbFine);
      next.stats.totalFinesCollected = safeNum(next.stats.totalFinesCollected, 0) + curbFine;
      for (const c of curbListNow.slice(0, MAX_WEEKLY_CURB_FINE_VEHICLES)) {
        const tp = next.persons?.[c.personId];
        if (tp && tp.status === 'active') tp.mood = clamp(safeNum(tp.mood, 60) - 3, 0, 100);
      }
    }

    if (next.parking.curbCooldownWeeks > 0) {
      next.parking.curbCooldownWeeks = Math.max(0, next.parking.curbCooldownWeeks - 1);
    } else if (!triggeredParkingZoneDramaThisWeek && occupiedRoomsNow.length > 0) {
      const f2Rooms = occupiedRoomsNow.filter((r) => r.floor === 2);
      const callerPool = f2Rooms.length > 0 ? f2Rooms : occupiedRoomsNow;
      const callerRm = rand.pick(callerPool);
      const callerHead = callerRm ? getRoomActiveMembers(next, callerRm)[0] : null;
      const riskNow = next.parking.curbRisk;
      const pressureNow = next.parking.curbPressureWeeks;

      if (riskNow >= 70 || (pol === 'fine' && pressureNow >= 3)) {
        if (!next.pendingEvent) {
          next.pendingEvent = {
            type: 'curb_drama',
            title: 'ดราม่ารถจอดล้นหน้าหอ!',
            text: `หน้าหอมีรถจอดล้นถึง ${curbListNow.length} คันติดกัน ${pressureNow} สัปดาห์ ซอยเริ่มแคบจนเพื่อนบ้านถ่ายรูปเตรียมลงเพจซอย 9`,
            choices: [
              { label: 'คุยดี ๆ & จัดระเบียบหน้าหอ (-400 · อารมณ์ +2 · เพจแฉ -2%)', cash: -400 },
              { label: 'ล็อกล้อและปรับแข็ง (+500 · อารมณ์คนมีรถ -8 · เพจแฉ +4%)', cash: 0 },
            ],
          };
        } else {
          applyPageRiskDelta(next, 3);
          pushChat(next, {
            kind: 'curb_parking',
            zoneId: 'B1',
            senderName: callerHead ? `${callerHead.name} (F${callerRm.floor}-ช่อง ${callerRm.slot + 1})` : 'ลูกบ้านชั้นล่าง',
            roomId: callerRm?.id || null,
            text: `รถจอดล้นหน้าหอหลายคันติดกันหลายสัปดาห์แล้ว เพื่อนบ้านข้างหอบ่นกันยกใหญ่`,
            threadStatus: 'pending',
            meta: { personId: callerHead?.id || null, zoneId: 'B1', curbTier: 3 },
          });
        }
        next.parking.curbCooldownWeeks = 3;
      } else if (pressureNow >= 2 && riskNow >= 40 && rand.chance(0.45 * guardMult)) {
        for (const m of (callerRm ? getRoomActiveMembers(next, callerRm) : [])) {
          m.mood = clamp(safeNum(m.mood, 60) - 2, 0, 100);
        }
        applyPageRiskDelta(next, 1.5);
        pushChat(next, {
          kind: 'curb_parking',
          zoneId: 'B1',
          senderName: callerHead ? `${callerHead.name} (F${callerRm.floor}-ช่อง ${callerRm.slot + 1})` : 'ลูกบ้านชั้นล่าง',
          roomId: callerRm?.id || null,
          text: `หน้าหอมีรถจอดซ้อนคันจนเดินเข้าออกลำบาก (${curbListNow.length} คัน) นิติช่วยจัดช่องจอด B1 ให้ที`,
          threadStatus: 'pending',
          meta: { personId: callerHead?.id || null, zoneId: 'B1', curbTier: 2 },
        });
        next.parking.curbCooldownWeeks = 2;
      } else if (pressureNow >= 1 && rand.chance(0.35 * guardMult)) {
        for (const m of (callerRm ? getRoomActiveMembers(next, callerRm) : [])) {
          m.mood = clamp(safeNum(m.mood, 60) - 1, 0, 100);
        }
        pushChat(next, {
          kind: 'curb_parking',
          zoneId: 'B1',
          senderName: callerHead ? `${callerHead.name} (F${callerRm.floor}-ช่อง ${callerRm.slot + 1})` : 'ลูกบ้านชั้นล่าง',
          roomId: callerRm?.id || null,
          text: `หน้าหอเริ่มมีรถจอดเรียงริมฟุตบาทหลายคันแล้วนะ ลองเช็กช่องว่างหรือค่าจอดชั้น B1 ดูหน่อย`,
          threadStatus: 'pending',
          meta: { personId: callerHead?.id || null, zoneId: 'B1', curbTier: 1 },
        });
        next.parking.curbCooldownWeeks = 2;
      }
    }
  }

  // v0.2.8: Room Legacy Memory & Cross-Generation Drama (cooldown 4 weeks)
  if (safeNum(next.legacyEventCooldown, 0) > 0) {
    next.legacyEventCooldown = Math.max(0, Math.floor(safeNum(next.legacyEventCooldown, 0)) - 1);
  } else if (occupiedRoomsNow.length > 0) {
    const legacyCandidates = [];
    const historyRooms = occupiedRoomsNow.filter((r) => r.legacy === 'haunted' || r.legacy === 'blessed' || r.hadPriorTenant);
    if (historyRooms.length > 0) {
      legacyCandidates.push({ type: 'room_history', room: rand.pick(historyRooms) });
    }

    // Check cross-generation / multi-room family members (active >= 2 in different rooms)
    const personRoomMap = new Map();
    for (const rm of occupiedRoomsNow) {
      for (const m of getRoomActiveMembers(next, rm)) {
        personRoomMap.set(m.id, { room: rm, person: m });
      }
    }
    const crossPairs = [];
    for (const [pid, infoA] of personRoomMap.entries()) {
      const pA = infoA.person;
      const relatedIds = [
        ...(Array.isArray(pA.parentIds) ? pA.parentIds : []),
        ...(pA.partnerId ? [pA.partnerId] : []),
      ];
      for (const relId of relatedIds) {
        const infoB = personRoomMap.get(relId);
        if (infoB && infoB.room.id !== infoA.room.id) {
          crossPairs.push({ roomA: infoA.room, personA: pA, roomB: infoB.room, personB: infoB.person });
        }
      }
    }
    if (crossPairs.length > 0) {
      legacyCandidates.push({ type: 'cross_gen', pair: rand.pick(crossPairs) });
    }

    if (legacyCandidates.length > 0 && rand.chance(0.22)) {
      const chosenLegacy = rand.pick(legacyCandidates);
      if (chosenLegacy.type === 'room_history' && chosenLegacy.room) {
        const lRm = chosenLegacy.room;
        const lMems = getRoomActiveMembers(next, lRm);
        const lHead = lMems[0] || null;
        const hasShrineOnR = Array.isArray(next.communal?.R) && next.communal.R.some((it) => it && it.id === 'shrine');
        const isMuGold = next.buildingTheme === 'mu_gold';
        const moodDrop = isMuGold ? 2 : (hasShrineOnR ? -1 : -3);
        for (const m of lMems) {
          m.mood = clamp(safeNum(m.mood, 50) + moodDrop, 0, 100);
        }
        const lText = isMuGold
          ? 'เจอของเก่าตกค้างในห้องแต่บรรยากาศสายมูทองคำช่วยเสริมสิริมงคล กลับรู้สึกอบอุ่นใจและอารมณ์ดีขึ้น (+2)'
          : (hasShrineOnR
            ? 'เจอของเก่าตกค้างในห้องจนใจหวิวๆ แต่ดีที่หอมีศาลเจ้าบนดาดฟ้าให้ขึ้นไปไหว้ เลยพออุ่นใจขึ้นบ้าง'
            : 'เพิ่งย้ายเข้าห้องนี้แต่เจอของเก่าซุกหลังตู้ แถมกลางดึกได้ยินเสียงก๊อกแก๊กแปลกๆ นอนไม่ค่อยหลับเลย');
        pushChat(next, {
          kind: 'legacy_drama',
          senderName: lHead
            ? `${lHead.name} (F${lRm.floor}-ช่อง ${lRm.slot + 1})`
            : `ห้อง ${formatRoomTag(lRm)}`,
          roomId: lRm.id,
          text: lText,
          threadStatus: 'pending',
          meta: {
            personId: lHead?.id || null,
            legacyType: 'room_history',
            hasShrine: hasShrineOnR,
            roomLegacy: lRm.legacy || 'history',
            ...(isMuGold ? { tone: 'positive' } : {}),
          },
        });
        next.legacyEventCooldown = next.mutator === 'haunted_dorm' ? 2 : 4;
        next.stats.legacyDramaCount = safeNum(next.stats.legacyDramaCount, 0) + 1;
        if (hasShrineOnR || isMuGold) {
          next.stats.legacyEventsResolved = safeNum(next.stats.legacyEventsResolved, 0) + 1;
        }
        unlockCollectionItem(next, 'events', 'e_room_history');
        const relicChance = next.buildingTheme === 'retro90' ? 0.75 : 0.45;
        if (rand.chance(relicChance)) {
          const foundRel = tryUnlockRandomRelic(next, rand.int(0, 999));
          if (foundRel) {
            pushLog(next, `เก็บของตกค้างจากประวัติห้อง "${foundRel.name}" เข้าสมุดตำนานซอย 9 แล้ว`, 'life');
          }
        }
        pushLog(next, `ความทรงจำห้อง ${formatRoomTag(lRm)}: ลูกบ้านทักแชทนิติเรื่องของเก่าตกค้าง`, 'life');
      } else if (chosenLegacy.type === 'cross_gen' && chosenLegacy.pair) {
        const { roomA, personA, roomB } = chosenLegacy.pair;
        const aMems = getRoomActiveMembers(next, roomA);
        for (const m of aMems) {
          m.mood = clamp(safeNum(m.mood, 50) - 2, 0, 100);
        }
        pushChat(next, {
          kind: 'legacy_drama',
          senderName: `${personA.name} (F${roomA.floor}-ช่อง ${roomA.slot + 1})`,
          roomId: roomA.id,
          sourceRoomId: roomB.id,
          text: 'บ้านเราอยู่กันคนละห้องในหอนี้ แวะยืมของใช้กับฝากกุญแจกันไปมาจนเริ่มงง ช่วยนิติช่วยตกลงกติกาให้ที',
          threadStatus: 'pending',
          meta: {
            personId: personA.id,
            legacyType: 'cross_gen',
          },
        });
        next.legacyEventCooldown = next.mutator === 'haunted_dorm' ? 2 : 4;
        next.stats.legacyDramaCount = safeNum(next.stats.legacyDramaCount, 0) + 1;
        unlockCollectionItem(next, 'events', 'e_cross_gen');
        pushLog(next, `ดราม่าข้ามรุ่น: ครอบครัวของ ${personA.name} ทักแชทนิติเรื่องฝากกุญแจข้ามห้อง`, 'life');
      }
    }
  }

  // v0.2.9: Mole Hunt (state.moleRoomId) — spawn clue when pageRisk >= 25 and moleRoomId === null
  if (next.moleRoomId && !next.rooms?.[next.moleRoomId]?.householdId) {
    next.moleRoomId = null;
  }
  if (!next.moleRoomId && safeNum(next.pageRisk, 0) >= 25 && occupiedRoomsNow.length > 0 && rand.chance(0.35)) {
    const molePool = occupiedRoomsNow.filter((rm) => {
      const mems = getRoomActiveMembers(next, rm);
      return mems.some((p) => Boolean(p.secretTrait) || safeNum(p.mood, 60) < 45);
    });
    if (molePool.length > 0) {
      const moleRm = rand.pick(molePool);
      next.moleRoomId = moleRm.id;
      pushChat(next, {
        kind: 'gossip',
        senderName: 'สายข่าวในหอ',
        roomId: moleRm.id,
        sourceRoomId: moleRm.id,
        text: 'มีคนแอบแคปแชทกลุ่มกับรูปมุมลับของหอส่งให้เพจแฉจากข้างใน คาดว่าน่าจะมาจากแถวห้องนี้ นิติลองส่งสืบต้นตอดูด่วน',
        threadStatus: 'pending',
        meta: { moleClue: true, moleRoomId: moleRm.id },
      });
      pushLog(next, `พบเบาะแสหนอนบ่อนไส้แถวห้อง ${formatRoomTag(moleRm)} ส่งสืบต้นตอในแชทนิติได้`, 'event');
    }
  }

  // v0.2.9+: Major Multi-Week Events (6 types incl. lottery_frenzy & share_circle, cooldown 8 weeks)
  if (next.majorEvent) {
    const curStage = safeNum(next.majorEvent.stage, 1);
    const maxStages = Math.max(1, safeNum(next.majorEvent.maxStages, 2));
    if (next.majorEvent.id === 'lottery_frenzy' && curStage < maxStages) {
      resolveLotteryDrawStage(next);
    } else if (next.majorEvent.id === 'share_circle' && curStage < maxStages) {
      if (curStage === 1) advanceShareCircleStage2(next);
      else resolveShareCircleStage3(next);
    } else if (next.majorEvent.id === 'pha_pa_unity' && curStage < maxStages) {
      resolvePhaPaUnityStage2(next);
    } else if (next.majorEvent.id === 'alley_market' && curStage < maxStages) {
      resolveAlleyMarketStage2(next);
    } else if (curStage >= maxStages || !next.majorEvent.pendingChoice) {
      next.majorEvent = null;
      next.majorEventCooldown = Math.max(8, Math.floor(safeNum(next.majorEventCooldown, 0)));
    } else {
      next.majorEvent = { ...next.majorEvent, stage: curStage + 1 };
    }
  } else if (safeNum(next.majorEventCooldown, 0) > 0) {
    next.majorEventCooldown = Math.max(0, Math.floor(safeNum(next.majorEventCooldown, 0)) - 1);
  } else if (next.week >= 8 && occupiedRoomsNow.length > 0 && rand.chance(0.25)) {
    const majorDefs = Array.isArray(activeData.arcs?.majorEvents) && activeData.arcs.majorEvents.length > 0
      ? activeData.arcs.majorEvents
      : DEFAULT_MAJOR_EVENTS;
    const hasB1 = Array.isArray(next.communal?.B1) && next.communal.B1.length > 0;
    const hasR = Array.isArray(next.communal?.R) && next.communal.R.length > 0;
    const weightedPool = [];
    for (const def of majorDefs) {
      if (def.id === 'rooftop_festival' && next.week < 96 && !hasR) continue;
      if (def.id === 'lottery_frenzy' && (next.week % 2) === 0) continue; // start on odd weeks (1/3) so draw lands on draw weeks (2/4)
      weightedPool.push(def);
      if (def.id === 'lottery_frenzy' && (next.week % 2) === 1) weightedPool.push(def);
      if (def.id === 'flood_soi9' && (season.isRainy || hasB1)) weightedPool.push(def);
      if (def.id === 'flood_soi9' && next.mutator === 'permanent_flood') {
        weightedPool.push(def, def);
      }
    }
    const basePool = weightedPool.length > 0 ? weightedPool : majorDefs;
    // Anti-repeat: avoid picking the exact same majorEvent.id twice in a row when alternatives exist
    const nonRepeatPool = next.lastMajorEventId
      ? basePool.filter((d) => d && d.id !== next.lastMajorEventId)
      : basePool;
    const finalPool = nonRepeatPool.length > 0 ? nonRepeatPool : basePool;
    const pickedMajor = rand.pick(finalPool);
    if (pickedMajor) {
      next.lastMajorEventId = pickedMajor.id;
      next.majorEvent = {
        id: pickedMajor.id,
        title: pickedMajor.title,
        desc: pickedMajor.desc,
        stage: 1,
        maxStages: safeNum(pickedMajor.maxStages, 2),
        startedWeek: next.week,
        pendingChoice: true,
        summary: '',
      };
      if (pickedMajor.id === 'lottery_frenzy') {
        initLotteryFrenzyStage1(next, next.majorEvent);
      } else if (pickedMajor.id === 'share_circle') {
        initShareCircleStage1(next, next.majorEvent);
      } else if (pickedMajor.id === 'pha_pa_unity') {
        initPhaPaUnityStage1(next, next.majorEvent);
      } else if (pickedMajor.id === 'alley_market') {
        initAlleyMarketStage1(next, next.majorEvent);
      }
      if (!next.stats || typeof next.stats !== 'object') next.stats = {};
      next.stats.majorEventsTriggered = safeNum(next.stats.majorEventsTriggered, 0) + 1;
      pushLog(next, `เหตุการณ์ใหญ่ประจำสัปดาห์: ${pickedMajor.title} (เปิดแชทนิติเพื่อเลือกแนวทางรับมือ)`, 'event');
    }
  }

  // Natural heat & pageRisk decay
  const heatDecay = 1.35 + Math.min(0.6, activeIds.length * 0.02);
  const pageDecay = 0.85 + Math.min(0.45, activeIds.length * 0.018);
  next.heat = clamp(Math.round((next.heat - heatDecay) * 10) / 10, 0, 100);
  next.pageRisk = clamp(Math.round((next.pageRisk - pageDecay) * 10) / 10, 0, 100);

  // 3. Romance & births
  tryBuildingRomanceAndBirths(next, hrRng, lifeNotices);

  // v0.3.0: Loft theme slight noise complaint chance + dynamic title sync
  if (next.buildingTheme === 'loft' && occupiedRoomsNow.length > 0 && rand.chance(0.12)) {
    const noisyRm = rand.pick(occupiedRoomsNow);
    for (const m of getRoomActiveMembers(next, noisyRm)) {
      m.mood = clamp(safeNum(m.mood, 50) - 1, 0, 100);
    }
  }
  if (next.buildingTheme === 'tycoon_mansion') {
    next.mapRating = clampMapRating(safeNum(next.mapRating, 4.2), next);
  }
  syncDynamicTitles(next);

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
    pruneParkingAssignments(next);
    const activeAssignedCount = Object.values(next.parking.assignments || {}).filter((pid) => typeof pid === 'string' && pid).length;
    const parkingFeeMonthly = activeAssignedCount > 0
      ? Math.round(activeAssignedCount * clamp(safeNum(next.parking.monthlyFee, DEFAULT_PARKING_FEE), 0, 2000))
      : 0;
    if (parkingFeeMonthly > 0) {
      next.cash = Math.round(safeNum(next.cash, 0) + parkingFeeMonthly);
      next.monthlyF1Income = Math.round(safeNum(next.monthlyF1Income, 0) + parkingFeeMonthly);
      pushLog(next, `เก็บค่าจอดรถ B1 ประจำเดือน (${activeAssignedCount} คัน · +${parkingFeeMonthly.toLocaleString()} บาท)`, 'info');
    }
    const netRentMinusUpkeep = rentTotal - upkeepInfo.total;
    next.cash = Math.round(Math.max(0, next.cash + netRentMinusUpkeep));
    next.stats.totalRentCollected += rentTotal;
    if (upkeepInfo.total > 0) {
      deductions.push({ category: 'upkeep', reason: 'ค่าดูแลตึก/ห้อง/ซ่อมประจำเดือน', amount: upkeepInfo.total });
    }

    const occupiedCount = Object.keys(next.households).length;
    if (next.cash < 1000 && occupiedCount === 0) {
      next.cash += 3500;
      pushLog(next, 'ได้เงินอุดหนุนซ่อมหอพักฉุกเฉิน +3,500', 'info');
    }

    const f1Monthly = Math.round(safeNum(next.monthlyF1Income, 0));
    const bribeMonthly = Math.round(safeNum(next.monthlyBribeIncome, 0));
    const fineMonthly = Math.round(safeNum(next.monthlyFineIncome, 0));
    const staffMonthly = Math.round(safeNum(next.monthlyStaffPaid, 0));
    const eventExpenseMonthly = Math.round(safeNum(next.monthlyEventExpense, 0));
    const soi9Monthly = Math.round(safeNum(next.soi9?.monthIncome, 0));
    const netTotal = Math.round(rentTotal + f1Monthly + soi9Monthly + bribeMonthly + fineMonthly - upkeepInfo.total);

    monthlyReport = {
      month: Math.floor(next.week / 4),
      week: next.week,
      rentTotal,
      f1Monthly,
      soi9Monthly,
      bribeMonthly,
      fineMonthly,
      upkeep: upkeepInfo.total,
      upkeepBreakdown: upkeepInfo,
      staffMonthly,
      eventExpenseMonthly,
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
    if (next.soi9) next.soi9.monthIncome = 0;
    next.monthlyBribeIncome = 0;
    next.monthlyFineIncome = 0;
    next.monthlyStaffPaid = 0;
    next.monthlyEventExpense = 0;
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

  // 5.5 Annual Dorm Awards (every 48 weeks)
  if (next.week % 48 === 0) {
    const awardYear = Math.floor(next.week / 48);
    if (!Array.isArray(next.annualAwards)) next.annualAwards = [];
    const occCount = Object.keys(next.households || {}).length;
    const keycardCount = (next.floors || []).filter((f) => f.hasKeycard).length;
    let award = {
      year: awardYear,
      id: 'people_choice',
      icon: 'star',
      title: 'หอขวัญใจชาวซอย',
      summary: `บริหารหอครบปีที่ ${awardYear} มีห้องเช่า ${occCount} ห้อง บรรยากาศน่าอยู่จนคนทั้งซอยพูดถึง`,
      bonus: 2000,
    };
    if (next.heat >= 50 || next.pageRisk >= 50 || safeNum(next.stats.policeRaids, 0) > 0) {
      award = {
        year: awardYear,
        id: 'notorious_dorm',
        icon: 'flame',
        title: 'หอสุดฉาวประจำปี',
        summary: `ปีที่ ${awardYear} เรื่องเดือดแน่นทั้งซอย แต่ยังยืนหยัดเปิดตึกต่อได้อย่างเหนือชั้น`,
        bonus: 1800,
      };
    } else if (safeNum(next.stats.marriages, 0) + safeNum(next.stats.births, 0) >= 2) {
      award = {
        year: awardYear,
        id: 'cupid_dorm',
        icon: 'trophy',
        title: 'หอกามเทพดีเด่น',
        summary: `ปีที่ ${awardYear} สร้างคู่รักและครอบครัวใหม่ในตึกอย่างอบอุ่น`,
        bonus: 2500,
      };
    } else if (next.heat < 25 && next.pageRisk < 25 && keycardCount >= 1) {
      award = {
        year: awardYear,
        id: 'safe_dorm',
        icon: 'shield',
        title: 'หอปลอดภัยไร้โจร',
        summary: `ปีที่ ${awardYear} รักษาความปลอดภัยและชื่อเสียงหอพักได้ยอดเยี่ยมไร้ที่ติ`,
        bonus: 2400,
      };
    }
    next.annualAwards = [award, ...next.annualAwards].slice(0, 60);
    next.cash = Math.round(next.cash + award.bonus);
    pushLog(next, `รางวัลหอพักประจำปีที่ ${awardYear}: ${award.title} (+${award.bonus.toLocaleString()} บาท)`, 'event');
    if (!next.pendingEvent) {
      next.pendingEvent = {
        type: 'annual_award',
        title: `ประกาศรางวัลหอพักประจำปีที่ ${awardYear}`,
        award,
        text: `${award.title}: ${award.summary} (รับเงินรางวัล +${award.bonus.toLocaleString()} บาท และเก็บถ้วยเข้าหน้าทะเบียนหอแล้ว)`,
        choices: [{ label: 'รับถ้วยรางวัลและเงินโบนัส' }],
      };
    }
  }

  // 5.8 Building-Wide Events (14 events incl. pet & late-game Year 15-60+/Endless) with 6-slot anti-repeat queue
  if (!next.pendingEvent && Object.keys(next.households).length > 0 && next.week >= 4 && rand.chance(0.08)) {
    const curYear = Math.floor((next.week - 1) / WEEKS_PER_YEAR) + 1;
    const hasPetActivity = Boolean(next.dormRules?.allowPets)
      || Object.values(next.rooms || {}).some((r) => r && r.furniture?.pet === 'pet_condo')
      || Object.values(next.persons || {}).some((p) => p && p.status === 'active' && p.secretTrait === 'secret_pet');
    const eligibleBuildingEvents = BUILDING_EVENT_IDS.filter((id) => {
      if (id === 'soi9_pet_contest' && !hasPetActivity) return false;
      if ((id === 'tv_legend_dorm' || id === 'series_shoot_floor') && curYear < 15) return false;
      if (id === 'landlord_assoc_contest' && curYear < 20) return false;
      if ((id === 'soi_outage' || id === 'summer_brownout_crisis') && hasSoi9Project(next, 'cables')) return false;
      if (id === 'alumni_homecoming' && curYear < 15 && (!Array.isArray(next.alumni) || next.alumni.length === 0)) return false;
      return true;
    });
    const recentB = Array.isArray(next.recentBuildingEvents) ? next.recentBuildingEvents : [];
    const bEvPool = eligibleBuildingEvents.filter((id) => id !== next.lastBuildingEventId && !recentB.includes(id));
    const fallbackPool = eligibleBuildingEvents.filter((id) => id !== next.lastBuildingEventId);
    const bEvType = rand.pick(bEvPool.length > 0 ? bEvPool : (fallbackPool.length > 0 ? fallbackPool : eligibleBuildingEvents));
    next.lastBuildingEventId = bEvType;
    next.recentBuildingEvents = [bEvType, ...recentB.filter((x) => x !== bEvType)].slice(0, 6);
    next.pendingEvent = buildBuildingEventPayload(bEvType, next);
  }

  // 6. Mini-Arc trigger
  if (!next.pendingEvent && Object.keys(next.households).length > 0) {
    if (next.activeArc && next.dormRules?.allowPets && PET_BAN_ARC_IDS.has(next.activeArc.arcId)) {
      next.activeArc = null;
    }
    if (next.activeArc?.soi) {
      if (next.week >= safeNum(next.activeArc.nextTriggerWeek, 0)) advanceSoiArc(next);
    } else if (next.activeArc && next.week >= next.activeArc.nextTriggerWeek) {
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
        if (next.dormRules?.allowPets && (PET_BAN_ARC_IDS.has(a.id) || a.forbidWhenAllowPets)) return false;
        if (a.skipWhenQuietHours && next.dormRules?.quietHours) return false;
        if (a.requireCommunal && a.requireCommunal.zone && a.requireCommunal.id) {
          const zList = Array.isArray(next.communal?.[a.requireCommunal.zone]) ? next.communal[a.requireCommunal.zone] : [];
          if (!zList.some((it) => it && it.id === a.requireCommunal.id)) return false;
        }
        if (!a.requireSecret) return true;
        return Object.values(next.persons).some((p) => p.status === 'active' && p.secretTrait === a.requireSecret);
      });
      const chosenArc = rand.pick(eligible);
      if (tryStartSoiArc(next)) {
        // a neighbourhood story takes this slot; the legacy arc stays available for later
      } else if (chosenArc) {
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

  if (!next.pendingEvent) tryStartSoi9Event(next);
  tickSecrets(next);

  pushGuestChats(next);

  // 7. Keep applicants topped up & cap unbounded history/archived persons
  ensureApplicantsForVacancy(next);
  if (Array.isArray(next.recentBubbles) && next.recentBubbles.length > 30) {
    next.recentBubbles = next.recentBubbles.slice(-30);
  }
  if (next.week % 12 === 0) {
    pruneArchivedPersons(next);
  }

  // 7.5 v0.3.3: Non-blocking Decade Milestones (Years 10 / 20 / 30 / 40 / 50)
  const decadeTriggered = processDecadeMilestones(next);

  // 7.8 v0.3.4: Track bankrupt weeks when cash is negative after weekly settlement
  if (Number.isFinite(next.cash) && next.cash < 0) {
    next.stats.bankruptWeeks = safeNum(next.stats.bankruptWeeks, 0) + 1;
  }

  // 8. v0.3.4: Evaluate 6 Endings (Bad Ending every week; 5 Main Endings at Year 60 / week >= 240)
  const triggeredEnding = evaluateEnding(next);
  if (triggeredEnding) {
    next.endingReached = triggeredEnding;
    pushLog(next, `หนังสือพิมพ์ซอย 9 ฉบับพิเศษ: ${triggeredEnding.title}`, 'event');
  }

  pruneParkingAssignments(next);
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
      deductions,
      pendingEvent: next.pendingEvent,
      decadeTriggered,
      endingReached: triggeredEnding,
    },
  };
}

/**
 * v0.3.3: Safely prune unlinked alumni/passed persons beyond cap (40) so saves stay compact
 * over 240-320 weeks without ever deleting active/waiting_room persons or any family tree member.
 */
function pruneArchivedPersons(state) {
  if (!state || !state.persons || typeof state.persons !== 'object') return;
  const persons = state.persons;
  const referenced = new Set();
  for (const p of Object.values(persons)) {
    if (!p) continue;
    if (p.partnerId) referenced.add(p.partnerId);
    if (Array.isArray(p.parentIds)) {
      for (const pid of p.parentIds) {
        if (pid) referenced.add(pid);
      }
    }
  }
  const unlinkedArchived = [];
  for (const [id, p] of Object.entries(persons)) {
    if (!p) continue;
    if (p.status === 'active' || p.status === 'waiting_room') continue;
    const hasOwnLinks = Boolean(p.partnerId) || (Array.isArray(p.parentIds) && p.parentIds.length > 0);
    if (hasOwnLinks || referenced.has(id)) continue;
    unlinkedArchived.push(id);
  }
  const MAX_UNLINKED_ARCHIVED = 40;
  if (unlinkedArchived.length > MAX_UNLINKED_ARCHIVED) {
    const toRemove = unlinkedArchived.slice(0, unlinkedArchived.length - MAX_UNLINKED_ARCHIVED);
    for (const rid of toRemove) {
      delete persons[rid];
    }
  }
}

const DECADE_MILESTONE_TEXTS = Object.freeze({
  10: (bonus, gen) => `ครบรอบ 10 ปีหอซอย 9! รับเงินขวัญถุง ${bonus.toLocaleString()} บาท อารมณ์ตึกดีขึ้น (+2) ลดเพจแฉ (-2) · ลูกหลานรุ่นที่ ${gen}`,
  20: (bonus, gen) => `ครบรอบ 20 ปีหอซอย 9! รับเงินขวัญถุง ${bonus.toLocaleString()} บาท ทั้งตึกยังอยู่กันเหนียวแน่น · ลูกหลานรุ่นที่ ${gen}`,
  30: (bonus, gen) => `ครบรอบ 30 ปีหอซอย 9! รับเงินขวัญถุง ${bonus.toLocaleString()} บาท ก้าวสู่ตำนานประจำย่าน · ลูกหลานรุ่นที่ ${gen}`,
  40: (bonus, gen) => `ครบรอบ 40 ปีหอซอย 9! รับเงินขวัญถุง ${bonus.toLocaleString()} บาท ชื่อเสียงข้ามรุ่นทั่วซอย · ลูกหลานรุ่นที่ ${gen}`,
  50: (bonus, gen) => `ครบรอบ 50 ปีหอซอย 9! รับเงินขวัญถุง ${bonus.toLocaleString()} บาท กึ่งศตวรรษแห่งความผูกพัน · ลูกหลานรุ่นที่ ${gen}`,
});

/**
 * v0.3.3: Non-blocking Decade Milestones (Years 10, 20, 30, 40, 50).
 */
export function processDecadeMilestones(state) {
  if (!state || typeof state !== 'object') return null;
  if (state.endingReached) return null;
  if (safeNum(state.heat, 0) >= 100 || safeNum(state.pageRisk, 0) >= 100 || safeNum(state.cash, 0) < BANKRUPTCY_LIMIT) {
    return null;
  }
  if (!Array.isArray(state.decadeMilestonesSeen)) state.decadeMilestonesSeen = [];
  if (!Array.isArray(state.decadeReports)) state.decadeReports = [];

  const currentYear = Math.floor(safeNum(state.week, 1) / WEEKS_PER_YEAR);
  let lastTriggered = null;

  for (const mYear of DECADE_MILESTONE_YEARS) {
    if (currentYear < mYear) continue;
    if (state.decadeMilestonesSeen.includes(mYear)) continue;

    const bonus = Math.min(15000, 2500 * Math.floor(mYear / 10));
    state.cash = Math.max(0, Math.round(safeNum(state.cash, 0) + bonus));
    const activePersons = Object.values(state.persons || {}).filter((p) => p && p.status === 'active');
    for (const p of activePersons) {
      p.mood = clamp(safeNum(p.mood, 70) + 2, 0, 100);
    }
    state.pageRisk = clamp(Math.round((safeNum(state.pageRisk, 0) - 2) * 10) / 10, 0, 100);

    const colProg = getCollectionProgress(state);
    const famRes = buildFamilyTrees(state);
    const multiGenTrees = (famRes.trees || []).filter((t) => safeNum(t.generationCount, 0) >= 2).length;
    const maxTreeGen = (famRes.trees || []).reduce((mx, t) => Math.max(mx, safeNum(t.generationCount, 0)), 0);
    const maxGen = maxTreeGen > 0 ? maxTreeGen : (activePersons.length > 0 ? 1 : 0);

    const reportEntry = {
      year: mYear,
      week: Math.max(1, Math.floor(safeNum(state.week, 1))),
      cash: state.cash,
      mapRating: Math.round(clamp(safeNum(state.mapRating, 4.2), 1.0, 5.0) * 100) / 100,
      collectionCount: safeNum(colProg.unlockedCount, 0),
      activeTenants: activePersons.length,
      familyTrees: multiGenTrees,
      maxGen,
    };
    state.decadeMilestonesSeen.push(mYear);
    state.decadeReports = [...state.decadeReports, reportEntry].slice(-10);

    const formatter = DECADE_MILESTONE_TEXTS[mYear] || DECADE_MILESTONE_TEXTS[10];
    const msgText = formatter(bonus, Math.max(1, maxGen));
    pushChat(state, {
      kind: 'praise',
      senderName: `หมุดครบรอบปีที่ ${mYear}`,
      text: msgText,
      threadStatus: 'resolved',
      meta: { decadeYear: mYear, bonus, maxGen },
    });
    pushLog(state, msgText, 'event');
    lastTriggered = reportEntry;
  }

  return lastTriggered;
}

/**
 * v0.3.3: Compute total building net worth (cash + purchased themes + prestige props).
 */
export function computeNetWorth(state) {
  if (!state || typeof state !== 'object') return 0;
  let total = Math.round(safeNum(state.cash, 0));
  const ownedThemes = new Set(Array.isArray(state.unlockedThemes) ? state.unlockedThemes : []);
  for (const th of getBuildingThemesCatalog()) {
    if (th && ownedThemes.has(th.id) && safeNum(th.cost, 0) > 0) {
      total += Math.round(safeNum(th.cost, 0));
    }
  }
  const ownedProps = state.prestigeProps || {};
  for (const pr of getPrestigePropsCatalog()) {
    if (pr && ownedProps[pr.id] && safeNum(pr.cost, 0) > 0) {
      total += Math.round(safeNum(pr.cost, 0));
    }
  }
  total += getSoi9Value(state, activeData.soi9);
  return Number.isFinite(total) ? total : 0;
}

/**
 * v0.3.3: Start a new game with an optional New Game+ challenge mutator.
 */
export function startNewGameWithMutator(mutatorId = null, seed = Date.now(), customDormName = null) {
  const validMut = VALID_MUTATORS.includes(mutatorId) ? mutatorId : null;
  return createInitialState({ seed, mutator: validMut, customDormName });
}

/**
 * v0.3.3: Evaluate 6 Endings (1 Bad Ending checked every week + 5 Year-60 Endings at week >= 240).
 * Pure read-only evaluation (does NOT mutate state or consume RNG).
 */
export function evaluateEnding(state) {
  if (!state || typeof state !== 'object') return null;
  if (state.endlessMode || state.endingReached) return null;

  const catalog = getEndingsCatalog();
  const findEnding = (id) => catalog.find((e) => e && e.id === id) || DEFAULT_ENDINGS.find((e) => e.id === id);

  const activePersons = Object.values(state.persons || {}).filter((p) => p && p.status === 'active');
  const activeTenants = activePersons.length;
  const avgMood = activeTenants > 0
    ? Math.round(activePersons.reduce((sum, p) => sum + safeNum(p.mood, 70), 0) / activeTenants)
    : 70;
  const colProg = getCollectionProgress(state);
  const famRes = buildFamilyTrees(state);
  const multiGenTrees = (famRes.trees || []).filter((t) => safeNum(t.generationCount, 0) >= 2).length;
  const maxTreeGen = (famRes.trees || []).reduce((mx, t) => Math.max(mx, safeNum(t.generationCount, 0)), 0);
  const maxGen = maxTreeGen > 0 ? maxTreeGen : (activeTenants > 0 ? 1 : 0);
  const staffCount = ['guard', 'maid', 'tech'].filter((k) => Boolean(state.staff?.[k])).length;
  const unlockedThemesList = Array.isArray(state.unlockedThemes) ? state.unlockedThemes : ['classic'];
  const unlockedThemes = unlockedThemesList.length;
  const netWorth = computeNetWorth(state);
  const curWeek = Math.max(1, Math.floor(safeNum(state.week, 1)));
  const curYear = Math.max(1, Math.floor((curWeek - 1) / WEEKS_PER_YEAR) + 1);

  const buildPayload = (endingId) => {
    const meta = findEnding(endingId) || DEFAULT_ENDINGS[DEFAULT_ENDINGS.length - 1];
    return {
      id: meta.id,
      title: meta.title,
      badge: meta.badge || `ฉบับพิเศษครบรอบ ${ENDING_TARGET_YEAR} ปี`,
      headline: meta.headline,
      summary: meta.summary,
      canContinueEndless: meta.id === 'shutdown_bad' ? false : Boolean(meta.canContinueEndless !== false),
      week: curWeek,
      stats: {
        cash: Math.round(safeNum(state.cash, 0)),
        netWorth,
        mapRating: Math.round(clamp(safeNum(state.mapRating, 4.2), 1.0, 5.0) * 100) / 100,
        collectionUnlocked: safeNum(colProg.unlockedCount, 0),
        collectionTotal: safeNum(colProg.totalCount, 54),
        collectionPct: safeNum(colProg.pct, 0),
        unlockedThemes,
        staffCount,
        activeTenants,
        familyTrees: multiGenTrees,
        maxGen,
        year: curYear,
        avgMood,
        heat: Math.round(safeNum(state.heat, 0)),
        pageRisk: Math.round(safeNum(state.pageRisk, 0)),
      },
    };
  };

  // 1. Bad Ending (checked every week when !endlessMode)
  const heat = safeNum(state.heat, 0);
  const pageRisk = safeNum(state.pageRisk, 0);
  const cash = safeNum(state.cash, 0);
  if (heat >= 100 || pageRisk >= 100 || cash < BANKRUPTCY_LIMIT) {
    return buildPayload('shutdown_bad');
  }

  // 2..6. Year-60 Main Endings (week >= ENDING_TARGET_WEEK = 240, strict priority order)
  if (curWeek < ENDING_TARGET_WEEK) return null;

  const hasShrineOnR = Array.isArray(state.communal?.R) && state.communal.R.some((it) => it && it.id === 'shrine');
  const legacyResolved = safeNum(state.stats?.legacyEventsResolved, 0);
  if (hasShrineOnR && (state.buildingTheme === 'mu_gold' || (unlockedThemesList.includes('mu_gold') && legacyResolved >= 6))) {
    return buildPayload('mu_empire');
  }

  const shadyCount = safeNum(state.stats?.shadyActionsCount, 0);
  if (heat < 100 && pageRisk < 100 && netWorth >= 1000000 && shadyCount >= 8) {
    return buildPayload('shady_tycoon');
  }

  // 4. Viral Legend (above grand_family so dedicated viral dorms are not swallowed by 60-year family growth)
  const mapRating = safeNum(state.mapRating, 4.2);
  const viralWins = safeNum(state.stats?.viralEventsWon, 0);
  if (
    mapRating >= 4.85
    && viralWins >= 4
    && heat < 20
    && pageRisk < 10
    && (viralWins >= 5 || safeNum(colProg.pct, 0) >= 94)
  ) {
    return buildPayload('viral_legend');
  }

  // 5. Grand Family (dedicated multi-generation family dorm across 60 years)
  const totalBirths = safeNum(state.stats?.births, 0);
  if (maxTreeGen >= 3 && multiGenTrees >= 14 && activeTenants >= 12 && totalBirths >= 16) {
    return buildPayload('grand_family');
  }

  // 6. Default Good Ending (Year-60 stability fallback — never returns null at week >= 240)
  return buildPayload('dream_dorm');
}

/**
 * v0.3.3: Continue playing endlessly after a Year-60 ending (disables future ending triggers).
 * Does NOT consume hrRngState or rngState.
 */
export function continueEndlessMode(state) {
  if (!state || typeof state !== 'object') return { ok: false, error: 'INVALID_STATE', state };
  if (state.endingReached?.id === 'shutdown_bad') {
    return { ok: false, error: 'CANNOT_CONTINUE_SHUTDOWN', state };
  }
  const next = cloneState(state);
  next.endlessMode = true;
  next.endingReached = null;
  pushLog(next, 'เลือกบริหารหอพักต่อแบบไม่จำกัดเวลา (Endless Mode)', 'event');
  return { ok: true, state: next };
}

/**
 * Builds structured multi-generation family trees from state.persons + state.alumni
 * for the Dorm Book "ผังตระกูล" view (Zero-Emoji, decoupled from room IDs).
 */
export function buildFamilyTrees(state) {
  const persons = state?.persons || {};
  const rooms = state?.rooms || {};
  const alumniByPerson = new Map();
  for (const al of state?.alumni || []) {
    if (al?.personId && !alumniByPerson.has(al.personId)) {
      alumniByPerson.set(al.personId, al);
    }
  }

  const roomByHh = new Map();
  for (const r of Object.values(rooms)) {
    if (r?.householdId) roomByHh.set(r.householdId, r);
  }

  const allIds = Object.keys(persons);
  if (allIds.length === 0) return { trees: [], totalLinked: 0 };

  // Build undirected adjacency graph for family components (partnerId + parentIds)
  const adj = new Map();
  const childrenMap = new Map();
  const ensureAdj = (id) => {
    if (!adj.has(id)) adj.set(id, new Set());
    return adj.get(id);
  };
  for (const pid of allIds) {
    ensureAdj(pid);
    const p = persons[pid];
    if (!p) continue;
    if (p.partnerId && persons[p.partnerId]) {
      ensureAdj(pid).add(p.partnerId);
      ensureAdj(p.partnerId).add(pid);
    }
    for (const parId of p.parentIds || []) {
      if (!persons[parId]) continue;
      ensureAdj(pid).add(parId);
      ensureAdj(parId).add(pid);
      if (!childrenMap.has(parId)) childrenMap.set(parId, new Set());
      childrenMap.get(parId).add(pid);
    }
  }

  const visited = new Set();
  const trees = [];

  for (const seedId of allIds) {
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

    // Only include components with at least 2 connected people (couples or parent-child)
    if (comp.length < 2) continue;
    const compSet = new Set(comp);

    // Assign generation indices: founders with no parents in comp = 0, children = max(parentGen) + 1
    const genMap = new Map();
    const roots = comp.filter((id) => {
      const pars = (persons[id]?.parentIds || []).filter((x) => compSet.has(x));
      return pars.length === 0;
    });
    for (const rId of roots) genMap.set(rId, 0);

    let changed = true;
    let guard = 0;
    while (changed && guard < 16) {
      changed = false;
      guard += 1;
      for (const id of comp) {
        const p = persons[id];
        const pars = (p?.parentIds || []).filter((x) => compSet.has(x));
        if (pars.length > 0) {
          const maxPar = pars.reduce((m, pid) => Math.max(m, genMap.has(pid) ? genMap.get(pid) : 0), 0);
          const nextGen = maxPar + 1;
          if (genMap.get(id) !== nextGen) {
            genMap.set(id, nextGen);
            changed = true;
          }
        } else if (!genMap.has(id)) {
          genMap.set(id, 0);
          changed = true;
        }
        // Align partner to the same generation when one has parents and the other married in
        if (p?.partnerId && compSet.has(p.partnerId)) {
          const gA = genMap.get(id) ?? 0;
          const gB = genMap.get(p.partnerId) ?? 0;
          const aligned = Math.max(gA, gB);
          if (genMap.get(id) !== aligned) {
            genMap.set(id, aligned);
            changed = true;
          }
          if (genMap.get(p.partnerId) !== aligned) {
            genMap.set(p.partnerId, aligned);
            changed = true;
          }
        }
      }
    }

    const statusLabelFor = (p, room, al) => {
      if (p.status === 'active' && room) return `ห้อง F${room.floor} ช.${room.slot + 1}`;
      if (p.status === 'waiting_room') return 'รอแยกห้อง';
      if (p.status === 'passed' || al?.reason === 'passed') return 'ล่วงลับ';
      if (p.status === 'moved_out' || al) return 'ย้ายออก';
      return 'อยู่ในหอ';
    };

    const members = comp.map((id) => {
      const p = persons[id];
      const room = p.householdId ? roomByHh.get(p.householdId) || null : null;
      const al = alumniByPerson.get(id) || null;
      const childIds = Array.from(childrenMap.get(id) || []).filter((c) => compSet.has(c));
      return {
        id,
        name: p.name || 'ลูกบ้าน',
        age: Math.floor(safeNum(p.age, al?.ageAtExit ?? 20)),
        status: p.status || (al?.reason === 'passed' ? 'passed' : 'moved_out'),
        statusLabel: statusLabelFor(p, room, al),
        roomId: room?.id || null,
        floor: room?.floor || al?.lastFloor || null,
        look: p.look || null,
        partnerId: (p.partnerId && compSet.has(p.partnerId)) ? p.partnerId : null,
        parentIds: (p.parentIds || []).filter((x) => compSet.has(x)),
        childIds,
        generation: genMap.get(id) ?? 0,
        alumniSummary: al?.summary || null,
      };
    });

    const maxGen = members.reduce((m, x) => Math.max(m, x.generation), 0);
    const generations = [];
    for (let g = 0; g <= maxGen; g += 1) {
      const row = members
        .filter((m) => m.generation === g)
        .sort((a, b) => (a.id < b.id ? -1 : 1));
      if (row.length > 0) generations.push(row);
    }

    // Extract edges (deduplicated partner links + parent->child links)
    const edges = [];
    const seenPartner = new Set();
    for (const m of members) {
      if (m.partnerId) {
        const key = [m.id, m.partnerId].sort().join(':');
        if (!seenPartner.has(key)) {
          seenPartner.add(key);
          edges.push({ type: 'partner', fromId: m.id, toId: m.partnerId });
        }
      }
      if (m.parentIds.length > 0) {
        edges.push({ type: 'child', fromIds: m.parentIds, toId: m.id });
      }
    }

    const founder = generations[0]?.[0] || members[0];
    const parts = String(founder?.name || '').trim().split(/\s+/);
    const surname = parts.length > 1 ? parts[parts.length - 1] : (parts[0] || 'หอซอย 9');

    trees.push({
      id: `fam_${founder.id}`,
      surname,
      size: members.length,
      generationCount: generations.length,
      generations,
      edges,
      members,
    });
  }

  trees.sort((a, b) => (b.generationCount - a.generationCount) || (b.size - a.size));
  const totalLinked = trees.reduce((sum, t) => sum + t.size, 0);
  return { trees, totalLinked };
}
