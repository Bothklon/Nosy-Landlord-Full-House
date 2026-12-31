/**
 * Player Guide & Non-Blocking 4-Step Coach Card (v0.3.15)
 * - Pure data & preference helpers (zero RNG mutation, zero NLFH1 schema changes, zero emojis).
 * - Never reveals gift code strings; points only to Settings > โค้ดของขวัญซอย 9.
 * - Pulls live numbers from catalog/engine so guide copy always matches game balance.
 */

export const GUIDE_PREFS_KEY = 'nlfh_guide_prefs_v1';

export const GUIDE_TABS = Object.freeze([
  { id: 'start', label: 'ก้าวแรก' },
  { id: 'zones', label: 'โซนลับ' },
  { id: 'economy', label: 'การเงิน' },
  { id: 'drama', label: 'ดราม่า' },
]);

export const GUIDE_VISUAL_PAGES = Object.freeze([
  {
    id: 'cover',
    num: 1,
    title: 'ก้าวแรกของเจ้าหอซอย 9',
    summary: 'รับช่วงดูแลหอพักซอย 9 ในโหมดเล่นยาวไม่จำกัดปี ขยายตึก คัดลูกบ้าน และปั้นชื่อเสียงให้ติดทำเนียบตำนาน',
    src: './assets/guide/guide-01-cover.png',
    alt: 'ปกคู่มือเจ้าหอมือใหม่ หอนี้มีเรื่อง FULL HOUSE',
  },
  {
    id: 'start',
    num: 2,
    title: '1. เริ่มเปิดหอใน 4 ก้าว',
    summary: 'งบตั้งต้น 18,500 บาท: สร้างบันไดชั้น 2 -> เปิดห้องเช่า Lv.1 -> วางร้านชั้น F1 -> รับคนเข้าอยู่จากเมนูใบสมัคร',
    src: './assets/guide/guide-02-start.png',
    alt: '1. เริ่มเปิดหอใน 4 ก้าว งบตั้งต้น 18,500 บาท และแผนที่ปุ่มล่าง',
  },
  {
    id: 'economy',
    num: 3,
    title: '2. เวลา ฤดูกาล & สูตรหาเงิน',
    summary: 'ทุก 4 สัปดาห์ = 1 ปีเช่า เก็บค่าเช่าพร้อมหักค่าดูแล วางร้าน F1 และเฟอร์นิเจอร์ทำกำไรบวกเพื่อพยุงกระแสเงินสด',
    src: './assets/guide/guide-03-economy.png',
    alt: '2. เวลา ฤดูกาล และสูตรหาเงินช่วงต้น',
  },
  {
    id: 'rules',
    num: 4,
    title: '3. จัดห้องให้เข้าขา & กฎคุมหอ',
    summary: 'จับคู่คนนิสัยเข้ากันให้อยู่ติดกันรับโบนัสค่าเช่า หากเสียงดังหรือกลิ่นแรงให้ติดผนังปูนหนา ประตูซีล หรือพื้นซับเสียง',
    src: './assets/guide/guide-04-rules.png',
    alt: '3. จัดห้องให้เข้าขา เคมีดี เคมีชน และกฎคุมหอ 3 ข้อ',
  },
  {
    id: 'scrutiny',
    num: 5,
    title: '4. คุมโดนเพ่งเล็ง & ของใหญ่',
    summary: 'อย่าให้เกจตำรวจหรือนักข่าวแตะ 75% ใช้ลุงยาม กล้องมุมโถง และศาลพระภูมิช่วยลดเกจ สะสมของแต่งหน้าตึก 3 ชิ้น',
    src: './assets/guide/guide-05-scrutiny.png',
    alt: '4. คุมโดนเพ่งเล็ง ตำรวจ นักข่าว ของแต่งหน้าตึก 3 ชิ้น และ 6 ฉากจบ',
  },
  {
    id: 'secrets',
    num: 6,
    title: '5. ทริคลับ & กันเซฟหาย',
    summary: 'แตะบับเบิลขอบแดงเพื่อแอบฟังเปิดโปงสายเทา และสำรองรหัส NLFH1. หรือเชื่อมเซฟคลาวด์ในตั้งค่ากันเซฟหาย',
    src: './assets/guide/guide-06-secrets.png',
    alt: '5. ทริคลับที่เจ้าหอมักไม่รู้ และวิธีสำรองเซฟ NLFH1.',
  },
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

  const furnList = Array.isArray(catalog?.FURNITURE) ? catalog.FURNITURE : [];
  const furnCount = furnList.length || 18;
  const b1Count = Array.isArray(catalog?.B1_AMENITIES) ? catalog.B1_AMENITIES.length : 6;
  const rCount = Array.isArray(catalog?.R_AMENITIES) ? catalog.R_AMENITIES.length : 6;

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
      title: 'หน้าที่ปุ่มหลัก โซนลับ & สัตว์เลี้ยงซอย 9',
      items: [
        {
          heading: 'แถบสถานะด้านบน (HUD) & เมนูล่าง (#dock)',
          body: 'บน: คุมเวลา 1x–8x, ปฏิทิน, สมุดตำนาน 54 รายการ และตั้งค่า · ล่าง: ตึก & กฎ, ใบสมัคร, ทะเบียนหอ, แชทนิติ · แตะการ์ด "เงินหอ" ดูบัญชีรายเดือนได้ทันที',
        },
        {
          heading: 'แชทนิติ & ปุ่มตอบรับตรงบริบท',
          body: 'แต่ละหมวดในแชทนิติจะมีชุดปุ่มเฉพาะตัว เช่น คำชม/ศิษย์เก่าแวะเยี่ยม (ขอบคุณ, เลี้ยงน้ำ/คูปอง, ปักหมุดรีวิวสัปดาห์ละ 1 ครั้ง), งานดูแลอาคาร/ประวัติห้อง (รับเรื่องดูแลห้อง, สืบต้นตอ), สายข่าวกระซิบ (สืบต้นตอ, ขอบคุณ) และข้อร้องเรียน (ไกล่เกลี่ย, ออกใบเตือน, สลิปปลอบใจ, สืบต้นตอ)',
        },
        {
          heading: `ใต้ดิน B1 (${b1Count} รายการ · ${b1Unlock.unlocked ? 'ปลดล็อกแล้ว' : 'ยังไม่ปลดล็อก'})`,
          body: 'เงื่อนไข: มี 4 ห้องขึ้นไปและครบปี 2 — สร้างลานจอดรถ ห้องเก็บของ คัดแยกขยะ ฟิตเนสใต้ดิน คลังช่าง & ห้องเครื่อง และคาราโอเกะเก็บเสียง อัปเกรดได้ถึง Lv.3 และรื้อคืนเงิน 50% · พื้นที่ไม่พอขุดเพิ่มได้ถึงชั้น B2 และ B3 (มีค่าขุดและค่าดูแลรายเดือน)',
        },
        {
          heading: `ดาดฟ้า R (${rCount} รายการ · ${rUnlock.unlocked ? 'ปลดล็อกแล้ว' : 'ยังไม่ปลดล็อก'})`,
          body: 'เงื่อนไข: มี 6 ห้องขึ้นไปและมีลิฟต์หรือครบปี 5 — สร้างลานตากผ้า สวนลอยฟ้า ศาลพระภูมิ แผงโซลาร์เซลล์ ลานหมูกระทะดาดฟ้า และบ่อปลาคาร์ป & มุมดูดาว (ขยายช่องเพิ่มได้เมื่อขยายตึกด้านข้าง)',
        },
        {
          heading: 'สัตว์เลี้ยงในห้อง 4 แบบ & เจ้าถิ่นประจำซอย 9',
          body: 'ห้องมีสัตว์เลี้ยงหรือติดคอนโดแมวจะเห็นน้องแมวส้ม หมาจิ๋ว กระต่าย หรือเป็ดขาวในห้อง (เปิดกฎอนุญาตสัตว์เลี้ยงน้องจะออกมาเดินชิลและนอนขดตอนดึก) และแตะลูบเจ้าส้ม/เจ้าตูบหน้าหอได้ 2 ครั้ง/สัปดาห์',
        },
      ],
    },
    economy: {
      id: 'economy',
      title: 'เวลา รายจ่าย & สูตรจัดห้องทำกำไร',
      items: [
        {
          heading: `ปฏิทินหอพัก (${weeksPerYear} สัปดาห์ = 1 ปี · ปี ${targetYear} = ส.${targetWeek})`,
          body: 'เก็บค่าเช่าและหักค่าดูแลทุก 4 สัปดาห์ (1 เดือนเช่า = 1 ปีในเกม) วนครบ 3 ฤดูทุก 48 สัปดาห์ (หน้าร้อนค่าดูแล +12% ซึ่งแผงโซลาร์เซลล์ช่วยตัดได้, หน้าฝนซักผ้า +30%, หน้าหนาวหมูกระทะดาดฟ้า +25%)',
        },
        {
          heading: `ค่าเช่าห้อง & เฟอร์นิเจอร์ ${furnCount} ชิ้น (ค่าดูแล ${furnUpkeep} บาท/ชิ้น/ด.)`,
          body: `ค่าเช่าฐาน Lv.1 ${lv1Rent.toLocaleString()} / Lv.2 ${lv2Rent.toLocaleString()} / Lv.3 ${lv3Rent.toLocaleString()} บาท/ด. · เฟอร์นิเจอร์ครบ 8 หมวด (รวมโต๊ะทำงาน โซฟา ทีวี ตู้ปลา มู่ลี่ และคอนโดแมว) ทำกำไรสุทธิบวกทุกชิ้น · ค่าดูแลชั้น F3+ เพิ่ม ${floorStep.toLocaleString()} บาท/ชั้น และซ่อมฐาน ${repairBase}+${repairPerRoom}/ห้อง`,
        },
        {
          heading: 'เคมีห้อง & งานช่างแก้ขัดแย้ง',
          body: 'จับคู่คนรักสะอาดหรือโรแมนติกอยู่ติดกันได้โบนัสค่าเช่าและอารมณ์ หากห้องข้างกันมีเสียงดัง/กลิ่น/ตีนหนัก ให้ติดผนังปูนหนา ประตูซีล หรือพื้นซับเสียงแก้ได้ 100%',
        },
        {
          heading: 'รื้อห้องว่างเพื่อขยายห้อง Lv.2–Lv.3',
          body: 'หากต้องการขยายห้องแต่ติดห้องว่างข้าง ๆ แตะที่ห้องว่างแล้วกด "รื้อห้อง" (หรือกดปุ่มลัด "รื้อห้องข้าง ๆ" ในหน้าขยายห้อง) จะคืนพื้นที่ว่าง 1–3 ช่องพร้อมเงินคืน 50% (รื้อได้เฉพาะห้องว่างเท่านั้น)',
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
          body: 'แตะ 75% เสี่ยงสายตรวจบุกหรือเพจดังลงแฉ หากแตะ 100% หรือเงินติดลบเกิน -10,000 จะปิดตำนานทันที ใช้กล้องมุมโถง ลุงยาม โต๊ะรับพัสดุ ศาลพระภูมิ และบ่อปลาคาร์ปช่วยลดเกจได้',
        },
        {
          heading: 'บับเบิลขอบแดง & กฎคุมหอ 3 ข้อ',
          body: 'เจอบับเบิลขอบแดงรูปหูบนตัวละครรีบแตะเพื่อแอบฟังเปิดโปงสายเทา · กฎ "อนุญาตสัตว์เลี้ยง" เพิ่มใบสมัคร +15% และรับค่าเช่าห้องมีสัตว์ +250 บาท/ด. โดยไม่โดนปรับข้อหาเลี้ยงสัตว์',
        },
        {
          heading: 'เรื่องลับในหอ',
          body: 'ป้ายสีม่วงมุมซ้ายบนบอกว่ามีเรื่องให้สืบ ดูได้สัปดาห์ละ 2 จุด เทียบเบาะแสกับอายุ ชั้น รถ และกะงานของลูกบ้าน แล้วทักให้ถูกคนก่อนครบ 3 สัปดาห์ ทักผิดเรื่องจะหลุดเร็วขึ้น · ตอนทะเลาะกัน แตะของที่ปลิวเพื่อรับ และแตะคนแอบดูเพื่อไล่กลับห้อง ตอนจบที่เจอเก็บไว้ในทะเบียนลูกบ้าน แท็บเรื่องลับ',
        },
        {
          heading: 'เซฟออนไลน์ (Cloud Save) & เกราะสำรองในเครื่อง',
          body: 'สมัครหรือเข้าสู่ระบบที่ ตั้งค่า & เสียง > เซฟออนไลน์ (Cloud Save) เพื่อซิงก์ข้ามเครื่องอย่างปลอดภัย (เทียบเซฟก่อนทับทุกครั้ง) และเกมจะเก็บสำรองหมุนเวียนในเครื่อง (nlfh_save_bak_v1) กู้คืนอัตโนมัติหากเซฟหลักสะดุด',
        },
        {
          heading: 'รหัสย้ายเครื่อง NLFH1. & โค้ดของขวัญซอย 9',
          body: 'คัดลอกรหัสย้ายเครื่อง NLFH1. เก็บไว้ใน ตั้งค่า & เสียง ก่อนเปลี่ยนเครื่องหรือติดตั้งลงหน้าจอโฮม · หากมีโค้ดกิจกรรมสามารถกรอกได้ที่ ตั้งค่า & เสียง > โค้ดของขวัญซอย 9',
        },
      ],
    },
  };
}
