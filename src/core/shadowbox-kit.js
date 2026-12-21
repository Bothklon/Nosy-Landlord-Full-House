/**
 * Core Shadowbox Paper Diorama SVG+ Kit (Generic Engine Module)
 * - Pure SVG DOM (createElementNS + textContent only; zero <filter>, zero blur, zero .innerHTML)
 * - Lineless layered cardstock primitives with Multi-Step Cast Shadows (depth 0..3),
 *   paper edge thickness, sunlit cardstock rims, and lightweight gradient/pattern <defs>.
 */

export const SVG_NS = 'http://www.w3.org/2000/svg';

export const SHADOWBOX_PALETTE = Object.freeze({
  // L5 Framing (Deep Moody Navy / Teal)
  navyDeep: '#14233C',
  navyNight: '#0E1A2E',
  tealDark: '#1D3C52',
  rimFrame: '#3A647A',
  shadowDeep: '#09111F',
  shadowSoft: '#0E1A2B',

  // L2-L3 Midground & Furniture (Rich Craft Paper)
  coral: '#D95C66',
  coralDark: '#A83F49',
  peach: '#F0A58E',
  peachSoft: '#F9D6C8',
  tealMid: '#2A727E',
  tealSoft: '#6DA8B0',
  mustard: '#F2C14E',
  mustardDark: '#C49228',
  leafDark: '#3E8E7E',
  leafLight: '#72B59A',
  woodWarm: '#B86E4B',
  woodLight: '#D99B72',
  woodDark: '#82472C',

  // L2 Warm Core (Backlit LED) & Dimmed Night Cavities
  creamCore: '#FFF5DC',
  warmYellow: '#FFE4A0',
  nightGold: '#FFD980',
  eveningPeach: '#F4C8A6',
  eveningWarm: '#E5A98A',
  vacantNight: '#26344A',
  unbuiltNight: '#1E2B40',
  paperWhite: '#FFFDF7',
  rimLight: '#FFF8EB',
  waterCyan: '#64C4D4',
  waterDeep: '#328EA3',
});

function createEl(tag, attrs = {}, text = null) {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [key, val] of Object.entries(attrs || {})) {
    if (val === null || val === undefined) continue;
    node.setAttribute(key, String(val));
  }
  if (text !== null && text !== undefined) {
    node.textContent = String(text);
  }
  return node;
}

/** Rounded rectangle SVG path string */
export function RR(x, y, w, h, r = 3) {
  const rad = Math.max(0, Math.min(r, w / 2, h / 2));
  return `M${x + rad} ${y}h${w - rad * 2}a${rad} ${rad} 0 0 1 ${rad} ${rad}v${h - rad * 2}a${rad} ${rad} 0 0 1-${rad} ${rad}h-${w - rad * 2}a${rad} ${rad} 0 0 1-${rad}-${rad}v-${h - rad * 2}a${rad} ${rad} 0 0 1 ${rad}-${rad}z`;
}

/** Darkens a #RRGGBB hex color by factor (0..1) for paper edge thickness */
export function shadeHex(hex, factor = 0.78) {
  if (typeof hex !== 'string' || !hex.startsWith('#') || hex.length !== 7) {
    return SHADOWBOX_PALETTE.navyDeep;
  }
  const r = Math.max(0, Math.min(255, Math.round(parseInt(hex.slice(1, 3), 16) * factor)));
  const g = Math.max(0, Math.min(255, Math.round(parseInt(hex.slice(3, 5), 16) * factor)));
  const b = Math.max(0, Math.min(255, Math.round(parseInt(hex.slice(5, 7), 16) * factor)));
  return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
}

const SHADOW_STEPS = Object.freeze({
  0: [],
  1: [
    [1.1, 1.5, 0.18],
    [2.5, 3.3, 0.08],
  ],
  2: [
    [1.5, 2.0, 0.22],
    [3.5, 4.5, 0.12],
    [6.0, 7.5, 0.05],
  ],
  3: [
    [2.0, 2.8, 0.28],
    [4.6, 6.0, 0.15],
    [7.8, 10.2, 0.07],
  ],
});

