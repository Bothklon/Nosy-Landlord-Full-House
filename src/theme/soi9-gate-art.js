/**
 * Paper-cut picture on the two loading doors of Soi 9 (dusk street seen from the soi mouth).
 * Both halves are cut from one drawing, so they meet at the seam and split when the doors open.
 * Static art: drawn once per visit, no timers, no RNG.
 */
import { el, f, l, at, C, R, RR, circle, paperShape, thaiLabel, SHADOWBOX_PALETTE as P } from '../core/scene-kit.js';
import { splitPicture } from '../core/split-picture.js';
import { buildVehicleSvg } from '../vehicles.js';

const W = 390;
const H = 844;
const MID = W / 2;
const SIDE = 1400;
const n1 = (v) => Number(v.toFixed(1));
const card = (d, fill, shadow = 1, thickness = 0) => paperShape(d, fill, { shadow, thickness });

/** Mirrors x for the right door, so every building is described once. */
const mirror = (side, x, w = 0) => (side < 0 ? x : W - x - w);

function sky() {
  let stars = '';
  for (let i = 0; i < 44; i += 1) stars += C(-120 + ((i * 97) % 630), 16 + ((i * 61) % 200), i % 5 ? 1.1 : 1.8);
  const wave = (y, a) => `M-${SIDE} ${H}V${y}H-60Q40 ${y - a} ${MID} ${y}T450 ${y}H${SIDE + W}V${H}z`;
  return [
    f(R(-SIDE, -400, SIDE * 2 + W, 1400), '#1B2B4B'),
    f(stars, P.creamCore, { opacity: 0.7 }),
    card(wave(232, 34), '#4A3F66', 2),
    card(wave(286, -30), '#8C5570', 2),
    card(wave(338, 26), '#D07C70', 2),
    card(wave(392, -20), '#F0AE82', 1),
    f(C(MID, 372, 92), P.warmYellow, { opacity: 0.22 }),
    f(C(MID, 372, 70), P.warmYellow, { opacity: 0.35 }),
    circle(MID, 372, 50, P.warmYellow),
  ];
}

/** One shophouse. Windows are listed per row; about two of three are lit. */
function house(side, x, top, w, fill, { storey = 54, awning = null, seed = 0, shadow = 2 } = {}) {
  const X = mirror(side, x, w);
  const base = 640;
  const out = [card(R(X, top, w, base - top), fill, shadow), card(R(X - 5, top - 9, w + 10, 13), P.navyDeep, 1)];
  const cols = Math.max(1, Math.round(w / 34));
  const cw = w / cols;
  let lit = '';
  let dark = '';
  let bars = '';
  for (let y = top + 16, row = 0; y < 512; y += storey, row += 1) {
    for (let c = 0; c < cols; c += 1) {
      const wx = n1(X + c * cw + cw * 0.2);
      const ww = n1(cw * 0.6);
      if ((row * 5 + c * 4 + seed) % 3) lit += R(wx, y, ww, storey * 0.52);
      else dark += R(wx, y, ww, storey * 0.52);
      bars += `M${n1(wx + ww / 2)} ${y}v${n1(storey * 0.52)}M${wx} ${n1(y + storey * 0.2)}h${ww}`;
    }
  }
  out.push(f(dark, P.vacantNight), f(lit, P.nightGold), l(bars, fill, 2));
  // Open shop front on the ground floor
  out.push(f(R(X + 6, 566, w - 12, 74), P.navyNight), f(R(X + 10, 572, w - 20, 68), P.warmYellow, { opacity: 0.82 }));
  let shelf = '';
  for (let sx = X + 14; sx < X + w - 20; sx += 13) shelf += R(n1(sx), 590, 8, 11) + R(n1(sx + 2), 612, 8, 10);
  out.push(f(shelf, P.woodWarm), f(R(X + 10, 601, w - 20, 3) + R(X + 10, 622, w - 20, 3), P.woodDark));
  if (awning) {
    const count = Math.max(4, Math.round(w / 15));
    const u = w / count;
    let a = '';
    for (let i = 0; i < count; i += 2) a += `M${n1(X + i * u)} 548h${n1(u)}v22q-${n1(u / 2)} 11-${n1(u)} 0z`;
    let b = '';
    for (let i = 1; i < count; i += 2) b += `M${n1(X + i * u)} 548h${n1(u)}v22q-${n1(u / 2)} 11-${n1(u)} 0z`;
    out.push(f(R(X + 3, 574, w, 9), P.navyNight, { opacity: 0.3 }), f(a, awning), f(b, P.creamCore), f(R(X, 546, w, 4), P.navyDeep));
  }
  return out;
}

