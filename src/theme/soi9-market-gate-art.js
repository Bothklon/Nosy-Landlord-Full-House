/**
 * Loading picture of the night market: two striped tarps hang from a pole, the stalls behind
 * throw their shadows on the cloth. The tarps gather to the sides when the gate opens.
 * Static art: drawn once per visit, no timers, no RNG.
 */
import { el, f, l, at, C, R, RR, circle, smoke, paperShape, thaiLabel, SHADOWBOX_PALETTE as P } from '../core/scene-kit.js';
import { splitPicture } from '../core/split-picture.js';

const MID = 195;
const SIDE = 1400;
const STRIPE = 39;
const n1 = (v) => Number(v.toFixed(1));
const card = (d, fill, shadow = 1, thickness = 0) => paperShape(d, fill, { shadow, thickness });

function sky() {
  let stars = '';
  for (let i = 0; i < 40; i += 1) stars += C(-200 + ((i * 97) % 790), 10 + ((i * 61) % 170), i % 5 ? 1.1 : 1.8);
  let roofs = `M${-SIDE} 300V210`;
  for (let i = 0, x = -SIDE; x < SIDE + 390; i += 1) {
    const w = 44 + ((i * 17) % 38);
    roofs += `L${x + w / 2} ${150 + ((i * 41) % 40)}L${x + w} 210`;
    x += w;
  }
  return [f(R(-SIDE, -400, SIDE * 2 + 390, 1700), '#1B2B4B'), f(stars, P.creamCore, { opacity: 0.7 }), card(`${roofs}V300z`, '#4A3F66', 2), f(R(-SIDE, 206, SIDE * 2 + 390, 60), P.warmYellow, { opacity: 0.22 })];
}

/** Paper puppet, 170 high and facing right. Limbs are round strokes, so every joint reads. */
function puppet({ x, s = 1, flip = false, hair = '', body, limbs, thin = '', extra = '' }) {
  const g = el('g', { transform: `translate(${x} 646) scale(${flip ? -s : s} ${s})` });
  g.append(f(`${C(0, -146, 17)}M12-150l9 6-8 5z${hair}${body}${extra}`, P.navyNight), l(limbs, P.navyNight, 11));
  if (thin) g.append(l(thin, P.navyNight, 3));
  return g;
}

const SHIRT = 'M-14-126q14-8 27 0l4 66h-34z';
const SKIRT = 'M-13-126q13-8 25 0l2 40 15 46h-46l5-46z';
const WALK = 'M-6-62L-18-32-26-4h9M7-62L16-34 14-4h9';
const LEGS = 'M-7-42v38h8M8-42v38h8';

/** Shadows on the lit cloth: a market evening told by five people and what they carry. */
function puppets() {
  const stalls = el('g', { opacity: 0.13 });
  for (const x of [66, 330, -190, 580]) stalls.append(at(x, 646, 1, [f('M-78 0V-62H78V0zM-70-62V-158H-63V-62zM63-62V-158H70V-62zM-92-150L-74-196H74L92-150zM-52-62v-16h20v16zM-20-62v-24h16v24zM12-62v-14h34v14z', P.navyNight)]));
  const cast = el('g', { opacity: 0.4 });
  cast.append(
    // Carrier with two baskets on a shoulder pole and a palm hat
    puppet({ x: 70, s: 1.3, hair: 'M-30-152L0-176 30-152z', body: SHIRT, limbs: `${WALK}M10-116L26-100 20-126M-10-116L-22-96-30-124`, thin: 'M-66-120Q0-140 66-120M-62-121L-76-70M-62-121L-46-70M62-121L46-70M62-121L76-70', extra: 'M-80-72h38l-6 26h-26zM42-72h38l-6 26H48zM-74-74a7 7 0 0 1 14 0a7 7 0 0 1 14 0zM48-74a7 7 0 0 1 14 0a7 7 0 0 1 14 0z' }),
    // Mother with a shopping bag, her child holds a balloon
    puppet({ x: 260, s: 0.97, flip: true, hair: `${C(-14, -160, 10)}`, body: SKIRT, limbs: `${LEGS}M9-116L26-92 40-84M-9-116L-20-90-18-66`, thin: 'M-18-66l-9 14M-18-66l9 14', extra: 'M-32-54h28l3 32h-34zM-28-54q0-12 6-10l2 10z' }),
    puppet({ x: 206, s: 0.6, flip: true, hair: 'M-17-150q-2-20 17-20t17 14l10 2-10 4z', body: SHIRT, limbs: `${WALK}M-10-116L-28-112-42-118M10-116L26-128 30-146`, thin: 'M30-146Q24-190 34-216', extra: 'M34-272a25 29 0 1 1-1 0zM30-216h9l3 7H27z' }),
    // Man with a tray of drinks on his shoulder
    puppet({ x: 344, s: 1.04, flip: true, hair: 'M-18-148q0-21 19-21t18 15l12 3-14 3z', body: SHIRT, limbs: `${WALK}M10-116L30-122 28-158M-10-116L-22-92-12-76`, extra: 'M2-168h54v5H2zM8-168l-2-20h13l-2 20zM24-168l-2-20h13l-2 20zM40-168l-2-20h13l-2 20z' }),
    // Only seen on wide screens
    puppet({ x: -70, s: 0.95, hair: `${C(-16, -158, 9)}`, body: SKIRT, limbs: `${LEGS}M9-116L30-104 44-120M-9-116L-18-92-10-74`, thin: 'M44-120v-34', extra: 'M36-154h16v24H36z' }),
    puppet({ x: 470, s: 1, flip: true, hair: 'M-18-148q0-21 19-21t18 15z', body: SHIRT, limbs: `${WALK}M10-116L24-90 34-74M-10-116L-22-92-24-68`, extra: 'M20-74h30l3 34H17z' })
  );
  const g = el('g');
  g.append(stalls, cast);
  return g;
}

