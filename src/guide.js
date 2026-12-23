/**
 * Player Guide & Non-Blocking 4-Step Coach Card (v0.3.15)
 * - Pure data & preference helpers (zero RNG mutation, zero NLFH1 schema changes, zero emojis).
 * - Never reveals gift code strings; points only to Settings > โค้ดของขวัญซอย 9.
 * - Pulls live numbers from catalog/engine so guide copy always matches game balance.
 */

export const GUIDE_PREFS_KEY = 'nlfh_guide_prefs_v1';

export const GUIDE_TABS = Object.freeze([
  { id: 'start', label: 'ก้าวแรก' },
  { id: 'zones', label: 'ปุ่ม & โซนลับ' },
  { id: 'economy', label: 'เงิน & จัดห้อง' },
  { id: 'drama', label: 'ดราม่า & เซฟ' },
]);

export const GUIDE_VISUAL_PAGES = Object.freeze([
  { id: 'cover', num: 1, title: 'ปกคู่มือเจ้าหอมือใหม่', src: './assets/guide/guide-01-cover.png', alt: 'ปกคู่มือเจ้าหอมือใหม่ หอนี้มีเรื่อง FULL HOUSE' },
  { id: 'start', num: 2, title: '1. เริ่มเปิดหอใน 4 ก้าว', src: './assets/guide/guide-02-start.png', alt: '1. เริ่มเปิดหอใน 4 ก้าว งบตั้งต้น 18,500 บาท และแผนที่ปุ่มล่าง' },
  { id: 'economy', num: 3, title: '2. เวลา ฤดูกาล & สูตรหาเงิน', src: './assets/guide/guide-03-economy.png', alt: '2. เวลา ฤดูกาล และสูตรหาเงินช่วงต้น' },
  { id: 'rules', num: 4, title: '3. จัดห้องให้เข้าขา & กฎคุมหอ', src: './assets/guide/guide-04-rules.png', alt: '3. จัดห้องให้เข้าขา เคมีดี เคมีชน และกฎคุมหอ 3 ข้อ' },
  { id: 'scrutiny', num: 5, title: '4. คุมโดนเพ่งเล็ง & ของใหญ่', src: './assets/guide/guide-05-scrutiny.png', alt: '4. คุมโดนเพ่งเล็ง ตำรวจ นักข่าว ของแต่งหน้าตึก 3 ชิ้น และ 6 ฉากจบ' },
  { id: 'secrets', num: 6, title: '5. ทริคลับ & กันเซฟหาย', src: './assets/guide/guide-06-secrets.png', alt: '5. ทริคลับที่เจ้าหอมักไม่รู้ และวิธีสำรองเซฟ NLFH1.' },
]);

function getSafeStorage(storage) {
  if (storage && typeof storage.getItem === 'function' && typeof storage.setItem === 'function') {
    return storage;
  }
  try {
    if (typeof localStorage !== 'undefined' && localStorage && typeof localStorage.getItem === 'function') {
      return localStorage;
    }
  } catch {}
  return null;
}

