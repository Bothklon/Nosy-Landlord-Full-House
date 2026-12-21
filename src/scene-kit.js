/**
 * SVG+ Papercut Drawing Helpers (Zero <filter>, Zero blur)
 * Includes Thai lower-vowel (ุ/ู) y-offset safety and hard cut-paper shadows.
 */

export const SVG_NS = 'http://www.w3.org/2000/svg';
export const INK = '#231a14';

export function el(tag, attrs = {}, text = null) {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === null || v === undefined) continue;
    node.setAttribute(k, String(v));
  }
  if (text !== null && text !== undefined) {
    node.textContent = String(text);
  }
  return node;
}

export function rect(x, y, width, height, fill, stroke = INK, strokeWidth = 1.8, rx = 0) {
  return el('rect', {
    x, y, width, height, fill,
    stroke: stroke || 'none',
    'stroke-width': stroke ? strokeWidth : 0,
    rx,
  });
}

export function path(d, fill, stroke = INK, strokeWidth = 1.8) {
  return el('path', {
    d, fill,
    stroke: stroke || 'none',
    'stroke-width': stroke ? strokeWidth : 0,
    'stroke-linejoin': 'round',
    'stroke-linecap': 'round',
  });
}

export function hardShadow(x, y, width, height, opacity = 0.16, rx = 0) {
  return el('rect', { x, y, width, height, fill: INK, opacity, rx });
}

/**
 * Thai-safe SVG label: shifts y upward by 2px if lower vowels (ุ, ู) are present.
 */
export function thaiLabel(x, y, text, { size = 13, fill = INK, anchor = 'middle', weight = 700, stroke = null } = {}) {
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
  if (stroke) {
    attrs.stroke = stroke;
    attrs['stroke-width'] = 3.5;
    attrs['paint-order'] = 'stroke';
    attrs['stroke-linejoin'] = 'round';
  }
  return el('text', attrs, str);
}
