/**
 * Soi 9 neighbourhood rules (pure functions, no DOM, no RNG stream).
 * Shops are plain weekly numbers here, so they keep working while the soi page is closed.
 * All balance values live in data/soi9.json.
 */

export const SOI9_MAX_LEVEL = 5;
export const SOI9_MAX_SLOTS = 12;
/** Save-stable IDs: add new ones at the end, never remove or rename. */
export const SOI9_SHOP_IDS = Object.freeze(['night_market', 'park', 'moto_win', 'clinic', 'bar']);
/** One plot per shop: the plot number is the place of the shop in this list. */
export const SOI9_PLOT_COUNT = SOI9_SHOP_IDS.length;
export const SOI9_PROJECT_IDS = Object.freeze(['street_lights', 'drainage', 'cables', 'arch']);
export const EMPTY_SOI9_DATA = Object.freeze({ landCosts: [], shops: [], projects: [], festivals: [], events: [] });

const num = (v, d = 0) => (Number.isFinite(Number(v)) ? Number(v) : d);
const wholeWeek = (v) => Math.max(0, Math.floor(num(v)));

export function createSoi9State() {
  return {
    plots: Array.from({ length: SOI9_PLOT_COUNT }, () => null),
    projects: [],
    monthIncome: 0,
    lastEventWeek: 0,
    recentEvents: [],
    festivalWeek: 0,
    festivalId: null,
    festivalCount: 0,
  };
}

const cleanIds = (list) => (Array.isArray(list) ? list : []).map((x) => (typeof x === 'string' && /^[a-z][a-z0-9_]{0,31}$/.test(x) ? x : null));

/**
 * What the player did for fun inside a shop. news = stories heard so far, newsWeek + newsCount = this week,
 * grillBest = best round, grillWeek = last week it was shared, cards = fortune cards seen, card = the last one.
 */
const createPlay = () => ({
  finds: [], served: 0, wish: null, playWeek: 0, dolls: [], theme: null,
  news: 0, newsWeek: 0, newsCount: 0, grillBest: 0, grillWeek: 0, cards: [], card: null,
});

function normalizePlay(raw) {
  const p = raw && typeof raw === 'object' ? raw : {};
  const ids = (list) => [...new Set(cleanIds(list))].filter(Boolean).slice(0, 60);
  const w = p.wish;
  const isWish = Boolean(w) && typeof w.personId === 'string' && cleanIds([w.itemId])[0] !== null;
  return {
    finds: ids(p.finds),
    served: wholeWeek(p.served),
    wish: isWish ? { week: wholeWeek(w.week), personId: w.personId, itemId: w.itemId } : null,
    playWeek: wholeWeek(p.playWeek),
    dolls: ids(p.dolls),
    theme: cleanIds([p.theme])[0],
    news: wholeWeek(p.news),
    newsWeek: wholeWeek(p.newsWeek),
    newsCount: wholeWeek(p.newsCount),
    grillBest: wholeWeek(p.grillBest),
    grillWeek: wholeWeek(p.grillWeek),
    cards: ids(p.cards),
    card: cleanIds([p.card?.id])[0] === null ? null : { week: wholeWeek(p.card.week), id: p.card.id },
  };
}

/**
 * Plot values: null = land not bought, else { shopId, level, owned, layout, play }.
 * owned = items paid for, layout = item id (or null) per slot. Item ids are save-stable.
 */
