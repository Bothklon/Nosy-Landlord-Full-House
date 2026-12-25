/**
 * Pok Deng (ป็อกเด้งหลังห้อง) — Pure-function Thai card minigame engine.
 * - Full 52-card deck with dedicated deterministic PRNG (0 rngState / hrRngState drift).
 * - Fixed bet tiers (100 / 300 / 500), 3x reserve guard (no negative cash / NaN),
 *   upfront bet escrow (no close-modal dodge), weekly quota (3 hands/week), and police-raid tension.
 */

import { safeNum, clamp, applyPageRiskDelta, chatStableHash } from './engine.js';

export const POKDENG_BETS = Object.freeze([100, 300, 500]);
export const POKDENG_MAX_HANDS_PER_WEEK = 3;
export const POKDENG_RESERVE_MULT = 3;
export const POKDENG_RAID_FINE = 400;

export const POKDENG_SUITS = Object.freeze([
  { id: 'spades', symbol: '♠', color: 'dark' },
  { id: 'hearts', symbol: '♥', color: 'red' },
  { id: 'diamonds', symbol: '♦', color: 'red' },
  { id: 'clubs', symbol: '♣', color: 'dark' },
]);

export const POKDENG_RANKS = Object.freeze(['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K']);

function cardPoint(rank) {
  if (rank === 'A') return 1;
  if (rank === '10' || rank === 'J' || rank === 'Q' || rank === 'K') return 0;
  return Number(rank) || 0;
}

function cardOrder(rank) {
  return POKDENG_RANKS.indexOf(rank) + 1; // 1..13
}

function isFaceCard(rank) {
  return rank === 'J' || rank === 'Q' || rank === 'K';
}

function isStraight3(cards) {
  if (!Array.isArray(cards) || cards.length !== 3) return false;
  const nums = cards.map((c) => cardOrder(c.rank)).sort((a, b) => a - b);
  if (nums[0] + 1 === nums[1] && nums[1] + 1 === nums[2]) return true;
  // Q-K-A straight (1, 12, 13)
  if (nums[0] === 1 && nums[1] === 12 && nums[2] === 13) return true;
  return false;
}

export function buildPokDengDeck(seedNum) {
  const deck = [];
  for (const s of POKDENG_SUITS) {
    for (const r of POKDENG_RANKS) {
      deck.push({
        id: `${r}_${s.id}`,
        rank: r,
        suit: s.id,
        symbol: s.symbol,
        color: s.color,
      });
    }
  }
  // Deterministic Mulberry32 shuffle isolated from game rngState / hrRngState
  let a = (seedNum >>> 0) || 0x9e3779b9;
  const nextRand = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  for (let i = deck.length - 1; i > 0; i -= 1) {
    const j = Math.floor(nextRand() * (i + 1));
    const tmp = deck[i];
    deck[i] = deck[j];
    deck[j] = tmp;
  }
  return deck;
}

export function evaluatePokDengHand(cards) {
  const list = Array.isArray(cards) ? cards : [];
  const count = list.length;
  const points = list.reduce((sum, c) => sum + cardPoint(c?.rank), 0) % 10;
  const sameSuit = count >= 2 && list.every((c) => c.suit === list[0].suit);
  const sameRank2 = count === 2 && list[0].rank === list[1].rank;

  // 2-card Pok 9 / Pok 8
  if (count === 2 && (points === 9 || points === 8)) {
    const mult = (sameSuit || sameRank2) ? 2 : 1;
    const baseLabel = points === 9 ? 'ป็อก 9' : 'ป็อก 8';
    return {
      points,
      isPok: true,
      special: points === 9 ? 'pok9' : 'pok8',
      mult,
      rankTier: points === 9 ? 6 : 5,
      label: mult === 2 ? `${baseLabel} สองเด้ง!` : baseLabel,
    };
  }

  // 3-card special hands
  if (count === 3) {
    const isTong = list[0].rank === list[1].rank && list[1].rank === list[2].rank;
    if (isTong) {
      return { points, isPok: false, special: 'tong', mult: 5, rankTier: 4, label: 'ตอง!' };
    }
    const isYellow = list.every((c) => isFaceCard(c.rank));
    if (isYellow) {
      return { points, isPok: false, special: 'yellow', mult: 3, rankTier: 3, label: 'สามเหลือง!' };
    }
    if (isStraight3(list)) {
      return {
        points,
        isPok: false,
        special: 'straight',
        mult: sameSuit ? 5 : 3,
        rankTier: 2,
        label: sameSuit ? 'สเตรทฟลัช!' : 'เรียง!',
      };
    }
    const mult = sameSuit ? 3 : 1;
    const label = points === 0
      ? 'บอด!'
      : (mult === 3 ? `${points} แต้ม สามเด้ง!` : `${points} แต้ม`);
    return { points, isPok: false, special: null, mult, rankTier: 1, label };
  }

  // Normal 2-card hand
  const mult = (sameSuit || sameRank2) ? 2 : 1;
  const label = points === 0
    ? 'บอด!'
    : (mult === 2 ? `${points} แต้ม สองเด้ง!` : `${points} แต้ม`);
  return { points, isPok: false, special: null, mult, rankTier: 1, label };
}

