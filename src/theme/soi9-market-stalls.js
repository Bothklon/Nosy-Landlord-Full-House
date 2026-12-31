/**
 * Paper-cut art of the market stalls, one drawing per item id.
 * Box: 116 wide, x from -58 to 58, ground at y = 0. The counter front (y -44 to 0) stays empty
 * for the name plate. Vendors are paper people from the avatar kit.
 */
import { el, f, l, at, C, R, RR, circle, smoke, paperShape, thaiLabel, SHADOWBOX_PALETTE as P } from '../core/scene-kit.js';
import { createPersonGroup } from '../avatar.js';
import { crates, stool } from './soi9-street-art.js';

export const STALL_W = 116;
export const STALL_H = 142;

const n1 = (v) => Number(v.toFixed(1));
const card = (d, fill, shadow = 1, thickness = 0) => paperShape(d, fill, { shadow, thickness });
const box = (x, y, w, h, fill, shadow = 1, r = 2) => card(RR(x, y, w, h, r), fill, shadow);
const steam = (x, y, s = 1.4) => at(x, y, s, [smoke(0, 0, 3)]);

export const person = (gender, skin, hair, back, hc, top, extra = {}) => ({
  gender, skin, head: 'round', hair, back, hc, top, bottom: '#384659', skirt: 0, glasses: 0, acc: 'none', prop: 'none', ...extra,
});

const VENDORS = {
  skewer: person('m', 2, 'short', 'none', '#2c221e', '#d95d47', { acc: 'cap' }),
  noodle: person('f', 1, 'side', 'bun', '#4b3428', '#356b6e'),
  shake: person('f', 0, 'fringe', 'pony', '#6b442c', '#e5a93c', { acc: 'headband' }),
  fruit: person('f', 2, 'parted', 'long', '#2c221e', '#7b8f59'),
  clothes: person('m', 1, 'spiky', 'none', '#7a3b2e', '#5b6fa6', { glasses: 1 }),
  games: person('m', 0, 'side', 'none', '#2a3342', '#d4844a', { acc: 'cap' }),
  fortune: person('f', 3, 'fringe', 'long', '#2a3342', '#b86b82', { acc: 'headband' }),
};

/** Roof colours, cloth behind the stall and roof shape */
const LOOKS = {
  skewer: [P.coral, P.creamCore, '#6B3B3A', 'slope'],
  noodle: [P.tealMid, P.creamCore, '#24505C', 'gable'],
  shake: [P.mustard, P.paperWhite, '#8A6A2E', 'dome'],
  fruit: [P.leafDark, P.leafLight, '#2F6156', 'leaf'],
  seats: [P.peach, P.creamCore, null],
  clothes: ['#5B6FA6', P.creamCore, '#36446E', 'twin'],
  games: ['#D4844A', P.creamCore, '#7A4630', 'circus'],
  fortune: ['#7A4F86', P.mustard, '#4A3058', 'onion'],
};

function vendor(id, x) {
  const who = el('g', { class: 'who bounce', style: `--delay:-${((x + 60) % 23) / 10}s;--u:3px` });
  who.appendChild(createPersonGroup(VENDORS[id], 'happy', false));
  const node = el('g', { class: 'paper-actor', 'data-pose': 'idle', transform: `translate(${x} -20) scale(0.5)` });
  node.appendChild(who);
  return node;
}

/** Scalloped edge every roof ends with (y -118 to -104). */
function valance(a, b) {
  const count = 9;
  const u = STALL_W / count;
  const strip = (odd) => {
    let d = '';
    for (let i = odd; i < count; i += 2) d += `M${n1(-58 + i * u)}-118h${n1(u)}v7q0 7-${n1(u / 2)} 7t-${n1(u / 2)}-7z`;
    return d;
  };
  return [f(R(-54, -106, 112, 8), P.navyNight, { opacity: 0.28 }), card('M-58-118H58V-111H-58z', a, 1), f(strip(0), a), f(strip(1), b)];
}

