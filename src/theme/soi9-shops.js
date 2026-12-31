/**
 * Paper-cut art of the five Soi 9 shops (levels 1-5).
 * Every shop is drawn in a 170 x 150 box with the ground at y = 150.
 * { base, glow }: glow holds only lights, so the scene can put it above the night layer.
 */
import { el, f, l, at, C, R, RR, circle, plant, smoke, paperShape, SHADOWBOX_PALETTE as P } from '../core/scene-kit.js';
import { buildVehicleSvg } from '../vehicles.js';

export const SHOP_W = 170;
export const SHOP_H = 150;

const card = (d, fill, shadow = 1, thickness = 0) => paperShape(d, fill, { shadow, thickness });
const box = (x, y, w, h, fill, shadow = 1, r = 2) => card(RR(x, y, w, h, r), fill, shadow);
const n1 = (v) => Number(v.toFixed(1));

function stripedAwning(x, y, w, h, colorA, colorB) {
  const count = Math.max(4, Math.round(w / 11));
  const u = w / count;
  const strip = (odd) => {
    let d = '';
    for (let i = odd; i < count; i += 2) d += `M${n1(x + i * u)} ${y}h${n1(u)}v${h}q0 5-${n1(u / 2)} 5t-${n1(u / 2)}-5z`;
    return d;
  };
  return [
    f(R(x + 2, y + h + 3, w, 5), P.navyNight, { opacity: 0.24 }),
    card(`M${x} ${y}h${w}v${h}h-${w}z`, colorA, 1),
    f(strip(0), colorA), f(strip(1), colorB),
    f(R(x, y, w, 3), '#fff', { opacity: 0.3 }),
  ];
}

/** Sagging string of bulbs between two points. */
export function bulbString(x1, x2, y, sag = 10, color = P.warmYellow) {
  const mid = (x1 + x2) / 2;
  const wire = l(`M${x1} ${y}Q${mid} ${y + sag * 2} ${x2} ${y}`, P.navyDeep, 1.1);
  const count = Math.max(3, Math.round((x2 - x1) / 17));
  const dots = (r) => {
    let d = '';
    for (let i = 1; i < count; i += 1) {
      const t = i / count;
      d += C(n1(x1 + (x2 - x1) * t), n1(y + sag * 4 * t * (1 - t) + 3), r);
    }
    return d;
  };
  return { base: [wire, f(dots(2.6), color)], glow: [f(dots(2.6), color), f(dots(6), color, { opacity: 0.2 })] };
}

export function pennants(x1, x2, y, colors = [P.coral, P.mustard, P.tealMid, P.creamCore]) {
  const count = Math.round((x2 - x1) / 13);
  const u = (x2 - x1) / count;
  const paths = colors.map(() => '');
  for (let i = 0; i < count; i += 1) {
    const px = n1(x1 + i * u);
    paths[i % colors.length] += `M${px} ${y}h${n1(u - 1)}l-${n1((u - 1) / 2)} 10z`;
  }
  return [l(`M${x1} ${y}H${x2}`, P.navyDeep, 1.1), ...paths.map((d, i) => f(d, colors[i]))];
}

function star(x, y, r) {
  let d = '';
  for (let i = 0; i < 10; i += 1) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const rr = i % 2 ? r * 0.45 : r;
    d += `${i ? 'L' : 'M'}${n1(x + Math.cos(a) * rr)} ${n1(y + Math.sin(a) * rr)}`;
  }
  return card(`${d}z`, P.mustard, 1);
}

export function tree(x, y, s = 1, light = P.leafLight, dark = P.leafDark) {
  return at(x, y, s, [
    f('M-16 0q16-5 34 0q-16 5-34 0z', P.navyNight, { opacity: 0.22 }),
    f('M-4 0l2-32h5l3 32z', P.woodDark),
    card('M-25-34q-7-15 8-21q2-17 18-15q17-3 20 14q14 8 4 22q-12 11-24 5q-15 6-26-5z', dark, 1),
    f('M-18-42q-2-11 9-14q4-11 13-8q12 0 13 11q-10-3-15 5q-8-4-20 6z', light, { opacity: 0.9 }),
  ]);
}

const STALL_COLORS = [[P.coral, P.creamCore], [P.tealMid, P.creamCore], [P.mustard, P.paperWhite], [P.leafDark, P.peachSoft]];