function tarps() {
  let red = '';
  let cream = '';
  let folds = '';
  let shine = '';
  let hemA = '';
  let hemB = '';
  for (let i = -36; i < 46; i += 1) {
    const x = i * STRIPE;
    const cloth = R(x, 262, STRIPE + 0.5, 1100);
    const flap = `M${x} 252h${STRIPE}v34q0 18-${STRIPE / 2} 18t-${STRIPE / 2}-18z`;
    if (i % 2) { cream += cloth; hemA += flap; } else { red += cloth; hemB += flap; }
    // Cloth falls in soft folds that get wider towards the floor
    folds += `M${x + 27} 300h6l${n1(5 + (i % 3) * 2)} 900h-17z`;
    shine += `M${x + 6} 300h4l3 900h-9z`;
  }
  return [
    f(red, P.coral), f(cream, P.creamCore),
    f(C(MID, 560, 250), P.warmYellow, { opacity: 0.2 }), f(C(MID, 570, 170), P.warmYellow, { opacity: 0.26 }),
    puppets(),
    f(folds, P.navyNight, { opacity: 0.12 }), f(shine, '#fff', { opacity: 0.16 }),
    // The two tarps overlap at the seam
    f(R(MID - 9, 262, 9, 1100), P.navyNight, { opacity: 0.2 }),
    f(R(-SIDE, 300, SIDE * 2 + 390, 12), P.navyNight, { opacity: 0.2 }),
    f(hemA, P.tealMid), f(hemB, P.creamCore),
    card(R(-SIDE, 244, SIDE * 2 + 390, 12), P.woodDark, 2, 2),
  ];
}

function sign() {
  const bulbs = [];
  let dots = '';
  let halo = '';
  for (let i = 0; i <= 13; i += 1) {
    const x = 26 + i * 26;
    for (const y of [138, 224]) {
      dots += C(x, y, 3.6);
      halo += C(x, y, 9);
    }
  }
  bulbs.push(f(halo, P.warmYellow, { opacity: 0.22 }), f(dots, P.warmYellow));
  return [
    f(R(58, 214, 6, 34) + R(326, 214, 6, 34), P.woodDark),
    card(RR(12, 126, 366, 110, 12), P.coralDark, 3, 4),
    card(RR(24, 147, 342, 68, 8), P.navyDeep, 1),
    l(RR(29, 152, 332, 58, 6), P.mustard, 2),
    thaiLabel(MID, 194, 'ตลาดนัดกลางคืน', { size: 38, weight: 900, fill: P.mustard }),
    ...bulbs,
  ];
}

/** Grill on the left and a queue of stools on the right, in front of the cloth. */
function foreground() {
  let sticks = '';
  let meat = '';
  for (let i = 0; i < 5; i += 1) {
    sticks += `M${40 + i * 17} 598v-34`;
    meat += R(36 + i * 17, 566, 8, 9) + R(36 + i * 17, 577, 8, 9) + R(36 + i * 17, 588, 8, 7);
  }
  const stool = (x, y, c) => [card(`M${x + 5} ${y}l-7 46h7l4-34h22l4 34h7l-7-46z`, c, 1), card(RR(x, y - 6, 42, 11, 4), c, 2, 2)];
  return [
    f('M12 676a66 9 0 1 0 132 0a66 9 0 1 0-132 0zM286 676a50 8 0 1 0 100 0a50 8 0 1 0-100 0z', P.navyNight, { opacity: 0.32 }),
    f(R(30, 626, 6, 50) + R(116, 626, 6, 50), P.navyDeep),
    card('M22 602H132L122 634H32z', '#4B4F5C', 2, 2), f('M34 606h86l-3 8H37z', '#FF9C5A'),
    f(R(18, 598, 118, 5), P.navyDeep), l(sticks, P.woodLight, 3), f(meat, P.woodDark), f(R(36, 568, 8, 3) + R(53, 568, 8, 3) + R(70, 568, 8, 3) + R(87, 568, 8, 3) + R(104, 568, 8, 3), P.peach),
    at(52, 556, 2.2, [smoke(0, 0, 3)]), at(98, 550, 2, [smoke(0, 0, 3)]),
    ...stool(292, 628, P.tealMid), ...stool(338, 634, P.mustard),
  ];
}

const draw = () => [...sky(), ...tarps(), ...sign(), ...foreground()];

/** A food cart rolls along the progress bar. */
function rider() {
  const svg = el('svg', { viewBox: '-30 -44 60 46', width: 58, height: 45, 'aria-hidden': 'true' });
  svg.append(
    f(R(-20, -34, 2.5, 24) + R(17, -34, 2.5, 24), P.woodDark), f(R(-17, -29, 34, 15), P.warmYellow),
    card('M-26-32l5-10h42l5 10z', P.coral, 1), f('M-13-42h8l-1 10h-9zM4-42h8l3 10H5z', P.creamCore),
    card(RR(-23, -17, 46, 12, 2), P.tealMid, 1), f(C(-6, -19, 3) + C(2, -19, 3) + C(10, -19, 3), P.mustard),
    circle(-12, -4, 5, P.navyDeep), circle(-12, -4, 1.8, P.creamCore), circle(12, -4, 5, P.navyDeep), circle(12, -4, 1.8, P.creamCore), l('M23-13h6', P.woodDark, 2.4)
  );
  return svg;
}

export const createGateArt = () => ({ ...splitPicture(draw), rider: rider(), motion: 'curtain' });