export function normalizeSoi9State(raw) {
  const out = createSoi9State();
  if (!raw || typeof raw !== 'object') return out;
  const plots = Array.isArray(raw.plots) ? raw.plots : [];
  out.plots = SOI9_SHOP_IDS.map((shopId) => {
    const p = plots.find((x) => x && typeof x === 'object' && x.shopId === shopId);
    if (!p) return null;
    const layout = cleanIds(p.layout).slice(0, SOI9_MAX_SLOTS).map((id, i, all) => (all.indexOf(id) === i ? id : null));
    const owned = [...new Set([...cleanIds(p.owned), ...layout])].filter(Boolean).slice(0, 40);
    return { shopId, level: Math.min(SOI9_MAX_LEVEL, Math.max(1, Math.floor(num(p.level, 1)))), owned, layout, play: normalizePlay(p.play) };
  });
  if (Array.isArray(raw.projects)) out.projects = SOI9_PROJECT_IDS.filter((id) => raw.projects.includes(id));
  out.monthIncome = Math.max(0, Math.round(num(raw.monthIncome)));
  out.lastEventWeek = wholeWeek(raw.lastEventWeek);
  if (Array.isArray(raw.recentEvents)) {
    out.recentEvents = raw.recentEvents.filter((x) => typeof x === 'string' && x).slice(0, 5);
  }
  out.festivalWeek = wholeWeek(raw.festivalWeek);
  out.festivalId = typeof raw.festivalId === 'string' ? raw.festivalId : null;
  out.festivalCount = wholeWeek(raw.festivalCount);
  return out;
}

export function isSoi9Untouched(soi9) {
  const s = normalizeSoi9State(soi9);
  return s.plots.every((p) => !p) && s.projects.length === 0 && s.festivalCount === 0;
}

export function getSoi9Plots(state) {
  const plots = state?.soi9?.plots;
  return Array.from({ length: SOI9_PLOT_COUNT }, (_, i) => plots?.[i] || null);
}

export function getSoi9Shops(state) {
  return getSoi9Plots(state)
    .map((p, plotIndex) => (p?.shopId ? { ...p, plotIndex } : null))
    .filter(Boolean);
}

export const getShopMeta = (data, shopId) => (data?.shops || []).find((s) => s.id === shopId) || null;
export const hasSoi9Project = (state, id) => Boolean(state?.soi9?.projects?.includes(id));

/** Land gets dearer with every plot, no matter which one is picked first. */
export function getNextLandCost(state, data) {
  const owned = getSoi9Plots(state).filter(Boolean).length;
  const costs = data?.landCosts || [];
  return owned < SOI9_PLOT_COUNT ? num(costs[owned], 0) : 0;
}

export function getShopLevelCost(data, shopId, level) {
  const meta = getShopMeta(data, shopId);
  if (!meta || level < 1 || level > SOI9_MAX_LEVEL) return 0;
  return Math.round(num(meta.baseCost) * num(data.buildCostSteps?.[level - 1], 1));
}

export function getShopInvested(data, shopId, level) {
  let sum = 0;
  for (let lv = 1; lv <= level; lv += 1) sum += getShopLevelCost(data, shopId, lv);
  return sum;
}

/** Buying a plot opens its shop right away, so the price is the land plus the first level. */
export const getPlotPrice = (state, data, plotIndex) => getNextLandCost(state, data) + getShopLevelCost(data, SOI9_SHOP_IDS[plotIndex], 1);

/* ---------- Things placed inside a shop (same rules for every shop) ---------- */

export const getShopItems = (data, shopId) => getShopMeta(data, shopId)?.items || [];
export const getShopItem = (data, shopId, itemId) => getShopItems(data, shopId).find((x) => x.id === itemId) || null;

/** Level that opens each slot of a shop. An empty list means the shop has no inside yet. */
export const getSlotUnlocks = (data, shopId) => getShopMeta(data, shopId)?.slotUnlock || [];

export function createShopPlot(data, shopId) {
  const starter = getShopMeta(data, shopId)?.starterItem || null;
  return { shopId, level: 1, owned: starter ? [starter] : [], layout: getSlotUnlocks(data, shopId).map((_, i) => (i === 0 ? starter : null)), play: createPlay() };
}

/**
 * New layout after putting an item into a slot (null clears the slot). An item that already
 * stands somewhere else trades places with whatever was here. Returns null when not possible.
 */
export function arrangeLayout(data, plot, slot, itemId) {
  const unlocks = getSlotUnlocks(data, plot?.shopId);
  if (!Number.isInteger(slot) || !(unlocks[slot] <= plot.level)) return null;
  if (itemId !== null && !getShopItem(data, plot.shopId, itemId)) return null;
  const layout = unlocks.map((_, i) => plot.layout?.[i] || null);
  const from = itemId === null ? -1 : layout.indexOf(itemId);
  if (from >= 0) layout[from] = layout[slot];
  layout[slot] = itemId;
  return layout;
}