function nightMarket(level) {
  const base = [];
  const glow = [];
  if (level >= 4) {
    base.push(...stripedAwning(20, 40, 58, 14, P.peach, P.creamCore), ...stripedAwning(92, 40, 58, 14, P.tealSoft, P.creamCore), box(24, 56, 122, 60, P.tealDark, 1));
    glow.push(f(R(30, 62, 110, 26), P.warmYellow, { opacity: 0.5 }));
  }
  const stalls = level >= 3 ? 4 : level + 1;
  const w = 162 / stalls;
  for (let i = 0; i < stalls; i += 1) {
    const x = 5 + i * w;
    const [a, b] = STALL_COLORS[i];
    const sw = n1(w - 5);
    base.push(
      f(R(x + 2, 74, 3, 76) + R(x + sw - 5, 74, 3, 76), P.woodDark),
      f(R(x + 5, 90, sw - 10, 26), P.navyDeep),
      box(x, 116, sw, 34, P.woodLight, 1),
      f(R(x + 3, 126, sw - 6, 3) + R(x + 3, 137, sw - 6, 3), P.woodWarm),
      ...stripedAwning(x - 1, 70, sw + 2, 17, a, b)
    );
    let goods = '';
    for (let g = 0; g < Math.floor((sw - 6) / 8); g += 1) goods += C(n1(x + 7 + g * 8), 113, 4);
    base.push(f(goods, [P.mustard, P.leafLight, P.coral, P.peach][i]));
    if (i % 2 === 0) base.push(smoke(x + 9, 106, 2));
    base.push(circle(x + sw / 2, 96, 5, P.warmYellow));
    glow.push(f(R(x + 5, 92, sw - 10, 22), P.warmYellow, { opacity: 0.42 }), circle(x + sw / 2, 96, 5, P.warmYellow));
  }
  return { base, glow };
}

function park(level) {
  const base = [
    card('M0 150V122q40-16 86-9t84 4v33z', P.leafLight, 1),
    f('M60 150q8-20 30-25t44-6q-20 10-26 31z', P.creamCore),
    tree(28, 126, level >= 2 ? 1.25 : 1),
  ];
  const glow = [];
  if (level >= 2) base.push(tree(148, 122, 1.05, '#8CC4A4', P.tealMid));
  if (level >= 4) {
    // Thai sala
    base.push(
      f(R(66, 74, 4, 44) + R(110, 74, 4, 44), P.woodDark),
      box(60, 114, 60, 7, P.woodLight, 1),
      card('M52 78L90 50l38 28z', P.coral, 1, 2),
      card('M68 60L90 42l22 18z', P.coralDark, 1)
    );
    glow.push(f(R(70, 80, 40, 34), P.warmYellow, { opacity: 0.45 }));
  }
  if (level >= 3) {
    base.push(
      f('M96 141a24 7 0 1 0 48 0a24 7 0 1 0-48 0z', P.waterDeep),
      f('M100 139a20 5 0 1 0 40 0a20 5 0 1 0-40 0z', P.waterCyan),
      l('M120 138v-16M120 122q-9-3-11 11M120 122q9-3 11 11', P.paperWhite, 2)
    );
  }
  // Bench
  base.push(
    f(R(22, 138, 3, 10) + R(52, 138, 3, 10), P.navyDeep),
    box(17, 133, 43, 5, P.woodWarm, 1), box(18, 124, 41, 5, P.woodWarm, 1)
  );
  if (level >= 2) base.push(plant(74, 148), plant(160, 148));
  base.push(l('M8 150v-34', P.navyDeep, 3), circle(8, 113, 6, P.creamCore));
  glow.push(circle(8, 113, 6, P.warmYellow), f(C(8, 113, 15), P.warmYellow, { opacity: 0.25 }));
  return { base, glow };
}

function motoWin(level) {
  const base = [
    f(R(16, 62, 5, 88) + R(149, 62, 5, 88), P.navyDeep),
    f(R(21, 70, 128, 62), P.tealDark),
    box(28, 74, 46, 40, P.creamCore, 1),
    f(R(33, 82, 36, 3) + R(33, 90, 36, 3) + R(33, 98, 24, 3), P.tealMid),
  ];
  // Orange vests on a rail
  base.push(l('M82 76H146', P.paperWhite, 1.6));
  for (let i = 0; i < Math.min(4, 1 + level); i += 1) {
    base.push(card(`M${85 + i * 15} 78l4-2 3 3 3-3 4 2-1 22h-12z`, '#E8853D', 1), f(R(87 + i * 15, 90, 10, 2.5), P.creamCore));
  }
  base.push(
    ...stripedAwning(8, 48, 154, 16, '#E8853D', P.creamCore),
    box(26, 128, 118, 6, P.woodWarm, 1), f(R(32, 134, 4, 14) + R(134, 134, 4, 14), P.woodDark)
  );
  if (level >= 4) base.push(box(44, 24, 82, 24, P.tealMid, 1, 4), ...pennants(50, 120, 30, [P.mustard, P.creamCore, P.coral]));
  const bikes = Math.min(4, level + 1);
  for (let i = 0; i < bikes; i += 1) {
    base.push(at(24 + (i * 122) / (bikes - 1), 150, 1.05, [buildVehicleSvg('scooter', `soi9-win-${i}`)]));
  }
  return { base, glow: [f(R(24, 72, 122, 44), P.warmYellow, { opacity: 0.32 })] };
}

