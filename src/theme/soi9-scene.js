/**
 * Soi 9 page: one-screen paper diorama (five plots around the dorm, street, people, festival).
 * Loaded only when the player opens the page and fully destroyed on the way out.
 * Reads game state, never changes it, and never touches an RNG stream.
 */
import { el, f, l, at, C, R, RR, circle, paperShape, smoke, thaiLabel, SHADOWBOX_PALETTE as P } from '../core/scene-kit.js';
import { createDiorama } from '../core/diorama.js';
import { createStageWalkers } from '../core/stage-walkers.js';
import { burstPaper } from '../core/paper-burst.js';
import { createPersonGroup } from '../avatar.js';
import { buildVehicleSvg } from '../vehicles.js';
import { getThemePalette } from './dorm-scenes.js';
import { SHOP_W, SHOP_H, buildShopArt, bulbString, pennants, tree } from './soi9-shops.js';
import { buildShophouses, buildRainClouds, buildWetGround, buildPavementProps, buildRoadMarks, buildFencedLand, lightGradient, lightPool } from './soi9-street-art.js';
import { getSoi9Plots, getShopMeta, getPlotPrice, getFestivalStatus, hasSoi9Project, SOI9_MAX_LEVEL, SOI9_SHOP_IDS } from '../soi9.js';

const VIEW_W = 390;
const VIEW_Y = 8;
const VIEW_H = 590;
// The picture continues past the frame, so wide or tall screens never show an empty band
const FAR_L = -1600;
const FAR_W = 3600;
/** Same order as SOI9_SHOP_IDS: every shop has its own piece of land. */
const PLOTS = [
  { x: 111, base: 582, s: 0.99, front: true },
  { x: 1, base: 262, s: 0.83, front: false },
  { x: -3, base: 488, s: 0.88, front: true },
  { x: 248, base: 262, s: 0.83, front: false },
  { x: 243, base: 488, s: 0.88, front: true },
].map((p, index) => ({ ...p, index, w: SHOP_W * p.s, h: SHOP_H * p.s, cx: p.x + (SHOP_W * p.s) / 2 }));
/** Far to near, so the market stands (and is tapped) in front of its neighbours */
const DEPTH = [...PLOTS].sort((a, b) => a.base - b.base);
const SKY = {
  morning: ['#9BC4CB', '#C5DEDA', '#7FAFB8'],
  evening: ['#DFA88B', '#F2CFAE', '#B97F78'],
  night: ['#0E1A2E', '#1B2D48', '#22395A'],
};
/** Wall tones, roof and window colour of the shophouse row */
const ROW = {
  morning: [['#A9CBC6', '#B9D3C6', '#9CC2C4'], '#7FA9AE', '#E4F1EA'],
  evening: [['#CB8F80', '#D79C84', '#BE8580'], '#985F68', '#FFE0A6'],
  night: [['#22395A', '#293F62', '#1E3350'], '#14233C', '#E8BE6A'],
};
/** Same three tones as SKY while it rains */
const RAIN_SKY = {
  morning: ['#93A5AF', '#B4C2C7', '#7F949F'],
  evening: ['#8E7C87', '#B99C97', '#80697A'],
  night: ['#101A2B', '#1B293F', '#22334C'],
};
/** Extra sheets of sky card: [height, wave, colour] from far to near */
const SKY_SHEETS = {
  morning: [[-6, 20, '#A9CDD1'], [54, -18, '#B7D5D5']],
  evening: [[-60, 26, '#E6B08C'], [-4, -22, '#EDBB91'], [54, 20, '#F2C99C']],
  night: [[-6, 20, '#122138'], [54, -18, '#172943']],
};
const SHADE = { morning: 0, evening: 0.08, night: 0.28 };
const LANES = [{ y: 311, s: 0.31 }, { y: 341, s: 0.35 }];
const WALK_SPEED = 17;
const BIKE_SPEED = 62;
const MAX_WALKERS = 4;
const n1 = (v) => Number(v.toFixed(1));
const card = (d, fill, shadow = 1, thickness = 0) => paperShape(d, fill, { shadow, thickness });