/**
 * Draws a lineless cut-paper cardstock shape with:
 * - Multi-Step Cast Shadow (depth 0 | 1 | 2 | 3) in #0E1A2B (pure vector paths)
 * - Optional bottom paper thickness extrusion
 * - Main filled shape
 * - Optional crisp bright cardstock rim highlight (0.85px)
 */
export function paperShape(d, fill, opts = {}) {
  const {
    shadow = 1,
    shadowColor = SHADOWBOX_PALETTE.shadowSoft,
    rim = true,
    rimColor = SHADOWBOX_PALETTE.rimLight,
    rimOpacity = 0.5,
    rimWidth = 0.85,
    thickness = 0,
    thickColor = null,
    fillRule = null,
    className = null,
    attrs = {},
    mainAttrs: extraMainAttrs = null,
  } = opts;

  const g = createEl('g', className ? { class: className, ...attrs } : attrs);
  const steps = SHADOW_STEPS[shadow] || [];

  for (const [dx, dy, op] of steps) {
    const shAttrs = {
      d,
      fill: shadowColor,
      opacity: op,
      transform: `translate(${dx} ${dy})`,
    };
    if (fillRule) shAttrs['fill-rule'] = fillRule;
    g.appendChild(createEl('path', shAttrs));
  }

  if (thickness > 0) {
    const thAttrs = {
      d,
      fill: thickColor || shadeHex(fill, 0.74),
      transform: `translate(0 ${thickness})`,
    };
    if (fillRule) thAttrs['fill-rule'] = fillRule;
    g.appendChild(createEl('path', thAttrs));
  }

  const mainAttrs = { d, fill, ...(extraMainAttrs || {}) };
  if (fillRule) mainAttrs['fill-rule'] = fillRule;
  g.appendChild(createEl('path', mainAttrs));

  if (rim) {
    const rimAttrs = {
      d,
      fill: 'none',
      stroke: rimColor,
      'stroke-width': rimWidth,
      'stroke-linejoin': 'round',
      opacity: rimOpacity,
      transform: 'translate(-0.25 -0.35)',
    };
    g.appendChild(createEl('path', rimAttrs));
  }

  return g;
}

/**
 * Helper for recessed cavity inner shading (ceiling + left/right walls + subtle paper grain)
 */
export function appendCavityShading(parent, x, y, w, h) {
  parent.appendChild(createEl('rect', { x, y, width: w, height: 24, fill: 'url(#grad-ceiling-shade)' }));
  parent.appendChild(createEl('rect', { x, y, width: 14, height: h, fill: 'url(#grad-wall-left)' }));
  parent.appendChild(createEl('rect', { x: x + w - 14, y, width: 14, height: h, fill: 'url(#grad-wall-right)' }));
  parent.appendChild(createEl('rect', { x, y, width: w, height: h, fill: 'url(#pat-paper-grain)' }));
  return parent;
}

/**
 * Helper for evenodd perforated shadowbox frame (outer box minus transparent cavity holes)
 */
export function cutoutFrame(outerPath, holePaths, fill = SHADOWBOX_PALETTE.navyDeep, opts = {}) {
  const holes = Array.isArray(holePaths) ? holePaths.join(' ') : String(holePaths || '');
  const d = holes ? `${outerPath} ${holes}` : outerPath;
  return paperShape(d, fill, {
    shadow: 3,
    shadowColor: SHADOWBOX_PALETTE.shadowDeep,
    rim: true,
    rimColor: SHADOWBOX_PALETTE.rimFrame,
    rimOpacity: 0.72,
    rimWidth: 1.0,
    fillRule: 'evenodd',
    ...opts,
  });
}

/**
 * Helper for a layered cut-paper plaque/signboard with Thai lower-vowel compensation
 */
