/**
 * Core Modular SVG+ Shadowbox Lineless Avatar Renderer (V4 100x170 frame + bust() crop)
 * - Generic core module (zero domain-specific references, zero <filter>, zero blur, zero .innerHTML)
 * - Lineless layered cardstock style: 2-step cast shadow behind silhouette + inner cardstock shadows
 *   (bangs, chin, sleeves, skirt) + subtle sunlit paper rims (0.8px)
 * - Supports 100% of genetics.js look traits (SKIN_PALETTES, head, hair, back, acc, prop: cup/bag/phone/broom)
 * - Preserves Paper Glide standing baseline & child foot alignment: translate(10 34) scale(0.8) => y = 170
 */

import { el, f, l, circle, R, CREAM } from './scene-kit.js';
import { SHADOWBOX_PALETTE, RR, paperShape, shadeHex } from './shadowbox-kit.js';
import { appendSignatureBody, appendSignatureHead } from './avatar-signature.js';

export const CARRY_PROP_KEYS = Object.freeze([
  'convenience_bag',
  'laundry_basket',
  'laundry_folded',
  'parcel_box',
  'shady_bag',
  'pet_cage_covered',
  'big_speaker',
  'cooking_pot',
  'black_tape_box',
]);

export const VISUAL_TELL_KEYS = Object.freeze(['sweat', 'shifty', 'awkward']);

export const AVATAR_SKIN_PALETTES = Object.freeze([
  ['#f7d9c4', '#e3b89c'],
  ['#eac09e', '#d29e79'],
  ['#c9936c', '#aa744f'],
  ['#fde4d2', '#e9c4ac'],
]);

const DEFAULT_LOOK = Object.freeze({
  gender: 'm',
  skin: 0,
  head: 'oval',
  hair: 'short',
  back: 'none',
  hc: '#2c221e',
  top: '#2A727E',
  bottom: '#1D3C52',
  skirt: 0,
  glasses: 0,
  acc: 'none',
  prop: 'none',
});

// V4 base geometry (100x170)
const HEAD_PATHS = Object.freeze({
  oval: 'M28 34Q28 12 50 12t22 22l2 12q-3 24-24 25T26 46z',
  round: 'M26 37Q26 13 50 13t24 24l1 10q-3 23-25 24T25 47z',
  softSquare: 'M28 33Q28 13 50 13t22 20l1 22q-1 15-23 16T27 55z',
});

const BODY = 'M33 81Q50 74 67 81L71 133H29z';
const ARM_L = 'M33 81C24 85 19 98 18 115l13 3q3-20 8-28z';
const ARM_R = 'M67 81C76 85 81 98 82 115l-13 3q-3-20-8-28z';

const FRONT_HAIR = Object.freeze({
  short: 'M27 42L25.8 28L31 15.5L40 8L53 6.2L64 9.5L71.5 18L74 30L73 42L69 30Q60 20 46 24L31 31Z',
  side: 'M26 46Q22 8 50 6Q78 8 74 46L70 31Q62 26 58 17Q48 29 31 30Z',
  fringe: 'M26 44Q22 7 50 6Q78 7 74 44L71 32L60 33L57 27L52 33L42 33L38 27L30 34Z',
  spiky: 'M26 42L20 26L30 22L29 10L41 13L47 2L55 11L66 5L67 16L79 20L73 42L69 29L58 25L50 30L40 25L31 31Z',
  parted: 'M26 45Q22 8 50 7Q78 8 74 45L70 31Q60 23 50 32Q40 23 30 31Z',
  thin: 'M27 44L26 30L32 20L34 29ZM73 44L74 30L68 20L66 29ZM36 13Q50 4 64 13L58 14Q50 10 42 14Z',
});

const BACK_HAIR = Object.freeze({
  long: 'M24 38Q14 86 27 100L73 100Q86 86 76 38L72 24Q50 0 28 24z',
  bob: 'M24 34Q16 66 28 74L72 74Q84 66 76 34L72 22Q50 0 28 22z',
  bun: 'M36 8Q36-9 50-9T64 8Q58 14 50 13T36 8z',
  pony: 'M38 10Q16 0 11 20Q7 42 17 60Q27 50 26 36Q28 26 42 22z',
  tails: 'M26 30Q6 34 12 72Q20 70 28 48zM74 30Q94 34 88 72Q80 70 72 48z',
});

