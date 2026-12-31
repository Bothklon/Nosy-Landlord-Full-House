/**
 * Set dressing of the night market: the far stalls behind the fence, slots that are still being
 * set up, and the things that stand on the floor. Static paper art: no timers, no RNG, no state.
 */
import { el, f, l, at, C, R, RR, circle, paperShape, SHADOWBOX_PALETTE as P } from '../core/scene-kit.js';
import { createPersonGroup } from '../avatar.js';
import { crates, stool, mealTable, lightGradient, lightPool } from './soi9-street-art.js';

const n1 = (v) => Number(v.toFixed(1));
const card = (d, fill, shadow = 1, thickness = 0) => paperShape(d, fill, { shadow, thickness });
const lock = (x, y) => at(x, y, 1, [card(RR(-8, -4, 16, 13, 2.5), P.mustard, 1), l('M-4-4v-4a4 4 0 0 1 8 0v4', P.mustardDark, 2.4)]);

/** Tarp cloth, its fold colour and the rope: every waiting slot gets its own set */
const TARPS = [['#4F86A0', '#F2C14E'], ['#C9743F', '#FFF5DC'], ['#5E9A7C', '#FFF5DC'], ['#A8566B', '#FFF5DC'], ['#5B6FA6', '#F2C14E'], ['#C59A3E', '#A83F49']];

/** Crates under a rope-tied tarp, some goods still peek out. */
function tarpPile([cloth, rope], fruit) {
  return [
    crates(-34, 0, [fruit, fruit], 0.86), crates(40, 0, [P.leafLight], 0.8),
    card('M-46-4V-54q6-28 32-24q14-18 32-6q24-4 28 26V-8l-9-5-10 7-11-7-12 7-12-8-12 8-13-6z', cloth, 2, 2),
    f('M-26-8q-4-36 8-68l6-3q-8 40-5 72zM20-8q6-38-4-74l6 1q14 38 9 72z', P.navyNight, { opacity: 0.2 }),
    f('M-40-52q6-20 24-20q-14 8-16 34z', '#fff', { opacity: 0.2 }),
    l('M-46-36Q0-24 46-38M-10-80q6 40 0 72', rope, 2.2), lock(26, -62),
  ];
}

/** Folded food cart that waits for its owner. */
function sleepingCart([cloth, rope]) {
  return [
    f(R(-3, -128, 4, 74), P.woodDark), card('M-3-132Q8-100 6-66H-9Q-11-100-3-132z', cloth, 2), l('M-9-88H6M-8-76H6', rope, 2),
    f(R(-48, -92, 4, 60) + R(43, -92, 4, 60), P.woodDark), card('M-54-96H53l4 9H-58z', '#8C96A4', 1),
    f(R(-44, -86, 87, 30), '#24344F', { opacity: 0.45 }), f(C(-30, -60, 5) + C(-19, -60, 5) + C(-25, -67, 5), P.mustard), f(R(8, -76, 9, 18) + R(21, -72, 9, 14), P.creamCore),
    card(RR(-52, -56, 104, 42, 4), cloth, 2, 2), f(R(-46, -48, 92, 4), rope, { opacity: 0.8 }),
    circle(-30, -8, 10, P.navyDeep), circle(-30, -8, 4, P.creamCore), circle(30, -8, 10, P.navyDeep), circle(30, -8, 4, P.creamCore), l('M52-46h9', P.woodDark, 3.4), lock(33, -72),
  ];
}

const BUILDER = { gender: 'm', skin: 2, head: 'round', hair: 'short', back: 'none', hc: '#2c221e', top: '#e5a93c', bottom: '#384659', skirt: 0, glasses: 0, acc: 'cap', prop: 'none' };

/** A frame with half a roof: the vendor is still setting up. */
function tentInProgress([cloth, rope]) {
  const who = el('g', { transform: 'translate(-20 -6) scale(0.46)' });
  who.appendChild(createPersonGroup(BUILDER, 'happy', false));
  return [
    f(R(-50, -112, 4, 112) + R(46, -112, 4, 112) + R(-50, -112, 100, 4), '#9AA6B2'), l('M-48-70L-10-110M48-70L10-110', '#7E8B99', 2.4),
    card('M-54-116L-40-136H12L6-110q-10 10-20 2q-12 10-22 1q-9 8-18-3z', cloth, 2), f('M-30-136h12l-6 28q-6 5-13 1zM-2-136h12l-5 26q-5 5-11 1z', rope, { opacity: 0.85 }),
    l('M8-112q12 24 6 48', rope, 1.8), who,
    // Rolled cloth and a ladder
    l('M20 0L30-84M40 0L34-84M23-22H39M25-42H37M28-62H36', P.woodLight, 3), card(RR(4, -14, 34, 11, 5), cloth, 1), circle(9, -8.5, 3.4, rope), lock(30, -92),
  ];
}

/** Slot that opens with a bigger market. The name plate covers y -33 to -9. */
export function buildWaitingSlot(slot) {
  const look = TARPS[slot % TARPS.length];
  if (slot === 2 || slot === 3) return sleepingCart(look);
  if (slot === 1 || slot === 4) return tentInProgress(look);
  return tarpPile(look, slot === 0 ? '#E8853D' : P.coral);
}