/** Row of old shophouses between the skyline and the shops: gives the soi a middle sheet. */
function drawRowHouses(timeOfDay) {
  const [tones, roof, pane] = ROW[timeOfDay];
  const walls = tones.map(() => '');
  let roofs = '';
  let panes = '';
  let gone = '';
  for (let i = 0, x = -420; x < 820; i += 1) {
    const w = 40 + ((i * 13) % 17);
    const top = 158 + ((i * 29) % 34);
    walls[i % tones.length] += R(x, top, w, 270 - top);
    roofs += R(x - 1.5, top - 5, w + 3, 6) + (i % 3 ? '' : `${R(x + 9, top - 17, 13, 12)}${R(x + 11, top - 6, 2, 3)}`);
    for (let y = top + 9, row = 0; y < 236; y += 22, row += 1) {
      for (let c = 0; c < 3; c += 1) {
        const d = R(n1(x + 5 + (c * (w - 6)) / 3), y, n1((w - 6) / 3 - 4), 11);
        if ((i + row * 2 + c) % 4 === 0) gone += d;
        else panes += d;
      }
    }
    x += w;
  }
  return [...walls.map((d, i) => f(d, tones[i])), f(roofs, roof), f(gone, roof, { opacity: 0.5 }), f(panes, pane, { opacity: timeOfDay === 'morning' ? 0.6 : 0.75 })];
}

function drawSky({ timeOfDay, isRainy }) {
  const [sky, band, city] = (isRainy ? RAIN_SKY : SKY)[timeOfDay];
  const night = timeOfDay === 'night';
  const out = [
    f(R(FAR_L, -1600, FAR_W, 1880), sky),
    f(`M${FAR_L} 280V150Q-300 96 60 128T420 104T${FAR_L + FAR_W} 150V280z`, band),
  ];
  if (isRainy) out.push(...buildRainClouds(timeOfDay));
  else {
    out.push(
      ...(SKY_SHEETS[timeOfDay] || []).map(([y, a, c]) => f(`M${FAR_L} 280V${y}H-60Q70 ${y - a} 195 ${y}T450 ${y}H2000V280z`, c)),
      f(C(300, 8, 44), night ? P.creamCore : P.warmYellow, { opacity: night ? 0.06 : 0.2 }), f(C(300, 8, 31), night ? P.creamCore : P.warmYellow, { opacity: night ? 0.08 : 0.28 }),
      circle(300, 8, 20, night ? P.creamCore : P.warmYellow)
    );
  }
  if (night && !isRainy) {
    out.push(circle(308, 3, 17, sky));
    let stars = '';
    for (let i = 0; i < 26; i += 1) stars += C(-60 + ((i * 97) % 520), -90 + ((i * 53) % 170), 1.3);
    out.push(f(stars, P.creamCore, { opacity: 0.8 }));
  }
  let skyline = `M${FAR_L} 270V190`;
  for (let i = 0, x = FAR_L; x < FAR_L + FAR_W; i += 1) {
    const w = 26 + ((i * 17) % 30);
    skyline += `V${132 + ((i * 41) % 62)}h${w}`;
    x += w;
  }
  out.push(f(`${skyline}V270z`, city, { opacity: 0.75 }), ...drawRowHouses(timeOfDay));
  if (isRainy) return [...out, ...buildShophouses(timeOfDay)];
  if (timeOfDay !== 'night') out.push(l('M150 34q5-6 9 0q5-6 9 0M176 22q4-5 7 0q4-5 7 0M206 40q4-5 7 0q4-5 7 0', P.navyDeep, 1.6, { opacity: 0.55 }));
  const cloud = 'M0 0q-4-13 11-13q5-12 19-8q13-6 19 6q14 1 11 15z';
  for (const [x, y, s] of [[84, 6, 1.1], [176, 62, 0.8], [30, -58, 0.9], [330, -46, 1.2], [-150, -20, 1.3], [470, -10, 1.2]]) {
    out.push(at(x, y, s, [f(cloud, P.navyNight, { opacity: 0.12, transform: 'translate(3 4)' }), f(cloud, night ? '#2B4365' : P.paperWhite)]));
  }
  out.push(...buildShophouses(timeOfDay));
  return out;
}

