/**
 * Core Modular SVG+ Papercut Avatar Renderer (V4 9-Layer Standard, 100x170 frame + bust() crop)
 * - Generic core module (no domain-specific references)
 * - Zero <filter>, Zero blur, Zero .innerHTML
 * - Preserves Paper Glide identity: static standing lower-body standee (no walking leg animation)
 * - Child foot alignment: translate(10 34) scale(0.8) => 170 * 0.8 + 34 = 170 (exact ground baseline)
 */

import { el, f, l, circle, INK, CREAM } from './scene-kit.js';

export const AVATAR_SKIN_PALETTES = Object.freeze([
  ['#f7d9c4', '#e3b89c'],
  ['#eac09e', '#d29e79'],
  ['#c9936c', '#aa744f'],
  ['#fde4d2', '#e9c4ac'],
]);

const DEFAULT_LOOK = Object.freeze({
  skin: 0,
  head: 'oval',
  hair: 'short',
  back: 'none',
  hc: '#2c221e',
  top: '#356b6e',
  bottom: '#384659',
  skirt: 0,
  glasses: 0,
  acc: 'none',
  prop: 'none',
});

// V4 base geometry (100x170)
const HEAD_PATHS = {
  oval: 'M28 34Q28 12 50 12t22 22l2 12q-3 24-24 25T26 46z',
  round: 'M26 37Q26 13 50 13t24 24l1 10q-3 23-25 24T25 47z',
  softSquare: 'M28 33Q28 13 50 13t22 20l1 22q-1 15-23 16T27 55z',
};

const BODY = 'M33 81Q50 74 67 81L71 133H29z';
const ARM_L = 'M33 81C24 85 19 98 18 115l13 3q3-20 8-28z';
const ARM_R = 'M67 81C76 85 81 98 82 115l-13 3q-3-20-8-28z';

const FRONT_HAIR = {
  short: 'M27 42L25.8 28L31 15.5L40 8L53 6.2L64 9.5L71.5 18L74 30L73 42L69 30Q60 20 46 24L31 31Z',
  side: 'M26 46Q22 8 50 6Q78 8 74 46L70 31Q62 26 58 17Q48 29 31 30Z',
  fringe: 'M26 44Q22 7 50 6Q78 7 74 44L71 32L60 33L57 27L52 33L42 33L38 27L30 34Z',
  spiky: 'M26 42L20 26L30 22L29 10L41 13L47 2L55 11L66 5L67 16L79 20L73 42L69 29L58 25L50 30L40 25L31 31Z',
  parted: 'M26 45Q22 8 50 7Q78 8 74 45L70 31Q60 23 50 32Q40 23 30 31Z',
  thin: 'M27 44L26 30L32 20L34 29ZM73 44L74 30L68 20L66 29ZM36 13Q50 4 64 13L58 14Q50 10 42 14Z',
};

const BACK_HAIR = {
  long: 'M24 38Q14 86 27 100L73 100Q86 86 76 38L72 24Q50 0 28 24z',
  bob: 'M24 34Q16 66 28 74L72 74Q84 66 76 34L72 22Q50 0 28 22z',
  bun: 'M36 8Q36-9 50-9T64 8Q58 14 50 13T36 8z',
  pony: 'M38 10Q16 0 11 20Q7 42 17 60Q27 50 26 36Q28 26 42 22z',
  tails: 'M26 30Q6 34 12 72Q20 70 28 48zM74 30Q94 34 88 72Q80 70 72 48z',
};

const HEAD_ACC_NAMES = new Set(['cap', 'headband', 'bow', 'clipin']);

function normalizeAccList(acc) {
  if (!acc || acc === 'none') return [];
  if (Array.isArray(acc)) return acc.filter((item) => item && item !== 'none');
  return [String(acc)];
}