export function loadGuidePrefs(storage = null) {
  const defaults = { dismissed: false, completedStep4: false, coachStarted: false };
  const store = getSafeStorage(storage);
  if (!store) return defaults;
  try {
    const raw = store.getItem(GUIDE_PREFS_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return defaults;
    return {
      dismissed: Boolean(parsed.dismissed),
      completedStep4: Boolean(parsed.completedStep4),
      coachStarted: Boolean(parsed.coachStarted),
    };
  } catch {
    return defaults;
  }
}

export function saveGuidePrefs(prefs, storage = null) {
  const store = getSafeStorage(storage);
  if (!store) return false;
  try {
    const payload = {
      dismissed: Boolean(prefs?.dismissed),
      completedStep4: Boolean(prefs?.completedStep4),
      coachStarted: Boolean(prefs?.coachStarted),
    };
    store.setItem(GUIDE_PREFS_KEY, JSON.stringify(payload));
    return true;
  } catch {
    return false;
  }
}

export function isDormEmptyStarter(state) {
  if (!state || typeof state !== 'object') return false;
  const hasStairs2 = (state.floors || []).some((f) => f && Number(f.floor) >= 2 && Boolean(f.hasStairs));
  const hasRoom = Object.keys(state.rooms || {}).length > 0;
  return !hasStairs2 && !hasRoom;
}

/**
 * Computes current 1..4 non-blocking coach step, or null when dismissed/completed.
 * Pure function: never mutates state or RNG.
 */
export function getGuideCoachStep(state, prefs = null) {
  if (!state || typeof state !== 'object') return null;
  if (prefs?.dismissed || prefs?.completedStep4) return null;

  const hasStairs2 = (state.floors || []).some((f) => f && Number(f.floor) >= 2 && Boolean(f.hasStairs));
  const hasRoom = Object.keys(state.rooms || {}).length > 0;
  const hasTenant = Object.keys(state.households || {}).length > 0;

  if (!hasStairs2 && !hasRoom) {
    return {
      step: 1,
      total: 4,
      text: "ขั้น 1/4: แตะ '+ บันได ชั้น 2' ซ้ายมือเพื่อเปิดทางขึ้นชั้นพัก",
      isFinal: false,
    };
  }
  if (hasStairs2 && !hasRoom) {
    return {
      step: 2,
      total: 4,
      text: "ขั้น 2/4: แตะ '+ สร้างห้อง' ที่ชั้น 2 (หรือร้าน F1 ด้านล่างเสริมรายได้)",
      isFinal: false,
    };
  }
  if (hasRoom && !hasTenant) {
    return {
      step: 3,
      total: 4,
      text: "ขั้น 3/4: แตะ 'ใบสมัคร' เพื่อรับลูกบ้าน (หรือกด 1x รอใบสมัครเข้า)",
      isFinal: false,
    };
  }
  return {
    step: 4,
    total: 4,
    text: "ขั้น 4/4: สำเร็จ! แตะ 'บัญชี' ดูรายรับ-จ่าย และเปิด 'คู่มือช่วยเล่น' ในตั้งค่าได้ตลอด",
    isFinal: true,
  };
}

/**
 * Builds the 4 Player Guide tabs using real catalog & engine figures.
 * Strictly zero gift code strings, zero forbidden words, zero emojis.
 */
export function buildGuideSections(state, catalog = {}, helpers = {}) {
  const bCfg = catalog?.BUILDING || {};
  const tiers = catalog?.ROOM_TIERS || {};
  const startCash = Number(bCfg.startingCash ?? 18500);
  const stairCost = Number(bCfg.stairBaseCost ?? 1800);
  const lv1Cost = Number(tiers[1]?.buildCost ?? 3200);
  const lv1Rent = Number(tiers[1]?.baseRent ?? 2300);
  const lv2Rent = Number(tiers[2]?.baseRent ?? 3950);
  const lv3Rent = Number(tiers[3]?.baseRent ?? 5100);
  const furnUpkeep = Number(bCfg.upkeepPerFurniture ?? 110);
  const floorStep = Number(bCfg.progressiveFloorStep ?? 2150);
  const repairBase = Number(bCfg.monthlyRepairBase ?? 350);
  const repairPerRoom = Number(bCfg.monthlyRepairPerRoom ?? 140);
  const weeksPerYear = Number(helpers.weeksPerYear ?? 4);
  const targetYear = Number(helpers.endingTargetYear ?? 60);
  const targetWeek = Number(helpers.endingTargetWeek ?? 240);

  const b1Unlock = typeof helpers.getUnlockStatus === 'function'
    ? helpers.getUnlockStatus(state, 'zone_B1')
    : { unlocked: false, reason: 'ปลดเมื่อมี 4 ห้องขึ้นไป และครบปี 2' };
  const rUnlock = typeof helpers.getUnlockStatus === 'function'
    ? helpers.getUnlockStatus(state, 'zone_R')
    : { unlocked: false, reason: 'ต้องมีห้องพัก 6 ห้องขึ้นไป และมีลิฟต์หรือครบปี 5' };

  const prestigeList = Array.isArray(helpers.prestigeProps) && helpers.prestigeProps.length > 0
    ? helpers.prestigeProps
    : [
        { name: 'ซุ้มประตูซอย 9', cost: 45000 },
        { name: 'แมวกวักยักษ์', cost: 90000 },
        { name: 'ป้ายไฟหอสั่งทำ', cost: 120000 },
      ];

  return {
    start: {
      id: 'start',
      title: 'ก้าวแรกเปิดหอซอย 9',
      items: [
        {
          heading: `1. สร้างบันไดชั้น 2 ก่อน (${stairCost.toLocaleString()} บาท)`,
          body: `เริ่มเกมมีงบตั้งต้น ${startCash.toLocaleString()} บาท ต้องแตะ "+ บันได ชั้น 2" ซ้ายมือก่อนถึงจะวางห้องพักบนชั้น 2 ได้`,
        },
        {
          heading: `2. เปิดห้องพัก Lv.1 (${lv1Cost.toLocaleString()} บาท) & ร้านชั้น 1`,
          body: 'แตะช่องว่างชั้น 2 เพื่อเปิดห้องเช่ารายเดือน และวางร้านส่วนกลาง F1 ด้านล่าง (เช่น มุมกาแฟหรือเครื่องซักผ้า) เพื่อรับเงินเข้ารายสัปดาห์',
        },
        {
          heading: '3. คัดคนเข้าอยู่ในเมนู "ใบสมัคร"',
          body: 'พอมีห้องว่างจะมีผู้สมัครส่งใบเข้ามา กดสัมภาษณ์เช็กพิรุธและต่อรองมัดจำก่อนรับเข้าห้องได้',
        },
        {
          heading: '4. กดเดินเวลา 1x–8x หรือพักได้ทุกเมื่อ',
          body: 'แตะปุ่มเล่น/พักมุมซ้ายบนเพื่อเริ่มเดินเวลา เปิดหน้าต่างหรือสลับแท็บเกมจะหยุดเวลาให้อัตโนมัติ',
        },
      ],
    },
    zones: {
      id: 'zones',
      title: 'หน้าที่ปุ่มหลัก & เงื่อนไขปลดล็อกโซนลับ',
      items: [
        {
          heading: 'แถบสถานะด้านบน (HUD)',
          body: 'ซ้าย: หยุด/เดินเวลา 1x–8x · กลาง: ปี/สัปดาห์/ฤดูกาล · ขวา: สมุดตำนาน 54 รายการ, เลี้ยงกาแฟ และตั้งค่า · การ์ด "เงินหอ" แตะดูบัญชีรายเดือน และ "โดนเพ่งเล็ง" แตะดูเกจตำรวจ/นักข่าว',
        },
        {
          heading: 'แถบเมนูหลักด้านล่าง (#dock)',
          body: 'ตึก & กฎ (ต่อชั้น/ส่วนกลาง/พนักงาน/กฎ/ธีม/ชื่อหอ) · ใบสมัคร (คัดผู้เช่า) · ทะเบียนหอ (รายชื่อ/ผังตระกูล) · แชทนิติ (รับเรื่อง/สืบต้นตอ)',
        },
        {
          heading: `ใต้ดิน B1 (${b1Unlock.unlocked ? 'ปลดล็อกแล้ว' : 'ยังไม่ปลดล็อก'})`,
          body: 'เงื่อนไขปลดล็อก: มีห้องพัก 4 ห้องขึ้นไป และบริหารครบปี 2 (สัปดาห์ที่ 8) — เปิดทางสร้างลานจอดรถ ห้องเก็บของ และห้องคัดแยกขยะในเมนู "ตึก & กฎ > ส่วนกลาง"',
        },
        {
          heading: `ดาดฟ้า R (${rUnlock.unlocked ? 'ปลดล็อกแล้ว' : 'ยังไม่ปลดล็อก'})`,
          body: 'เงื่อนไขปลดล็อก: มีห้องพัก 6 ห้องขึ้นไป และติดลิฟต์อย่างน้อย 1 ชั้น หรือครบปี 5 (สัปดาห์ที่ 20) — เปิดทางสร้างลานตากผ้า สวนลอยฟ้า และศาลพระภูมิในเมนู "ตึก & กฎ > ส่วนกลาง"',
        },
      ],
    },
    economy: {
      id: 'economy',
      title: 'เวลา รายจ่าย & สูตรจัดห้องทำกำไร',
      items: [
        {
          heading: `ปฏิทินหอพัก (${weeksPerYear} สัปดาห์ = 1 ปี · ปี ${targetYear} = ส.${targetWeek})`,
          body: 'เก็บค่าเช่าและหักค่าดูแลทุก 4 สัปดาห์ (1 เดือนเช่า = 1 ปีในเกม) วนครบ 3 ฤดูทุก 48 สัปดาห์ (หน้าร้อนค่าดูแล +12%, หน้าฝนซักผ้า +30%, หน้าหนาวจีบกันไว)',
        },
        {
          heading: `ค่าเช่าห้อง & ค่าดูแล (เฟอร์ฯ ${furnUpkeep} บาท/ชิ้น/ด.)`,
          body: `ค่าเช่าฐาน Lv.1 ${lv1Rent.toLocaleString()} / Lv.2 ${lv2Rent.toLocaleString()} / Lv.3 ${lv3Rent.toLocaleString()} บาท/ด. · เฟอร์นิเจอร์ทุกชิ้นทำกำไรสุทธิบวก · ค่าดูแลชั้น F3+ เพิ่ม ${floorStep.toLocaleString()} บาท/ชั้น และค่าซ่อมฐาน ${repairBase} + ${repairPerRoom} บาท/ห้อง`,
        },
        {
          heading: 'เคมีห้อง & งานช่างแก้ขัดแย้ง',
          body: 'จับคู่คนรักสะอาดหรือโรแมนติกอยู่ติดกันได้โบนัสค่าเช่าและอารมณ์ หากห้องข้างกันมีเสียงดัง/กลิ่น/ตีนหนัก ให้ติดผนังปูนหนา ประตูซีล หรือพื้นซับเสียงแก้ได้ 100%',
        },
        {
          heading: 'ของแต่งหน้าตึก 3 ชิ้นใหญ่',
          body: prestigeList.map((p) => `${p.name} (${Number(p.cost || 0).toLocaleString()} บาท)`).join(' · ') + ' — ซื้อได้ที่ ตึก & กฎ > ธีม & ของแต่ง',
        },
      ],
    },
    drama: {
      id: 'drama',
      title: 'คุมดราม่า กฎหอ & สำรองเซฟไม่ให้หาย',
      items: [
        {
          heading: 'คุมเกจตำรวจ & นักข่าว',
          body: 'แตะ 75% เสี่ยงสายตรวจบุกหรือเพจดังลงแฉ หากแตะ 100% หรือเงินติดลบเกิน -10,000 จะปิดตำนานทันที ใช้กล้องมุมโถง ลุงยาม โต๊ะรับพัสดุ และศาลพระภูมิช่วยลดเกจได้',
        },
        {
          heading: 'บับเบิลขอบแดง & กฎคุมหอ 3 ข้อ',
          body: 'เจอบับเบิลขอบแดงรูปหูบนตัวละครรีบแตะเพื่อแอบฟังเปิดโปงสายเทา · กฎ "อนุญาตสัตว์เลี้ยง" เพิ่มใบสมัคร +15% และรับค่าเช่าห้องมีสัตว์ +250 บาท/ด. โดยไม่โดนปรับข้อหาเลี้ยงสัตว์',
        },
        {
          heading: 'สำรองเซฟ NLFH1. & โค้ดของขวัญซอย 9',
          body: 'คัดลอกรหัสย้ายเครื่อง NLFH1. เก็บไว้ใน ตั้งค่า & เสียง ก่อนเปลี่ยนเครื่องหรือติดตั้งลงหน้าจอโฮม · หากมีโค้ดกิจกรรมสามารถกรอกได้ที่ ตั้งค่า & เสียง > โค้ดของขวัญซอย 9',
        },
      ],
    },
  };
}
