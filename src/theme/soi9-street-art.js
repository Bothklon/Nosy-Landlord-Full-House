/**
 * Set dressing of the Soi 9 street: the shophouses on both sides, the wet ground and the
 * things people leave on a pavement. Static paper art only: no timers, no RNG, no game state.
 */
import { el, f, l, at, C, R, RR, circle, paperShape, SHADOWBOX_PALETTE as P } from '../core/scene-kit.js';

const n1 = (v) => Number(v.toFixed(1));
const card = (d, fill, shadow = 1, thickness = 0) => paperShape(d, fill, { shadow, thickness });

/** Facade colours, then trim, dark glass, lit glass, shutter and laundry colours */
const HOUSE = {
  morning: { walls: ['#EACDA8', '#A9CBC3', '#E2AA90', '#D8D3BE', '#B9C6D6'], trim: '#FFF5DC', glass: '#5E8794', lit: '#D7ECE8', shutter: '#4F8E88', roof: '#A9604C', metal: '#8FA3A8' },
  evening: { walls: ['#DDA57C', '#B08F8C', '#C97F6C', '#CDA486', '#9F8396'], trim: '#FFE3BC', glass: '#6C4F62', lit: '#FFE1A0', shutter: '#7A5B69', roof: '#87434A', metal: '#94777D' },
  night: { walls: ['#4E5878', '#3C5873', '#5D4C6C', '#47536F', '#3A4768'], trim: '#7F8BA8', glass: '#1C2A45', lit: '#FFD98A', shutter: '#2C4763', roof: '#33304F', metal: '#5C6B86' },
};
const LAUNDRY = [P.coral, P.creamCore, P.mustard, P.tealSoft];
const BLADES = [P.coral, P.tealMid, P.mustard, '#7A4F86'];

/** [x, width, top]: high at the frame and lower towards the dorm, so the soi opens in the middle */
const NEAR_HOUSES = [[-8, 50, 34], [42, 52, 68], [94, 48, 104], [248, 48, 104], [296, 52, 62], [348, 50, 28]];

function houseList() {
  const list = [...NEAR_HOUSES];
  for (let i = 0; i < 9; i += 1) {
    const top = 18 + ((i * 37) % 62);
    list.push([-58 - i * 50, 50, top], [398 + i * 50, 50, 80 - top + 18]);
  }
  return list;
}

/** Every colour is one path, so the whole row costs a few dozen nodes. */
export function buildShophouses(timeOfDay) {
  const c = HOUSE[timeOfDay];
  const ink = {};
  const add = (color, d) => { ink[color] = (ink[color] || '') + d; };
  const walls = [];
  let shade = '';
  const wash = LAUNDRY.map(() => '');
  const blades = BLADES.map(() => '');
  let bladeText = '';
  let wire = '';
  houseList().forEach(([x, w, top], i) => {
    walls.push(card(R(x, top, w, 270 - top), c.walls[i % c.walls.length], 1));
    // Soft side fold gives each house its own thickness
    shade += R(x + w - 7, top + 6, 7, 264 - top);
    add(c.trim, R(x - 2, top - 4, w + 4, 6));
    if (i % 3 === 0) add(c.roof, `M${x - 3} ${top - 4}l7-14h${w - 8}l7 14z`);
    else if (i % 3 === 1) {
      // Steel water tank and an old antenna
      add(c.metal, `${RR(x + 8, top - 21, 15, 15, 3)}${R(x + 10, top - 7, 2, 4)}${R(x + 19, top - 7, 2, 4)}`);
      wire += `M${x + w - 12} ${top - 4}v-22m-7 3h14m-12 5h10`;
    } else add(c.trim, R(x + 6, top - 12, w - 12, 8));
    const u = (w - 14) / 3;
    for (let y = top + 9, row = 0; y < 236; y += 34, row += 1) {
      const isBalcony = (i + row) % 3 === 0;
      for (let k = 0; k < 3; k += 1) {
        const wx = n1(x + 5 + k * (u + 1));
        const isLit = (i * 3 + row * 5 + k * 2) % 7 < 3;
        add(c.trim, R(wx - 1, y - 1, n1(u + 1), 19));
        add(isLit ? c.lit : ((i + k + row) % 4 ? c.glass : c.shutter), R(wx, y, n1(u - 1), 17));
        if (isLit) shade += R(wx, y + 8, n1(u - 1), 1);
      }
      add(c.trim, R(x, y + 23, w, 3));
      if (isBalcony) {
        let bars = '';
        for (let b = 3; b < w - 8; b += 5) bars += R(x + b, y + 13, 1.4, 10);
        add(c.metal, `${R(x + 2, y + 11, w - 11, 2)}${bars}`);
        const hang = (i + row) % LAUNDRY.length;
        wash[hang] += R(x + 7, y + 4, 7, 10) + R(x + 24, y + 4, 6, 8);
        wash[(hang + 1) % LAUNDRY.length] += R(x + 16, y + 4, 6, 12);
      } else if ((i + row) % 3 === 1) {
        // Air conditioner box on the wall
        add(c.trim, RR(x + w - 21, y + 12, 13, 10, 1.5));
        add(c.metal, C(x + w - 16, y + 17, 3.2));
      }
    }
    if (i % 2 === 0) {
      const bx = i < 3 ? x + w - 6 : x - 4;
      blades[(i / 2) % BLADES.length] += RR(bx, top + 26, 11, 38, 2);
      bladeText += R(bx + 3, top + 31, 5, 5) + R(bx + 3, top + 40, 5, 5) + R(bx + 3, top + 49, 5, 8);
    }
  });
  return [
    ...walls, f(shade, P.navyNight, { opacity: 0.12 }),
    ...Object.entries(ink).map(([color, d]) => f(d, color)),
    ...wash.map((d, i) => f(d, LAUNDRY[i])), l(wire, c.metal, 1.3),
    ...blades.map((d, i) => card(d, BLADES[i], 1)), f(bladeText, P.creamCore, { opacity: 0.85 }),
  ];
}