/** Weekly income of every slot with the reasons behind it, so the page can explain the number. */
export function getSlotReport(data, plot, season = {}) {
  const meta = getShopMeta(data, plot?.shopId);
  const unlocks = getSlotUnlocks(data, plot?.shopId);
  const at = (i) => (unlocks[i] <= plot.level ? getShopItem(data, plot.shopId, plot.layout?.[i]) : null);
  return unlocks.map((unlock, slot) => {
    const item = at(slot);
    const out = { slot, isOpen: unlock <= plot.level, unlock, item, income: 0, seasonPct: 0, links: [] };
    if (!item) return out;
    out.seasonPct = num(item.season?.[season.id]);
    for (const [a, b] of meta.slotPairs || []) {
      if (a !== slot && b !== slot) continue;
      const other = a === slot ? b : a;
      const near = at(other);
      const rule = near && (item.near || []).find((r) => r.with.includes(near.id));
      if (rule) out.links.push({ slot: other, itemId: near.id, pct: num(rule.pct) });
    }
    const pct = Math.max(-90, out.links.reduce((a, x) => a + x.pct, out.seasonPct));
    out.income = Math.round((num(item.income) * num(meta.itemLevelMult?.[plot.level - 1], 1) * (100 + pct)) / 100);
    return out;
  });
}

/* ---------- Things to do inside a shop besides earning (data: shop.play) ---------- */

export const getPlayMeta = (data, shopId) => getShopMeta(data, shopId)?.play || null;
export const getPlay = (plot) => plot?.play || createPlay();

/** Items standing in open slots right now. */
export const getPlacedItems = (data, plot) => getSlotReport(data, plot).filter((r) => r.item).map((r) => r.item.id);

/** Named pairs that stand side by side right now. */
export function getActivePairs(data, plot) {
  const report = getSlotReport(data, plot);
  const pairs = getPlayMeta(data, plot?.shopId)?.pairs || [];
  const near = getShopMeta(data, plot?.shopId)?.slotPairs || [];
  return pairs.filter((x) => near.some(([a, b]) => x.items.includes(report[a].item?.id) && x.items.includes(report[b].item?.id)));
}

/** Looks of the shop with what is still missing to open each one. */
export function getThemeList(data, plot) {
  const play = getPlay(plot);
  const have = { finds: play.finds.length, served: play.served, dolls: play.dolls.length, news: play.news, grill: play.grillBest, cards: play.cards.length };
  const list = (getPlayMeta(data, plot?.shopId)?.themes || []).map((t) => {
    const [[key, need] = [null, 0]] = Object.entries(t.need || {});
    return { ...t, key, needCount: need, have: Math.min(need, have[key] || 0), isOpen: !key || have[key] >= need };
  });
  const chosen = list.find((t) => t.isOpen && t.id === play.theme) || list[0];
  return list.map((t) => ({ ...t, isOn: t === chosen }));
}

export const getThemeId = (data, plot) => getThemeList(data, plot).find((t) => t.isOn)?.id || null;

const shopPeople = (state) => Object.values(state?.persons || {})
  .filter((p) => p?.status === 'active' && num(p.age) >= 6)
  .sort((a, b) => (a.id < b.id ? -1 : 1));

/** The open wish with its person and item, or null when nobody is waiting. */
export function getShopWish(state, data, plot) {
  const wish = getPlay(plot).wish;
  const person = wish && state?.persons?.[wish.personId];
  const item = wish && getShopItem(data, plot.shopId, wish.itemId);
  return person?.status === 'active' && item ? { person, item, week: wish.week } : null;
}

/**
 * Somebody of the dorm longs for a stall that is not out right now. Mostly one from the storage,
 * sometimes a new one. Picked from a hash, never from an RNG stream.
 */