/** Vertical shop sign that hangs over the street. */
function hangingSign(side, x, y, text, fill, ink = P.creamCore) {
  const h = 22 + text.length * 22;
  const X = mirror(side, x, 34);
  return [
    f(R(mirror(side, x - 14, 16), y + 8, 16, 4) + R(mirror(side, x - 14, 16), y + h - 14, 16, 4), P.navyNight),
    card(RR(X, y, 34, h, 5), fill, 2, 2),
    l(RR(X + 3.5, y + 3.5, 27, h - 7, 3), ink, 1.4, { opacity: 0.75 }),
    ...text.map((t, i) => thaiLabel(X + 17, y + 29 + i * 22, t, { size: 17, weight: 900, fill: ink })),
  ];
}

function street() {
  const steps = [];
  for (const [y, h, w] of [[652, 9, 4], [676, 14, 6], [708, 20, 9], [750, 30, 13], [806, 44, 18]]) steps.push(`M${MID - w / 2} ${y}h${w}l${n1(w * 0.1)} ${h}h-${n1(w * 1.2)}z`);
  let curbA = '';
  let curbB = '';
  // Red and white kerb stones, bigger as they come closer
  for (let i = 0; i < 9; i += 1) {
    const at0 = (i / 9) ** 1.7;
    const at1 = ((i + 1) / 9) ** 1.7;
    const y0 = 636 + at0 * 208;
    const y1 = 636 + at1 * 208;
    const x0 = 128 - at0 * 128;
    const x1 = 128 - at1 * 128;
    for (const s of [-1, 1]) {
      const X = (v) => n1(s < 0 ? v : W - v);
      const d = `M${X(x0)} ${n1(y0)}L${X(x1)} ${n1(y1)}L${X(x1 - 8 - at1 * 12)} ${n1(y1)}L${X(x0 - 8 - at0 * 12)} ${n1(y0)}z`;
      if (i % 2) curbA += d;
      else curbB += d;
    }
  }
  return [
    f(R(-SIDE, 636, SIDE * 2 + W, 700), '#7C6A78'),
    card(`M128 636H262L390 844V1400H0V844z`, '#3D4860', 1),
    f(`M178 636h34l70 208h-174z`, P.warmYellow, { opacity: 0.1 }),
    f(steps.join(''), P.creamCore, { opacity: 0.85 }),
    f(curbA, P.coral), f(curbB, P.paperWhite),
  ];
}

function bulbs(x1, x2, y, sag) {
  let dots = '';
  let halo = '';
  const n = 14;
  for (let i = 1; i < n; i += 1) {
    const t = i / n;
    const x = n1(x1 + (x2 - x1) * t);
    const by = n1(y + sag * 4 * t * (1 - t) + 5);
    dots += C(x, by, 3.6);
    halo += C(x, by, 9);
  }
  return [l(`M${x1} ${y}Q${(x1 + x2) / 2} ${y + sag * 2} ${x2} ${y}`, P.navyNight, 1.6), f(halo, P.warmYellow, { opacity: 0.2 }), f(dots, P.warmYellow)];
}

function arch() {
  const out = [];
  for (const side of [-1, 1]) {
    const x = mirror(side, 6, 24);
    out.push(card(R(x, 214, 24, 440), P.coral, 3), f(R(x, 262, 24, 7) + R(x, 420, 24, 7) + R(x, 560, 24, 7), P.mustard), card(RR(x - 6, 636, 36, 24, 3), P.coralDark, 1, 3));
  }
  out.push(
    card('M-16 236Q195 150 406 236V210Q195 122-16 210z', P.coralDark, 3, 3),
    card('M72 226V166Q195 122 318 166V226Q195 186 72 226z', P.navyDeep, 3, 3),
    l('M79 217V171Q195 130 311 171V217Q195 179 79 217z', P.mustard, 2.4),
    thaiLabel(144, 196, 'ซอย', { size: 38, weight: 900, fill: P.mustard }),
    thaiLabel(246, 194, '9', { size: 46, weight: 900, fill: P.mustard })
  );
  return out;
}

