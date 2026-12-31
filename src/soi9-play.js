/**
 * Rules of the games people play inside a Soi 9 shop: grilling, fortune cards and market news.
 * Pure functions. Picks come from a hash the caller passes in, never from an RNG stream.
 */
import { getActivePairs, getPlacedItems, getPlay, getPlayMeta, getShopItem } from './soi9.js';

const weekOf = (state) => Number(state?.week) || 1;

/** The fortune card that works this week, or null. */
export function getWeekCard(state, data, plot) {
  const { card } = getPlay(plot);
  return card?.week === weekOf(state) ? getPlayMeta(data, plot?.shopId)?.fortune.cards.find((c) => c.id === card.id) || null : null;
}

const cardEffect = (state, data, plot) => getWeekCard(state, data, plot)?.effect || {};

/** Balloon game numbers of this week, with the help of the card. */
export function getDartsRules(state, data, plot) {
  const { darts } = getPlayMeta(data, plot.shopId);
  const fx = cardEffect(state, data, plot);
  return { ...darts, throws: darts.throws + (fx.throws || 0), dollAt: fx.dollAt || darts.dollAt };
}

/** How many neighbours one served wish counts for this week. */
export const getServedStep = (state, data, plot) => cardEffect(state, data, plot).served || 1;

/** The pair the card gives away this week, or null. */
export function getToldPair(state, data, plot) {
  if (!cardEffect(state, data, plot).tellPair) return null;
  return getPlayMeta(data, plot.shopId).pairs.find((x) => !getPlay(plot).finds.includes(x.id)) || null;
}

export function getGrillRules(state, data, plot) {
  const { grill } = getPlayMeta(data, plot.shopId);
  const wide = cardEffect(state, data, plot).golden || 0;
  return { ...grill, golden: [grill.golden[0] - wide, grill.golden[1] + wide] };
}

export const hasGameStall = (data, plot, key) => getPlacedItems(data, plot).includes(getPlayMeta(data, plot?.shopId)?.[key]?.item);

/** Grilling is open as often as the player likes, only sharing with the dorm is weekly. */
export function getGrillStatus(state, data, plot) {
  if (!hasGameStall(data, plot, 'grill')) return { ok: false, reason: 'NO_GRILL' };
  return { ok: true, reason: null, canShare: getPlay(plot).grillWeek !== weekOf(state) };
}

/** One card a week. The falling star opens one more. */
export function getFortuneStatus(state, data, plot) {
  if (!hasGameStall(data, plot, 'fortune')) return { ok: false, reason: 'NO_FORTUNE' };
  const card = getWeekCard(state, data, plot);
  return !card || card.effect.again ? { ok: true, reason: null } : { ok: false, reason: 'CARD_DRAWN' };
}

/** The three cards on the table. At least one is new while the collection is not complete. */
export function getFortuneOptions(state, data, plot, hashOf) {
  const { cards } = getPlayMeta(data, plot.shopId).fortune;
  const isSecond = Boolean(getWeekCard(state, data, plot));
  const mine = getPlay(plot).cards;
  const shuffled = cards
    .filter((c) => !(isSecond && c.effect.again))
    .map((c) => ({ c, h: hashOf(`${state.seed}:${weekOf(state)}:card${isSecond ? 2 : 1}:${c.id}`) }))
    .sort((a, b) => a.h - b.h)
    .map((x) => x.c);
  const out = shuffled.slice(0, 3);
  const fresh = shuffled.find((c) => !mine.includes(c.id));
  if (fresh && !out.includes(fresh)) out[hashOf(`${state.seed}:${weekOf(state)}:spot`) % 3] = fresh;
  return out;
}

/** News the market still has this week. */
export function getNewsStatus(state, data, plot) {
  const news = getPlayMeta(data, plot?.shopId)?.news;
  if (!news) return { left: 0, max: 0, heard: 0 };
  const play = getPlay(plot);
  const max = news.perWeek + (cardEffect(state, data, plot).news || 0);
  const heard = play.newsWeek === weekOf(state) ? play.newsCount : 0;
  return { left: Math.max(0, max - heard), max, heard };
}

/** Who has the next story. The same person tells it wherever it is shown. */
export function getNewsTeller(data, plot) {
  const { tellers } = getPlayMeta(data, plot.shopId).news;
  return tellers[getPlay(plot).news % tellers.length];
}

const firstName = (p) => String(p.name).split(/\s+/)[0];

/**
 * A true story about the dorm: something the player can use. Kinds take turns inside a week.
 * about = { isHiding(person), secretMeta(id), traitMeta(id), floorOf(person) }
 */
export function pickNews(state, data, plot, hash, about) {
  const { news, pairs } = getPlayMeta(data, plot.shopId);
  const people = Object.values(state.persons || {})
    .filter((p) => p?.status === 'active' && p.age >= 15 && about.floorOf(p))
    .sort((a, b) => (a.id < b.id ? -1 : 1));
  const pick = (list) => list[(hash >>> 5) % list.length];
  const unknown = people.flatMap((person) => (person.traits || [])
    .filter((id) => !(person.revealedTraits || []).includes(id) && news.traits[id] && about.traitMeta(id))
    .map((id) => ({ person, id })));
  const hiding = people.filter(about.isHiding);
  const sad = people.filter((p) => p.mood < news.sadBelow);
  const standing = getActivePairs(data, plot).map((x) => x.id);
  const hidden = pairs.filter((x) => !getPlay(plot).finds.includes(x.id) && !standing.includes(x.id));
  const makers = [
    unknown.length > 0 && (() => {
      const { person, id } = pick(unknown);
      return { kind: 'trait', person, traitId: id, text: news.traits[id].replaceAll('{n}', firstName(person)), use: `รู้นิสัย${firstName(person)}เพิ่ม: ${about.traitMeta(id).name}` };
    }),
    hidden.length > 0 && (() => {
      const [a, b] = pick(hidden).items.map((id) => getShopItem(data, plot.shopId, id).name);
      return { kind: 'pair', text: `แม่ค้าแอบคุยกันว่า ${a}กับ${b}ควรได้อยู่ติดกันสักที`, use: 'คู่เด็ดที่ยังไม่เจอ ลองวางดู' };
    }),
    hiding.length > 0 && (() => {
      const person = pick(hiding);
      const floor = about.floorOf(person);
      return { kind: 'secret', text: `เรื่องห้องบนชั้น ${floor} นะ ${about.secretMeta(person.secretTrait).publicHint}`, use: `คนเล่าไม่ยอมบอกว่าห้องไหน ลองสังเกตชั้น ${floor}` };
    }),
    sad.length > 0 && (() => {
      const person = pick(sad);
      return { kind: 'sad', person, text: `เห็น${firstName(person)}ยืนถอนหายใจหน้าแผงหมูปิ้ง สามรอบแล้ว ไม่ซื้อสักไม้`, use: `อารมณ์${firstName(person)}เหลือ ${Math.round(person.mood)} อยู่ชั้น ${about.floorOf(person)}` };
    }),
  ].filter(Boolean);
  if (makers.length === 0) return { kind: 'talk', text: pick(news.talk), use: 'ข่าวนี้ใช้อะไรไม่ได้ แต่ฟังเพลิน' };
  return makers[(getPlay(plot).news + weekOf(state)) % makers.length]();
}