/** Roof silhouettes, all standing on y = -116: shoppers tell the stalls apart from far away. */
const ROOFS = {
  slope(a, b) {
    const u = STALL_W / 9;
    let d = '';
    for (let i = 1; i < 9; i += 2) d += `M${n1((-58 + i * u) * 0.88)}-140L${n1((-58 + (i + 1) * u) * 0.88)}-140L${n1(-58 + (i + 1) * u)}-117H${n1(-58 + i * u)}z`;
    return [card('M-51-140H51L58-117H-58z', a, 2), f(d, b), f(R(-51, -141, 102, 3), '#fff', { opacity: 0.35 })];
  },
  // Tiled gable of an old noodle shop
  gable: (a, b) => [
    card('M-62-116L-42-143H42L62-116z', a, 2, 1.5), l('M-56-122H56M-51-129H51M-46-136H46', P.navyNight, 1.4, { opacity: 0.28 }), l('M-30-142L-40-117M-12-142L-16-117M12-142L16-117M30-142L40-117', P.navyNight, 1.2, { opacity: 0.2 }),
    card('M-46-147H46l5 6H-51z', b, 1), f(C(-52, -143, 3.4) + C(52, -143, 3.4), b),
  ],
  dome: (a, b) => [card('M-58-116Q-52-150 0-150T58-116z', a, 2), f('M-38-116Q-32-146 0-150Q-14-144-16-116zM38-116Q32-146 0-150Q14-144 16-116z', b), circle(0, -151, 4, P.coral)],
  // Banana leaves over a bamboo frame
  leaf(a, b) {
    let back = '';
    let front = '';
    for (let i = 0; i < 9; i += 1) back += `M${-62 + i * 13.4}-114q0-24 10-31q10 8 10 31q-10 7-20 0z`;
    for (let i = 0; i < 8; i += 1) front += `M${-54 + i * 13.4}-114q0-16 8-22q8 6 8 22q-8 5-16 0z`;
    return [card(back, a, 1), card(front, b, 1), l('M-46-117v-14M-19-117v-14M8-117v-14M35-117v-14', P.creamCore, 1, { opacity: 0.5 })];
  },
  twin: (a, b) => [card('M-60-116Q-35-120-29-149Q-23-120 0-117Q23-120 29-149Q35-120 60-116z', a, 2), f('M-40-117Q-31-126-29-149Q-27-126-18-117zM18-117Q27-126 29-149Q31-126 40-117z', b), f('M-29-149v-8l9 4-9 4zM29-149v-8l9 4-9 4z', P.coral)],
  circus: (a, b) => [card('M-60-116Q-22-122 0-152Q22-122 60-116z', a, 2), f('M-42-118Q-14-126 0-152Q-6-126-16-117zM42-118Q14-126 0-152Q6-126 16-117z', b), f('M0-152v-9l12 4.5-12 4.5z', P.coral)],
  onion: (a, b) => [card('M-58-116Q-60-134-30-134Q-8-136 0-153Q8-136 30-134Q60-134 58-116z', a, 2), l('M-50-121Q-48-130-28-130Q-8-131 0-145Q8-131 28-130Q48-130 50-121', b, 1.8), f(C(-34, -123, 1.6) + C(34, -123, 1.6) + C(-44, -121, 1.1) + C(44, -121, 1.1), b)],
};

/** Lit round sign on the roof, one simple picture per shop. */
const ICONS = {
  skewer: () => [l('M-5 7L5-8', P.woodDark, 1.8), f('M-4.5 1.5l5 3.4 2-3-5-3.4zM-1.6-2.8l5 3.4 2-3-5-3.4z', P.coralDark), f(C(4, -6, 2), P.coralDark)],
  noodle: () => [f('M-8-1H8q0 8-8 8t-8-8z', P.coral), l('M-4-2q0-4 3-4M0-2q0-5 4-5M2-3l6-6', P.woodDark, 1.5)],
  shake: () => [f('M-5-4H5L3.5 8h-7z', P.peach), f('M-6-4q6-7 12 0z', P.leafLight), l('M2-6l3-5', P.coralDark, 1.6)],
  fruit: () => [f('M-8-3H8q0 9-8 9t-8-9z', P.leafDark), f('M-6-3H6q0 7-6 7t-6-7z', P.coral), f(C(-2, 0, 0.9) + C(2, 0, 0.9), P.navyDeep)],
  clothes: () => [f('M-3-7Q0-4 3-7L8-4 6 1 4 0V8H-4V0L-6 1-8-4z', '#5B6FA6')],
  games: () => [f(C(-3, -2, 4.6), P.coral), f(C(4, -3, 4), P.mustardDark), l('M-3 3q1 3 2 5M4 1q-2 4-3 7', P.navyDeep, 1.1)],
  seats: () => [f('M-8-1Q-7-9 0-9T8-1z', P.coral), f(R(-0.8, -2, 1.6, 9), P.woodDark), f(R(-7, 3, 14, 2.4), P.woodWarm)],
  fortune: () => [f('M2-8a8 8 0 1 0 6 11a7 7 0 1 1-6-11z', '#7A4F86'), f(C(4, -2, 1.5), P.mustardDark)],
};

