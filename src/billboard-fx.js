/**
 * Stacked / Layered Paper Billboard FX Engine (Zero-Rebake, Mobile-First)
 *
 * Inspired by classic N64 Stacked/Layered Billboards, adapted to Nosy Landlord's
 * Layered Paper-Cut Shadow Box aesthetic:
 * - Each burst spawns 3 flat paper-cut SVG planes stacked back -> mid -> front
 *   with staggered scale/offset/fade timing so effects feel volumetric at near-zero cost.
 * - Renders strictly into #billboard-fx-layer inside #layer-live-fx (Zero-Rebake).
 * - Crisp flat paper-cut SVG only (no SVG filters, no CSS blurs, no gradients, no HTML strings, 0 RNG drift).
 * - Hard-capped concurrent bursts (MAX_ACTIVE_BURSTS) and prefers-reduced-motion safe.
 */

const SVG_NS = 'http://www.w3.org/2000/svg';
export const MAX_ACTIVE_BURSTS = 6;

export const BILLBOARD_PRESETS = Object.freeze({
  dust: Object.freeze({
    id: 'dust',
    durationMs: 540,
    layers: Object.freeze([
      Object.freeze({ role: 'back', fill: '#D6C29F', delayMs: 0, scaleFrom: 0.42, scaleTo: 1.38, dx: -6, dy: 5, opacity: 0.92, radius: 18 }),
      Object.freeze({ role: 'mid', fill: '#EFE2C8', delayMs: 45, scaleFrom: 0.36, scaleTo: 1.24, dx: 7, dy: -4, opacity: 0.96, radius: 15 }),
      Object.freeze({ role: 'front', fill: '#FBF5E6', delayMs: 90, scaleFrom: 0.3, scaleTo: 1.1, dx: -1, dy: -11, opacity: 1, radius: 12 }),
    ]),
  }),
  dig: Object.freeze({
    id: 'dig',
    durationMs: 600,
    layers: Object.freeze([
      Object.freeze({ role: 'back', fill: '#3B312B', delayMs: 0, scaleFrom: 0.45, scaleTo: 1.45, dx: -9, dy: 6, opacity: 0.9, radius: 20 }),
      Object.freeze({ role: 'mid', fill: '#7C5C44', delayMs: 50, scaleFrom: 0.38, scaleTo: 1.28, dx: 10, dy: -3, opacity: 0.95, radius: 16 }),
      Object.freeze({ role: 'front', fill: '#C59B6D', delayMs: 95, scaleFrom: 0.32, scaleTo: 1.12, dx: 0, dy: -14, opacity: 1, radius: 12 }),
    ]),
  }),
  celebrate: Object.freeze({
    id: 'celebrate',
    durationMs: 680,
    layers: Object.freeze([
      Object.freeze({ role: 'back', fill: '#2A727E', delayMs: 0, scaleFrom: 0.35, scaleTo: 1.5, dx: -10, dy: -8, opacity: 0.92, radius: 19, shape: 'star' }),
      Object.freeze({ role: 'mid', fill: '#F2C14E', delayMs: 55, scaleFrom: 0.3, scaleTo: 1.34, dx: 10, dy: -14, opacity: 0.98, radius: 16, shape: 'star' }),
      Object.freeze({ role: 'front', fill: '#D95C66', delayMs: 105, scaleFrom: 0.28, scaleTo: 1.18, dx: 0, dy: -22, opacity: 1, radius: 12, shape: 'star' }),
    ]),
  }),
  steam: Object.freeze({
    id: 'steam',
    durationMs: 700,
    layers: Object.freeze([
      Object.freeze({ role: 'back', fill: '#DDE6E8', delayMs: 0, scaleFrom: 0.45, scaleTo: 1.35, dx: -5, dy: -12, opacity: 0.85, radius: 16 }),
      Object.freeze({ role: 'mid', fill: '#F2EFE6', delayMs: 60, scaleFrom: 0.4, scaleTo: 1.22, dx: 6, dy: -22, opacity: 0.92, radius: 13 }),
      Object.freeze({ role: 'front', fill: '#FFFFFF', delayMs: 115, scaleFrom: 0.34, scaleTo: 1.08, dx: -1, dy: -30, opacity: 0.96, radius: 10 }),
    ]),
  }),
  spark: Object.freeze({
    id: 'spark',
    durationMs: 480,
    layers: Object.freeze([
      Object.freeze({ role: 'back', fill: '#14233C', delayMs: 0, scaleFrom: 0.4, scaleTo: 1.32, dx: -5, dy: 2, opacity: 0.88, radius: 16, shape: 'star' }),
      Object.freeze({ role: 'mid', fill: '#E86F51', delayMs: 40, scaleFrom: 0.35, scaleTo: 1.2, dx: 6, dy: -5, opacity: 0.96, radius: 13, shape: 'star' }),
      Object.freeze({ role: 'front', fill: '#F6D55C', delayMs: 80, scaleFrom: 0.3, scaleTo: 1.06, dx: 0, dy: -10, opacity: 1, radius: 9, shape: 'star' }),
    ]),
  }),
});