function drawBackdrop({ state, festival }) {
  const out = [];
  if (festival === 'big') {
    // Ferris wheel behind the soi
    let spokes = '';
    let cabins = '';
    for (let i = 0; i < 8; i += 1) {
      const a = (i * Math.PI) / 4;
      spokes += `M88 82L${n1(88 + Math.cos(a) * 44)} ${n1(82 + Math.sin(a) * 44)}`;
      cabins += C(n1(88 + Math.cos(a) * 44), n1(82 + Math.sin(a) * 44), 7);
    }
    out.push(l('M88 82L64 170M88 82l24 88', P.navyDeep, 4), l(C(88, 82, 44), P.coral, 4), l(spokes, P.creamCore, 1.6), f(cabins, P.mustard));
  }
  out.push(f(R(FAR_L, 252, FAR_W, 28), '#6E9C86'));
  if (hasSoi9Project(state, 'cables')) {
    out.push(tree(146, 262, 0.7), tree(247, 262, 0.7), tree(-30, 262, 1.1), tree(424, 262, 1.1));
  } else {
    // The messy overhead wires that the "cables" project removes
    let wires = '';
    for (let i = 0; i < 6; i += 1) wires += `M${FAR_L} ${108 + i * 3}H-20Q60 ${128 + i * 6} 139 ${100 + i * 3}T252 ${101 + i * 3}T410 ${104 + i * 3}H2000`;
    out.push(
      f(R(136, 92, 5, 172) + R(249, 92, 5, 172), '#8D8B86'), f(R(126, 98, 25, 4) + R(239, 98, 25, 4), P.woodDark),
      l(wires, P.navyNight, 1.2), l(`${C(139, 122, 7)}${C(141, 124, 9)}${C(252, 121, 8)}`, P.navyNight, 1.4)
    );
  }
  return out;
}

function drawDorm({ state, timeOfDay }) {
  const tp = getThemePalette(state.buildingTheme || 'classic');
  const floors = Math.max(1, state.floors?.length || 1);
  const shown = Math.min(8, floors);
  const storey = Math.min(24, 150 / shown);
  const top = 262 - shown * storey - 6;
  const rooms = Object.values(state.rooms || {});
  const full = rooms.length ? rooms.filter((r) => r.householdId).length / rooms.length : 0;
  const out = [card(RR(146, top, 98, 262 - top, 2), tp.facade, 2), card(R(140, top - 8, 110, 10), tp.roofLip, 1, 2)];
  let lit = '';
  let dark = '';
  let ledge = '';
  for (let row = 0; row < shown - 1; row += 1) {
    const y = top + 6 + row * storey;
    ledge += R(146, n1(y + storey - 3), 98, 2);
    for (let c = 0; c < 4; c += 1) {
      const d = R(152 + c * 23, n1(y + 2), 16, n1(storey - 9));
      if (((row * 4 + c) * 7) % 10 < full * 10) lit += d;
      else dark += d;
    }
  }
  out.push(f(ledge, tp.rim, { opacity: 0.6 }), f(dark, P.vacantNight), f(lit, timeOfDay === 'morning' ? P.creamCore : P.nightGold));
  out.push(
    card(R(182, 240, 26, 22), P.woodDark, 1), f(R(185, 243, 9, 19) + R(196, 243, 9, 19), P.peachSoft),
    card(R(176, 233, 38, 7), tp.roofLip, 1), f(R(152, 243, 22, 13) + R(216, 243, 22, 13), P.nightGold)
  );
  return out;
}

const plotKey = (plot) => (plot ? `${plot.shopId}:${plot.level}` : 'sale');
const plotArt = (plot, front) => (plot ? buildShopArt(plot.shopId, plot.level) : { base: buildFencedLand(front ? 24 : 80), glow: [] });