/** Noodle cart on the left, cat and plants on the right: the dark front layer of the box. */
function foreground() {
  const out = [
    // Cart
    f('M18 806a66 9 0 1 0 132 0a66 9 0 1 0-132 0z', P.navyNight, { opacity: 0.35 }),
    f(R(30, 690, 5, 60) + R(130, 690, 5, 60), P.woodDark),
    f(R(35, 706, 95, 42), P.warmYellow, { opacity: 0.55 }),
    card(RR(22, 744, 120, 46, 4), P.tealMid, 2, 3), f(R(28, 754, 108, 4) + R(28, 780, 108, 3), P.tealSoft),
    card(RR(42, 722, 34, 23, 3), '#C9CED2', 1), f(R(40, 720, 38, 5), P.navyDeep),
    f(C(98, 738, 8) + C(116, 738, 8), P.creamCore), f(R(90, 737, 34, 8), P.coral),
    card('M14 696L24 664H140L150 696z', P.coral, 2, 2),
    f('M38 664h17l-3 32H31zM72 664h18l1 32H70zM107 664h17l8 32h-19z', P.creamCore),
    thaiLabel(82, 774, 'บะหมี่', { size: 16, weight: 900, fill: P.creamCore }),
    card(C(48, 798, 15), P.navyDeep, 1), circle(48, 798, 5, P.creamCore), card(C(118, 798, 15), P.navyDeep, 1), circle(118, 798, 5, P.creamCore),
    l('M52 714q-8-9 0-17t0-17M66 712q-7-8 0-15t0-15', P.creamCore, 3, { opacity: 0.55 }),
    // Potted plants
    card('M330 756h42l-6 46h-30z', P.woodWarm, 2), f(R(327, 752, 48, 8), P.woodDark),
    card('M351 754q-34-8-36-46q26 6 34 28q-8-36 6-58q18 24 8 58q10-22 30-24q0 34-42 42z', P.leafDark, 2),
    f('M351 750q-20-12-26-32q20 10 26 32zM355 738q-4-24 2-44q8 22-2 44z', P.leafLight),
    // Cat looking down the soi
    f('M256 806a28 5 0 1 0 56 0a28 5 0 1 0-56 0z', P.navyNight, { opacity: 0.35 }),
    card('M264 805q-4-30 12-38l-2-17 9 7h8l9-7-1 18q14 9 11 37z', '#E9963F', 2),
    l('M308 801q20 2 17-15q-2-9 5-11', '#E9963F', 6), l('M272 782h7M271 790h7M302 782h-7M303 790h-7M282 757v5M288 757v5', '#A85F22', 2.2),
  ];
  return out;
}

function draw() {
  const out = [...sky()];
  // Far rows first, then closer and darker ones: three sheets of card on each side
  for (const s of [-1, 1]) {
    out.push(
      ...house(s, 122, s < 0 ? 470 : 486, 34, '#8A5F78', { storey: 32, seed: s < 0 ? 0 : 1, shadow: 1 }),
      ...house(s, 70, s < 0 ? 398 : 424, 62, s < 0 ? '#5C4C72' : '#6A4A68', { storey: 44, awning: s < 0 ? P.tealMid : P.coral, seed: s < 0 ? 1 : 2 })
    );
  }
  out.push(...street());
  for (const s of [-1, 1]) {
    for (let k = 0; k < 4; k += 1) {
      const w = 170;
      out.push(...house(s, -92 - k * 176, (s < 0 ? 306 : 338) - ((k * 37) % 60), w, k % 2 ? '#33446A' : (s < 0 ? P.tealDark : '#36375E'), { storey: 60, awning: k % 2 ? P.tealMid : (s < 0 ? P.coral : P.mustard), seed: k + (s < 0 ? 0 : 2) }));
    }
  }
  out.push(
    l('M-300 300Q60 344 195 318T700 296M-300 312Q50 366 195 330T700 306M-300 322Q80 380 195 340T700 318', P.navyNight, 1.8),
    ...bulbs(30, 360, 250, 22),
    ...hangingSign(-1, 84, 436, ['ข้', 'า', 'ว'], P.coral),
    ...hangingSign(1, 84, 452, ['ห', 'อ'], P.tealMid, P.warmYellow),
    ...arch(),
    // The tip card covers the lowest fifth of the doors, so the front layer stands above it
    at(-4, -126, 1, foreground())
  );
  return out;
}

/** The delivery bike that rides along the progress bar. */
function createRider() {
  const svg = el('svg', { viewBox: '-26 -36 52 40', width: 58, height: 45, 'aria-hidden': 'true' });
  svg.appendChild(at(0, 0, 1, [buildVehicleSvg('scooter', 'soi9-win-0')]));
  return svg;
}

export const createSoi9GateArt = () => ({ ...splitPicture(draw, { width: W, height: H }), rider: createRider() });