function appendWearAcc(parent, accId) {
  if (accId === 'apron') {
    parent.appendChild(f('M38 92h24l5 38H33z', CREAM, { opacity: 0.92 }));
    parent.appendChild(l('M40 92L37 80M60 92l3-12', CREAM, 3));
  } else if (accId === 'tie') {
    parent.appendChild(f('M47 80h6l-1.5 5L55 106l-5 6-5-6 3.5-21z', '#b23c36'));
  } else if (accId === 'vest') {
    parent.appendChild(f('M33 81l11-3 3 55H29zM67 81l-11-3-3 55h18z', INK, { opacity: 0.55 }));
  } else if (accId === 'cardigan') {
    parent.appendChild(l('M50 80v53', CREAM, 7));
  } else if (accId === 'towel') {
    parent.appendChild(f('M36 78q14 9 28 0l3 26h-7l-2-17q-8 3-16 0l-2 17h-7z', '#f4ecd8'));
  } else if (accId === 'hood') {
    parent.appendChild(f('M35 81q15 13 30 0l-3-6H38z', INK, { opacity: 0.3 }));
    parent.appendChild(l('M45 87v13M55 87v13', '#f4ecd8', 2));
  } else if (accId === 'plaid') {
    parent.appendChild(l('M40 79v54M50 77v56M60 79v54M31 96h38M30 112h40', CREAM, 1.8, { opacity: 0.55 }));
  }
}

function appendHeadAcc(parent, accId) {
  if (accId === 'cap') {
    parent.appendChild(f('M26 30Q26 5 50 5t24 25z', '#c2463c', { stroke: INK, 'stroke-width': 1.4 }));
    parent.appendChild(f('M24 28h40q16 0 18 5H24z', '#9c342c', { stroke: INK, 'stroke-width': 1.3 }));
  } else if (accId === 'headband') {
    parent.appendChild(l('M26 31Q50 18 74 31', '#e6a930', 4.6));
    parent.appendChild(l('M27 30Q50 18 73 30', '#fff3c4', 1.4));
  } else if (accId === 'bow') {
    parent.appendChild(f('M50 9L33-1v18zM50 9L67-1v18z', '#df5d7d', { stroke: INK, 'stroke-width': 1.2 }));
    parent.appendChild(circle(50, 9, 4, '#b63c5d', INK, 1.1));
  } else if (accId === 'clipin') {
    parent.appendChild(f('M62 16l10 5-4 6-9-6z', '#f0c04c', { stroke: INK, 'stroke-width': 1.1 }));
  }
}

function appendHandProp(parent, propId) {
  if (!propId || propId === 'none') return;
  const g = el('g', { class: `avatar-prop prop-${propId}`, 'data-prop': propId });
  if (propId === 'cup') {
    g.appendChild(f('M68 98h18l-3 25H71z', '#f6d9b8', { stroke: INK, 'stroke-width': 1.3 }));
    g.appendChild(f('M69 108h16l-2 15H71z', '#b9794d'));
    g.appendChild(l('M78 86v14', '#df5d50', 3));
    g.appendChild(f('M66 96h22v4H66z', CREAM, { stroke: INK, 'stroke-width': 1.1 }));
  } else if (propId === 'bag') {
    g.appendChild(f('M68 108h20v22H68z', '#df7a4c', { stroke: INK, 'stroke-width': 1.4 }));
    g.appendChild(l('M73 108q5-13 10 0', '#8a4525', 2.4));
  } else if (propId === 'phone') {
    g.appendChild(f('M73 102h11v19H73z', '#2b3a44', { stroke: INK, 'stroke-width': 1.3 }));
    g.appendChild(f('M75 105h7v12h-7z', '#9fd3d0'));
  } else if (propId === 'broom') {
    // Diagonal bamboo handle + fanned straw bristles + red binding cord
    g.appendChild(l('M70 132L88 86', '#8d5b34', 3.4));
    g.appendChild(l('M70 132L88 86', '#c9935b', 1.4));
    g.appendChild(f('M61 131L75 126L81 149L57 148z', '#d8b26a', { stroke: INK, 'stroke-width': 1.4 }));
    g.appendChild(l('M63 135L60 147M67 134L66 148M71 133L72 148M74 131L77 148', '#9c7338', 1.1));
    g.appendChild(l('M64 132L75 128', '#c2332b', 3.2));
  }
  parent.appendChild(g);
}