function drawPlots(front) {
  const mine = DEPTH.filter((p) => p.front === front);
  return {
    key: ({ plots }) => mine.map((p) => plotKey(plots[p.index])).join('|'),
    draw: ({ plots }) => mine.map((p) => at(n1(p.x), n1(p.base - p.h), p.s, [
      el('ellipse', { cx: 88, cy: 150, rx: 84, ry: 6, fill: P.navyNight, opacity: 0.2 }), ...plotArt(plots[p.index], front).base,
    ])),
  };
}

function drawStreet({ state, isRainy, timeOfDay }) {
  // Cool the sand before the night layer goes over it, otherwise warm + navy turns muddy grey
  const [sand, seam] = timeOfDay === 'night' ? ['#8397B4', '#6C80A0'] : ['#CDB993', '#B8A27A'];
  const drained = hasSoi9Project(state, 'drainage');
  let dashes = '';
  for (let x = -1580; x < 2000; x += 46) if (x < 136 || x > 232) dashes += R(x, 318, 24, 3);
  const out = [
    f(R(FAR_L, 262, FAR_W, 16), '#D8C7A8'), f(R(FAR_L, 274, FAR_W, 5), '#A99473'),
    f(R(FAR_L, 279, FAR_W, 72), isRainy ? '#4C5A69' : '#66717C'), f(R(FAR_L, 279, FAR_W, 5), P.navyNight, { opacity: 0.2 }),
    f(dashes, P.creamCore, { opacity: 0.75 }), ...buildRoadMarks(),
    f(R(FAR_L, 351, FAR_W, 5), '#A99473'), f(R(FAR_L, 356, FAR_W, 1400), sand),
  ];
  // Red and white kerb, then paving slabs that get wider towards the player
  let kerb = '';
  for (let x = -1580; x < 2000; x += 36) kerb += R(x, 351, 18, 6);
  let slabs = '';
  let tint = '';
  const rows = [357, 374, 398, 430, 472, 526, 594, 680];
  for (let r = 0; r < rows.length - 1; r += 1) {
    slabs += `M${FAR_L} ${rows[r + 1]}H2000`;
    const step = 34 + r * 9;
    for (let c = -20; c <= 20; c += 1) {
      const x = 195 + (c + (r % 2) / 2) * step;
      slabs += `M${n1(x)} ${rows[r]}V${rows[r + 1]}`;
      if ((c * 5 + r * 3 + 200) % 7 === 0) tint += R(n1(x), rows[r], step, rows[r + 1] - rows[r]);
    }
  }
  out.push(f(tint, seam, { opacity: 0.22 }), l(slabs, seam, 1, { opacity: 0.6 }), f(R(FAR_L, 351, FAR_W, 6), P.paperWhite), f(kerb, P.coral), f(R(FAR_L, 357, FAR_W, 4), P.navyNight, { opacity: 0.16 }));
  if (isRainy) out.push(f(R(FAR_L, 361, FAR_W, 1400), '#2E4763', { opacity: 0.2 }));
  if (drained) {
    for (const x of [60, 195, 330]) out.push(f(RR(x - 13, 343, 26, 7, 2), P.navyDeep), l(`M${x - 8} 344v5M${x - 3} 344v5M${x + 3} 344v5M${x + 8} 344v5`, '#8D9AA5', 1.4));
  } else if (isRainy) {
    for (const [x, y, w] of [[70, 334, 40], [214, 300, 32], [330, 338, 36], [196, 384, 34], [60, 516, 40], [330, 512, 36]]) {
      out.push(el('ellipse', { cx: x, cy: y, rx: w, ry: w * 0.17, fill: P.waterDeep }), el('ellipse', { cx: x - 3, cy: y - 1, rx: w * 0.7, ry: w * 0.09, fill: P.waterCyan }));
    }
  }
  return out;
}

const LAMPS = [[138, 278, 0.8], [252, 278, 0.8], [-34, 278, 0.8], [424, 278, 0.8], [158, 404, 0.9], [232, 404, 0.9]];