/** Small picture of an item, about 18 x 18 around 0,0. */
export const buildItemIcon = (id) => ICONS[id]?.() || [];

function roofSign(id, isOpen) {
  if (!ICONS[id]) return [];
  return [
    isOpen ? f(C(0, -127, 18), P.warmYellow, { opacity: 0.4 }) : null,
    isOpen ? null : f(C(1.5, -125, 13.5), P.navyNight, { opacity: 0.25 }),
    circle(0, -127, 13.5, P.navyDeep), circle(0, -127, 11.4, isOpen ? P.paperWhite : P.creamCore), at(0, -127, 1, ICONS[id]()),
  ];
}

const roof = (shape, a, b) => [...ROOFS[shape](a, b), ...valance(a, b)];

const counter = (fill) => [box(-57, -47, 114, 47, fill, 2, 3), f(R(-57, -47, 114, 5), P.woodLight)];

function goods(id) {
  switch (id) {
    case 'skewer': {
      let sticks = '';
      let meat = '';
      for (let i = 0; i < 6; i += 1) {
        sticks += `M${2 + i * 9}-52v-17`;
        meat += R(-0.5 + i * 9, -71, 5, 5) + R(-0.5 + i * 9, -65, 5, 5) + R(-0.5 + i * 9, -59, 5, 4);
      }
      return [box(-4, -56, 58, 10, '#4B4F5C'), f(R(0, -57, 50, 3), '#FF9C5A'), l(sticks, P.woodLight, 1.6), f(meat, '#8E4527'), steam(12, -74, 1.7), steam(38, -76, 1.5), f(C(-40, -51, 5) + C(-31, -51, 5) + C(-36, -57, 5), P.paperWhite)];
    }
    case 'noodle':
      return [
        // Glass cabinet, broth pot and bowls
        box(8, -86, 44, 40, P.creamCore), f(R(12, -82, 36, 28), '#BFE1E3'), l('M18-82v13M26-82v16M34-82v12M42-82v15', '#C98A3B', 4), f(R(12, -60, 36, 3), P.woodWarm),
        box(-14, -64, 20, 18, '#B9C0C6'), f(R(-16, -66, 24, 4), '#8E979E'), steam(-6, -70, 1.7),
        f('M-55-56h16q-1 10-8 10t-8-10z', P.coral), f(R(-55, -58, 16, 3), P.creamCore),
      ];
    case 'shake': {
      const cup = (x, c) => [card(`M${x}-66h13l-2 20h-9z`, c, 1), f(`M${x + 1.5}-66q5-9 10 0z`, P.paperWhite), l(`M${x + 8}-70l3-10`, P.coral, 1.8)];
      return [
        ...cup(0, P.coral), ...cup(17, P.mustard), ...cup(34, P.leafLight),
        box(-53, -58, 17, 12, P.navyDeep), card('M-52-58l-2-22h21l-2 22z', '#D9EEF0', 1), f('M-51-60l-1-10h17l-1 10z', P.peach), f(R(-52, -84, 17, 4), P.navyDeep),
      ];
    }
    case 'fruit': {
      const pile = (x, c, d) => [f(C(x, -51, 6) + C(x + 11, -51, 6) + C(x + 22, -51, 6) + C(x + 5.5, -60, 6) + C(x + 16.5, -60, 6) + C(x + 11, -69, 6), c), f(C(x - 1.5, -53, 1.6) + C(x + 9.5, -53, 1.6) + C(x + 4, -62, 1.6) + C(x + 9.5, -71, 1.6), d)];
      return [...pile(-2, '#E8853D', '#FFD9A0'), ...pile(31, P.leafDark, '#BFE3C6'), card('M-56-46q0-16 13-16t13 16z', '#3B8A56', 1), f('M-53-47q0-12 10-12t10 12z', P.coral), f(R(-49, -53, 2, 3) + R(-43, -55, 2, 3) + R(-38, -51, 2, 3), P.navyDeep)];
    }
    case 'clothes': {
      const shirt = (x, c) => card(`M${x}-94l6-4q4 4 8 0l6 4 3 9-5 2v22h-15v-22l-5-2z`, c, 1);
      return [l('M-10-101H54', P.creamCore, 2), shirt(-7, P.coral), shirt(13, P.mustard), shirt(33, P.leafLight), f(R(0, -84, 13, 3) + R(20, -84, 13, 3) + R(40, -84, 13, 3), P.paperWhite, { opacity: 0.7 }),
        box(-56, -70, 17, 24, P.navyDeep), circle(-47.5, -64, 3.5, P.tealSoft), circle(-47.5, -54, 5.5, P.tealSoft), l('M-60-72q-4-5 0-10M-35-72q4-5 0-10', P.mustard, 2),
        f(R(4, -53, 20, 6), P.tealSoft), f(R(28, -53, 22, 6), P.peach)];
    }
    case 'games': {
      const colors = [P.coral, P.mustard, P.tealSoft, P.leafLight, '#B86B82'];
      const out = [box(-8, -103, 62, 54, P.creamCore)];
      for (let r = 0; r < 4; r += 1) for (let c = 0; c < 5; c += 1) if ((r * 5 + c) % 7 !== 3) out.push(circle(-1 + c * 12, -95 + r * 12, 5, colors[(r + c * 2) % 5]));
      // Teddy bear prize
      out.push(f(C(-52, -67, 3.5) + C(-41, -67, 3.5), '#A86A3D'), circle(-46.5, -61, 8, '#C98A52'), f(R(-54, -54, 15, 8), '#C98A52'), f(C(-49.5, -62, 1.2) + C(-43.5, -62, 1.2), P.navyDeep));
      return out;
    }
    case 'fortune':
      return [
        f('M-50-104q12 30-2 58h-6v-58zM50-104q-12 30 2 58h6v-58z', '#9A6BA6'),
        card('M30-92a12 12 0 1 0 8 21a10 10 0 1 1-8-21z', P.mustard, 1), f(C(14, -92, 1.6) + C(48, -96, 1.6) + C(20, -78, 1.2), P.creamCore),
        box(22, -52, 22, 6, P.woodDark), circle(33, -61, 11, P.tealSoft), circle(30, -65, 3.5, P.paperWhite),
        f(R(-2, -55, 9, 9) + R(9, -53, 9, 7), P.creamCore), f(R(1, -53, 3, 5) + R(12, -51, 3, 3), P.coral),
      ];
    default: return [];
  }
}