function appendFace(parent, mood, skinShade) {
  const g = el('g', { class: `avatar-face mood-${mood}` });
  const blushOp = mood === 'happy' ? 0.65 : 0.42;
  g.appendChild(el('ellipse', { cx: 35.5, cy: 57, rx: 4.6, ry: 2.8, fill: '#C97A6D', opacity: blushOp }));
  g.appendChild(el('ellipse', { cx: 64.5, cy: 57, rx: 4.6, ry: 2.8, fill: '#C97A6D', opacity: blushOp }));
  g.appendChild(f('M50 51.5L52.2 56.6Q50 57.8 47.8 56.6Z', skinShade, { opacity: 0.7 }));

  const addBrow = (d) => {
    g.appendChild(l(d, INK, 2.2));
    g.appendChild(l(d, '#5A463A', 0.9));
  };
  const addEye = (cx) => {
    g.appendChild(el('ellipse', { cx, cy: 47, rx: 4.2, ry: 3.4, fill: CREAM }));
    g.appendChild(circle(cx + 0.4, 47.3, 2.7, INK));
    g.appendChild(circle(cx + 1.3, 46.1, 0.95, CREAM));
  };

  if (mood === 'happy') {
    addBrow('M35.5 38q4.5-3.5 9.5-1');
    addBrow('M55 37q5-2.5 9.5 1');
    g.appendChild(l('M36 49q4-5.5 8 0M56 49q4-5.5 8 0', INK, 2));
    g.appendChild(f('M43 59.5q7 2 14 0q0 9.5-7 9.5t-7-9.5z', '#8B2626'));
    g.appendChild(f('M45 61q5 1.2 10 0v1.6q-5 1.2-10 0z', CREAM));
  } else if (mood === 'angry') {
    addBrow('M35 36.5l10.5 4.5');
    addBrow('M54.5 41l10.5-4.5');
    addEye(40);
    addEye(60);
    g.appendChild(l('M35.8 43.6L44.4 46.2M64.2 43.6L55.6 46.2', INK, 1.6));
    g.appendChild(l('M44 64q6-5 12 0', '#8B2626', 2.2));
  } else if (mood === 'sleepy') {
    addBrow('M35.5 39q5-2 9.5-1');
    addBrow('M55 38q4.5-1 9.5 1');
    g.appendChild(l('M36 47q4 3 8 0M56 47q4 3 8 0', INK, 2));
    g.appendChild(el('ellipse', { cx: 50, cy: 63.5, rx: 4, ry: 5, fill: '#8B2626' }));
  } else {
    addBrow('M36 39l9-1');
    addBrow('M55 38l9 1');
    addEye(40);
    addEye(60);
    g.appendChild(l('M35.6 45.4q4.4-3.2 8.8-.2M55.6 45.2q4.4-3 8.8.2', INK, 1.3));
    g.appendChild(l('M45 61q5 4 10 0', '#8B2626', 2));
  }
  parent.appendChild(g);
}

function appendGlasses(parent, style = 1) {
  const g = el('g', { fill: 'none', stroke: INK, 'stroke-width': 1.8 });
  if (style === 2) {
    g.appendChild(el('rect', { x: 33, y: 41.5, width: 14, height: 11, rx: 2 }));
    g.appendChild(el('rect', { x: 53, y: 41.5, width: 14, height: 11, rx: 2 }));
    g.appendChild(el('path', { d: 'M47 46h6' }));
  } else {
    g.appendChild(el('circle', { cx: 40, cy: 47, r: 7.5 }));
    g.appendChild(el('circle', { cx: 60, cy: 47, r: 7.5 }));
    g.appendChild(el('path', { d: 'M47.5 46h5' }));
  }
  parent.appendChild(g);
}