let burstSeq = 0;

function isReducedMotion() {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
  try {
    return Boolean(window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  } catch {
    return false;
  }
}

function svgEl(doc, tag, attrs = {}) {
  const el = doc.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    el.setAttribute(k, String(v));
  }
  return el;
}

function buildStarPoints(outerR, innerR, points = 6) {
  const coords = [];
  const total = points * 2;
  for (let i = 0; i < total; i += 1) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = (Math.PI * i) / points - Math.PI / 2;
    coords.push(`${(Math.cos(angle) * r).toFixed(1)},${(Math.sin(angle) * r).toFixed(1)}`);
  }
  return coords.join(' ');
}

function ensureBillboardLayer(worldEl) {
  if (!worldEl || typeof worldEl.querySelector !== 'function') return null;
  const doc = worldEl.ownerDocument || (typeof document !== 'undefined' ? document : null);
  if (!doc || typeof doc.createElementNS !== 'function') return null;
  const host = worldEl.querySelector('#layer-live-fx') || worldEl.querySelector('#actors-layer') || worldEl;
  let layer = host.querySelector('#billboard-fx-layer');
  if (!layer) {
    layer = svgEl(doc, 'g', {
      id: 'billboard-fx-layer',
      class: 'billboard-fx-layer',
      'pointer-events': 'none',
    });
    host.appendChild(layer);
  }
  return { layer, doc };
}

/**
 * Compute world-space (x, y) anchor for a room, floor, F1 slot, basement, or front lobby.
 * Pure calculation (0 RNG, 0 DOM reads).
 */
export function computeFxAnchor(state, target = {}, { DIM, floorTopY, slotLeftX } = {}) {
  const width = Math.max(1, Number(state?.buildingWidth) || 5);
  const slotW = Number(DIM?.slotW) || 100;
  const floorH = Number(DIM?.floorH) || 92;
  const bLeft = typeof slotLeftX === 'function' ? slotLeftX(0) : 0;
  const bCenterX = bLeft + (width * slotW) / 2;
  const f1Top = typeof floorTopY === 'function' ? floorTopY(state, 1) : 0;

  if (target.kind === 'room' && target.room) {
    const r = target.room;
    const rx = typeof slotLeftX === 'function' ? slotLeftX(Number(r.slot) || 0) : 0;
    const rw = Math.max(1, Number(r.width) || 1) * slotW;
    const ry = typeof floorTopY === 'function' ? floorTopY(state, Number(r.floor) || 2) : f1Top - floorH;
    return { x: rx + rw / 2, y: ry + floorH * 0.54 };
  }

  if (target.kind === 'slot') {
    const slot = Number(target.slot) || 0;
    const span = Math.max(1, Number(target.span) || 1);
    const floor = Number(target.floor) || 1;
    const rx = typeof slotLeftX === 'function' ? slotLeftX(slot) : 0;
    const ry = typeof floorTopY === 'function' ? floorTopY(state, floor) : f1Top;
    return { x: rx + (span * slotW) / 2, y: ry + floorH * 0.54 };
  }

  if (target.kind === 'basement') {
    const depth = Math.max(1, Number(target.depth) || 1);
    return { x: bCenterX, y: f1Top + floorH + depth * floorH * 0.72 };
  }

  if (target.kind === 'roof') {
    const maxFloor = Math.max(2, ...(state?.floors || []).map((f) => Number(f.floor) || 1));
    const ry = typeof floorTopY === 'function' ? floorTopY(state, maxFloor) : f1Top - floorH;
    return { x: bCenterX, y: ry + floorH * 0.25 };
  }

  // Default: F1 lobby / sidewalk entrance
  return { x: bCenterX, y: f1Top + floorH * 0.65 };
}

/**
 * Spawn a 3-layer Stacked Paper Billboard burst at world coordinates (x, y).
 * Returns metadata object or null if skipped (missing worldEl / reduced motion).
 */