export function pickShopWish(state, data, plot, hash) {
  if (!getPlayMeta(data, plot?.shopId)) return null;
  const placed = getPlacedItems(data, plot);
  const away = getShopItems(data, plot.shopId).filter((x) => !placed.includes(x.id));
  const stored = away.filter((x) => plot.owned.includes(x.id));
  const pool = stored.length > 0 && hash % 4 !== 0 ? stored : away;
  const people = shopPeople(state);
  if (pool.length === 0 || people.length === 0) return null;
  return { week: num(state.week, 1), personId: people[(hash >>> 3) % people.length].id, itemId: pool[(hash >>> 11) % pool.length].id };
}

export const isWishOver = (state, data, plot) => !getShopWish(state, data, plot)
  || num(state.week, 1) - getPlay(plot).wish.week >= num(getPlayMeta(data, plot.shopId)?.wishWeeks, 4);

/** Balloon board of the darts stall: size and the twelve balloons, used by the game and the picture. */
export const DART_BOARD = Object.freeze({
  w: 320, h: 236,
  targets: Object.freeze(Array.from({ length: 12 }, (_, i) => Object.freeze({ x: 52 + (i % 4) * 72, y: 46 + Math.floor(i / 4) * 71, r: 27 }))),
});

/** Can the balloon game be played, and if not, why. */
export function getDartsStatus(state, data, plot) {
  const darts = getPlayMeta(data, plot?.shopId)?.darts;
  if (!darts) return { ok: false, reason: 'NO_GAME' };
  if (!getPlacedItems(data, plot).includes(darts.item)) return { ok: false, reason: 'NO_STALL' };
  return getPlay(plot).playWeek === num(state?.week, 1) ? { ok: false, reason: 'PLAYED' } : { ok: true, reason: null };
}

/** The neighbour who comes along to throw this week. */
export function getDartsFriend(state, hash) {
  const people = shopPeople(state);
  return people.length > 0 ? people[hash % people.length] : null;
}

/** What the soi is worth today: counts in the net worth so spending here never hurts an ending. */
export function getSoi9Value(state, data) {
  const plots = getSoi9Plots(state);
  const land = (data?.landCosts || []).slice(0, plots.filter(Boolean).length).reduce((a, b) => a + num(b), 0);
  const shops = getSoi9Shops(state).reduce((a, s) => a + getShopInvested(data, s.shopId, s.level)
    + (s.owned || []).reduce((b, id) => b + (id === getShopMeta(data, s.shopId)?.starterItem ? 0 : num(getShopItem(data, s.shopId, id)?.cost)), 0), 0);
  const projects = (data?.projects || [])
    .filter((p) => hasSoi9Project(state, p.id))
    .reduce((a, p) => a + num(p.cost), 0);
  return land + shops + projects;
}

export function getShopWeeklyIncome(state, data, plot, season = {}) {
  const meta = getShopMeta(data, plot?.shopId);
  if (!meta) return 0;
  let income = num(meta.income?.[plot.level - 1]) + getSlotReport(data, plot, season).reduce((a, s) => a + s.income, 0);
  if (season.isRainy && meta.rainHurts && !hasSoi9Project(state, 'drainage')) income *= num(data.rainIncomeMult, 1);
  if (hasSoi9Project(state, 'arch')) income *= 1.15;
  return Math.round(income);
}

export const getShopMonthlyUpkeep = (data, shopId, level) => num(getShopMeta(data, shopId)?.upkeep?.[level - 1]);

export function getSoi9MonthlyUpkeep(state, data) {
  return getSoi9Shops(state).reduce((a, s) => a + getShopMonthlyUpkeep(data, s.shopId, s.level), 0);
}