const HEAD_ACC_NAMES = new Set(['cap', 'headband', 'bow', 'clipin']);
const SHADOW_INK = SHADOWBOX_PALETTE.shadowSoft;
const FACE_INK = SHADOWBOX_PALETTE.navyDeep;

function normalizeAccList(acc) {
  if (!acc || acc === 'none') return [];
  if (Array.isArray(acc)) return acc.filter((item) => item && item !== 'none');
  return [String(acc)];
}

function appendWearAcc(parent, accId) {
  if (accId === 'apron') {
    parent.appendChild(f('M38 92h24l5 38H33z', SHADOW_INK, { opacity: 0.14, transform: 'translate(1.5 2)' }));
    parent.appendChild(f('M38 92h24l5 38H33z', '#FFF5DC', { opacity: 0.96 }));
    parent.appendChild(l('M40 92L37 80M60 92l3-12', '#FFF5DC', 3));
    parent.appendChild(el('rect', { x: 43, y: 108, width: 14, height: 11, rx: 1.5, fill: '#EBD9B8' }));
  } else if (accId === 'tie') {
    parent.appendChild(f('M47 80h6l-1.5 5L55 106l-5 6-5-6 3.5-21z', SHADOW_INK, { opacity: 0.15, transform: 'translate(1 1.5)' }));
    parent.appendChild(f('M47 80h6l-1.5 5L55 106l-5 6-5-6 3.5-21z', SHADOWBOX_PALETTE.coral));
  } else if (accId === 'vest') {
    parent.appendChild(f('M33 81l11-3 3 55H29zM67 81l-11-3-3 55h18z', SHADOWBOX_PALETTE.navyDeep, { opacity: 0.58 }));
  } else if (accId === 'cardigan') {
    parent.appendChild(l('M50 80v53', '#FFF5DC', 7));
  } else if (accId === 'towel') {
    parent.appendChild(f('M36 78q14 9 28 0l3 26h-7l-2-17q-8 3-16 0l-2 17h-7z', '#f4ecd8'));
  } else if (accId === 'hood') {
    parent.appendChild(f('M35 81q15 13 30 0l-3-6H38z', SHADOW_INK, { opacity: 0.25 }));
    parent.appendChild(l('M45 87v13M55 87v13', '#f4ecd8', 2));
  } else if (accId === 'plaid') {
    parent.appendChild(l('M40 79v54M50 77v56M60 79v54M31 96h38M30 112h40', CREAM, 1.8, { opacity: 0.45 }));
  }
}

function appendHeadAcc(parent, accId) {
  if (accId === 'cap') {
    parent.appendChild(f('M26 30Q26 5 50 5t24 25z', SHADOW_INK, { opacity: 0.16, transform: 'translate(1.5 2)' }));
    parent.appendChild(f('M26 30Q26 5 50 5t24 25z', SHADOWBOX_PALETTE.coral));
    parent.appendChild(f('M24 28h40q16 0 18 5H24z', SHADOWBOX_PALETTE.coralDark));
    parent.appendChild(l('M32 16q18-7 36 0', '#FFF8EB', 1.1, { opacity: 0.45 }));
  } else if (accId === 'headband') {
    parent.appendChild(l('M26 32Q50 19 74 32', SHADOW_INK, 5, { opacity: 0.14 }));
    parent.appendChild(l('M26 31Q50 18 74 31', SHADOWBOX_PALETTE.mustard, 4.6));
    parent.appendChild(l('M27 30Q50 18 73 30', '#FFF8EB', 1.3, { opacity: 0.65 }));
  } else if (accId === 'bow') {
    parent.appendChild(f('M50 9L33-1v18zM50 9L67-1v18z', SHADOW_INK, { opacity: 0.16, transform: 'translate(1.5 2)' }));
    parent.appendChild(f('M50 9L33-1v18zM50 9L67-1v18z', '#df5d7d'));
    parent.appendChild(circle(50, 9, 4.2, '#b63c5d'));
    parent.appendChild(circle(49.2, 8, 1.3, '#FFF8EB', null, 0));
  } else if (accId === 'clipin') {
    parent.appendChild(f('M62 16l10 5-4 6-9-6z', SHADOW_INK, { opacity: 0.16, transform: 'translate(1 1.5)' }));
    parent.appendChild(f('M62 16l10 5-4 6-9-6z', SHADOWBOX_PALETTE.mustard));
  }
}

