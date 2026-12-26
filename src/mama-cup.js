/**
 * Mama Cup (ศึกต้มมาม่าชิงค่าน้ำฟรี) — Pure-function White Edition minigame engine.
 * - 100% wholesome / zero crime, zero heat increase, zero raid risk.
 * - Dedicated deterministic hash (0 rngState / hrRngState drift).
 * - 3 secret recipes (egg_lava, cheese_bomb, secret_broth), weekly quota (2 rounds/week),
 *   and rewards of dorm-wide mood, lower pageRisk, and small community water-bill savings.
 */

import { safeNum, clamp, chatStableHash, formatRoomNumber, pushChat, pushLog } from './engine.js';

export const MAMA_CUP_MAX_ROUNDS_PER_WEEK = 2;
export const MAMA_CUP_WIN_WATER_BONUS = 150;

export const MAMA_CUP_RECIPES = Object.freeze([
  {
    id: 'egg_lava',
    name: 'ไข่ลาวาเยิ้ม',
    sub: 'สายชัวร์ ชนะง่าย คูปองค่าน้ำ +100 บ.',
    baseScore: 72,
    spread: 22,
    winWaterBonus: 100,
    winMood: 4,
    winPageRisk: -2,
    winHeat: 0,
  },
  {
    id: 'cheese_bomb',
    name: 'ชีสยืดจัดเต็ม',
    sub: 'สายจัดหนัก เสี่ยงกลาง ลุ้น +180 บ.',
    baseScore: 60,
    spread: 41,
    winWaterBonus: 180,
    winMood: 5,
    winPageRisk: -3,
    winHeat: -1,
  },
  {
    id: 'secret_broth',
    name: 'ต้มยำสูตรป้าท้ายซอย',
    sub: 'สายแซ่บ เสี่ยงเส้นอืด ลุ้นใหญ่ +280 บ.',
    baseScore: 54,
    spread: 47,
    winWaterBonus: 280,
    winMood: 7,
    winPageRisk: -4,
    winHeat: -1,
  },
]);

const COOKING_LINES = Object.freeze([
  'น้ำเดือดปุดๆ กลิ่นหอมลอยขึ้นไปถึงชั้น 4!',
  'ใส่เครื่องปรุงหมดซอง คนสามรอบกำลังหนึบ!',
]);

export function getMamaCupQuota(state) {
  const curWeek = Math.max(1, Math.floor(safeNum(state?.week, 1)));
  const used = safeNum(state?.mamaCupWeek, 0) === curWeek
    ? clamp(Math.floor(safeNum(state?.mamaCupRoundsThisWeek, 0)), 0, MAMA_CUP_MAX_ROUNDS_PER_WEEK)
    : 0;
  return {
    used,
    max: MAMA_CUP_MAX_ROUNDS_PER_WEEK,
    remaining: Math.max(0, MAMA_CUP_MAX_ROUNDS_PER_WEEK - used),
  };
}

function pickMamaCupHost(state, seq) {
  const occupied = Object.values(state?.rooms || {})
    .filter((r) => r && r.householdId && state.households?.[r.householdId])
    .sort((a, b) => String(a.id).localeCompare(String(b.id)));
  if (occupied.length === 0) return { roomId: null, roomNo: null, name: 'ลูกบ้านซอย 9' };
  const h = chatStableHash(`${safeNum(state.seed, 1)}:${safeNum(state.week, 1)}:mc_host:${seq}`);
  const rm = occupied[h % occupied.length];
  const roomNo = formatRoomNumber(rm);
  const hh = state.households[rm.householdId];
  const member = hh?.memberIds?.map((pid) => state.persons?.[pid]).find((p) => p && p.status === 'active') || null;
  return {
    roomId: rm.id,
    roomNo,
    name: member ? `${member.name} (ห้อง ${roomNo})` : `ลูกบ้านห้อง ${roomNo}`,
  };
}

/**
 * Play one round of Mama Cup (pure function, 0 RNG drift, 0 heat/raid risk).
 */