export function spawnBillboardBurst(worldEl, x, y, presetId = 'dust', { reducedMotion = null } = {}) {
  const preset = BILLBOARD_PRESETS[presetId] || BILLBOARD_PRESETS.dust;
  const skipMotion = reducedMotion === null ? isReducedMotion() : Boolean(reducedMotion);
  if (skipMotion) return null;

  const target = ensureBillboardLayer(worldEl);
  if (!target) return null;
  const { layer, doc } = target;

  // Enforce hard cap on concurrent bursts to keep mobile 60fps
  while (layer.children && layer.children.length >= MAX_ACTIVE_BURSTS) {
    const oldest = layer.children[0];
    if (oldest && typeof oldest.remove === 'function') oldest.remove();
    else if (oldest && typeof layer.removeChild === 'function') layer.removeChild(oldest);
    else break;
  }

  burstSeq += 1;
  const burstId = `bb-fx-${burstSeq}`;
  const group = svgEl(doc, 'g', {
    class: `billboard-burst billboard-burst--${preset.id}`,
    'data-burst-id': burstId,
    'data-preset': preset.id,
    transform: `translate(${Math.round(x)}, ${Math.round(y)})`,
    'pointer-events': 'none',
  });

  // 3 stacked paper planes: back -> mid -> front
  preset.layers.forEach((spec, idx) => {
    const plane = svgEl(doc, 'g', {
      class: `billboard-plane billboard-plane--${spec.role}`,
      'data-plane-index': idx,
    });

    // Crisp offset paper-cut shadow behind each plane (flat SVG only)
    if (spec.shape === 'star') {
      plane.appendChild(svgEl(doc, 'polygon', {
        points: buildStarPoints(spec.radius, spec.radius * 0.5, 6),
        fill: '#14233C',
        opacity: '0.18',
        transform: 'translate(2, 3)',
      }));
      plane.appendChild(svgEl(doc, 'polygon', {
        points: buildStarPoints(spec.radius, spec.radius * 0.5, 6),
        fill: spec.fill,
        opacity: String(spec.opacity),
      }));
    } else {
      // Layered cloud-cut puff made of 3 crisp overlapping paper circles (no filter/blur)
      const r = spec.radius;
      plane.appendChild(svgEl(doc, 'circle', { cx: 2, cy: 3, r, fill: '#14233C', opacity: '0.16' }));
      plane.appendChild(svgEl(doc, 'circle', { cx: 0, cy: 0, r, fill: spec.fill, opacity: String(spec.opacity) }));
      plane.appendChild(svgEl(doc, 'circle', { cx: -r * 0.65, cy: r * 0.2, r: r * 0.68, fill: spec.fill, opacity: String(spec.opacity) }));
      plane.appendChild(svgEl(doc, 'circle', { cx: r * 0.68, cy: r * 0.16, r: r * 0.62, fill: spec.fill, opacity: String(spec.opacity) }));
    }

    group.appendChild(plane);

    // Compositor-friendly WAAPI animation (no CSS edits needed, safe fallback)
    if (typeof plane.animate === 'function') {
      try {
        plane.animate(
          [
            { transform: `translate(0px, 0px) scale(${spec.scaleFrom})`, opacity: 0 },
            { transform: `translate(${(spec.dx * 0.45).toFixed(1)}px, ${(spec.dy * 0.45).toFixed(1)}px) scale(${((spec.scaleFrom + spec.scaleTo) * 0.55).toFixed(2)})`, opacity: spec.opacity, offset: 0.3 },
            { transform: `translate(${spec.dx}px, ${spec.dy}px) scale(${spec.scaleTo})`, opacity: 0 },
          ],
          {
            duration: preset.durationMs,
            delay: spec.delayMs,
            easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
            fill: 'forwards',
          },
        );
      } catch {
        // Ignore in headless/non-WAAPI environments
      }
    }
  });

  layer.appendChild(group);

  const totalLifeMs = preset.durationMs + 140;
  if (typeof setTimeout === 'function') {
    setTimeout(() => {
      if (typeof group.remove === 'function') group.remove();
      else if (group.parentNode && typeof group.parentNode.removeChild === 'function') {
        group.parentNode.removeChild(group);
      }
    }, totalLifeMs);
  }

  return { burstId, preset: preset.id, x: Math.round(x), y: Math.round(y), layers: preset.layers.length };
}

export function getActiveBurstCount(worldEl) {
  if (!worldEl || typeof worldEl.querySelector !== 'function') return 0;
  const layer = worldEl.querySelector('#billboard-fx-layer');
  return layer && layer.children ? layer.children.length : 0;
}

export function clearBillboardFx(worldEl) {
  if (!worldEl || typeof worldEl.querySelector !== 'function') return;
  const layer = worldEl.querySelector('#billboard-fx-layer');
  if (!layer) return;
  while (layer.firstChild) {
    layer.removeChild(layer.firstChild);
  }
}