/** Low goods on the floor in front of the counter, never higher than the name plate allows. */
const FRONT = {
  skewer: () => [stool(-44, 18, P.coral, 0.8), sack(44, 17, '#5A5048', P.navyDeep)],
  noodle: () => [stool(-46, 18, P.tealMid, 0.8), stool(-24, 20, P.coral, 0.8), crates(42, 18, [P.leafLight], 0.62)],
  shake: () => [crates(-42, 18, ['#E8853D'], 0.66), crates(42, 18, [P.mustard], 0.66)],
  fruit: () => [crates(-40, 19, [P.mustard], 0.72), crates(0, 20, [P.coral], 0.72), crates(40, 19, [P.leafLight], 0.72)],
  clothes: () => [basket(-40, 18, [P.coral, P.tealSoft]), basket(0, 20, [P.mustard, P.creamCore]), basket(40, 18, ['#B86B82', P.leafLight])],
  games: () => [basket(-42, 18, [P.mustard, P.coral]), f(C(24, 14, 6), P.coral), f(C(36, 16, 6), P.tealSoft), f(C(48, 13, 6), P.mustard), f(C(22, 12, 1.6) + C(34, 14, 1.6) + C(46, 11, 1.6), '#fff', { opacity: 0.8 })],
  fortune: () => [candle(-46, 18), candle(-36, 21), stool(0, 20, '#7A4F86', 0.8), candle(38, 21), candle(48, 18)],
};

function sack(x, y, fill, coal) {
  return at(x, y, 1, [f('M-13 1a14 3 0 1 0 28 0a14 3 0 1 0-28 0z', P.navyNight, { opacity: 0.22 }), f(C(-5, -15, 4) + C(1, -17, 4) + C(6, -15, 4), coal), card('M-11 0q-4-10 1-15H10q5 5 1 15z', fill, 1)]);
}