export function comparePokDengHands(playerEval, dealerEval) {
  if (playerEval.rankTier !== dealerEval.rankTier) {
    return playerEval.rankTier > dealerEval.rankTier ? 'win' : 'lose';
  }
  if (playerEval.rankTier >= 2) {
    // Both Pok 9, both Pok 8, both Tong/Yellow/Straight -> push on same tier
    return 'push';
  }
  if (playerEval.points !== dealerEval.points) {
    return playerEval.points > dealerEval.points ? 'win' : 'lose';
  }
  return 'push';
}

export function getPokDengQuota(state) {
  const curWeek = Math.max(1, Math.floor(safeNum(state?.week, 1)));
  const used = safeNum(state?.pokdengWeek, 0) === curWeek
    ? clamp(Math.floor(safeNum(state?.pokdengHandsThisWeek, 0)), 0, POKDENG_MAX_HANDS_PER_WEEK)
    : 0;
  return {
    used,
    max: POKDENG_MAX_HANDS_PER_WEEK,
    remaining: Math.max(0, POKDENG_MAX_HANDS_PER_WEEK - used),
  };
}

function pickPokDengDealer(state, seq) {
  const occupied = Object.values(state?.rooms || {})
    .filter((r) => r && r.householdId && state.households?.[r.householdId])
    .sort((a, b) => String(a.id).localeCompare(String(b.id)));
  if (occupied.length === 0) return null;
  const h = chatStableHash(`${safeNum(state.seed, 1)}:${safeNum(state.week, 1)}:pd_dealer:${seq}`);
  const rm = occupied[h % occupied.length];
  const hh = state.households[rm.householdId];
  const member = hh?.memberIds?.map((pid) => state.persons?.[pid]).find((p) => p && p.status === 'active') || null;
  return {
    roomId: rm.id,
    personId: member?.id || null,
    name: member?.name || `ลูกบ้านห้อง ${rm.id}`,
  };
}

function clonePlain(obj) {
  return structuredClone(obj);
}

function finalizePokDengSession(next, session) {
  const playerEval = evaluatePokDengHand(session.playerCards);
  const dealerEval = evaluatePokDengHand(session.dealerCards);
  const outcome = comparePokDengHands(playerEval, dealerEval);
  const bet = Math.max(0, Math.round(safeNum(session.bet, 100)));

  let netDelta = 0;
  if (outcome === 'win') {
    const winAmount = bet * playerEval.mult;
    next.cash = Math.round(safeNum(next.cash, 0) + bet + winAmount);
    netDelta = winAmount;
  } else if (outcome === 'push') {
    next.cash = Math.round(safeNum(next.cash, 0) + bet);
    netDelta = 0;
  } else {
    const extraLoss = bet * Math.max(0, dealerEval.mult - 1);
    const actualExtra = Math.min(Math.max(0, Math.round(safeNum(next.cash, 0))), extraLoss);
    next.cash = Math.max(0, Math.round(safeNum(next.cash, 0) - actualExtra));
    netDelta = -(bet + actualExtra);
  }

  // Attention / police raid check
  const handsUsed = Math.max(1, safeNum(next.pokdengHandsThisWeek, 1));
  next.heat = clamp(safeNum(next.heat, 0) + (handsUsed + 1), 0, 100);
  applyPageRiskDelta(next, bet >= 500 ? 2 : 1);
  if (!next.stats || typeof next.stats !== 'object') next.stats = {};
  next.stats.shadyActionsCount = safeNum(next.stats.shadyActionsCount, 0) + 1;

  const raidRoll = chatStableHash(`${next.seed}:${next.week}:pd_raid:${session.seq}:${bet}`) % 100;
  const raidChance = (handsUsed === 1 ? 8 : (handsUsed === 2 ? 20 : 32)) + (bet >= 500 ? 6 : 0);
  const raided = raidRoll < raidChance;
  let raidFine = 0;
  if (raided) {
    raidFine = Math.min(Math.max(0, Math.round(safeNum(next.cash, 0))), POKDENG_RAID_FINE);
    next.cash = Math.max(0, Math.round(safeNum(next.cash, 0) - raidFine));
    next.heat = clamp(safeNum(next.heat, 0) + 5, 0, 100);
    applyPageRiskDelta(next, 4);
  }

  let dealerLine = '';
  if (raided) {
    dealerLine = `ก๊อกๆ! สายตรวจเคาะประตู! เก็บไพ่ซ่อนใต้เตียงด่วน โดนค่าปรับวงแตก -${raidFine.toLocaleString()} บ.`;
  } else if (outcome === 'win') {
    dealerLine = playerEval.isPok
      ? `${playerEval.label}! นิติอย่ากวาดหมดสิ แบ่งตังค์ไว้จ่ายค่าเช่าเดือนนี้ด้วย`
      : `นิติมือขึ้นจัด! รับไป +${netDelta.toLocaleString()} บ. เลี้ยงน้ำแข็งหน่อยนะ`;
  } else if (outcome === 'push') {
    dealerLine = 'ชนเสมอกันเฉย! คืนทุนไปก่อน ตาหน้าค่อยวัดกันใหม่';
  } else {
    dealerLine = playerEval.points === 0
      ? `บอดสนิทเลยนิติ! ตานี้ขอกินคืน ${Math.abs(netDelta).toLocaleString()} บ. ถือว่าลดค่าเช่านะ`
      : `เจ้ามือเข้าทาง! กินเรียบ ${Math.abs(netDelta).toLocaleString()} บ. ตาหน้าแก้มือไหม`;
  }

  return {
    ...session,
    phase: 'settled',
    playerEval,
    dealerEval,
    outcome,
    netDelta,
    raided,
    raidFine,
    dealerLine,
  };
}