function drawLamps({ state }) {
  if (!hasSoi9Project(state, 'street_lights')) return [];
  return LAMPS.map(([x, y, s]) => at(x, y, s, [f(R(-2, -62, 4, 62), P.navyDeep), f(R(-6, -4, 12, 4), P.navyDeep), l('M0-60q0-8 10-8', P.navyDeep, 3), card(RR(6, -72, 14, 7, 3), P.tealMid, 1), circle(13, -63, 4, P.warmYellow)]));
}

/** Colour each shop throws on wet ground */
const SHINE = { night_market: P.warmYellow, park: '#BFE3C6', moto_win: '#F2A860', clinic: '#8FE3C4', bar: '#FF9CC2' };

/** Warm light on the ground in front of every open shop. Drawn under the shops and the people. */
function drawPools({ state, plots, timeOfDay, isRainy }) {
  const isLit = timeOfDay !== 'morning';
  const wet = [];
  if (isRainy) {
    const lights = isLit ? PLOTS.filter((p) => plots[p.index]).map((p) => ({ x: p.cx, y: p.base + 5, w: p.w * (p.front ? 0.62 : 0.5), color: SHINE[SOI9_SHOP_IDS[p.index]] })) : [];
    if (isLit) lights.push({ x: 195, y: 282, w: 34, color: P.nightGold });
    if (isLit && hasSoi9Project(state, 'street_lights')) lights.push(...LAMPS.map(([x, y]) => ({ x: x + 12, y: y + 3, w: 15, color: P.warmYellow })));
    wet.push(...buildWetGround(lights, { top: 286, bottom: 660 }));
  }
  if (!isLit) return wet;
  return [lightGradient('soi9-street-light'), ...PLOTS.map((p, i) => (plots[i]
    ? lightPool('soi9-street-light', p.cx, p.base + (p.front ? 10 : 9), p.w * 0.66, p.front ? 27 : 11, timeOfDay === 'night' ? 1 : 0.75)
    : null)), ...wet];
}

/** Lights stay above the night layer, so shops look open after dark. */
function drawGlow({ plots, state, festival }) {
  const out = [];
  out.push(...DEPTH.map((p) => at(n1(p.x), n1(p.base - p.h), p.s, plotArt(plots[p.index]).glow)));
  if (hasSoi9Project(state, 'street_lights')) {
    out.push(...LAMPS.map(([x, y, s]) => at(x, y, s, [f('M9-62h8L36 0H-10z', P.warmYellow, { opacity: 0.22 }), circle(13, -63, 4, P.warmYellow)])));
  }
  if (festival) out.push(...bulbString(-40, 430, 284, 6).glow);
  if (hasSoi9Project(state, 'arch')) out.push(l('M116 56V37Q195 18 274 37V56Q195 36 116 56z', P.warmYellow, 2), thaiLabel(195, 44, 'ซอย 9', { size: 19, fill: P.warmYellow, weight: 900 }));
  return out;
}

function drawArch({ state }) {
  if (!hasSoi9Project(state, 'arch')) return [];
  return [
    card(R(-9, 74, 13, 204), P.coral, 2), card(R(386, 74, 13, 204), P.coral, 2),
    f(R(-9, 112, 13, 5) + R(-9, 200, 13, 5) + R(386, 112, 13, 5) + R(386, 200, 13, 5), P.mustard),
    card('M-22 78Q195 26 412 78V62Q195 8-22 62z', P.coralDark, 2, 2),
    card('M112 60V34Q195 14 278 34V60Q195 40 112 60z', P.navyDeep, 1),
    l('M116 56V37Q195 18 274 37V56Q195 36 116 56z', P.mustard, 2),
    thaiLabel(195, 44, 'ซอย 9', { size: 19, fill: P.mustard, weight: 900 }),
  ];
}