function appendHandProp(parent, propId) {
  if (!propId || propId === 'none') return;
  const g = el('g', { class: `avatar-prop prop-${propId}`, 'data-prop': propId });
  if (propId === 'cup') {
    g.appendChild(f('M68 98h18l-3 25H71z', SHADOW_INK, { opacity: 0.16, transform: 'translate(2 2)' }));
    g.appendChild(f('M68 98h18l-3 25H71z', '#FFF5DC'));
    g.appendChild(f('M69.5 107h15l-1.5 11H71z', SHADOWBOX_PALETTE.coral));
    g.appendChild(l('M78 86v14', SHADOWBOX_PALETTE.tealMid, 2.8));
    g.appendChild(f('M66 96h22v4H66z', SHADOWBOX_PALETTE.mustard));
  } else if (propId === 'bag') {
    g.appendChild(f('M68 108h20v22H68z', SHADOW_INK, { opacity: 0.18, transform: 'translate(2 2.5)' }));
    g.appendChild(f('M68 108h20v22H68z', SHADOWBOX_PALETTE.woodLight));
    g.appendChild(f('M68 108h20v4H68z', SHADOWBOX_PALETTE.woodWarm));
    g.appendChild(l('M73 108q5-12 10 0', SHADOWBOX_PALETTE.woodDark, 2.4));
    g.appendChild(el('rect', { x: 72, y: 116, width: 12, height: 5, rx: 1, fill: '#FFF5DC', opacity: 0.85 }));
  } else if (propId === 'phone') {
    g.appendChild(f('M73 102h11v19H73z', SHADOW_INK, { opacity: 0.18, transform: 'translate(1.8 2)' }));
    g.appendChild(f('M73 102h11v19H73z', SHADOWBOX_PALETTE.navyDeep));
    g.appendChild(f('M75 105h7v12h-7z', '#9fd3d0'));
    g.appendChild(f('M75.5 105.5l5 0-5 7z', '#FFFDF7', { opacity: 0.45 }));
  } else if (propId === 'broom') {
    // Diagonal bamboo handle + fanned straw bristles + coral-red binding cord (lineless layered paper)
    g.appendChild(l('M70 132L88 86', SHADOW_INK, 4.2, { opacity: 0.16, transform: 'translate(2 2)' }));
    g.appendChild(l('M70 132L88 86', SHADOWBOX_PALETTE.woodWarm, 3.6));
    g.appendChild(l('M70 132L88 86', SHADOWBOX_PALETTE.woodLight, 1.3));
    g.appendChild(f('M61 131L75 126L81 149L57 148z', SHADOW_INK, { opacity: 0.16, transform: 'translate(2 2)' }));
    g.appendChild(f('M61 131L75 126L81 149L57 148z', '#E8B858'));
    g.appendChild(l('M63 135L60 147M67 134L66 148M71 133L72 148M74 131L77 148', '#B88432', 1.1));
    g.appendChild(l('M64 132L75 128', SHADOWBOX_PALETTE.coral, 3.4));
  }
  parent.appendChild(g);
}