/**
 * Start a Pok Deng hand: deducts bet upfront (escrow), enforces 3x reserve & weekly quota, 0 RNG drift.
 */
export function startPokDengHand(state, betAmount = 100) {
  const bet = Math.round(safeNum(betAmount, 100));
  if (!POKDENG_BETS.includes(bet)) {
    return { ok: false, error: 'INVALID_BET', state };
  }
  const quota = getPokDengQuota(state);
  if (quota.remaining <= 0) {
    return { ok: false, error: 'QUOTA_EXCEEDED', state };
  }
  const minReserve = bet * POKDENG_RESERVE_MULT;
  if (safeNum(state?.cash, 0) < minReserve) {
    return { ok: false, error: 'INSUFFICIENT_RESERVE', minReserve, state };
  }

  const next = clonePlain(state);
  const curWeek = Math.max(1, Math.floor(safeNum(next.week, 1)));
  const seq = Math.max(0, Math.floor(safeNum(next.pokdengSeq, 0))) + 1;
  const dealer = pickPokDengDealer(next, seq);
  if (!dealer) {
    return { ok: false, error: 'NO_TENANTS', state };
  }

  next.cash = Math.max(0, Math.round(safeNum(next.cash, 0) - bet));
  next.pokdengWeek = curWeek;
  next.pokdengHandsThisWeek = quota.used + 1;
  next.pokdengSeq = seq;

  const deckSeed = chatStableHash(`${safeNum(next.seed, 1)}:${curWeek}:pd_deck:${seq}:${bet}`);
  const deck = buildPokDengDeck(deckSeed);
  const playerCards = [deck.pop(), deck.pop()];
  const dealerCards = [deck.pop(), deck.pop()];
  const playerEval = evaluatePokDengHand(playerCards);
  const dealerEval = evaluatePokDengHand(dealerCards);

  let session = {
    seq,
    bet,
    dealer,
    deck,
    playerCards,
    dealerCards,
    playerEval,
    dealerEval,
    phase: 'playing',
    outcome: null,
    netDelta: 0,
    raided: false,
    raidFine: 0,
    dealerLine: 'แจกไพ่ครบแล้ว ลุ้นขอบเลยนิติ จะอยู่แค่นี้หรือจั่วใบ 3?',
  };

  if (playerEval.isPok || dealerEval.isPok) {
    session = finalizePokDengSession(next, session);
  }

  return { ok: true, state: next, session };
}

/**
 * Player chooses 'draw' (take 3rd card) or 'stand' (keep 2 cards); dealer draws if < 4 points.
 */
export function resolvePokDengAction(state, session, action) {
  if (!session || session.phase !== 'playing') {
    return { ok: false, error: 'HAND_NOT_ACTIVE', state, session };
  }
  if (action !== 'draw' && action !== 'stand') {
    return { ok: false, error: 'INVALID_ACTION', state, session };
  }

  const next = clonePlain(state);
  const nextSession = clonePlain(session);
  if (action === 'draw' && nextSession.playerCards.length < 3 && nextSession.deck.length > 0) {
    nextSession.playerCards.push(nextSession.deck.pop());
  }

  // Dealer AI: draws 3rd card when holding < 4 points and not Pok
  const dealerNow = evaluatePokDengHand(nextSession.dealerCards);
  if (!dealerNow.isPok && dealerNow.points < 4 && nextSession.dealerCards.length < 3 && nextSession.deck.length > 0) {
    nextSession.dealerCards.push(nextSession.deck.pop());
  }

  const settled = finalizePokDengSession(next, nextSession);
  return { ok: true, state: next, session: settled };
}
