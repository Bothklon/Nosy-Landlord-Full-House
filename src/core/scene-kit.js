/**
 * Core Papercut SVG+ Drawing Kit (Generic, Zero <filter>, Zero blur, Zero .innerHTML)
 * Builds live SVG DOM nodes via document.createElementNS + textContent only.
 */

export const SVG_NS = 'http://www.w3.org/2000/svg';
export const INK = '#231A14';
export const GOLD = '#e8b84a';
export const CREAM = '#FFFDF7';

export {
  SHADOWBOX_PALETTE,
  RR,
  shadeHex,
  paperShape,
  appendCavityShading,
  cutoutFrame,
  paperSign,
  createShadowboxDefs,
} from './shadowbox-kit.js';

function appendAll(parent, children) {
  if (!children) return parent;
  const list = Array.isArray(children) ? children : [children];
  for (const child of list) {
    if (!child) continue;
    if (Array.isArray(child)) {
      appendAll(parent, child);
    } else {
      parent.appendChild(child);
    }
  }
  return parent;
}

export function el(tag, attrs = {}, text = null) {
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

/** Filled path (no stroke) */
export function f(d, fill, extraAttrs = {}) {
  return el('path', { d, fill, ...extraAttrs });
}

/** Filled path with crisp ink outline */
export function k(d, fill, strokeW = 1.3, extraAttrs = {}) {
  return el('path', {
    d,
    fill,
    stroke: INK,
    'stroke-width': strokeW,
    'stroke-linejoin': 'round',
    ...extraAttrs,
  });
}

/** Stroked line path (no fill) */
export function l(d, stroke = INK, strokeW = 1.3, extraAttrs = {}) {
  return el('path', {
    d,
    fill: 'none',
    stroke,
    'stroke-width': strokeW,
    'stroke-linecap': 'round',
    'stroke-linejoin': 'round',
    ...extraAttrs,
  });
}

/** Hard cut-paper shadow path */
export function sh(d, opacity = 0.18, extraAttrs = {}) {
  return el('path', { d, fill: INK, opacity, ...extraAttrs });
}

/** Positioned & scaled group */
export function at(x, y, s = 1, children = []) {
  const transform = s === 1
    ? `translate(${x} ${y})`
    : `translate(${x} ${y}) scale(${s})`;
  const g = el('g', { transform });
  return appendAll(g, children);
}

/** Path d string for rectangle */
export function R(x, y, w, h) {
  return `M${x} ${y}h${w}v${h}h-${w}z`;
}

/** Path d string for circle */
export function C(x, y, r) {
  return `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0-${2 * r} 0z`;
}

/** Takes a fill (with the ink outline), or an attribute object that is used exactly as written. */
export function rect(x, y, width, height, fill, stroke = INK, strokeWidth = 1.8, rx = 0) {
  if (fill && typeof fill === 'object') return el('rect', { x, y, width, height, ...fill });
  return el('rect', {
    x,
    y,
    width,
    height,
    fill,
    stroke: stroke || 'none',
    'stroke-width': stroke ? strokeWidth : 0,
    rx,
  });
}

export function path(d, fill, stroke = INK, strokeWidth = 1.8) {
  return el('path', {
    d,
    fill,
    stroke: stroke || 'none',
    'stroke-width': stroke ? strokeWidth : 0,
    'stroke-linejoin': 'round',
    'stroke-linecap': 'round',
  });
}

export function circle(cx, cy, r, fill, stroke = null, sw = 1.3) {
  return el('circle', {
    cx,
    cy,
    r,
    fill,
    stroke: stroke || 'none',
    'stroke-width': stroke ? sw : 0,
  });
}

export function hardShadow(x, y, width, height, opacity = 0.16, rx = 0) {
  return el('rect', { x, y, width, height, fill: INK, opacity, rx });
}

/**
 * Interior room backdrop: two-tone wall + wainscoting + perspective floor + side/lintel shadows.
 * Automatically scales floor seams for 1-slot (148) or multi-slot (296 / 444) widths.
 */
export function room(wall, low, floor, seam, W = 148, H = 96, opts = {}) {
  const g = el('g', { class: opts.className || 'room-shell' });
  const floorTop = H - 13;
  const lowTop = Math.max(24, floorTop - 18);
  const wallH = floorTop - 2;

  const wallAttrs = opts.wallClass ? { class: opts.wallClass } : {};
  if (opts.occupied !== undefined) {
    wallAttrs['data-occupied'] = opts.occupied ? '1' : '0';
  }
  g.appendChild(f(R(2, 2, W - 4, wallH), wall, wallAttrs));
  g.appendChild(f(R(2, lowTop, W - 4, floorTop - lowTop), low, { class: 'room-wainscot' }));
  g.appendChild(f(R(2, floorTop, W - 4, H - floorTop), floor, { class: 'room-floor' }));
  g.appendChild(l(`M2 ${floorTop}h${W - 4}`, INK, 1));

  // Perspective floorboard seams
  let seamD = '';
  if (W > 148) {
    const count = Math.max(6, Math.round(W / 36));
    const step = (W - 36) / Math.max(1, count - 1);
    const mid = (count - 1) / 2;
    for (let i = 0; i < count; i += 1) {
      const sx = +(18 + i * step).toFixed(1);
      const dx = +((i - mid) * 2.6).toFixed(1);
      seamD += `M${sx} ${floorTop}l${dx} ${H - floorTop}`;
    }
  } else {
    seamD = `M20 ${floorTop}L10 ${H}M56 ${floorTop}l-5 ${H - floorTop}M92 ${floorTop}l3 ${H - floorTop}M128 ${floorTop}l9 ${H - floorTop}`;
  }
  g.appendChild(l(seamD, seam, 1));

  // Side wall depth shadows + upper lintel shadow
  g.appendChild(sh(`M2 20L10 26V${floorTop - 4}L2 ${floorTop + 2}zM${W - 2} 20l-8 6v${floorTop - 30}l8 6z`, 0.14));
  g.appendChild(sh(R(2, 20, W - 4, 6), 0.16));
  return g;
}

/** Small potted papercut plant anchored at bottom-center (x, y) */
export function plant(x, y) {
  return at(x, y, 1, [
    f('M0-8Q-9-12-7-20 0-18 0-8 0-21 7-22 9-13 0-8z', '#5f9a6b'),
    l('M0-8v-9', '#2f6a4a', 1),
    k('M-5-8H5L3.5 0h-7z', '#c9744a', 1),
  ]);
}

/** Layered translucent spotlight cone (zero blur) */
export function spot(x, h = 60) {
  const g = el('g', { class: 'spot-cone' });
  g.appendChild(f(`M${x - 4} 22h8l15 ${h}h-38z`, '#ffe9a8', { opacity: 0.34 }));
  g.appendChild(f(`M${x - 2} 22h4l7 ${h}h-18z`, '#fff6d4', { opacity: 0.34 }));
  return g;
}

/** Diagonal glass reflection sheen */
export function glass(W = 148, H = 96) {
  const top = 26;
  const bot = Math.max(top + 28, H - 14);
  const dy = bot - top;
  let d = `M98 ${top}h7L81 ${bot}h-7zM109 ${top}h3L88 ${bot}h-3z`;
  if (W > 148) {
    d += `M232 ${top}h9l-24 ${dy}h-9zM246 ${top}h3l-24 ${dy}h-3z`;
  }
  if (W > 300) {
    d += `M370 ${top}h9l-24 ${dy}h-9zM384 ${top}h3l-24 ${dy}h-3z`;
  }
  return f(d, '#fff', { opacity: 0.2, class: 'glass-glint' });
}

/** Striped scalloped papercut awning */
export function awning(colorA, colorB, dotColor = null, W = 148) {
  const g = el('g', { class: 'awning' });
  const n = Math.max(4, Math.round((W - 4) / 12));
  const u = (W - 4) / n;
  const n1 = (v) => +v.toFixed(1);
  let evenD = '';
  let oddD = '';
  let dotEven = '';
  let dotOdd = '';
  for (let i = 0; i < n; i += 1) {
    const seg = `M${n1(2 + i * u)} 2h${n1(u)}v18q0 5-${n1(u / 2)} 5t-${n1(u / 2)}-5z`;
    const dot = C(n1(2 + (i + 0.5) * u), 20, 1.8);
    if (i % 2 === 0) {
      evenD += seg;
      dotEven += dot;
    } else {
      oddD += seg;
      dotOdd += dot;
    }
  }
  g.appendChild(sh(R(2, 25, W - 4, 5), 0.22));
  g.appendChild(k(evenD, colorA, 1));
  g.appendChild(k(oddD, colorB, 1));
  g.appendChild(f(R(2, 2, W - 4, 4), '#fff', { opacity: 0.28 }));
  if (dotColor) {
    g.appendChild(f(dotEven, dotColor));
    g.appendChild(f(dotOdd, colorA));
  }
  return g;
}

/** Left/right structural framing posts */
export function posts(color, W = 148, H = 96) {
  return k(R(1, 2, 4, H - 2) + R(W - 5, 2, 4, H - 2), color, 1);
}

/** Animated steam/smoke wisps (.waft + --delay) */
export function smoke(x, y, n = 3, color = '#fff6e6') {
  const g = el('g', { class: 'smoke-group' });
  for (let i = 0; i < n; i += 1) {
    const item = el('g', { transform: `translate(${x + i * 8} ${y})` });
    item.appendChild(el('path', {
      class: 'waft',
      style: `--delay:${(-i * 0.9).toFixed(2)}s`,
      d: 'M0 0q-5-5 0-10t0-10q5 5 1.5 10T3 0z',
      fill: color,
      stroke: INK,
      'stroke-opacity': 0.35,
      'stroke-width': 0.7,
    }));
    g.appendChild(item);
  }
  return g;
}

/** Zero-blur layered neon tube (thick dark backing + color stroke + cream core) */
export function neon(d, color) {
  const g = el('g', { class: 'neon-wrap' });
  g.appendChild(l(d, '#3a2233', 4.4));
  const glow = el('g', { class: 'neon' });
  glow.appendChild(l(d, color, 2.6));
  glow.appendChild(l(d, '#fff8e8', 0.8));
  g.appendChild(glow);
  return g;
}

/**
 * Thai-safe SVG label:
 * - Uses textContent only
 * - Shifts y upward by 2px when lower vowels (ุ, ู) are present so descenders never clip
 * - Supports paint-order: stroke for crisp contrast
 */
export function thaiLabel(
  x,
  y,
  text,
  {
    size = 13,
    fill = INK,
    anchor = 'middle',
    weight = 700,
    stroke = null,
    strokeWidth = 3.5,
    className = null,
  } = {}
) {
  const str = String(text ?? '');
  const safeY = /[ุู]/.test(str) ? y - 2 : y;
  const attrs = {
    x,
    y: safeY,
    'text-anchor': anchor,
    'font-size': size,
    'font-weight': weight,
    fill,
    'font-family': '"Noto Sans Thai", "Leelawadee UI", Thonburi, sans-serif',
  };
  if (className) attrs.class = className;
  if (stroke) {
    attrs.stroke = stroke;
    attrs['stroke-width'] = strokeWidth;
    attrs['paint-order'] = 'stroke';
    attrs['stroke-linejoin'] = 'round';
  }
  return el('text', attrs, str);
}