function appendFace(parent, mood, skinShade, tell = null, gender = null) {
  const g = el('g', { class: `avatar-face mood-${mood}${tell ? ` tell-${tell}` : ''}` });
  const blushOp = mood === 'happy' || tell === 'awkward' ? 0.58 : (gender === 'f' ? 0.48 : 0.36);
  g.appendChild(el('ellipse', { cx: 35.5, cy: 56.5, rx: 4.8, ry: 2.9, fill: '#F08A8A', opacity: blushOp }));
  g.appendChild(el('ellipse', { cx: 64.5, cy: 56.5, rx: 4.8, ry: 2.9, fill: '#F08A8A', opacity: blushOp }));
  g.appendChild(f('M50 51.5L52.2 56.4Q50 57.6 47.8 56.4Z', skinShade, { opacity: 0.65 }));

  const addBrow = (d) => {
    g.appendChild(l(d, '#FFF8EB', 3.0, { opacity: 0.32, transform: 'translate(0 -0.7)' }));
    g.appendChild(l(d, FACE_INK, 2.2));
  };
  const eyeShiftX = tell === 'shifty' ? 1.8 : 0;
  const addEye = (cx) => {
    g.appendChild(el('ellipse', { cx, cy: 47.5, rx: 4.0, ry: 3.3, fill: CREAM }));
    g.appendChild(circle(cx + 0.3 + eyeShiftX, 47.8, 2.7, FACE_INK));
    g.appendChild(circle(cx + 1.2 + eyeShiftX * 0.6, 46.6, 0.95, CREAM));
    if (gender === 'f') {
      const dir = cx < 50 ? -1 : 1;
      g.appendChild(l(`M${cx + dir * 3.5} 45.8L${cx + dir * 5.2} 44.6`, FACE_INK, 1.3));
    }
  };

  if (tell === 'awkward') {
    addBrow('M35 41l9.5-2.6');
    addBrow('M55.5 38.4l9.5 2.6');
    addEye(40);
    addEye(60);
    g.appendChild(l('M44 61.5q3-2.5 6 0t6 0', '#A84B4B', 2.1));
  } else if (tell === 'shifty') {
    addBrow('M35.5 38.5l9.5-1.5');
    addBrow('M55 39.8l9.5-1');
    addEye(40);
    addEye(60);
    g.appendChild(l('M45 61.8q5 1.2 10-0.8', '#A84B4B', 2.0));
  } else if (mood === 'happy') {
    addBrow('M35.5 38.5q4.5-3.2 9.5-1');
    addBrow('M55 37.5q5-2.2 9.5 1');
    g.appendChild(l('M36 49q4-5 8 0M56 49q4-5 8 0', FACE_INK, 2.3));
    g.appendChild(f('M43 59q7 2 14 0q0 8.5-7 8.5t-7-8.5z', SHADOWBOX_PALETTE.coral));
    g.appendChild(f('M45 60.5q5 1.1 10 0v1.5q-5 1.1-10 0z', CREAM));
  } else if (mood === 'angry') {
    addBrow('M35 37l10.5 4.2');
    addBrow('M54.5 41.2l10.5-4.2');
    addEye(40);
    addEye(60);
    g.appendChild(l('M35.8 44L44.4 46.4M64.2 44L55.6 46.4', FACE_INK, 1.5));
    g.appendChild(l('M44 63.5q6-4.5 12 0', '#A83F49', 2.2));
  } else if (mood === 'sleepy') {
    addBrow('M35.5 39.5q5-1.8 9.5-1');
    addBrow('M55 38.5q4.5-1 9.5 1');
    g.appendChild(l('M36 48q4 3 8 0M56 48q4 3 8 0', FACE_INK, 2.2));
    g.appendChild(el('ellipse', { cx: 50, cy: 62.5, rx: 3.6, ry: 4.2, fill: '#C86D6D' }));
  } else {
    addBrow('M36 39.5l9-1');
    addBrow('M55 38.5l9 1');
    addEye(40);
    addEye(60);
    g.appendChild(l('M45 60.5q5 4 10 0', '#A84B4B', 2.1));
  }

  // Visual Tell: sweat drop at right temple (lineless paper cut, zero <filter>)
  if (tell === 'sweat') {
    const sw = el('g', { class: 'visual-tell tell-sweat', 'data-tell': 'sweat' });
    sw.appendChild(f('M71 29q5 8 0 13q-5-5 0-13z', SHADOW_INK, { opacity: 0.16, transform: 'translate(1.2 1.5)' }));
    sw.appendChild(f('M71 29q5 8 0 13q-5-5 0-13z', '#6CC9E8'));
    sw.appendChild(circle(70.2, 36.2, 1.3, '#FFFDF7'));
    g.appendChild(sw);
  } else if (tell === 'shifty') {
    g.setAttribute('data-tell', 'shifty');
  } else if (tell === 'awkward') {
    g.setAttribute('data-tell', 'awkward');
  }

  parent.appendChild(g);
}

function appendGlasses(parent, style = 1) {
  const g = el('g', { fill: 'none', stroke: SHADOWBOX_PALETTE.tealDark, 'stroke-width': 1.8 });
  if (style === 2) {
    g.appendChild(el('rect', { x: 33, y: 42, width: 14, height: 10.5, rx: 2.5, fill: '#FFFDF7', 'fill-opacity': 0.22 }));
    g.appendChild(el('rect', { x: 53, y: 42, width: 14, height: 10.5, rx: 2.5, fill: '#FFFDF7', 'fill-opacity': 0.22 }));
    g.appendChild(el('path', { d: 'M47 46.5h6' }));
  } else {
    g.appendChild(el('circle', { cx: 40, cy: 47.5, r: 7.2, fill: '#FFFDF7', 'fill-opacity': 0.22 }));
    g.appendChild(el('circle', { cx: 60, cy: 47.5, r: 7.2, fill: '#FFFDF7', 'fill-opacity': 0.22 }));
    g.appendChild(el('path', { d: 'M47.2 46.5h5.6' }));
  }
  parent.appendChild(g);
}