function drawFestival({ festival }) {
  if (!festival) return [];
  const out = [...pennants(-40, 430, 280), ...bulbString(-40, 430, 284, 6).base];
  const tables = festival === 'small' ? [195] : [170, 226];
  for (const x of tables) {
    out.push(card(RR(x - 24, 366, 48, 6, 2), P.coral, 1), f(R(x - 18, 372, 3, 14) + R(x + 15, 372, 3, 14), P.woodDark), f(C(x - 12, 363, 5) + C(x + 2, 363, 5) + C(x + 14, 363, 4), P.creamCore), smoke(x - 10, 356, 2));
  }
  if (festival !== 'small') {
    for (const [x, y, c] of [[14, 246, P.coral], [24, 238, P.mustard], [366, 238, P.tealMid], [377, 247, P.coral]]) {
      out.push(l(`M${x} ${y}q4 14 0 30`, P.navyDeep, 1), card(C(x, y, 8), c, 1));
    }
  }
  return out;
}

function drawRain({ isRainy }) {
  if (!isRainy) return [];
  let d = '';
  for (let i = 0; i < 64; i += 1) d += `M${-60 + ((i * 83) % 520)} ${-40 + ((i * 137) % 600)}l-4 15`;
  const group = el('g', { class: 'soi9-rain' });
  group.appendChild(l(d, '#CFE6EC', 1.3, { opacity: 0.55 }));
  return group;
}

/** Sign plates keep a readable size on small screens (labelScale undoes the picture scale). */
function drawSigns({ plots, state, data, labelScale }) {
  return DEPTH.map((p) => {
    const plot = plots[p.index];
    const meta = getShopMeta(data, SOI9_SHOP_IDS[p.index]);
    // Hair space: the font lets these two marks collide
    const name = meta.name.replace('ร์ไ', 'ร์\u200Aไ');
    if (!plot && meta.comingSoon) {
      const half = 52 * labelScale;
      const x = Math.max(half + 1, Math.min(VIEW_W - half - 1, p.cx));
      return at(n1(x), n1(p.base - p.h + 88 * p.s), labelScale, [
        card(RR(-52, -22, 104, 42, 5), P.woodDark, 2, 1.5), f(RR(-49, -19, 98, 36, 3), '#D8CBB0'),
        thaiLabel(0, -3, name, { size: name.length > 12 ? 13.4 : 14.5, weight: 900, fill: P.navyDeep }),
        thaiLabel(0, 13, 'เร็ว ๆ นี้', { size: 14.5, weight: 800, fill: '#4E5A6B' }),
      ]);
    }
    if (!plot) {
      const half = 61 * labelScale;
      // Front boards hang higher, clear of the market name plate even when small screens enlarge both
      const boardY = p.front ? 76 - 36 * labelScale : 88;
      const x = Math.max(half + 1, Math.min(VIEW_W - half - 1, p.cx));
      return at(n1(x), n1(p.base - p.h + boardY * p.s), labelScale, [
        card(RR(-61, -23, 122, 45, 5), P.woodDark, 2, 1.5), f(RR(-58, -20, 116, 39, 3), P.mustard),
        thaiLabel(0, -3, name, { size: 15, weight: 900, fill: P.navyDeep }),
        thaiLabel(0, 15, `ขาย ${getPlotPrice(state, data, p.index).toLocaleString()}`, { size: 14.5, weight: 800, fill: P.coralDark }),
      ]);
    }
    const w = p.index === 0 && labelScale < 1.2 ? 146 : 124;
    const y = p.base - p.h - (p.front ? 2 : 6);
    let on = '';
    let off = '';
    for (let k = 0; k < SOI9_MAX_LEVEL; k += 1) {
      if (k < plot.level) on += C(-22 + k * 11, 8, 3.4);
      else off += C(-22 + k * 11, 8, 3.4);
    }
    const half = (w / 2) * labelScale;
    const cx = Math.max(half + 1, Math.min(VIEW_W - half - 1, p.cx));
    return at(n1(cx), n1(y), labelScale, [
      card(RR(-w / 2, -17, w, 32, 6), P.navyDeep, 2, 1.5),
      f(RR(-w / 2 + 3, -14, w - 6, 26, 4), P.creamCore),
      thaiLabel(0, 1, name, { size: 15, weight: 900, fill: P.navyDeep }),
      f(on, P.coral), f(off, '#CDBE9F'),
    ]);
  });
}