/** Low cloud cover while it rains: the sun and the stars stay hidden. */
export function buildRainClouds(timeOfDay) {
  const [far, mid, near] = { morning: ['#8296A3', '#93A6B1', '#A9B9C1'], evening: ['#7B6B7C', '#917C88', '#A98F94'], night: ['#1A2740', '#22314C', '#2B3C59'] }[timeOfDay];
  const bank = (y, r, step, shift) => {
    let d = `M-1600-900H2000V${y}`;
    for (let x = 2000, i = 0; x > -1600; x -= step, i += 1) d += `q-${step * 0.1} ${r + ((i * 7 + shift) % 5) * 3}-${step / 2} ${r * 0.8}t-${step / 2}-${r * 0.8}`;
    return `${d}z`;
  };
  return [card(bank(34, 24, 92, 1), far, 2), card(bank(-14, 26, 118, 3), mid, 2), card(bank(-66, 24, 104, 2), near, 2)];
}

/** Wet shine of the ground. lights = [{ x, y, w, color }]: every light gets a broken mirror streak. */
export function buildWetGround(lights, { top, bottom }) {
  let sheen = '';
  for (let i = 0; i < 46; i += 1) {
    const y = top + ((i * 47) % (bottom - top));
    const w = 14 + ((i * 11) % 30);
    sheen += RR(-90 + ((i * 131) % 560), y, w, 1.8, 0.9);
  }
  const byColor = {};
  for (const { x, y, w, color } of lights) {
    for (let k = 0; k < 7; k += 1) {
      const bw = w * (1 - k * 0.1) * (k % 2 ? 0.72 : 1);
      byColor[color] = (byColor[color] || '') + RR(n1(x - bw / 2 + (k % 3) * 2 - 2), n1(y + k * 6.4), n1(bw), 3.6, 1.8);
    }
  }
  return [f(sheen, '#DDF0F4', { opacity: 0.3 }), ...Object.entries(byColor).map(([color, d]) => f(d, color, { opacity: 0.4 }))];
}

/** Light on the ground that fades out at the edge. The gradient lives in the same picture. */
export function lightGradient(id) {
  const grad = el('radialGradient', { id });
  for (const [offset, opacity] of [[0, 0.62], [0.55, 0.34], [1, 0]]) grad.appendChild(el('stop', { offset, 'stop-color': '#FFC56B', 'stop-opacity': opacity }));
  const defs = el('defs');
  defs.appendChild(grad);
  return defs;
}

export const lightPool = (id, cx, cy, rx, ry, opacity = 1) => el('ellipse', { cx: n1(cx), cy, rx: n1(rx), ry, fill: `url(#${id})`, opacity });

const pot = (x, y, s, c) => at(x, y, s, [
  f('M-11 0a11 3 0 1 0 22 0a11 3 0 1 0-22 0z', P.navyNight, { opacity: 0.2 }), card('M-8-13H8L6 0H-6z', c, 1),
  card('M0-12q-14-2-14-17q9 2 13 9q-3-14 2-22q7 9 3 22q4-8 12-9q0 14-16 17z', P.leafDark, 1), f('M-1-14q-8-4-10-11q8 3 10 11z', P.leafLight),
]);