function buildSilhouetteGroup(headD, frontD, backD, hasSkirt, dx, dy, opacity) {
  const sh = el('g', {
    class: 'avatar-cast-shadow',
    fill: SHADOW_INK,
    opacity,
    transform: `translate(${dx} ${dy})`,
  });
  sh.appendChild(el('path', { d: headD }));
  sh.appendChild(el('path', { d: frontD }));
  if (backD) sh.appendChild(el('path', { d: backD }));
  sh.appendChild(el('path', { d: BODY }));
  sh.appendChild(el('path', { d: ARM_L }));
  sh.appendChild(el('path', { d: ARM_R }));
  sh.appendChild(el('rect', { x: 36, y: 126, width: 12, height: 38 }));
  sh.appendChild(el('rect', { x: 52, y: 126, width: 12, height: 38 }));
  sh.appendChild(el('path', { d: 'M31 170q0-9 9-9h9v9zM51 170v-9h9q9 0 9 9z' }));
  if (hasSkirt) sh.appendChild(el('path', { d: 'M30 124h40l6 24H24z' }));
  return sh;
}

function buildCharacterLayers(lookInput, mood = 'main', isChild = false, tell = null) {
  const p = { ...DEFAULT_LOOK, ...(lookInput || {}) };
  const [skin, dark] = AVATAR_SKIN_PALETTES[p.skin] || AVATAR_SKIN_PALETTES[0];
  const hc = p.hc || '#2c221e';
  const bottomColor = p.bottom || p.legs || '#1D3C52';
  const headD = HEAD_PATHS[p.head] || HEAD_PATHS.oval;
  const frontD = FRONT_HAIR[p.hair] || FRONT_HAIR.short;
  const backD = BACK_HAIR[p.back] || '';

  const accList = normalizeAccList(p.acc);
  const headAccs = accList.filter((a) => HEAD_ACC_NAMES.has(a));
  const wearAccs = accList.filter((a) => !HEAD_ACC_NAMES.has(a));

  // Child foot alignment: 170 * 0.8 + 34 = 170 (exact same baseline as adult)
  const root = el('g', isChild ? { transform: 'translate(10 34) scale(0.8)' } : {});

  // Layer 1: Two-step cut-paper cast shadow behind the entire silhouette (no black outline)
  root.appendChild(buildSilhouetteGroup(headD, frontD, backD, Boolean(p.skirt), 2.5, 3, 0.21));
  root.appendChild(buildSilhouetteGroup(headD, frontD, backD, Boolean(p.skirt), 5, 6.2, 0.09));

  // Layer 2: Back Hair (slightly shaded for paper depth)
  if (backD) {
    root.appendChild(f(backD, shadeHex(hc, 0.84)));
  }

  // Layer 3: Ground contact shadow + Lower Body (lineless Paper Glide standee legs + shoes + optional skirt)
  const lower = el('g', { class: 'avatar-lower' });
  lower.appendChild(el('ellipse', { cx: 50, cy: 170.5, rx: 19, ry: 3.2, fill: SHADOW_INK, opacity: 0.18 }));
  const legFill = p.skirt ? skin : bottomColor;
  lower.appendChild(el('rect', { x: 36, y: 126, width: 12, height: 38, rx: 4, fill: legFill }));
  lower.appendChild(el('rect', { x: 52, y: 126, width: 12, height: 38, rx: 4, fill: shadeHex(legFill, 0.92) }));
  lower.appendChild(f('M31 170q0-9 9-9h9v9zM51 170v-9h9q9 0 9 9z', SHADOWBOX_PALETTE.navyDeep));
  lower.appendChild(l('M35 163h10M55 163h10', '#FFF8EB', 1.0, { opacity: 0.32 }));
  if (p.skirt) {
    lower.appendChild(f('M30 124h40l6 24H24z', bottomColor));
    lower.appendChild(f('M55 124h15l6 24H58z', SHADOW_INK, { opacity: 0.14 }));
    lower.appendChild(l('M30 124.5h40', '#FFF8EB', 0.8, { opacity: 0.35 }));
  }
  root.appendChild(lower);

  // Layer 4: Neck + inner shadow under chin
  root.appendChild(f('M43 66h14v8q1 4 6 6H37q5-2 6-6z', skin));
  root.appendChild(f('M43 66h14v6c-4 2.5-10 2.5-14 0z', SHADOW_INK, { opacity: 0.18 }));

  // Layer 5: Left Arm + Hand (slightly shaded)
  root.appendChild(circle(25, 119, 6, skin));
  root.appendChild(f(ARM_L, shadeHex(p.top, 0.92)));
  root.appendChild(f(ARM_L, SHADOW_INK, { opacity: 0.12 }));

  // Layer 6: Torso + inner sleeve/fold shadow + collar + sunlit rim + body wear
  root.appendChild(f(BODY, p.top));
  root.appendChild(f('M60 79l7 2 4 52H60z', SHADOW_INK, { opacity: 0.14 }));
  root.appendChild(f('M33 83l4 36-8 2z', SHADOW_INK, { opacity: 0.10 }));
  root.appendChild(l('M42 79L50 87L58 79', '#FFF5DC', 2.2));
  root.appendChild(el('path', {
    d: BODY,
    fill: 'none',
    stroke: '#FFF8EB',
    'stroke-width': 0.8,
    opacity: 0.38,
    transform: 'translate(-0.2 -0.3)',
  }));
  for (const wAcc of wearAccs) appendWearAcc(root, wAcc);

  // Layer 7: Right Arm + Hand Props + Right Hand
  root.appendChild(f(ARM_R, p.top));
  root.appendChild(f(ARM_R, SHADOW_INK, { opacity: 0.11 }));
  appendHandProp(root, p.prop);
  appendSignatureBody(root, p.sig);
  root.appendChild(circle(76, 122, 6, skin));

  // Layer 8: Ears + Head + cheek shade + sunlit rim + inner bangs shadow + face (4 moods)
  root.appendChild(circle(26, 48, 4.6, shadeHex(skin, 0.94)));
  root.appendChild(circle(74, 48, 4.6, shadeHex(skin, 0.94)));
  root.appendChild(f(headD, skin));
  root.appendChild(f('M62 14q10 6 10 20l2 12q-2 16-13 22 5-20 1-54z', dark, { opacity: 0.42 }));
  root.appendChild(el('path', {
    d: headD,
    fill: 'none',
    stroke: '#FFF8EB',
    'stroke-width': 0.8,
    opacity: 0.45,
    transform: 'translate(-0.25 -0.3)',
  }));
  // Inner paper shadow cast by front hair bangs onto forehead
  root.appendChild(f('M28 33c10-6 34-6 44 0v5c-12-4-32-4-44 0z', SHADOW_INK, { opacity: 0.12 }));
  appendFace(root, mood, dark, tell, p.gender || null);

  // Layer 9: Front Hair + two-tone crown highlight + Head Accessories + Glasses
  root.appendChild(f(frontD, hc));
  root.appendChild(l('M34 17q16-7 32 0', '#FFF8EB', 1.8, { opacity: 0.34 }));
  root.appendChild(l('M41 13q9-3.5 18 0', '#FFFDF7', 1.1, { opacity: 0.45 }));
  for (const hAcc of headAccs) appendHeadAcc(root, hAcc);
  if (p.glasses) appendGlasses(root, p.glasses);
  appendSignatureHead(root, p.sig);

  return root;
}