export function paperSign(x, y, w, h, text, opts = {}) {
  const {
    frameFill = SHADOWBOX_PALETTE.navyDeep,
    innerFill = SHADOWBOX_PALETTE.creamCore,
    accentStroke = null,
    textFill = SHADOWBOX_PALETTE.navyDeep,
    fontSize = 12,
    radius = 3,
    shadow = 2,
    thickness = 1.4,
    className = null,
  } = opts;

  const g = createEl('g', className ? { class: className } : {});
  g.appendChild(paperShape(RR(x, y, w, h, radius), frameFill, { shadow, thickness }));
  if (innerFill) {
    g.appendChild(createEl('rect', {
      x: x + 2.5,
      y: y + 2.5,
      width: Math.max(2, w - 5),
      height: Math.max(2, h - 5),
      rx: Math.max(1, radius - 1),
      fill: innerFill,
      stroke: accentStroke || 'none',
      'stroke-width': accentStroke ? 1.1 : 0,
    }));
  }
  const str = String(text ?? '');
  const baseY = y + h * 0.71;
  const safeY = /[ุู]/.test(str) ? baseY - 2 : baseY;
  g.appendChild(createEl('text', {
    x: x + w / 2,
    y: safeY,
    'text-anchor': 'middle',
    'font-size': Math.max(12, fontSize),
    'font-weight': 800,
    fill: textFill,
    'font-family': '"Noto Sans Thai", "Leelawadee UI", Thonburi, sans-serif',
  }, str));
  return g;
}

function addStops(grad, stops) {
  for (const [offset, color, opacity] of stops) {
    const a = { offset, 'stop-color': color };
    if (opacity !== undefined) a['stop-opacity'] = opacity;
    grad.appendChild(createEl('stop', a));
  }
  return grad;
}

/**
 * Lightweight <defs> using ONLY linearGradient, radialGradient, and pattern (Zero <filter>).
 */