const cat = (x, y, s, fur) => at(x, y, s, [
  f('M-24 0a24 5 0 1 0 48 0a24 5 0 1 0-48 0z', P.navyNight, { opacity: 0.22 }), l('M14-4q20 2 17-14q-1-8 5-10', fur, 5),
  card('M-20 0q-3-26 10-33l-2-15 8 6h8l8-6-1 16q11 8 9 32z', fur, 1), f(C(-3, -34, 1.7) + C(7, -34, 1.7), P.navyDeep),
  l('M-14-14h6M-14-8h6M14-14h-5M15-8h-5M0-29l2 2 2-2', '#A85F22', 1.7),
]);

export function stool(x, y, color, s = 1) {
  return at(x, y, s, [
    f('M-12 1a13 3 0 1 0 26 0a13 3 0 1 0-26 0z', P.navyNight, { opacity: 0.24 }),
    card('M-8-19L-11 0H-7L-5-13H5L7 0H11L8-19z', color, 0), card(RR(-10, -22, 20, 5, 2), color, 1, 1),
  ]);
}

/** Folding table with two bowls and the condiment rack every noodle shop has. */
export function mealTable(x, y, s = 1) {
  return at(x, y, s, [
    f('M-34 1a35 5 0 1 0 70 0a35 5 0 1 0-70 0z', P.navyNight, { opacity: 0.24 }),
    l('M-22-24L-14 0M22-24L14 0M-14-24L-22 0M14-24L22 0', '#7E8B99', 2.6), card(RR(-31, -30, 62, 7, 3), '#C9D3D8', 1, 1.5),
    f('M-22-40h16q-1 10-8 10t-8-10z', P.coral), f(R(-22, -41, 16, 2.5), P.creamCore), l('M-12-42l8-10M-10-42l9-8', P.woodDark, 1.4),
    f(R(3, -41, 5, 11), P.leafDark), f(R(10, -39, 5, 9), P.mustard), f(R(17, -43, 6, 13), P.coralDark), f(R(18, -45, 4, 2), P.creamCore),
  ]);
}

/** Stacked fruit crates: fruit = [colour, colour] from bottom to top. */
export function crates(x, y, fruit, s = 1) {
  const out = [f('M-26 1a27 4 0 1 0 54 0a27 4 0 1 0-54 0z', P.navyNight, { opacity: 0.24 })];
  fruit.forEach((color, i) => {
    const top = -17 - i * 17;
    const dx = i % 2 ? 4 : 0;
    out.push(f(C(dx - 15, top, 5) + C(dx - 5, top - 1.5, 5) + C(dx + 5, top, 5) + C(dx + 15, top - 1, 5), color), card(R(dx - 23, top, 46, 16), P.woodLight, 1), f(R(dx - 23, top + 5, 46, 1.6) + R(dx - 23, top + 10.5, 46, 1.6), P.woodDark, { opacity: 0.55 }));
  });
  return at(x, y, s, out);
}

/** Vendor push cart with a parasol, parked for the day. */
function parkedCart(x, y, s) {
  return at(x, y, s, [
    f('M-34 1a36 5 0 1 0 72 0a36 5 0 1 0-72 0z', P.navyNight, { opacity: 0.24 }),
    f(R(-2, -92, 3, 58), P.woodDark), card('M-40-78Q-34-104 0-106Q34-104 40-78z', P.tealMid, 2), f('M-14-78Q-13-102 0-106Q13-102 14-78z', P.creamCore), f('M-40-78q7-6 13 0t13 0t14 0t14 0t13 0t13 0v3H-40z', P.coral),
    f(R(-26, -55, 52, 20), '#CFE6EA', { opacity: 0.85 }), f(C(-16, -40, 5) + C(-5, -40, 5) + C(-10, -47, 5), P.mustard), f(C(9, -40, 5) + C(19, -40, 5) + C(14, -47, 5), P.coral),
    card(RR(-32, -35, 64, 25, 3), P.coral, 1), f(R(-27, -27, 54, 9), P.creamCore), l('M32-31h12', P.woodDark, 3),
    circle(-18, -6, 8, P.navyDeep), circle(-18, -6, 3, P.creamCore), circle(18, -6, 8, P.navyDeep), circle(18, -6, 3, P.creamCore),
  ]);
}