/**
 * Shadowbox Lineless Temporary Carry Props (5 types, zero <filter>, zero .innerHTML)
 * Rendered inside <g class="carry-prop-slot" transform="translate(62 114)"> inside .who
 * so they bob with .who and flip automatically with .actor-flip!
 */
export function createCarryPropNode(propKey) {
  if (!propKey || !CARRY_PROP_KEYS.includes(propKey)) return null;
  const g = el('g', { class: `carry-prop carry-prop-${propKey}`, 'data-carry-prop-node': propKey });

  if (propKey === 'convenience_bag') {
    // White convenience store bag with red/green stripes + snacks peeking out top
    g.appendChild(paperShape(RR(4, -2, 24, 30, 3), '#FFFDF7', { shadow: 1, thickness: 1.4, thickColor: '#E4DAC8' }));
    g.appendChild(f(R(5, 8, 22, 4), SHADOWBOX_PALETTE.coral));
    g.appendChild(f(R(5, 14, 22, 3.5), SHADOWBOX_PALETTE.tealMid));
    // Peeking snacks / drink bottle at mouth of bag
    g.appendChild(paperShape(RR(7, -10, 8, 10, 1.5), SHADOWBOX_PALETTE.mustard, { shadow: 0, rim: false }));
    g.appendChild(paperShape(RR(17, -12, 7, 12, 1.5), SHADOWBOX_PALETTE.peach, { shadow: 0, rim: false }));
    // Bag handles looping up to right hand
    g.appendChild(l('M9 -2Q11 -11 14 -2M18 -2Q20 -11 23 -2', '#FFFDF7', 2.8));
    g.appendChild(l('M9 -2Q11 -11 14 -2M18 -2Q20 -11 23 -2', '#D9CFBA', 1.1));
  } else if (propKey === 'laundry_basket') {
    // Terracotta laundry basket overflowing with mixed clothes (outbound to laundry)
    g.appendChild(paperShape('M2 0h28l-4 24H6z', '#D96B43', { shadow: 1, thickness: 1.6, thickColor: '#A84726' }));
    g.appendChild(f(R(0, -2, 32, 4), '#B54D2B'));
    g.appendChild(l('M9 6h14M10 12h12M11 18h10', '#FFF5DC', 1.4, { opacity: 0.55 }));
    // Fluffy mound of laundry peeking above rim
    g.appendChild(paperShape('M4 -2q6-11 12-4 7-8 12 4z', '#FFFDF7', { shadow: 0, rim: false }));
    g.appendChild(paperShape('M10 -3q5-8 11-2 4-4 7 2z', '#8EC5CC', { shadow: 0, rim: false }));
    g.appendChild(paperShape('M15 -2q4-5 8 0z', SHADOWBOX_PALETTE.mustard, { shadow: 0, rim: false }));
  } else if (propKey === 'laundry_folded') {
    // Terracotta basket with neat folded pastel stacks (returning from laundry)
    g.appendChild(paperShape('M2 2h28l-4 22H6z', '#D96B43', { shadow: 1, thickness: 1.6, thickColor: '#A84726' }));
    g.appendChild(f(R(0, 0, 32, 3.5), '#B54D2B'));
    g.appendChild(l('M9 8h14M10 14h12', '#FFF5DC', 1.4, { opacity: 0.5 }));
    // Neat pastel folded stack
    g.appendChild(paperShape(RR(5, -5, 22, 5.5, 1.5), '#BFE5DF', { shadow: 0, rim: true }));
    g.appendChild(paperShape(RR(6, -10.5, 20, 5.5, 1.5), '#F8D6DC', { shadow: 0, rim: true }));
    g.appendChild(paperShape(RR(7, -15.5, 18, 5, 1.5), '#FFF3C4', { shadow: 0, rim: true }));
  } else if (propKey === 'parcel_box') {
    // Kraft cardboard parcel box with packing tape & white shipping label
    g.appendChild(paperShape(RR(2, -4, 28, 26, 2), '#D9B27C', { shadow: 1, thickness: 1.8, thickColor: '#B58952' }));
    g.appendChild(f(R(2, -4, 28, 6), '#E6C590'));
    g.appendChild(f(R(13.5, -4, 5, 26), '#9E6B35', { opacity: 0.78 }));
    g.appendChild(f(R(2, 6, 28, 3.5), '#9E6B35', { opacity: 0.45 }));
    g.appendChild(el('rect', { x: 5, y: 11, width: 7, height: 6, rx: 1, fill: '#FFFDF7' }));
    g.appendChild(l('M6.5 13h4M6.5 15h3', '#526575', 0.9));
  } else if (propKey === 'shady_bag') {
    // Dark navy-purple mysterious paper pouch for night sneak visual clue
    g.appendChild(paperShape('M5 -4h22l2 28H3z', '#2D1F42', { shadow: 2, thickness: 1.6, thickColor: '#191026' }));
    g.appendChild(f('M5 -4h22l-2 7H7z', '#4A2E6B'));
    g.appendChild(f(R(11, 1, 10, 4.5), SHADOWBOX_PALETTE.mustard, { opacity: 0.9 }));
    g.appendChild(l('M10 -4q6-8 12 0', '#4A2E6B', 2.4));
  } else if (propKey === 'pet_cage_covered') {
    // Pet carrier draped with pastel cloth + tiny ears peeking under cloth
    g.appendChild(paperShape(RR(2, -4, 30, 24, 3), '#E5989B', { shadow: 2, thickness: 1.6, thickColor: '#B56576' }));
    g.appendChild(f('M4 12h26v8H4z', '#526575'));
    g.appendChild(l('M9 13v6M15 13v6M21 13v6M27 13v6', '#FFFDF7', 1.2, { opacity: 0.7 }));
    g.appendChild(paperShape('M2 -4h30v17q-8 3-15-1t-15 1z', '#F4D5C6', { shadow: 1, rim: true }));
    g.appendChild(l('M11 -4q6-7 12 0', SHADOWBOX_PALETTE.woodDark, 2.4));
  } else if (propKey === 'big_speaker') {
    // Portable dark party speaker with twin woofers
    g.appendChild(paperShape(RR(3, -10, 24, 34, 3), SHADOWBOX_PALETTE.navyDeep, { shadow: 2, thickness: 1.8, thickColor: '#0B1424' }));
    g.appendChild(circle(15, 0, 6.2, '#284763'));
    g.appendChild(circle(15, 0, 2.6, SHADOWBOX_PALETTE.coral));
    g.appendChild(circle(15, 14, 7.2, '#284763'));
    g.appendChild(circle(15, 14, 3.2, SHADOWBOX_PALETTE.mustard));
    g.appendChild(l('M9 -10q6-6 12 0', '#526575', 2.4));
  } else if (propKey === 'cooking_pot') {
    // Stainless steel electric pot with lid & steam knob
    g.appendChild(paperShape(RR(3, 0, 26, 20, 3), '#CFD8D8', { shadow: 2, thickness: 1.6, thickColor: '#8CA3B0' }));
    g.appendChild(f(R(1, 0, 30, 4.5), '#9CB2BC'));
    g.appendChild(paperShape('M6 0q10-8 20 0z', '#EEF4F6', { shadow: 1, rim: true }));
    g.appendChild(circle(16, -6, 2.4, SHADOWBOX_PALETTE.coral));
    g.appendChild(f(R(0, 6, 4, 4), SHADOWBOX_PALETTE.navyDeep));
    g.appendChild(f(R(28, 6, 4, 4), SHADOWBOX_PALETTE.navyDeep));
  } else if (propKey === 'black_tape_box') {
    // Heavy kraft box wrapped tightly in matte black tape
    g.appendChild(paperShape(RR(2, -5, 29, 27, 2), '#C7A373', { shadow: 2, thickness: 1.8, thickColor: '#9E7847' }));
    g.appendChild(f(R(2, 4, 29, 5), '#1F242D'));
    g.appendChild(f(R(13, -5, 6, 27), '#1F242D'));
    g.appendChild(f(R(4, -3, 7, 4), SHADOWBOX_PALETTE.coral, { opacity: 0.85 }));
  }

  return g;
}