/** Every weekly effect of the current shops and projects as one plain object. */
export function getSoi9Effects(state, data, season = {}) {
  const fx = {
    income: 0, applicants: 0, pageRisk: 0, curbRisk: 0, moodAll: 0, moodNight: 0,
    moodParty: 0, moodQuiet: 0, moodElder: 0, moodLow: 0,
  };
  const calm = hasSoi9Project(state, 'street_lights') ? 0.5 : 1;
  for (const plot of getSoi9Shops(state)) {
    const { shopId, level } = plot;
    fx.income += getShopWeeklyIncome(state, data, plot, season);
    for (const { item } of getSlotReport(data, plot, season)) {
      for (const [key, v] of Object.entries(item?.effects || {})) if (key in fx) fx[key] += num(v);
    }
    const strong = level >= 4;
    if (shopId === 'night_market') {
      fx.moodNight += strong ? 2 : 1;
      fx.moodQuiet -= calm;
    } else if (shopId === 'park') {
      fx.moodAll += strong ? 1.5 : 0.75;
      fx.pageRisk -= 0.2 * level;
    } else if (shopId === 'moto_win') {
      fx.applicants += strong ? 2 : 1;
      fx.curbRisk += 2;
    } else if (shopId === 'clinic') {
      fx.moodElder += strong ? 2 : 1;
      fx.moodLow += strong ? 4 : 2;
    } else if (shopId === 'bar') {
      fx.moodParty += strong ? 2 : 1;
      fx.moodQuiet -= calm;
      fx.pageRisk += (0.6 + 0.2 * level) * calm;
    }
  }
  if (hasSoi9Project(state, 'cables')) fx.applicants += 1;
  fx.pageRisk = Number(fx.pageRisk.toFixed(2));
  return fx;
}

export function getSoi9MoodDelta(person, fx) {
  const traits = person?.traits || [];
  let d = fx.moodAll;
  if (person?.shift === 'night' || traits.includes('night_owl')) d += fx.moodNight;
  if (traits.includes('noisy')) d += fx.moodParty;
  if (traits.includes('quiet')) d += fx.moodQuiet;
  if (num(person?.age) >= 60) d += fx.moodElder;
  if (num(person?.mood, 50) < 35) d += fx.moodLow;
  return d;
}

/** Short lines for the shop card: what this level really does each week. */
export function describeShopEffects(state, data, shopId, level) {
  const calm = hasSoi9Project(state, 'street_lights') ? 0.5 : 1;
  const strong = level >= 4;
  const pct = (v) => `${Number(v.toFixed(1))}%`;
  switch (shopId) {
    case 'night_market': return [`คนกะดึก อารมณ์ +${strong ? 2 : 1}/สัปดาห์`, `คนรักสงบ อารมณ์ -${calm}/สัปดาห์`];
    case 'park': return [`ทั้งหอ อารมณ์ +${strong ? 1.5 : 0.75}/สัปดาห์`, `เพจแฉ -${pct(0.2 * level)}/สัปดาห์`];
    case 'moto_win': return [`มีผู้สมัครเพิ่ม ${strong ? 2 : 1} คน ตอนมีห้องว่าง`, 'ถ้ารถจอดล้นหน้าหอ ความเสี่ยงขึ้นเร็วกว่าเดิม +2'];
    case 'clinic': return [`อายุ 60 ขึ้นไป อารมณ์ +${strong ? 2 : 1}/สัปดาห์`, `คนอารมณ์ต่ำกว่า 35 ฟื้น +${strong ? 4 : 2}/สัปดาห์`];
    case 'bar': return [`สายปาร์ตี้ อารมณ์ +${strong ? 2 : 1} · คนรักสงบ -${calm}/สัปดาห์`, `เพจแฉ +${pct((0.6 + 0.2 * level) * calm)}/สัปดาห์`];
    default: return [];
  }
}

export function getFestivalStatus(state, yearWeeks = 4) {
  const last = num(state?.soi9?.festivalWeek);
  const ready = last === 0 || num(state?.week, 1) - last >= yearWeeks;
  return { ready, weeksLeft: ready ? 0 : yearWeeks - (num(state.week, 1) - last), isOn: last > 0 && num(state?.week, 1) === last };
}