function drawHits({ plots, data, canEnter }) {
  return DEPTH.map((p) => {
    const plot = plots[p.index];
    const meta = getShopMeta(data, SOI9_SHOP_IDS[p.index]);
    const isDoor = Boolean(plot) && canEnter(p.index);
    const top = p.base - p.h - 24;
    return el('rect', {
      class: 'soi9-hit', x: Math.max(0, p.x - 3), y: top, width: p.w + 6, height: p.base - top + 12, rx: 8, fill: '#fff', 'fill-opacity': 0,
      'data-act': isDoor ? 'soi9Enter' : 'soi9Plot', 'data-plot': p.index, role: 'button', tabindex: 0,
      'aria-label': plot ? `${isDoor ? 'เข้า' : ''}${meta.name} ขั้น ${plot.level}` : `${meta.comingSoon ? 'เร็ว ๆ นี้' : 'ขายที่ดิน'} ${meta.name}`,
    });
  });
}

export function createScene(host) {
  const svg = el('svg', { class: 'soi9-svg', viewBox: `0 ${VIEW_Y} ${VIEW_W} ${VIEW_H}`, preserveAspectRatio: 'xMidYMid meet', role: 'group', 'aria-label': 'ภาพซอย 9' });
  host.appendChild(svg);
  const strollers = createStageWalkers({ width: VIEW_W });

  function drawPeople({ state, visitors }, front) {
    const perPlot = PLOTS.map(() => 0);
    let lane = 0;
    if (!front) strollers.begin();
    const nodes = [];
    for (const v of visitors) {
      const person = state.persons[v.personId];
      if (!person) continue;
      const spot = v.plotIndex === null ? null : PLOTS[v.plotIndex];
      if (spot ? spot.front !== front : front) continue;
      if (!spot && lane >= MAX_WALKERS) continue;
      const mood = person.mood >= 75 ? 'happy' : (person.mood <= 30 ? 'angry' : 'main');
      const track = LANES[lane % 2];
      const s = spot ? (spot.front ? 0.37 : 0.29) : track.s;
      const motion = mood === 'happy' && spot ? ' bounce' : '';
      const who = el('g', { class: `who${motion}`, style: `--delay:-${((v.seed % 230) / 100).toFixed(2)}s;--u:4px` });
      who.appendChild(createPersonGroup(person.look, mood, person.age < 15));
      const node = el('g', { class: 'paper-actor soi9-person', 'data-pose': spot ? 'idle' : 'walk' });
      node.appendChild(who);
      if (spot) {
        const x = spot.cx + [-0.3, 0.26, 0][perPlot[v.plotIndex] % 3] * spot.w;
        perPlot[v.plotIndex] += 1;
        node.setAttribute('transform', `translate(${n1(x)} ${spot.base + (spot.front ? 13 : 9)}) scale(${s})`);
      } else {
        const dir = v.seed % 2 ? 1 : -1;
        strollers.add(v.personId, node, { x: (lane * 105 + (v.seed % 90)) % VIEW_W, y: track.y, s, dir, speed: WALK_SPEED + (v.seed % 7) });
        lane += 1;
        continue;
      }
      nodes.push(node);
    }
    if (!front) {
      if (getSoi9Plots(state).some((p) => p?.shopId === 'moto_win')) {
        const node = el('g', {});
        node.appendChild(buildVehicleSvg('scooter', 'soi9-win-0'));
        strollers.add('bike', node, { x: 40, y: 328, s: 1.3, dir: 1, speed: BIKE_SPEED });
      }
      return [...nodes, ...strollers.nodes()];
    }
    return nodes;
  }

  const peopleKey = ({ visitors, state, plots }) => `${visitors.map((v) => {
    const m = state.persons[v.personId]?.mood;
    return `${v.personId}${v.plotIndex}${m >= 75 ? 'h' : (m <= 30 ? 'a' : 'm')}`;
  }).join()}|${plots.some((p) => p?.shopId === 'moto_win')}`;
  const projectKey = (id) => ({ state }) => hasSoi9Project(state, id);
  const plotsKey = ({ plots }) => plots.map(plotKey).join('|');

  const diorama = createDiorama({
    root: svg,
    makeGroup: (id) => el('g', { class: `soi9-part soi9-${id}` }),
    parts: [
      { id: 'sky', key: ({ timeOfDay, isRainy }) => `${timeOfDay}${isRainy}`, draw: drawSky },
      { id: 'backdrop', key: ({ state, festival }) => `${hasSoi9Project(state, 'cables')}${festival}`, draw: drawBackdrop },
      { id: 'dorm', key: ({ state, timeOfDay }) => `${timeOfDay}|${state.buildingTheme}|${state.floors?.length}|${Object.values(state.rooms || {}).map((r) => (r.householdId ? 1 : 0)).join('')}`, draw: drawDorm },
      { id: 'rear', ...drawPlots(false) },
      { id: 'street', key: ({ state, isRainy, timeOfDay }) => `${isRainy}${timeOfDay === 'night'}${hasSoi9Project(state, 'drainage')}`, draw: drawStreet },
      { id: 'pools', key: (ctx) => `${ctx.timeOfDay}|${ctx.isRainy}|${hasSoi9Project(ctx.state, 'street_lights')}|${plotsKey(ctx)}`, draw: drawPools },
      { id: 'lamps', key: projectKey('street_lights'), draw: drawLamps },
      { id: 'front', ...drawPlots(true) },
      { id: 'props', key: ({ timeOfDay }) => timeOfDay === 'night', draw: ({ timeOfDay }) => buildPavementProps(timeOfDay) },
      { id: 'festival', key: ({ festival }) => String(festival), draw: drawFestival },
      { id: 'arch', key: projectKey('arch'), draw: drawArch },
      { id: 'shade', key: ({ timeOfDay }) => timeOfDay, draw: ({ timeOfDay }) => (SHADE[timeOfDay] ? f(R(FAR_L, -1600, FAR_W, 3400), P.navyNight, { opacity: SHADE[timeOfDay] }) : null) },
      { id: 'glow', key: (ctx) => (ctx.timeOfDay === 'morning' ? 'off' : `${plotsKey(ctx)}${hasSoi9Project(ctx.state, 'street_lights')}${hasSoi9Project(ctx.state, 'arch')}${ctx.festival}`), draw: (ctx) => (ctx.timeOfDay === 'morning' ? null : drawGlow(ctx)) },
      // People stand above the night layer and the shop lights, so they never look see-through
      { id: 'people-rear', key: peopleKey, draw: (ctx) => drawPeople(ctx, false) },
      { id: 'people-front', key: peopleKey, draw: (ctx) => drawPeople(ctx, true) },
      { id: 'rain', key: ({ isRainy }) => isRainy, draw: drawRain },
      { id: 'signs', key: (ctx) => `${plotsKey(ctx)}|${ctx.labelScale}`, draw: drawSigns },
      { id: 'hits', key: plotsKey, draw: drawHits },
    ],
  });

  function labelScale() {
    const box = svg.getBoundingClientRect();
    const scale = Math.min(box.width / VIEW_W, box.height / VIEW_H);
    return scale > 0 ? Number(Math.max(1, Math.min(1.55, 14.2 / (15 * scale))).toFixed(2)) : 1;
  }

  /** ctx = { state, data, timeOfDay, isRainy, visitors } */
  function complete(ctx) {
    const festival = getFestivalStatus(ctx.state).isOn ? ctx.state.soi9.festivalId : null;
    return { ...ctx, festival, plots: getSoi9Plots(ctx.state), labelScale: labelScale() };
  }

  return {
    build: (ctx, onProgress) => diorama.build(complete(ctx), onProgress),
    update: (ctx) => diorama.update(complete(ctx)),
    /** Confetti over a plot, or over the street when plotIndex is null. */
    celebrate({ plotIndex }) {
      const p = PLOTS[plotIndex];
      burstPaper(svg, p ? p.cx : 195, p ? p.base - p.h * 0.6 : 300);
    },
    step: (dtMs) => strollers.step(dtMs),
    destroy() {
      strollers.clear();
      diorama.destroy();
      svg.remove();
    },
  };
}