function buildCharacterLayers(lookInput, mood = 'main', isChild = false) {
  const p = { ...DEFAULT_LOOK, ...(lookInput || {}) };
  const [skin, dark] = AVATAR_SKIN_PALETTES[p.skin] || AVATAR_SKIN_PALETTES[0];
  const hc = p.hc || '#2c221e';
  const bottomColor = p.bottom || p.legs || '#384659';
  const headD = HEAD_PATHS[p.head] || HEAD_PATHS.oval;
  const frontD = FRONT_HAIR[p.hair] || FRONT_HAIR.short;
  const backD = BACK_HAIR[p.back] || '';

  const accList = normalizeAccList(p.acc);
  const headAccs = accList.filter((a) => HEAD_ACC_NAMES.has(a));
  const wearAccs = accList.filter((a) => !HEAD_ACC_NAMES.has(a));

  // Child foot alignment: 170 * 0.8 + 34 = 170 (exact same baseline as adult)
  const root = el('g', isChild ? { transform: 'translate(10 34) scale(0.8)' } : {});

  // Layer 1: White Sticker Outline (crisp cut-paper silhouette)
  const sticker = el('g', {
    class: 'avatar-sticker',
    fill: CREAM,
    stroke: CREAM,
    'stroke-width': 5.5,
    'stroke-linejoin': 'round',
    'stroke-linecap': 'round',
  });
  sticker.appendChild(el('path', { d: headD }));
  sticker.appendChild(el('path', { d: frontD }));
  if (backD) sticker.appendChild(el('path', { d: backD }));
  sticker.appendChild(el('path', { d: BODY }));
  sticker.appendChild(el('path', { d: ARM_L }));
  sticker.appendChild(el('path', { d: ARM_R }));
  sticker.appendChild(el('rect', { x: 36, y: 126, width: 12, height: 38 }));
  sticker.appendChild(el('rect', { x: 52, y: 126, width: 12, height: 38 }));
  sticker.appendChild(el('path', { d: 'M31 170q0-9 9-9h9v9zM51 170v-9h9q9 0 9 9z' }));
  if (p.skirt) sticker.appendChild(el('path', { d: 'M30 124h40l6 24H24z' }));
  root.appendChild(sticker);

  // Layer 2: Back Hair
  if (backD) {
    root.appendChild(f(backD, hc));
  }

  // Layer 3: Lower Body (static Paper Glide standee legs + shoes + optional skirt)
  const lower = el('g', { class: 'avatar-lower' });
  const legFill = p.skirt ? skin : bottomColor;
  lower.appendChild(el('rect', { x: 36, y: 126, width: 12, height: 38, fill: legFill }));
  lower.appendChild(el('rect', { x: 52, y: 126, width: 12, height: 38, fill: legFill }));
  lower.appendChild(f('M31 170q0-9 9-9h9v9zM51 170v-9h9q9 0 9 9z', INK));
  if (p.skirt) {
    lower.appendChild(f('M30 124h40l6 24H24z', bottomColor));
    lower.appendChild(f('M55 124h15l6 24H58z', INK, { opacity: 0.12 }));
  }
  root.appendChild(lower);

  // Layer 4: Neck + chin shadow
  root.appendChild(f('M43 66h14v8q1 4 6 6H37q5-2 6-6z', dark));

  // Layer 5: Left Arm + Hand
  root.appendChild(circle(25, 119, 6, skin));
  root.appendChild(f(ARM_L, p.top));
  root.appendChild(f(ARM_L, INK, { opacity: 0.16 }));

  // Layer 6: Torso + right fold shadow + collar + body wear
  root.appendChild(f(BODY, p.top));
  root.appendChild(f('M60 79l7 2 4 52H60z', INK, { opacity: 0.13 }));
  root.appendChild(l('M42 79L50 87L58 79', CREAM, 2));
  for (const wAcc of wearAccs) appendWearAcc(root, wAcc);

  // Layer 7: Right Arm + Hand Props + Right Hand
  root.appendChild(f(ARM_R, p.top));
  root.appendChild(f(ARM_R, INK, { opacity: 0.16 }));
  appendHandProp(root, p.prop);
  root.appendChild(circle(76, 122, 6, skin));

  // Layer 8: Head + cheek shade + face (4 moods)
  root.appendChild(f(headD, skin));
  root.appendChild(f('M62 14q10 6 10 20l2 12q-2 16-13 22 5-20 1-54z', dark, { opacity: 0.5 }));
  appendFace(root, mood, dark);

  // Layer 9: Front Hair + Head Accessories + Glasses
  root.appendChild(f(frontD, hc));
  for (const hAcc of headAccs) appendHeadAcc(root, hAcc);
  if (p.glasses) appendGlasses(root, p.glasses);

  return root;
}

/** Full-body 100x170 paper-cut character group (origin at feet 50,170) */
export function createPersonGroup(look, mood = 'main', isChild = false) {
  const wrap = el('g', { transform: 'translate(-50 -170)' });
  wrap.appendChild(buildCharacterLayers(look, mood, isChild));
  return wrap;
}

/** Bust crop SVG for cards/modals (viewBox 10 -12 80 92; child crop centers scaled head) */
export function createBustSvg(look, mood = 'main', isChild = false) {
  const svg = el('svg', {
    class: 'bust',
    viewBox: isChild ? '10 22 80 78' : '10 -12 80 92',
    width: '100%',
    height: '100%',
    'aria-hidden': 'true',
  });
  svg.appendChild(buildCharacterLayers(look, mood, isChild));
  return svg;
}
