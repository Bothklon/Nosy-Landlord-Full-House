/**
 * Modular SVG+ Papercut Avatar Renderer (100x170 frame + bust() crop)
 * - White Sticker Outline around character silhouette
 * - Zero SVG <filter> / blur
 * - Distinct paper-cut silhouettes (3 head shapes, modular hair/clothes/props)
 */

import { SKIN_PALETTES } from './genetics.js';
import { el, INK } from './scene-kit.js';

const DEFAULT_LOOK = {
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
};

function headPath(shape) {
  if (shape === 'round') return 'M28,44 C28,24 72,24 72,44 C72,64 62,74 50,74 C38,74 28,64 28,44 Z';
  if (shape === 'softSquare') return 'M30,36 C30,24 70,24 70,36 L69,62 C69,71 60,75 50,75 C40,75 31,71 31,62 Z';
  return 'M31,42 C31,23 69,23 69,42 C69,62 60,75 50,75 C40,75 31,62 31,42 Z';
}

function backHairPath(back) {
  if (back === 'long') return 'M24,38 C22,64 20,96 26,112 L74,112 C80,96 78,64 76,38 C76,18 24,18 24,38 Z';
  if (back === 'bob') return 'M25,40 C24,58 26,76 34,82 L66,82 C74,76 76,58 75,40 C75,20 25,20 25,40 Z';
  if (back === 'bun') return 'M38,10 A12,12 0 1,1 62,10 A12,12 0 1,1 38,10 Z';
  if (back === 'pony') return 'M68,36 C84,42 88,68 78,94 C71,86 70,66 64,52 Z';
  return '';
}

function frontHairPath(hair) {
  if (hair === 'fringe') return 'M28,42 C28,18 72,18 72,42 L68,36 L58,39 L48,35 L38,39 L31,36 Z';
  if (hair === 'spiky') return 'M28,40 L34,20 L44,28 L52,16 L60,27 L70,21 L72,40 C62,31 38,31 28,40 Z';
  if (hair === 'side') return 'M28,43 C28,18 73,18 72,40 C62,30 48,30 34,42 Z';
  if (hair === 'parted') return 'M28,44 C28,19 72,19 72,44 C64,32 54,30 50,36 C46,30 36,32 28,44 Z';
  return 'M29,40 C29,20 71,20 71,40 C61,32 39,32 29,40 Z';
}