function effectSuffix(c) {
  const parts = [];
  const sign = (v) => (v > 0 ? `+${v.toLocaleString()}` : v.toLocaleString());
  if (c.cash) parts.push(`${sign(c.cash)} บาท`);
  if (c.mood) parts.push(`อารมณ์ ${sign(c.mood)}`);
  if (c.pageRisk) parts.push(`เพจแฉ ${sign(c.pageRisk)}%`);
  if (c.bonusApplicant) parts.push('มีผู้สมัครเพิ่ม');
  return parts.length > 0 ? parts.join(' · ') : 'ไม่เสียอะไร';
}

/**
 * Picks a short shop story from a hash (never from an RNG stream).
 * Bigger shops cause bigger bills: cash amounts grow with the shop level.
 */
export function pickSoi9Event(state, data, hash) {
  const shops = getSoi9Shops(state);
  if (shops.length === 0) return null;
  const last = num(state.soi9.lastEventWeek);
  if (last > 0 && state.week - last < num(data?.eventGapWeeks, 6)) return null;
  if (hash % 3 !== 0) return null;
  const recent = state.soi9.recentEvents || [];
  const open = (data?.events || []).filter((e) => shops.some((s) => s.shopId === e.shop));
  const fresh = open.filter((e) => !recent.includes(e.id));
  const pool = fresh.length > 0 ? fresh : open.filter((e) => e.id !== recent[0]);
  if (pool.length === 0) return null;
  const ev = pool[(hash >>> 4) % pool.length];
  const level = shops.find((s) => s.shopId === ev.shop).level;
  const people = Object.values(state.persons || {})
    .filter((p) => p?.status === 'active' && num(p.age) >= 15)
    .sort((a, b) => (a.id < b.id ? -1 : 1));
  const who = people.length > 0 ? people[(hash >>> 9) % people.length] : null;
  const name = who ? String(who.name).split(/\s+/)[0] : 'คนในซอย';
  return {
    type: 'building_event',
    eventId: `soi9_${ev.id}`,
    title: ev.title,
    text: ev.text.replaceAll('{a}', name),
    choices: ev.choices.map((c) => {
      const cash = Math.round((num(c.cash) * (1 + 0.6 * (level - 1))) / 100) * 100;
      const full = { ...c, cash };
      const subLabel = `(${effectSuffix(full)})`;
      return { ...full, title: c.label, subLabel, label: `${c.label} ${subLabel}` };
    }),
  };
}

/** Who is out in the soi right now. Same week + time of day always gives the same people. */
export function pickSoi9Visitors(state, data, timeOfDay, hashOf, max = 6) {
  const shops = getSoi9Shops(state).filter((s) => getShopMeta(data, s.shopId)?.openAt?.includes(timeOfDay));
  const likes = (p, shopId) => {
    const t = p.traits || [];
    if (shopId === 'night_market') return p.shift === 'night' || t.includes('home_cook') || t.includes('gossip');
    if (shopId === 'park') return p.age < 15 || t.includes('quiet') || t.includes('romantic');
    if (shopId === 'moto_win') return p.jobId === 'delivery_rider';
    if (shopId === 'clinic') return p.age >= 60 || p.mood < 35;
    return p.age >= 20 && (t.includes('noisy') || t.includes('night_owl'));
  };
  const out = [];
  const people = Object.values(state.persons || {})
    .filter((p) => p?.status === 'active' && num(p.age) >= 6 && p.shift !== timeOfDay)
    .map((p) => ({ p, h: hashOf(`${p.id}:${state.week}:${timeOfDay}:soi9`) }))
    .sort((a, b) => a.h - b.h);
  for (const { p, h } of people) {
    if (out.length >= max) break;
    const allowed = shops.filter((s) => s.shopId !== 'bar' || num(p.age) >= 20);
    const liked = allowed.filter((s) => likes(p, s.shopId));
    const pool = liked.length > 0 ? liked : allowed;
    // Roughly one in three just walks past
    const shop = pool.length > 0 && h % 3 !== 0 ? pool[(h >>> 3) % pool.length] : null;
    out.push({ personId: p.id, plotIndex: shop ? shop.plotIndex : null, seed: h });
  }
  return out;
}