/**
 * Attaches or removes a temporary carry prop on an actor's .carry-prop-slot
 * without rebuilding the actor DOM or using .innerHTML.
 */
export function setActorCarryProp(actorEl, propKey = null) {
  if (!actorEl || typeof actorEl.querySelector !== 'function') return false;
  const normalized = propKey && CARRY_PROP_KEYS.includes(propKey) ? propKey : '';
  const slot = actorEl.querySelector('.carry-prop-slot');
  if (!slot) return false;
  if (slot.getAttribute('data-carry-prop') === normalized) {
    return false;
  }
  while (slot.firstChild) {
    slot.removeChild(slot.firstChild);
  }
  slot.setAttribute('data-carry-prop', normalized);
  if (typeof actorEl.setAttribute === 'function') {
    actorEl.setAttribute('data-carry-prop', normalized);
  }
  if (normalized) {
    const node = createCarryPropNode(normalized);
    if (node) slot.appendChild(node);
  }
  return true;
}

/** Full-body 100x170 lineless paper-cut character group (origin at feet 50,170) */
export function createPersonGroup(look, mood = 'main', isChild = false) {
  const wrap = el('g', { transform: 'translate(-50 -170)' });
  wrap.appendChild(buildCharacterLayers(look, mood, isChild));
  wrap.appendChild(el('g', {
    class: 'carry-prop-slot',
    transform: 'translate(62 114)',
    'data-carry-prop': '',
  }));
  return wrap;
}

/** Bust crop SVG for cards/modals (viewBox 10 -12 80 92; child crop centers scaled head; optional tell: sweat/shifty/awkward) */
export function createBustSvg(look, mood = 'main', isChild = false, tell = null) {
  const svg = el('svg', {
    class: 'bust',
    viewBox: isChild ? '10 22 80 78' : '10 -12 80 92',
    width: '100%',
    height: '100%',
    'aria-hidden': 'true',
  });
  svg.appendChild(buildCharacterLayers(look, mood, isChild, tell));
  return svg;
}