export function playMamaCupRound(state, recipeId = 'egg_lava') {
  const recipe = MAMA_CUP_RECIPES.find((r) => r.id === recipeId);
  if (!recipe) {
    return { ok: false, error: 'INVALID_RECIPE', state };
  }
  const hasOccupied = Object.values(state?.rooms || {}).some((r) => r && r.householdId && state.households?.[r.householdId]);
  if (!hasOccupied) {
    return { ok: false, error: 'NO_RESIDENTS', state };
  }
  const quota = getMamaCupQuota(state);
  if (quota.remaining <= 0) {
    return { ok: false, error: 'QUOTA_EXCEEDED', state };
  }

  const next = structuredClone(state);
  const curWeek = Math.max(1, Math.floor(safeNum(next.week, 1)));
  const seq = safeNum(next.mamaCupSeq, 0) + 1;
  next.mamaCupSeq = seq;
  next.mamaCupWeek = curWeek;
  next.mamaCupRoundsThisWeek = quota.used + 1;

  const host = pickMamaCupHost(next, seq);
  const roll = chatStableHash(`${safeNum(next.seed, 1)}:${curWeek}:mc_roll:${seq}:${recipe.id}`);
  const score = clamp(recipe.baseScore + (roll % recipe.spread), 40, 100);
  const cookingLine = COOKING_LINES[(roll >>> 3) % COOKING_LINES.length];

  const activePersons = Object.values(next.persons || {}).filter((p) => p && p.status === 'active');
  let outcome = 'draw_cozy';
  let stamp = 'อร่อยสูสี!';
  let desc = 'เส้นนุ่มกำลังดี กินกันจนหมดหม้อ ตกลงแบ่งค่าน้ำกันคนละครึ่งแบบอบอุ่น';
  let morningChat = 'อิ่มแปล้เลยเมื่อคืน ไว้สิ้นเดือนเปิดหม้อกันใหม่นะ';
  let moodDelta = 3;
  let pageRiskDelta = -1;
  let heatDelta = 0;
  let waterBonus = 0;

  if (score >= 82) {
    outcome = 'win_chef';
    stamp = 'แชมป์หม้อทองคำ!';
    desc = `${recipe.name} หอมเข้มข้นลงตัวสุดๆ ทั้งหอยกนิ้วให้ อารมณ์พุ่งทั้งตึกและเพจซอยเอาไปชม!`;
    morningChat = `เมื่อคืน ${recipe.name} โคตรเด็ด! นิติชิมไปตั้งสองชามแน่ะ`;
    moodDelta = recipe.winMood;
    pageRiskDelta = recipe.winPageRisk;
    heatDelta = recipe.winHeat;
    waterBonus = recipe.winWaterBonus;
  } else if (score < 64) {
    outcome = 'funny_fail';
    stamp = 'ฮาแตกทั้งตึก!';
    desc = 'เผลอคุยเพลินจนเส้นอืดเต็มหม้อ แต่ทุกคนยังช่วยกันซดจนเกลี้ยง ขำกันท้องแข็ง';
    morningChat = 'มาม่าอืดจนกลายเป็นโจ๊กไปแล้ว 555 แต่กินฟรีก็อร่อยหมดแหละ';
    moodDelta = 2;
    pageRiskDelta = 0;
    heatDelta = 0;
    waterBonus = 0;
  }

  for (const p of activePersons) {
    p.mood = clamp(safeNum(p.mood, 50) + moodDelta, 0, 100);
  }
  if (pageRiskDelta !== 0) {
    next.pageRisk = clamp(safeNum(next.pageRisk, 0) + pageRiskDelta, 0, 100);
  }
  if (heatDelta !== 0) {
    next.heat = clamp(safeNum(next.heat, 0) + heatDelta, 0, 100);
  }
  if (waterBonus > 0) {
    next.cash = Math.round(safeNum(next.cash, 0) + waterBonus);
    next.monthlyF1Income = Math.round(safeNum(next.monthlyF1Income, 0) + waterBonus);
  }

  pushChat(next, {
    channel: 'group',
    kind: 'praise',
    senderName: host.name,
    roomId: host.roomId,
    text: morningChat,
    threadStatus: null,
    meta: { whiteEdition: true, mamaCup: true, outcome, recipeId: recipe.id },
  });
  pushLog(
    next,
    `ศึกต้มมาม่าชิงค่าน้ำฟรี (${recipe.name} · ${score} แต้ม): ${stamp} (อารมณ์ +${moodDelta}${pageRiskDelta < 0 ? `, เพจแฉ ${pageRiskDelta}%` : ''}${waterBonus > 0 ? `, คูปองค่าน้ำ +${waterBonus} บ.` : ''})`,
    'event'
  );

  return {
    ok: true,
    state: next,
    session: {
      seq,
      recipeId: recipe.id,
      dishName: recipe.name,
      score,
      cookingLine,
      outcome,
      stamp,
      desc,
      morningChat,
      hostRoomId: host.roomId,
      hostName: host.name,
      moodDelta,
      pageRiskDelta,
      heatDelta,
      waterBonus,
    },
  };
}