function buildCharacterLayers(lookInput, mood = 'main', isChild = false) {
  const p = { ...DEFAULT_LOOK, ...(lookInput || {}) };
  const [skinBase, skinShade] = SKIN_PALETTES[p.skin] || SKIN_PALETTES[0];
  const root = el('g', isChild ? { transform: 'translate(10 46) scale(0.8)' } : {});

  const hPath = headPath(p.head);
  const bhPath = backHairPath(p.back);
  const fhPath = frontHairPath(p.hair);

  // 1. White Sticker Outline (crisp cut-paper edge)
  const sticker = el('g', {
    fill: '#fffdf7',
    stroke: '#fffdf7',
    'stroke-width': 7,
    'stroke-linejoin': 'round',
    'stroke-linecap': 'round',
  });
  if (bhPath) sticker.appendChild(el('path', { d: bhPath }));
  sticker.appendChild(el('path', { d: hPath }));
  // Torso + skirt/pants silhouette (Paper Glide: clean tapered lower paper block, no walking legs)
  sticker.appendChild(el('path', { d: 'M32,80 L68,80 L74,126 L66,168 L34,168 L26,126 Z' }));
  root.appendChild(sticker);

  // 2. Back Hair
  if (bhPath) {
    root.appendChild(el('path', { d: bhPath, fill: p.hc, stroke: INK, 'stroke-width': 2.2 }));
  }

  // 3. Lower Body (Paper-cut standee base — smooth Paper Glide)
  if (p.skirt) {
    root.appendChild(el('path', {
      d: 'M34,124 L66,124 L74,166 L26,166 Z',
      fill: p.bottom,
      stroke: INK,
      'stroke-width': 2.2,
      'stroke-linejoin': 'round',
    }));
  } else {
    root.appendChild(el('path', {
      d: 'M35,124 L65,124 L66,166 L34,166 Z',
      fill: p.bottom,
      stroke: INK,
      'stroke-width': 2.2,
      'stroke-linejoin': 'round',
    }));
  }
  // Subtle paper crease shadow on lower body
  root.appendChild(el('path', { d: 'M52,126 L64,126 L65,165 L52,165 Z', fill: INK, opacity: 0.14 }));

  // 4. Neck + Torso + Arms
  root.appendChild(el('rect', { x: 44, y: 70, width: 12, height: 14, fill: skinShade, stroke: INK, 'stroke-width': 2 }));
  root.appendChild(el('path', {
    d: 'M31,82 C31,78 69,78 69,82 L73,126 L27,126 Z',
    fill: p.top,
    stroke: INK,
    'stroke-width': 2.2,
    'stroke-linejoin': 'round',
  }));
  // Side paper shadow on torso
  root.appendChild(el('path', { d: 'M54,81 L68,81 L71,125 L54,125 Z', fill: INK, opacity: 0.14 }));
  // Collar detail
  root.appendChild(el('path', { d: 'M42,80 L50,89 L58,80', fill: 'none', stroke: '#fffdf7', 'stroke-width': 2.2 }));

  // Hand prop (simple paper-cut icon)
  if (p.prop === 'cup') {
    root.appendChild(el('rect', { x: 71, y: 112, width: 11, height: 13, rx: 2, fill: '#fffdf7', stroke: INK, 'stroke-width': 1.8 }));
    root.appendChild(el('rect', { x: 71, y: 116, width: 11, height: 4, fill: '#b84a39' }));
  } else if (p.prop === 'bag') {
    root.appendChild(el('rect', { x: 70, y: 116, width: 14, height: 14, rx: 2, fill: '#8a5a3c', stroke: INK, 'stroke-width': 1.8 }));
  } else if (p.prop === 'phone') {
    root.appendChild(el('rect', { x: 73, y: 111, width: 8, height: 13, rx: 1.5, fill: '#2c3e50', stroke: INK, 'stroke-width': 1.6 }));
  }

  // 5. Head + Cheek shadow
  root.appendChild(el('path', { d: hPath, fill: skinBase, stroke: INK, 'stroke-width': 2.2 }));
  root.appendChild(el('ellipse', { cx: 38, cy: 56, rx: 4.5, ry: 2.5, fill: '#e08a7a', opacity: 0.35 }));
  root.appendChild(el('ellipse', { cx: 62, cy: 56, rx: 4.5, ry: 2.5, fill: '#e08a7a', opacity: 0.35 }));

  // 6. Front Hair
  root.appendChild(el('path', { d: fhPath, fill: p.hc, stroke: INK, 'stroke-width': 2.2, 'stroke-linejoin': 'round' }));

  // Head accessories
  if (p.acc === 'cap') {
    root.appendChild(el('path', { d: 'M26,33 C28,16 72,16 74,33 Z', fill: '#b84a39', stroke: INK, 'stroke-width': 2 }));
    root.appendChild(el('path', { d: 'M24,33 L82,33 L78,38 L26,37 Z', fill: '#843023', stroke: INK, 'stroke-width': 1.8 }));
  } else if (p.acc === 'headband') {
    root.appendChild(el('path', { d: 'M29,33 Q50,24 71,33', fill: 'none', stroke: '#e6a930', 'stroke-width': 4.5 }));
  } else if (p.acc === 'bow') {
    root.appendChild(el('path', { d: 'M58,24 L69,19 L67,30 Z M58,24 L49,18 L51,29 Z', fill: '#d95d47', stroke: INK, 'stroke-width': 1.6 }));
  }

  // 7. Face expressions (happy | angry | sleepy | main)
  const face = el('g', {});
  if (mood === 'happy') {
    face.appendChild(el('path', { d: 'M37,49 Q41,44 45,49 M55,49 Q59,44 63,49', fill: 'none', stroke: INK, 'stroke-width': 2.4, 'stroke-linecap': 'round' }));
    face.appendChild(el('path', { d: 'M43,60 Q50,67 57,60', fill: 'none', stroke: INK, 'stroke-width': 2.4, 'stroke-linecap': 'round' }));
  } else if (mood === 'angry') {
    face.appendChild(el('path', { d: 'M36,44 L45,47 M64,44 L55,47', stroke: INK, 'stroke-width': 2.4, 'stroke-linecap': 'round' }));
    face.appendChild(el('circle', { cx: 41, cy: 50, r: 2.6, fill: INK }));
    face.appendChild(el('circle', { cx: 59, cy: 50, r: 2.6, fill: INK }));
    face.appendChild(el('path', { d: 'M44,63 Q50,58 56,63', fill: 'none', stroke: INK, 'stroke-width': 2.3, 'stroke-linecap': 'round' }));
  } else if (mood === 'sleepy') {
    face.appendChild(el('path', { d: 'M37,50 L45,50 M55,50 L63,50', stroke: INK, 'stroke-width': 2.3, 'stroke-linecap': 'round' }));
    face.appendChild(el('circle', { cx: 50, cy: 61, r: 2.2, fill: INK }));
  } else {
    face.appendChild(el('rect', { x: 39, y: 46, width: 4.2, height: 6, rx: 2, fill: INK }));
    face.appendChild(el('rect', { x: 56.8, y: 46, width: 4.2, height: 6, rx: 2, fill: INK }));
    face.appendChild(el('path', { d: 'M44,60 Q50,64 56,60', fill: 'none', stroke: INK, 'stroke-width': 2.2, 'stroke-linecap': 'round' }));
  }
  root.appendChild(face);

  // 8. Glasses
  if (p.glasses) {
    root.appendChild(el('rect', { x: 34, y: 44, width: 13, height: 10, rx: 2, fill: 'none', stroke: INK, 'stroke-width': 2 }));
    root.appendChild(el('rect', { x: 53, y: 44, width: 13, height: 10, rx: 2, fill: 'none', stroke: INK, 'stroke-width': 2 }));
    root.appendChild(el('line', { x1: 47, y1: 49, x2: 53, y2: 49, stroke: INK, 'stroke-width': 2 }));
  }

  return root;
}

/** Full-body 100x170 paper-cut character group (origin at feet 50,170) */
export function createPersonGroup(look, mood = 'main', isChild = false) {
  const wrap = el('g', { transform: 'translate(-50 -170)' });
  wrap.appendChild(buildCharacterLayers(look, mood, isChild));
  return wrap;
}

/** Bust crop SVG for cards/modals (viewBox 10 -8 80 92) */
export function createBustSvg(look, mood = 'main', isChild = false) {
  const svg = el('svg', { viewBox: '10 -8 80 92', width: '100%', height: '100%', 'aria-hidden': 'true' });
  svg.appendChild(buildCharacterLayers(look, mood, isChild));
  return svg;
}