export function createShadowboxDefs() {
  const defs = createEl('defs', { id: 'shadowbox-defs' });

  // Warm backlit LED cavity glows (morning / evening / night)
  defs.appendChild(addStops(
    createEl('radialGradient', { id: 'grad-cavity-glow-day', cx: '50%', cy: '44%', r: '68%' }),
    [['0%', '#FFFDF5'], ['48%', '#FFF5DC'], ['82%', '#F6E1B8'], ['100%', '#DFC292']]
  ));
  defs.appendChild(addStops(
    createEl('radialGradient', { id: 'grad-cavity-glow-evening', cx: '50%', cy: '44%', r: '68%' }),
    [['0%', '#FFF3DF'], ['48%', '#F6D3AF'], ['84%', '#E0AB84'], ['100%', '#BC7F5F']]
  ));
  defs.appendChild(addStops(
    createEl('radialGradient', { id: 'grad-cavity-glow-night', cx: '50%', cy: '42%', r: '70%' }),
    [['0%', '#FFF7CC'], ['42%', '#FFE08A'], ['78%', '#E0A44B'], ['100%', '#8A5628']]
  ));

  // Peach/Coral room cavity glow
  defs.appendChild(addStops(
    createEl('radialGradient', { id: 'grad-cavity-peach-day', cx: '50%', cy: '46%', r: '68%' }),
    [['0%', '#FFF6EE'], ['50%', '#F9DACB'], ['100%', '#DFAB96']]
  ));
  defs.appendChild(addStops(
    createEl('radialGradient', { id: 'grad-cavity-peach-evening', cx: '50%', cy: '46%', r: '68%' }),
    [['0%', '#FFEBD9'], ['52%', '#F0BC9C'], ['100%', '#C4816A']]
  ));
  defs.appendChild(addStops(
    createEl('radialGradient', { id: 'grad-cavity-peach-night', cx: '50%', cy: '44%', r: '70%' }),
    [['0%', '#FFF0C2'], ['46%', '#F0B678'], ['100%', '#8C4E3C']]
  ));

  // Soft Mint room cavity glow (3rd warm-balanced variation for multi-slot variety)
  defs.appendChild(addStops(
    createEl('radialGradient', { id: 'grad-cavity-mint-day', cx: '50%', cy: '46%', r: '68%' }),
    [['0%', '#F7FCF9'], ['52%', '#DFF1E8'], ['100%', '#B4D4C7']]
  ));
  defs.appendChild(addStops(
    createEl('radialGradient', { id: 'grad-cavity-mint-evening', cx: '50%', cy: '46%', r: '68%' }),
    [['0%', '#F7F1DF'], ['52%', '#DFCEB4'], ['100%', '#AD9984']]
  ));
  defs.appendChild(addStops(
    createEl('radialGradient', { id: 'grad-cavity-mint-night', cx: '50%', cy: '44%', r: '70%' }),
    [['0%', '#FFF5C4'], ['46%', '#E4C882'], ['100%', '#6A6949']]
  ));

  // Teal cavity glow (stairwell / laundry)
  defs.appendChild(addStops(
    createEl('radialGradient', { id: 'grad-cavity-teal-day', cx: '50%', cy: '46%', r: '68%' }),
    [['0%', '#F0FAF8'], ['55%', '#C8E6E0'], ['100%', '#8BB8B5']]
  ));
  defs.appendChild(addStops(
    createEl('radialGradient', { id: 'grad-cavity-teal-evening', cx: '50%', cy: '46%', r: '68%' }),
    [['0%', '#F0EDE4'], ['55%', '#C9D0C8'], ['100%', '#869799']]
  ));
  defs.appendChild(addStops(
    createEl('radialGradient', { id: 'grad-cavity-teal-night', cx: '50%', cy: '45%', r: '70%' }),
    [['0%', '#DCF7F0'], ['45%', '#85CBC7'], ['100%', '#234F5B']]
  ));

  // Dimmed night cavity for vacant rooms & unbuilt slots (distinct contrast vs occupied LED rooms)
  defs.appendChild(addStops(
    createEl('radialGradient', { id: 'grad-cavity-dim-night', cx: '50%', cy: '46%', r: '72%' }),
    [['0%', '#2D3E58'], ['60%', '#223046'], ['100%', '#152033']]
  ));

  // Recessed box shadow gradients (ceiling, left wall, right wall)
  defs.appendChild(addStops(
    createEl('linearGradient', { id: 'grad-ceiling-shade', x1: '0%', y1: '0%', x2: '0%', y2: '100%' }),
    [['0%', '#0E1A2B', 0.34], ['40%', '#0E1A2B', 0.11], ['100%', '#0E1A2B', 0]]
  ));
  defs.appendChild(addStops(
    createEl('linearGradient', { id: 'grad-wall-left', x1: '0%', y1: '0%', x2: '100%', y2: '0%' }),
    [['0%', '#0E1A2B', 0.24], ['50%', '#0E1A2B', 0.06], ['100%', '#0E1A2B', 0]]
  ));
  defs.appendChild(addStops(
    createEl('linearGradient', { id: 'grad-wall-right', x1: '0%', y1: '0%', x2: '100%', y2: '0%' }),
    [['0%', '#0E1A2B', 0], ['50%', '#0E1A2B', 0.06], ['100%', '#0E1A2B', 0.24]]
  ));

  // Warm LED lamp cone gradient
  defs.appendChild(addStops(
    createEl('linearGradient', { id: 'grad-lamp-cone', x1: '0%', y1: '0%', x2: '0%', y2: '100%' }),
    [['0%', '#FFF3B8', 0.56], ['65%', '#FFD980', 0.18], ['100%', '#FFD980', 0]]
  ));

  // Subtle paper grain pattern
  const grain = createEl('pattern', { id: 'pat-paper-grain', width: 24, height: 24, patternUnits: 'userSpaceOnUse' });
  grain.appendChild(createEl('circle', { cx: 4, cy: 5, r: 0.8, fill: '#0E1A2B', opacity: 0.045 }));
  grain.appendChild(createEl('circle', { cx: 16, cy: 9, r: 0.9, fill: '#0E1A2B', opacity: 0.04 }));
  grain.appendChild(createEl('circle', { cx: 10, cy: 19, r: 0.7, fill: '#FFFDF7', opacity: 0.06 }));
  grain.appendChild(createEl('path', { d: 'M18 18l3 1M2 14l2-1', stroke: '#0E1A2B', 'stroke-width': 0.5, opacity: 0.04 }));
  defs.appendChild(grain);

  // Warm diamond tile / parquet floor pattern
  const diamond = createEl('pattern', { id: 'pat-diamond-floor', width: 16, height: 10, patternUnits: 'userSpaceOnUse' });
  diamond.appendChild(createEl('rect', { width: 16, height: 10, fill: '#D9A773' }));
  diamond.appendChild(createEl('path', { d: 'M8 0L16 5L8 10L0 5Z', fill: '#E8C091' }));
  diamond.appendChild(createEl('path', { d: 'M8 1L14.5 5L8 9L1.5 5Z', fill: 'none', stroke: '#B88452', 'stroke-width': 0.6, opacity: 0.55 }));
  defs.appendChild(diamond);

  return defs;
}