function basket(x, y, [a, b]) {
  return at(x, y, 1, [f('M-16 1a17 3 0 1 0 34 0a17 3 0 1 0-34 0z', P.navyNight, { opacity: 0.22 }), f('M-13-11q3-9 10-7q4 1 5 7z', a), f('M-3-11q4-10 11-7q5 2 5 7z', b), card('M-15-12H15L12 0H-12z', P.woodLight, 1), l('M-13-7H13M-12-3H12', P.woodDark, 1, { opacity: 0.45 })]);
}

function candle(x, y) {
  return at(x, y, 1, [f(C(0, -10, 8), P.warmYellow, { opacity: 0.35 }), card(R(-3, -8, 6, 8), P.creamCore, 0), f('M0-16q4 5 0 8q-4-3 0-8z', '#F08A3C')]);
}

/** Shared tables under two parasols: no counter, so the plate hangs on the table cloth. */
function seats(isOpen) {
  const parasol = (x, a, b) => [
    f(R(x - 1.5, -136, 3, 92), P.woodDark), card(`M${x - 33}-108Q${x - 26}-138 ${x}-140Q${x + 26}-138 ${x + 33}-108z`, a, 2), f(`M${x - 12}-108Q${x - 11}-134 ${x}-140Q${x + 11}-134 ${x + 12}-108z`, b),
    f(`M${x - 33}-109q5.5 8 11 0t11 0t11 0t11 0t11 0t11 0z`, b), circle(x, -141, 3, P.mustard),
  ];
  const eater = (look, x, dir) => {
    const node = el('g', { transform: `translate(${x} -22) scale(${dir * 0.44} 0.44)` });
    node.appendChild(createPersonGroup(look, 'happy', false));
    return node;
  };
  return [
    ...parasol(-29, LOOKS.seats[0], LOOKS.seats[1]), ...parasol(29, P.tealMid, P.creamCore),
    isOpen ? eater(person('m', 1, 'parted', 'none', '#4b3428', '#5b6fa6'), -30, 1) : null, isOpen ? eater(person('f', 3, 'fringe', 'bob', '#2c221e', '#d95d47'), 30, -1) : null,
    box(-57, -48, 114, 8, P.coral, 2, 3), box(-52, -42, 104, 42, P.woodWarm, 1, 2),
    f('M-22-58h18q-1 10-9 10t-9-10z', P.paperWhite), isOpen ? steam(-13, -61, 1.3) : null, f(C(12, -51, 6), P.paperWhite), f(R(26, -62, 5, 14), P.leafDark), f(R(34, -59, 6, 11), P.mustard),
    stool(-44, 18, P.coral, 0.8), stool(-16, 20, P.tealMid, 0.8), stool(16, 20, P.mustard, 0.8), stool(44, 18, P.coral, 0.8),
  ];
}

/** isOpen false = daytime: goods are out but nobody sells yet. */
export function buildStall(itemId, isOpen) {
  if (itemId === 'seats') return seats(isOpen);
  const [a, b, back, shape] = LOOKS[itemId] || LOOKS.skewer;
  return [
    f(R(-54, -112, 4, 112) + R(50, -112, 4, 112), P.woodDark),
    f(R(-50, -112, 100, 68), back), isOpen ? f(R(-50, -112, 100, 68), P.warmYellow, { opacity: 0.42 }) : null,
    isOpen ? vendor(itemId, -22) : null,
    ...goods(itemId),
    ...roof(shape, a, b), ...roofSign(itemId, isOpen),
    ...counter(P.woodWarm), ...(FRONT[itemId]?.() || []),
    isOpen ? circle(0, -101, 4, P.warmYellow) : null, isOpen ? f(C(0, -101, 10), P.warmYellow, { opacity: 0.3 }) : null,
  ];
}

/** Free slot: chalk outline and a plus on the ground cloth. */
export function buildFreeSlot() {
  return [
    card('M-54-6L-44-60H44L54-6z', '#E7D3A8', 1),
    el('path', { d: 'M-46-12L-38-54H38L46-12z', fill: 'none', stroke: P.woodDark, 'stroke-width': 2, 'stroke-dasharray': '6 5' }),
    card(C(0, -82, 17), P.leafDark, 2, 1.5), f(R(-9, -84, 18, 4) + R(-2, -91, 4, 18), P.paperWhite),
  ];
}

export function slotLabel(y, text, size = 15, fill = P.navyDeep) {
  return thaiLabel(0, y, text, { size, weight: 900, fill });
}