function clinic(level) {
  const tall = level >= 4;
  const top = tall ? 34 : 62;
  const base = [
    box(14, top, 142, 150 - top, P.paperWhite, 2, 3),
    f(R(14, 136, 142, 14), P.tealSoft),
    box(8, top - 8, 154, 11, P.tealMid, 1, 2),
  ];
  const windows = [[24, 86], [118, 86]];
  if (tall) windows.push([24, 48], [71, 48], [118, 48]);
  let glass = '';
  for (const [x, y] of windows) {
    base.push(box(x, y, 28, 24, P.tealDark, 0), f(R(x + 3, y + 3, 10, 18) + R(x + 15, y + 3, 10, 18), '#BFE1E3'));
    glass += R(x + 3, y + 3, 10, 18) + R(x + 15, y + 3, 10, 18);
  }
  base.push(
    box(66, 96, 38, 54, P.tealDark, 0), f(R(69, 100, 15, 50) + R(86, 100, 15, 50), '#D8EEEC'),
    ...stripedAwning(60, 84, 50, 9, P.tealMid, P.paperWhite),
    card('M80 63h10v7h7v9h-7v7h-10v-7h-7v-9h7z', P.leafDark, 1)
  );
  if (level >= 2) base.push(plant(26, 150), plant(144, 150));
  if (level >= 3) base.push(box(116, 128, 32, 5, P.coral, 1), f(R(119, 133, 3, 15) + R(142, 133, 3, 15), P.navyDeep));
  return {
    base,
    glow: [f(glass + R(69, 100, 15, 50) + R(86, 100, 15, 50), P.warmYellow, { opacity: 0.6 }), f('M80 63h10v7h7v9h-7v7h-10v-7h-7v-9h7z', '#7FE0B4')],
  };
}

function bar(level) {
  const base = [
    box(12, 56, 146, 94, '#5B3247', 2, 3),
    f(R(12, 76, 146, 2) + R(12, 96, 146, 2) + R(12, 116, 146, 2) + R(12, 136, 146, 2), '#472539'),
    box(6, 48, 158, 12, '#3A1E30', 1, 2),
    box(22, 82, 54, 40, P.navyDeep, 0), f(R(26, 86, 46, 32), '#D98F52'),
    box(98, 84, 40, 66, '#3A1E30', 0), f(R(102, 90, 32, 60), '#8C4A3A'), circle(128, 122, 2, P.mustard),
  ];
  // Bottles in the window
  base.push(f(R(32, 102, 5, 16) + R(33.5, 96, 2, 6) + R(52, 102, 5, 16) + R(53.5, 96, 2, 6), P.leafDark), f(R(42, 104, 5, 14) + R(62, 104, 5, 14), P.coralDark));
  const glassShape = 'M0 0h24l-10 13v12h6v3h-16v-3h6v-12z';
  const neonGlass = (color) => at(73, 60, 0.8, [el('path', { d: glassShape, fill: 'none', stroke: color, 'stroke-width': 3, 'stroke-linejoin': 'round' })]);
  base.push(neonGlass('#F08DA8'));
  const glow = [f(R(26, 86, 46, 32), P.warmYellow, { opacity: 0.55 }), neonGlass('#FF9CC2')];
  // Tables out front
  const tables = level >= 3 ? [22, 62] : [36];
  for (const x of tables) {
    base.push(box(x, 130, 30, 5, P.woodLight, 1), f(R(x + 13, 135, 4, 15), P.woodDark), f(R(x + 7, 122, 4, 8) + R(x + 18, 122, 4, 8), P.mustard));
  }
  if (level >= 3) base.push(box(142, 118, 20, 32, P.navyDeep, 1), circle(152, 127, 5, P.tealSoft), circle(152, 140, 7, P.tealSoft));
  if (level >= 4) {
    // Rooftop terrace
    base.push(f(R(16, 22, 3, 26) + R(150, 22, 3, 26), P.woodDark), ...stripedAwning(10, 14, 148, 11, P.coral, P.navyDeep), l('M14 40H156', P.mustard, 2));
    glow.push(f(R(19, 28, 131, 18), P.warmYellow, { opacity: 0.35 }));
  }
  return { base, glow };
}

const SHOPS = { night_market: nightMarket, park, moto_win: motoWin, clinic, bar };
/** Highest point of the art, so lights and the star sit on the roof and not in the air. */
const ROOF_Y = { night_market: [66, 66, 66, 36, 36], park: [78, 62, 62, 40, 40], moto_win: [46, 46, 46, 22, 22], clinic: [52, 52, 52, 24, 24], bar: [46, 46, 46, 12, 12] };

export function buildShopArt(shopId, level) {
  const { base, glow } = SHOPS[shopId](level);
  const roof = ROOF_Y[shopId][level - 1];
  if (level >= 2) {
    const s = bulbString(4, 166, Math.max(8, roof - 8), 7);
    base.push(...s.base);
    glow.push(...s.glow);
  }
  if (level >= 3) base.push(...pennants(6, 164, Math.max(4, roof - 12)));
  if (level >= 5) base.push(star(20, roof - 2, 11), star(150, roof - 2, 11));
  return { base, glow };
}