/** Things on the pavement between the shops and the player. */
export function buildPavementProps(timeOfDay) {
  const fur = timeOfDay === 'night' ? '#D08A45' : '#E9963F';
  return [
    pot(-60, 420, 1.3, P.coral), pot(452, 420, 1.3, P.woodWarm),
    parkedCart(42, 566, 0.86), stool(88, 560, P.coral, 0.8),
    mealTable(338, 560, 0.86), stool(300, 562, P.tealMid, 0.8), stool(376, 566, P.coral, 0.8),
    crates(-70, 560, [P.mustard, P.coral], 1.1), pot(460, 566, 1.4, P.coral),
    // Seen below the shops on tall phones
    pot(24, 612, 1.3, P.woodWarm), cat(316, 608, 0.72, fur), pot(368, 616, 1.2, P.coral),
  ];
}

/** Zebra crossing in front of the dorm, manhole covers and tyre marks. */
export function buildRoadMarks() {
  let bars = '';
  for (let i = 0; i < 6; i += 1) bars += `M${165 + i * 11 - i * 0.4} 285h7l${n1((i - 2.5) * 1.2)} 62h-8z`;
  const lid = (x, y) => [f(`M${x - 13} ${y}a13 4.5 0 1 0 26 0a13 4.5 0 1 0-26 0z`, P.navyDeep, { opacity: 0.55 }), l(`M${x - 8} ${y}h16M${x - 6} ${y - 2}h12M${x - 6} ${y + 2}h12`, '#8D9AA5', 1)];
  return [f(bars, P.creamCore, { opacity: 0.82 }), ...lid(88, 332), ...lid(300, 296), l('M-1600 300H-300Q20 296 120 303M260 336Q420 330 700 338H2000', P.navyNight, 2, { opacity: 0.16 })];
}

/**
 * Land for sale, 170 x 150 box: rusty zinc fence, weeds that took over and a forgotten tyre.
 * The price board hangs on the two posts at x 40 and x 130, which start at postTop.
 */
export function buildFencedLand(postTop) {
  let ridges = '';
  let shine = '';
  for (let x = 6; x < 164; x += 7) {
    ridges += R(x, 92 + ((x * 3) % 4), 2, 48);
    shine += R(x + 3.5, 92 + ((x * 3) % 4), 1.3, 48);
  }
  const blade = (x, y, h) => `M${x} ${y}q-2-${h * 0.6}-7-${h}q8 ${h * 0.3} 9 ${h * 0.7}q1-${h * 0.7} 7-${h * 1.1}q-3 ${h * 0.6}-3 ${h * 1.1}z`;
  return [
    // Trees that grew behind the fence
    card('M8 96q-8-30 10-38q4-20 24-14q18-4 20 14q14 8 6 38z', P.leafDark, 1), f('M18 74q0-16 14-18q8-6 16 2q-14 0-16 12q-6-2-14 4z', P.leafLight),
    card('M112 96q-4-22 10-28q8-14 22-8q18 0 18 18v18z', P.leafDark, 1), f('M122 80q2-12 14-14q8-4 12 4q-10-2-14 8q-6-2-12 2z', P.leafLight),
    // Zinc sheets, one of them patched with a newer one
    card('M3 94L42 91V142H3zM42 95L86 92V142H42zM86 91l40 3v48H86zM126 95l41-3v50H126z', '#8FA6AE', 2),
    f('M86 91l40 3v48H86z', '#A9BDC2'), f(ridges, P.navyNight, { opacity: 0.17 }), f(shine, '#fff', { opacity: 0.32 }),
    f('M3 128q12-8 22 2t17-4v16H3zM126 132q14-10 24-3t17-4v17H126zM60 92h9l-3 13h-3z', '#B2643F', { opacity: 0.62 }),
    f(R(3, 103, 164, 2.4), P.woodDark, { opacity: 0.5 }),
    f(R(38, postTop, 5, 146 - postTop) + R(127, postTop, 5, 146 - postTop), P.woodDark),
    card('M1 150V141q20-6 42-2t44-2t42 2t40 0v11z', '#7FB08A', 1),
    f(blade(12, 148, 22) + blade(30, 149, 15) + blade(62, 149, 13) + blade(104, 149, 17) + blade(148, 148, 24) + blade(160, 149, 14), P.leafDark),
    f(blade(20, 150, 13) + blade(74, 150, 10) + blade(116, 150, 12) + blade(139, 150, 13), P.leafLight),
    f(C(26, 137, 2.2) + C(108, 139, 2) + C(153, 132, 2.2), P.creamCore), f(C(68, 141, 2) + C(141, 139, 2), P.mustard),
    // Old tyre
    circle(88, 143, 9.5, P.navyDeep), circle(88, 143, 4, '#8FA6AE'), l('M80 138a10 10 0 0 1 6-4', '#5C6B86', 1.4),
  ];
}