/** Roofs of the neighbouring stalls over the board fence. */
export function buildFarStalls(timeOfDay) {
  const tone = {
    morning: [['#D98A80', '#8FB6B4', '#E3BE77', '#9FBF9E'], '#F4E8CE', '#C9D8D2'],
    evening: [['#B9626A', '#6F8794', '#D39A55', '#8C8F7C'], '#F7D9AE', '#FFE1A0'],
    night: [['#6E3F58', '#2F5870', '#7D6748', '#3C6166'], '#7C86A3', '#FFD98A'],
  }[timeOfDay];
  const [cloths, stripe, lamp] = tone;
  const paths = cloths.map(() => '');
  let stripes = '';
  let lamps = '';
  let posts = '';
  for (let i = 0, x = -470; x < 860; i += 1) {
    const w = 58 + ((i * 13) % 22);
    const y = 92 + ((i * 17) % 13);
    const m = x + w / 2;
    if (i % 3 === 1) {
      paths[i % 4] += `M${x} ${y + 12}Q${m - 6} ${y + 8} ${m} ${y - 18}Q${m + 6} ${y + 8} ${x + w} ${y + 12}z`;
      stripes += `M${m - 8} ${y + 11}Q${m - 2} ${y} ${m} ${y - 18}Q${m + 2} ${y} ${m + 8} ${y + 11}z`;
    } else {
      paths[i % 4] += `M${x} ${y + 12}L${x + 8} ${y - 6}H${x + w - 8}L${x + w} ${y + 12}z`;
      for (let k = 0; k < 3; k += 1) stripes += `M${n1(x + 12 + (k * (w - 14)) / 3)} ${y - 6}h7l1 18h-10z`;
    }
    posts += R(x + 6, y + 12, 2.5, 30) + R(x + w - 9, y + 12, 2.5, 30);
    lamps += R(x + 10, y + 14, w - 20, 24);
    x += w + 9;
  }
  return [f(posts, P.woodDark), f(lamps, lamp, { opacity: timeOfDay === 'morning' ? 0.35 : 0.55 }), ...paths.map((d, i) => card(d, cloths[i], 1)), f(stripes, stripe, { opacity: 0.55 })];
}

export const FLOOR_LIGHT = 'soi9-floor-light';

/** Floor of the market: drain covers, power cable, chalk lines and light that falls from the bulbs. */
export function buildFloorArt({ level, isSelling, isRainy, open }) {
  let grate = '';
  for (let x = -600; x < 1000; x += 7) grate += `M${x} 263v7`;
  const out = [
    f(R(-1600, 261, 3600, 11), P.navyNight, { opacity: 0.34 }), l(grate, '#A9B6C6', 1.4, { opacity: 0.45 }),
    l('M-1600 480H-300Q20 474 120 486T300 482T700 488H2000', P.navyNight, 2.6, { opacity: 0.5 }),
    l('M-1600 332H2000M-1600 546H2000', P.creamCore, 2.4, { opacity: 0.35, 'stroke-dasharray': '16 12' }),
  ];
  if (isSelling) {
    out.push(lightGradient(FLOOR_LIGHT));
    for (const [y, strength] of [[300, 0.8], [520, level >= 2 ? 0.8 : 0.5]]) {
      for (const x of [-190, -62, 67, 195, 323, 452, 580]) out.push(lightPool(FLOOR_LIGHT, x, y, 86, 30, strength));
    }
  }
  if (isRainy) {
    let shine = '';
    for (let i = 0; i < 34; i += 1) shine += RR(-90 + ((i * 131) % 560), 246 + ((i * 53) % 370), 14 + ((i * 11) % 30), 1.8, 0.9);
    out.push(f(shine, '#DDF0F4', { opacity: 0.34 }));
    if (isSelling) for (const [x, base, color] of open) out.push(f([0, 1, 2, 3, 4].map((k) => RR(n1(x - 36 + k * 3), base + 20 + k * 6, 72 - k * 7, 3.4, 1.7)).join(''), color, { opacity: 0.42 }));
  }
  return out;
}

const bin = (x, y) => at(x, y, 1, [f('M-12 1a14 3 0 1 0 28 0a14 3 0 1 0-28 0z', P.navyNight, { opacity: 0.24 }), card('M-10-26H10L8 0H-8z', P.leafDark, 1), card(RR(-12, -30, 24, 6, 2), P.leafLight, 1), l('M-4-20v14M4-20v14', P.navyNight, 1.4, { opacity: 0.3 })]);
const cooler = (x, y) => at(x, y, 1, [f('M-19 1a21 3 0 1 0 42 0a21 3 0 1 0-42 0z', P.navyNight, { opacity: 0.24 }), card(RR(-18, -20, 36, 20, 3), '#D9643F', 1), card(RR(-20, -26, 40, 8, 3), P.creamCore, 1), f(R(-12, -14, 24, 4), P.creamCore, { opacity: 0.6 })]);
const cones = (x, y) => at(x, y, 1, [card('M-3-22H3L8-2H-8z', '#E8853D', 1), f('M-5-13H5l1 4H-6z', P.creamCore), card(RR(-11, -3, 22, 4, 1.5), '#C9602F', 1)]);

/** Between the rows: only low things, the shoppers and the plus badges need the room. */
export function buildAisleProps({ level }) {
  return [
    crates(-4, 352, [P.mustard, P.coral], 0.9), crates(394, 350, [P.leafLight, '#E8853D'], 0.9), crates(-70, 356, [P.coral, P.mustard, P.leafLight], 1), crates(462, 356, [P.mustard, P.coral], 1),
    level < 3 ? cones(131, 344) : null, level < 3 ? cones(259, 344) : null,
  ];
}

/** Closest to the player: eating corner on the left, cold drinks and boxes on the right. */
export function buildFrontProps({ level }) {
  return [
    mealTable(42, 590, 1), stool(90, 594, P.coral, 0.95), stool(-4, 598, P.tealMid, 0.95),
    cooler(296, 594), crates(346, 596, level >= 3 ? ['#E8853D', P.leafLight] : [P.coral, P.mustard], 1), bin(384, 600),
    mealTable(-110, 596, 1.1), stool(-160, 598, P.mustard, 1), mealTable(490, 596, 1.1), stool(545, 598, P.coral, 1),
  ];
}
