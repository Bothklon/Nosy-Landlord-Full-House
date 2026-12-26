/**
 * Live SVG Vehicle Renderer & Controller (Phase 3 — Zero Rebake, Zero <filter>, 0 RNG Drift)
 * - B1 Parked Vehicles (P1..P3 + scooter pairing P1b..P3b) inside #actors-layer (#b1-vehicles-layer)
 *   strictly BEHIND walking residents (.paper-actor) and BEHIND #layer-l5.
 * - B1 Ramp Dark Tunnel Portal + <clipPath> at x = bX + 8..bX + 58, y = streetY + 90..b1Y.
 * - Curb-Parked Overflow Vehicles on #layer-live-fx (y = streetY + 48, clear of frontDoorX & Soi 9 mascots),
 *   spaced >= 84 world px, with >= 72x68 world px hitboxes in #layer-hits (#curb-vehicle-hits) + "+N" badge.
 * - Street Commute Driving Vehicles on #layer-live-fx (y = streetY + 76, strictly below dashed centerline +66).
 * - Respects Pause (dt === 0 / running === false) and prefers-reduced-motion.
 */

import { el, thaiLabel } from './core/scene-kit.js';
import { fnv1a } from './rng.js';
import {
  getBasementItemDepth,
  getParkingAmenities,
  getParkingAmenity,
  getParkingBayIds,
  getParkingCapacity,
  getCurbParkedList,
  VALID_VEHICLE_TYPES,
} from './engine.js';
import { B1_GROUND_GAP, B1_HEIGHT, BASEMENT_FLOOR_STEP } from './theme/dorm-scenes.js';

export const VEHICLE_CURB_LANE_OFFSET_Y = 48;
export const VEHICLE_DRIVE_LANE_OFFSET_Y = 76;
export const CURB_MIN_SPACING_WORLD = 84;
export const CURB_HIT_W = 76;
export const CURB_HIT_H = 68;
export const OVERFLOW_BADGE_HIT_W = 72;
export const OVERFLOW_BADGE_HIT_H = 68;

const DRIVE_SPEED_WORLD_PER_SEC = 115;
export const MAX_CONCURRENT_RAMP_TRIPS = 5;

// Layered Paper-Cut Shadow Box vehicle palettes: { main, shade, trim } (color-block separation, no thick black outlines)
const BODY_PALETTES = Object.freeze({
  scooter: [
    { main: '#D95C66', shade: '#B2414C', trim: '#F4A9AF' },
    { main: '#2A727E', shade: '#1D525C', trim: '#78B6BE' },
    { main: '#E3A72F', shade: '#BD8319', trim: '#F9D687' },
    { main: '#5C8D76', shade: '#416956', trim: '#A3CAB7' },
    { main: '#D47A42', shade: '#AB5B2B', trim: '#F2B58D' },
    { main: '#4D6B99', shade: '#354E75', trim: '#9AB3D6' },
  ],
  sedan: [
    { main: '#D95C66', shade: '#B2414C', trim: '#F5ADB3' },
    { main: '#2A727E', shade: '#1D525C', trim: '#7BB8C0' },
    { main: '#E3A72F', shade: '#BD8319', trim: '#F9D687' },
    { main: '#4E7AA8', shade: '#365A80', trim: '#9EC0E0' },
    { main: '#6B8F71', shade: '#4D6B52', trim: '#AECAB3' },
    { main: '#C86D51', shade: '#9E4E36', trim: '#EBA893' },
  ],
  pickup: [
    { main: '#3D5A73', shade: '#293F54', trim: '#84A3BD' },
    { main: '#2A727E', shade: '#1D525C', trim: '#7BB8C0' },
    { main: '#C45B4B', shade: '#9A4032', trim: '#E89D91' },
    { main: '#7B6854', shade: '#594A3A', trim: '#B8A590' },
    { main: '#4B7258', shade: '#34523E', trim: '#92B89E' },
    { main: '#B8842E', shade: '#8E621C', trim: '#E6BD74' },
  ],
});

function clearChildren(node) {
  if (!node) return;
  while (node.firstChild) node.removeChild(node.firstChild);
}

function isPersonWorking(person, timeOfDay) {
  return Boolean(person && person.status === 'active' && person.jobId && person.age >= 18 && person.shift === timeOfDay);
}

function pickVehicleColor(vehicleType, personId) {
  const list = BODY_PALETTES[vehicleType] || BODY_PALETTES.sedan;
  const idx = fnv1a(`${personId || 'v'}:${vehicleType}:col`) % list.length;
  return list[idx];
}

/**
 * Computes safe deterministic center X positions for curb-parked vehicles.
 * Strictly within [slotLeftX(0) + 28, bX + buildingW - 76], avoiding frontDoorX (bX + 32)
 * and Soi 9 mascots (left: bX + 30, right: bX + buildingW - 34), with >= 84 world px spacing.
 */
export function computeCurbSlotCenters(bounds, bX, slotLeftX) {
  const rawMinX = slotLeftX(0) + 28;
  // Keep 76px curb hitbox (half=38) clear of left mascot hitbox right edge (bX + 30 + 38 = bX + 68) -> center >= bX + 106
  const minX = Math.max(rawMinX, bX + 106);
  const maxX = bX + (bounds?.buildingW || 804) - 76;
  if (maxX < minX) return [minX];
  const span = maxX - minX;
  const count = Math.max(1, Math.floor(span / CURB_MIN_SPACING_WORLD) + 1);
  if (count === 1) return [Math.round((minX + maxX) / 2)];
  const step = Math.max(CURB_MIN_SPACING_WORLD, span / (count - 1));
  const centers = [];
  for (let i = 0; i < count; i += 1) {
    const cx = minX + i * step;
    if (cx <= maxX + 0.5) centers.push(Number(cx.toFixed(1)));
  }
  return centers;
}

/**
 * Builds a Layered Paper-Cut Shadow Box SVG vehicle anchored at (0, 0) = ground contact center.
 * Multi-layer cardstock separation + crisp offset cast shadows + cream paper-edge highlights.
 * Zero thick black outlines, zero <filter>, zero blur(), zero .innerHTML.
 */
export function buildVehicleSvg(vehicleType, personId, { facing = 1, pressureLevel = 0, policy = 'warn', className = 'live-vehicle' } = {}) {
  const vt = VALID_VEHICLE_TYPES.includes(vehicleType) ? vehicleType : 'sedan';
  const pal = pickVehicleColor(vt, personId);
  const g = el('g', {
    class: `${className} live-vehicle-${vt}`,
    'data-vehicle-type': vt,
    'data-person-id': personId || '',
    'pointer-events': 'none',
  });

  const bodyWrap = el('g', {
    class: 'vehicle-body',
    transform: facing < 0 ? 'scale(-1 1)' : 'scale(1 1)',
  });

  // Natural semi-realistic proportion scale relative to tenants (61px) & alley pets (19px),
  // kept inside an inner group so horizontal flip on .vehicle-body never overwrites it,
  // and width stays strictly < CURB_MIN_SPACING_WORLD (84px).
  const artScale = vt === 'scooter'
    ? 'scale(1.22 1.28)'
    : (vt === 'pickup' ? 'scale(1.14 1.34)' : 'scale(1.18 1.32)');
  const artG = el('g', { class: 'vehicle-art', transform: artScale });
  bodyWrap.appendChild(artG);

  if (vt === 'scooter') {
    // 1. Ground contact shadow + offset cardstock shadow silhouette
    artG.appendChild(el('ellipse', { cx: 0.5, cy: -1, rx: 16.5, ry: 2.6, fill: '#0E1A2E', opacity: 0.34 }));
    artG.appendChild(el('path', {
      d: 'M-14 -5.5 L-12 -13.5 L-2 -13.5 L1 -8 L8.5 -8 L10.5 -17.5 L14 -17.5 L13.5 -5.5 Z',
      fill: '#0E1A2E',
      opacity: 0.24,
    }));
    // 2. Layered paper-cut wheels (deep navy tire + warm cream cardstock rim + hub dot)
    artG.appendChild(el('circle', { cx: -10, cy: -5.5, r: 5.1, fill: '#182840' }));
    artG.appendChild(el('circle', { cx: 10, cy: -5.5, r: 5.1, fill: '#182840' }));
    artG.appendChild(el('circle', { cx: -10, cy: -5.5, r: 2.5, fill: '#F4EBDD' }));
    artG.appendChild(el('circle', { cx: 10, cy: -5.5, r: 2.5, fill: '#F4EBDD' }));
    artG.appendChild(el('circle', { cx: -10, cy: -5.5, r: 1, fill: '#2B4160' }));
    artG.appendChild(el('circle', { cx: 10, cy: -5.5, r: 1, fill: '#2B4160' }));
    // 3. Lower chassis / footwell skirt (darker cardstock layer)
    artG.appendChild(el('path', {
      d: 'M-15.5 -6.5 L-13.5 -11 L12.5 -11 L12.5 -6.5 Z',
      fill: pal.shade,
    }));
    // 4. Main scooter cowl & legshield (color-block cardstock, no thick dark stroke)
    artG.appendChild(el('path', {
      d: 'M-15.5 -8.5 L-13.5 -14.5 L-3 -14.5 L0 -9.5 L7.5 -9.5 L9.8 -18.5 L13.2 -18.5 L12.2 -8.5 Z',
      fill: pal.main,
    }));
    // 5. Cream paper-edge highlight along top cowl & front shield
    artG.appendChild(el('path', {
      d: 'M-13 -14.2 L-3.5 -14.2 M10.2 -18 L12.8 -18',
      stroke: '#FFFDF7',
      'stroke-width': 1.2,
      'stroke-linecap': 'round',
      opacity: 0.65,
    }));
    // 6. Layered leather seat + handlebar + cream headlight housing
    artG.appendChild(el('rect', { x: -13, y: -17, width: 10.5, height: 3.4, rx: 1.6, fill: '#3E2E26' }));
    artG.appendChild(el('rect', { x: -12, y: -16.6, width: 8.5, height: 1.2, rx: 0.6, fill: '#7A5A46' }));
    artG.appendChild(el('path', { d: 'M8.5 -18.5 L13.5 -20', stroke: '#2B3E59', 'stroke-width': 2, 'stroke-linecap': 'round' }));
    artG.appendChild(el('circle', { cx: 8.5, cy: -18.5, r: 1.3, fill: '#F4EBDD' }));
    artG.appendChild(el('rect', { x: 12.2, y: -17.8, width: 3.2, height: 3.6, rx: 1.2, fill: '#FFFDF7' }));
    artG.appendChild(el('rect', { x: 13.4, y: -17.2, width: 2.2, height: 2.4, rx: 0.8, fill: '#FFE885' }));
    artG.appendChild(el('rect', { x: -15.8, y: -13.5, width: 2, height: 2.6, rx: 0.8, fill: '#E85D68' }));
  } else if (vt === 'pickup') {
    // 1. Ground contact shadow + offset cardstock backing silhouette
    artG.appendChild(el('ellipse', { cx: 0.8, cy: -1, rx: 34.5, ry: 3.4, fill: '#0E1A2E', opacity: 0.34 }));
    artG.appendChild(el('path', {
      d: 'M-33.5 -17.5 L-1.5 -17.5 L1.5 -28 L19.5 -28 L25.5 -17.5 L36.5 -17.5 L36.5 -4.5 L-33.5 -4.5 Z',
      fill: '#0E1A2E',
      opacity: 0.22,
    }));
    // 2. Front cab upper layer + recessed window cutout
    artG.appendChild(el('path', {
      d: 'M-3 -19 L0.5 -29.8 L18.5 -29.8 L24.5 -19 Z',
      fill: pal.main,
    }));
    artG.appendChild(el('rect', { x: 1.5, y: -29.6, width: 16.5, height: 1.5, rx: 0.75, fill: '#FFFDF7', opacity: 0.58 }));
    artG.appendChild(el('path', {
      d: 'M1 -20.2 L3.2 -27.2 L16.8 -27.2 L20.8 -20.2 Z',
      fill: '#264C63',
    }));
    // Pastel diagonal paper window glint
    artG.appendChild(el('path', {
      d: 'M4.2 -26.8 L10.5 -26.8 L7.5 -20.6 L2 -20.6 Z',
      fill: '#BCE6F2',
      opacity: 0.65,
    }));
    // 3. Cargo bed & main lower body (color-block layers)
    artG.appendChild(el('rect', { x: -35, y: -19.2, width: 70, height: 13.5, rx: 3.5, fill: pal.main }));
    // Subtle cargo bed rib / crease + top wooden/navy bed rail
    artG.appendChild(el('rect', { x: -33.5, y: -21, width: 29, height: 2.6, rx: 1, fill: '#263952' }));
    artG.appendChild(el('rect', { x: -31, y: -18.8, width: 64, height: 1.4, rx: 0.7, fill: '#FFFDF7', opacity: 0.45 }));
    // Darker lower rocker skirt + vertical cab seam
    artG.appendChild(el('rect', { x: -35, y: -10.5, width: 70, height: 4.8, rx: 2, fill: pal.shade }));
    artG.appendChild(el('rect', { x: -3.5, y: -18.5, width: 1.6, height: 12.2, fill: pal.shade, opacity: 0.55 }));
    // Cream bumper tabs + warm headlight & coral taillight
    artG.appendChild(el('rect', { x: 32.5, y: -10.2, width: 3.8, height: 3.6, rx: 1.2, fill: '#F4EBDD' }));
    artG.appendChild(el('rect', { x: -36.2, y: -10.2, width: 3.4, height: 3.6, rx: 1.2, fill: '#F4EBDD' }));
    artG.appendChild(el('rect', { x: 31.2, y: -16.4, width: 3.8, height: 4.4, rx: 1.2, fill: '#FFFDF7' }));
    artG.appendChild(el('rect', { x: 32.2, y: -15.8, width: 2.6, height: 3.2, rx: 0.8, fill: '#FFE885' }));
    artG.appendChild(el('rect', { x: -35.2, y: -16.4, width: 3, height: 4.4, rx: 1, fill: '#E85D68' }));
    // 4. Recessed wheel-well cutouts + layered paper-cut wheels
    artG.appendChild(el('circle', { cx: -21, cy: -6.2, r: 7.4, fill: '#122036' }));
    artG.appendChild(el('circle', { cx: 21, cy: -6.2, r: 7.4, fill: '#122036' }));
    artG.appendChild(el('circle', { cx: -21, cy: -6, r: 6.2, fill: '#182840' }));
    artG.appendChild(el('circle', { cx: 21, cy: -6, r: 6.2, fill: '#182840' }));
    artG.appendChild(el('circle', { cx: -21, cy: -6, r: 2.9, fill: '#F4EBDD' }));
    artG.appendChild(el('circle', { cx: 21, cy: -6, r: 2.9, fill: '#F4EBDD' }));
    artG.appendChild(el('circle', { cx: -21, cy: -6, r: 1.1, fill: '#2B4160' }));
    artG.appendChild(el('circle', { cx: 21, cy: -6, r: 1.1, fill: '#2B4160' }));
  } else {
    // Sedan — Layered Paper-Cut Shadow Box
    // 1. Ground contact shadow + offset cardstock backing silhouette
    artG.appendChild(el('ellipse', { cx: 0.8, cy: -1, rx: 31.5, ry: 3.2, fill: '#0E1A2E', opacity: 0.34 }));
    artG.appendChild(el('path', {
      d: 'M-29.5 -16.5 L-17.5 -16.5 L-10.5 -26.2 L13.5 -26.2 L21.5 -16.5 L32.5 -16.5 L32.5 -4.5 L-29.5 -4.5 Z',
      fill: '#0E1A2E',
      opacity: 0.22,
    }));
    // 2. Cabin roof layer + cream paper-edge highlight + recessed windows
    artG.appendChild(el('path', {
      d: 'M-19.5 -17.5 L-12 -27.8 L12 -27.8 L20.5 -17.5 Z',
      fill: pal.main,
    }));
    artG.appendChild(el('rect', { x: -11, y: -27.6, width: 22, height: 1.5, rx: 0.75, fill: '#FFFDF7', opacity: 0.6 }));
    artG.appendChild(el('path', {
      d: 'M-15.2 -18.8 L-10 -25.4 L10 -25.4 L15.8 -18.8 Z',
      fill: '#264C63',
    }));
    // Diagonal pastel glass reflection + center B-pillar
    artG.appendChild(el('path', {
      d: 'M-9 -25 L-2.5 -25 L-6 -19.2 L-13.2 -19.2 Z',
      fill: '#BCE6F2',
      opacity: 0.62,
    }));
    artG.appendChild(el('path', {
      d: 'M2.5 -25 L8.5 -25 L12.5 -19.2 L5.5 -19.2 Z',
      fill: '#BCE6F2',
      opacity: 0.45,
    }));
    artG.appendChild(el('rect', { x: -1.1, y: -25.6, width: 2.2, height: 7, fill: pal.main }));
    // 3. Lower body + cream hood/trunk rim + darker lower rocker panel
    artG.appendChild(el('rect', { x: -31, y: -18.2, width: 62, height: 12.6, rx: 4.5, fill: pal.main }));
    artG.appendChild(el('rect', { x: -28.5, y: -17.8, width: 57, height: 1.4, rx: 0.7, fill: '#FFFDF7', opacity: 0.48 }));
    artG.appendChild(el('rect', { x: -31, y: -10.2, width: 62, height: 4.6, rx: 2.2, fill: pal.shade }));
    // Door crease & side-mirror accent
    artG.appendChild(el('rect', { x: -1.1, y: -17.5, width: 1.4, height: 11.2, fill: pal.shade, opacity: 0.5 }));
    artG.appendChild(el('rect', { x: 14.5, y: -19.6, width: 3.4, height: 2.2, rx: 1, fill: pal.shade }));
    // Cream bumper tabs + warm headlight & coral taillight
    artG.appendChild(el('rect', { x: 28.5, y: -9.8, width: 3.6, height: 3.4, rx: 1.2, fill: '#F4EBDD' }));
    artG.appendChild(el('rect', { x: -32.2, y: -9.8, width: 3.4, height: 3.4, rx: 1.2, fill: '#F4EBDD' }));
    artG.appendChild(el('rect', { x: 27.2, y: -15.4, width: 3.8, height: 4, rx: 1.2, fill: '#FFFDF7' }));
    artG.appendChild(el('rect', { x: 28.2, y: -14.8, width: 2.6, height: 2.8, rx: 0.8, fill: '#FFE885' }));
    artG.appendChild(el('rect', { x: -31.2, y: -15.4, width: 3, height: 4, rx: 1, fill: '#E85D68' }));
    // 4. Recessed wheel-well cutouts + layered paper-cut wheels
    artG.appendChild(el('circle', { cx: -18, cy: -6, r: 7, fill: '#122036' }));
    artG.appendChild(el('circle', { cx: 18, cy: -6, r: 7, fill: '#122036' }));
    artG.appendChild(el('circle', { cx: -18, cy: -5.8, r: 5.8, fill: '#182840' }));
    artG.appendChild(el('circle', { cx: 18, cy: -5.8, r: 5.8, fill: '#182840' }));
    artG.appendChild(el('circle', { cx: -18, cy: -5.8, r: 2.7, fill: '#F4EBDD' }));
    artG.appendChild(el('circle', { cx: 18, cy: -5.8, r: 2.7, fill: '#F4EBDD' }));
    artG.appendChild(el('circle', { cx: -18, cy: -5.8, r: 1, fill: '#2B4160' }));
    artG.appendChild(el('circle', { cx: 18, cy: -5.8, r: 1, fill: '#2B4160' }));
  }

  g.appendChild(bodyWrap);

  // Pressure / Policy indicator badge on curb-parked vehicles (die-cut paper sticker, 12px SVG minimum)
  if (pressureLevel > 0 || policy === 'fine') {
    const isFine = policy === 'fine' || pressureLevel >= 2;
    const badgeY = vt === 'scooter' ? -33 : -45;
    const badgeG = el('g', {
      class: isFine ? 'curb-status-badge curb-status-fine' : 'curb-status-badge curb-status-warn',
      'data-curb-status': isFine ? 'fine' : 'warn',
      transform: `translate(0 ${badgeY})`,
    });
    const w = isFine ? 36 : 22;
    badgeG.appendChild(el('rect', {
      x: -w / 2 + 1.5,
      y: -7.5,
      width: w,
      height: 16,
      rx: 4.5,
      fill: '#0E1A2E',
      opacity: 0.36,
    }));
    badgeG.appendChild(el('rect', {
      x: -w / 2,
      y: -9.5,
      width: w,
      height: 16,
      rx: 4.5,
      fill: isFine ? '#D95C66' : '#F2C14E',
      stroke: '#FFFDF7',
      'stroke-width': 1.5,
    }));
    badgeG.appendChild(thaiLabel(0, 2.5, isFine ? 'ปรับ' : '!', {
      size: 12,
      fill: isFine ? '#FFFDF7' : '#14233C',
      weight: 800,
    }));
    g.appendChild(badgeG);
  }

  return g;
}

function ensureChildGroup(parent, id, { beforeFirstChild = false, pointerEvents = 'none' } = {}) {
  if (!parent) return null;
  let existing = typeof parent.querySelector === 'function' ? parent.querySelector(`#${id}`) : null;
  if (!existing && Array.isArray(parent.children)) {
    existing = parent.children.find((c) => c?.getAttribute?.('id') === id || c?.attrs?.id === id) || null;
  }
  if (existing) return existing;
  const g = el('g', { id });
  if (pointerEvents) g.setAttribute('pointer-events', pointerEvents);
  if (beforeFirstChild && parent.firstChild && typeof parent.insertBefore === 'function') {
    parent.insertBefore(g, parent.firstChild);
  } else if (typeof parent.appendChild === 'function') {
    parent.appendChild(g);
  }
  return g;
}

function getWorldChild(worldEl, id) {
  if (!worldEl) return null;
  if (typeof worldEl.querySelector === 'function') {
    const found = worldEl.querySelector(`#${id}`);
    if (found) return found;
  }
  if (Array.isArray(worldEl.children)) {
    for (const c of worldEl.children) {
      if (c?.getAttribute?.('id') === id || c?.attrs?.id === id) return c;
    }
  }
  return null;
}

function ensureRampPortal(layerLiveFx, bX, streetY, hasParking) {
  const portal = ensureChildGroup(layerLiveFx, 'b1-ramp-tunnel', { pointerEvents: 'none' });
  if (!portal) return null;
  clearChildren(portal);
  if (!hasParking) return portal;

  const b1Y = streetY + B1_GROUND_GAP;
  const rampX = bX + 8;
  const rampW = 50; // bX + 8 .. bX + 58
  const rampY = streetY + 90;
  const rampH = Math.max(18, b1Y - rampY);

  // ClipPath so driving vehicles disappear smoothly into the underground ramp opening
  const defs = el('defs', {});
  const clip = el('clipPath', { id: 'b1-ramp-clip' });
  clip.appendChild(el('rect', {
    x: rampX - 2,
    y: streetY + 42,
    width: rampW + 4,
    height: (b1Y - (streetY + 42)) + 2,
  }));
  defs.appendChild(clip);
  portal.appendChild(defs);

  // Dark underground mouth + concrete rim (no <filter>/blur)
  portal.appendChild(el('rect', {
    class: 'b1-ramp-mouth',
    x: rampX,
    y: rampY,
    width: rampW,
    height: rampH,
    rx: 3,
    fill: '#0E1929',
    stroke: '#3A5373',
    'stroke-width': 1.6,
  }));
  // Subtle receding diagonal ramp guide stripes inside portal
  portal.appendChild(el('path', {
    d: `M${rampX + 6} ${rampY + 3}L${rampX + 16} ${rampY + rampH - 2}M${rampX + rampW - 6} ${rampY + 3}L${rampX + rampW - 16} ${rampY + rampH - 2}`,
    stroke: '#5C7696',
    'stroke-width': 1.4,
    opacity: 0.7,
  }));
  // Hazard yellow lip at street-to-ramp threshold
  for (let hx = rampX + 4; hx < rampX + rampW - 6; hx += 10) {
    portal.appendChild(el('rect', {
      x: hx,
      y: rampY + 1,
      width: 5.5,
      height: 2.5,
      fill: '#F2C14E',
    }));
  }
  return portal;
}

function buildOverflowBadgeSvg(overflowCount, cx, cy) {
  const g = el('g', {
    class: 'curb-overflow-badge',
    'data-overflow-count': String(overflowCount),
    transform: `translate(${cx.toFixed(1)} ${cy.toFixed(1)})`,
    'pointer-events': 'none',
  });
  // Ground shadow
  g.appendChild(el('ellipse', { cx: 0, cy: 2, rx: 22, ry: 3, fill: '#14233C', opacity: 0.25 }));
  // Stacked papercut pill sign
  g.appendChild(el('rect', {
    x: -26,
    y: -24,
    width: 52,
    height: 24,
    rx: 7,
    fill: '#14233C',
    stroke: '#F2C14E',
    'stroke-width': 2,
  }));
  g.appendChild(thaiLabel(0, -8, `+${overflowCount}`, {
    size: 14,
    fill: '#FFFDF7',
    weight: 800,
  }));
  return g;
}

function buildGarageCounterSvg(used, capacity, level, cx, cy) {
  const isFull = capacity > 0 && used >= capacity;
  const label = isFull ? `เต็ม ${used}/${capacity}` : `จอด ${used}/${capacity}`;
  const g = el('g', {
    class: 'b1-garage-counter',
    'data-used': String(used),
    'data-capacity': String(capacity),
    'data-level': String(level),
    'data-full': isFull ? '1' : '0',
    transform: `translate(${cx.toFixed(1)} ${cy.toFixed(1)})`,
    'pointer-events': 'none',
  });
  const w = isFull ? 96 : 88;
  g.appendChild(el('rect', {
    x: -w / 2,
    y: -12,
    width: w,
    height: 22,
    rx: 6,
    fill: isFull ? '#D95C66' : '#14233C',
    stroke: isFull ? '#FFFDF7' : '#F2C14E',
    'stroke-width': 1.6,
  }));
  g.appendChild(thaiLabel(0, 3.5, label, {
    size: 12,
    fill: '#FFFDF7',
    weight: 800,
  }));
  return g;
}

/**
 * Pure deterministic layout resolver for B1 Garage Portal (10/25/50 capacity, parked cars hidden inside)
 * & curb-parked vehicles.
 * When `timeOfDay` is provided (and `includeWorking` is false), hides curb vehicles whose
 * owner is currently working (`isPersonWorking(p, timeOfDay)`).
 * Does NOT touch DOM or RNG.
 */
export function computeVehicleLayout(state, { DIM, slotLeftX, floorTopY, bounds }, { timeOfDay = null, includeWorking = false, keepParkedIds = null } = {}) {
  const bX = DIM.padX;
  const streetY = floorTopY(state, 1) + DIM.floor;
  const parkItems = getParkingAmenities(state);
  const parkItem = parkItems[0] || null;
  const b1FloorY = streetY + B1_GROUND_GAP + B1_HEIGHT - 10;
  const curbLaneY = streetY + VEHICLE_CURB_LANE_OFFSET_Y;
  const driveLaneY = streetY + VEHICLE_DRIVE_LANE_OFFSET_Y;
  const hideWorking = Boolean(timeOfDay && !includeWorking);
  const isOwnerAway = (p) => hideWorking && !(keepParkedIds && p && keepParkedIds.has(p.id)) && isPersonWorking(p, timeOfDay);

  // 1. B1 Garage Portal (Lv.1=10, Lv.2=25, Lv.3=50 per garage, stackable across multiple B1 garages)
  const b1Vehicles = [];
  let b1Occupancy = null;
  if (parkItems.length > 0) {
    let capCursor = 0;
    let maxLevel = 1;
    const garageSpecs = parkItems.map((it) => {
      const startSlot = Math.max(0, Math.floor(Number(it.startSlot) || 0));
      const slots = Math.max(1, Math.floor(Number(it.slots) || 3));
      const lv = Math.max(1, Math.min(3, Math.floor(Number(it.level) || 1)));
      if (lv > maxLevel) maxLevel = lv;
      const cap = lv === 3 ? 50 : (lv === 2 ? 25 : 10);
      const depthY = (getBasementItemDepth(it) - 1) * BASEMENT_FLOOR_STEP;
      const spec = {
        startSlot,
        slots,
        level: lv,
        capacity: cap,
        startIdx: capCursor,
        endIdx: capCursor + cap,
        x: slotLeftX(startSlot) + (slots * DIM.slotW) / 2,
        y: streetY + B1_GROUND_GAP + 20 + depthY,
        floorY: b1FloorY + depthY,
        portalEntryX: slotLeftX(startSlot) + 34,
        used: 0,
      };
      capCursor += cap;
      return spec;
    });
    const capacity = getParkingCapacity(state);
    const assign = state?.parking?.assignments || {};
    const seen = new Set();
    let totalAssigned = 0;

    for (const [slotId, pid] of Object.entries(assign)) {
      if (typeof pid !== 'string' || !pid || seen.has(pid)) continue;
      const p = state.persons?.[pid];
      if (!p || p.status !== 'active' || !VALID_VEHICLE_TYPES.includes(p.vehicleType)) continue;
      seen.add(pid);
      const assignedIdx = totalAssigned;
      totalAssigned += 1;
      const ownerGarage = garageSpecs.find((g) => assignedIdx >= g.startIdx && assignedIdx < g.endIdx) || garageSpecs[garageSpecs.length - 1];
      ownerGarage.used += 1;
      if (!isOwnerAway(p)) {
        b1Vehicles.push({
          personId: p.id,
          slotId,
          vehicleType: p.vehicleType,
          x: ownerGarage.portalEntryX,
          y: ownerGarage.floorY,
          facing: 1,
        });
      }
    }

    b1Occupancy = {
      used: totalAssigned,
      parkedNow: b1Vehicles.length,
      capacity,
      level: maxLevel,
      x: garageSpecs[0].x,
      y: garageSpecs[0].y,
      portalEntryX: garageSpecs[0].portalEntryX,
      counters: garageSpecs,
    };
  }

  // 2. Curb-parked overflow vehicles (deterministic order & stable slot positions)
  const curbRaw = getCurbParkedList(state);
  const curbSorted = curbRaw.slice().sort((a, b) => {
    const ha = fnv1a(a.personId);
    const hb = fnv1a(b.personId);
    if (ha !== hb) return ha - hb;
    return String(a.personId).localeCompare(String(b.personId));
  });

  const slotCenters = computeCurbSlotCenters(bounds, bX, slotLeftX);
  const maxCurbSlots = slotCenters.length;
  // Lock slotCenters[idx] and overflow partition against the full curbSorted list first
  // so parked overflow vehicles keep their exact X slot when a neighbor leaves for work.
  const hasOverflow = curbSorted.length > maxCurbSlots;
  const visibleLimit = hasOverflow ? Math.max(1, maxCurbSlots - 1) : maxCurbSlots;
  const slottedCurb = curbSorted.slice(0, visibleLimit);
  const overflowPool = curbSorted.slice(visibleLimit);

  const pressureWeeks = Math.max(0, Math.floor(Number(state?.parking?.curbPressureWeeks) || 0));
  const policy = state?.parking?.curbPolicy || 'warn';
  const pressureLevel = pressureWeeks >= 2 ? 2 : (pressureWeeks > 0 ? 1 : 0);

  const curbVehicles = [];
  slottedCurb.forEach((item, idx) => {
    if (isOwnerAway(state.persons?.[item.personId])) return;
    curbVehicles.push({
      ...item,
      x: slotCenters[idx],
      y: curbLaneY,
      facing: (fnv1a(`${item.personId}:dir`) % 2 === 0) ? 1 : -1,
      pressureLevel,
      policy,
    });
  });

  const overflowCount = hideWorking
    ? overflowPool.filter((item) => !isOwnerAway(state.persons?.[item.personId])).length
    : overflowPool.length;

  const overflowBadge = overflowCount > 0
    ? {
        count: overflowCount,
        x: slotCenters[slotCenters.length - 1],
        y: curbLaneY,
      }
    : null;

  return {
    bX,
    streetY,
    b1Y: streetY + B1_GROUND_GAP,
    b1FloorY,
    curbLaneY,
    driveLaneY,
    hasParking: Boolean(parkItem),
    rampCenterX: bX + 33, // midpoint of bX + 8 .. bX + 58
    maxCurbSlots,
    b1Vehicles,
    b1Occupancy,
    curbVehicles,
    overflowBadge,
    totalCurbCount: curbVehicles.length + overflowCount,
  };
}

/**
 * Stateless one-shot sync used during renderBuildingWorld() and redraw.patchDynamicVisuals().
 */
export function syncVehiclesLayer(worldEl, state, geom, { activeTransitIds = null, timeOfDay = null, keepParkedIds = null } = {}) {
  if (!worldEl || !state || !geom) return null;
  const layout = computeVehicleLayout(state, geom, { timeOfDay, keepParkedIds });
  const actorsLayer = getWorldChild(worldEl, 'actors-layer');
  const layerLiveFx = getWorldChild(worldEl, 'layer-live-fx');
  const layerHits = getWorldChild(worldEl, 'layer-hits');

  // 1. B1 Garage Portal sub-layer INSIDE #actors-layer:
  //    Zero parked .b1-vehicle SVGs (cars hide inside underground garage); render live occupancy counter only!
  if (actorsLayer) {
    const b1Layer = ensureChildGroup(actorsLayer, 'b1-vehicles-layer', {
      beforeFirstChild: true,
      pointerEvents: 'none',
    });
    clearChildren(b1Layer);
    if (layout.hasParking && layout.b1Occupancy) {
      const occ = layout.b1Occupancy;
      const counters = Array.isArray(occ.counters) && occ.counters.length > 0 ? occ.counters : [occ];
      for (const c of counters) {
        b1Layer.appendChild(buildGarageCounterSvg(c.used, c.capacity, c.level, c.x, c.y));
      }
    }
  }

  // 2. B1 Ramp Portal + Curb-Parked Vehicles inside #layer-live-fx
  if (layerLiveFx) {
    ensureRampPortal(layerLiveFx, layout.bX, layout.streetY, layout.hasParking);
    const curbLayer = ensureChildGroup(layerLiveFx, 'curb-vehicles-layer', { pointerEvents: 'none' });
    clearChildren(curbLayer);
    for (const cv of layout.curbVehicles) {
      if (activeTransitIds && activeTransitIds.has(cv.personId)) continue;
      const node = buildVehicleSvg(cv.vehicleType, cv.personId, {
        facing: cv.facing,
        pressureLevel: cv.pressureLevel,
        policy: cv.policy,
        className: 'live-vehicle curb-vehicle',
      });
      node.setAttribute('transform', `translate(${cv.x.toFixed(1)} ${cv.y.toFixed(1)})`);
      curbLayer.appendChild(node);
    }
    if (layout.overflowBadge) {
      curbLayer.appendChild(buildOverflowBadgeSvg(
        layout.overflowBadge.count,
        layout.overflowBadge.x,
        layout.overflowBadge.y
      ));
    }
    // Ensure street driving container exists on #layer-live-fx
    ensureChildGroup(layerLiveFx, 'street-vehicles-layer', { pointerEvents: 'none' });
  }

  // 3. Curb vehicle & "+N" badge hitboxes inside #layer-hits (#curb-vehicle-hits)
  if (layerHits) {
    const hitsGroup = ensureChildGroup(layerHits, 'curb-vehicle-hits', { pointerEvents: null });
    clearChildren(hitsGroup);
    for (const cv of layout.curbVehicles) {
      if (activeTransitIds && activeTransitIds.has(cv.personId)) continue;
      const hit = el('g', {
        class: 'svg-hit curb-vehicle-hit',
        'data-act': 'openCurbVehicle',
        'data-person-id': cv.personId,
        'aria-label': `จัดการรถหน้าหอของ ${cv.name}`,
        style: 'cursor:pointer',
      });
      hit.appendChild(el('rect', {
        x: (cv.x - CURB_HIT_W / 2).toFixed(1),
        y: (cv.y - CURB_HIT_H / 2).toFixed(1),
        width: CURB_HIT_W,
        height: CURB_HIT_H,
        rx: 8,
        fill: 'transparent',
      }));
      hitsGroup.appendChild(hit);
    }
    if (layout.overflowBadge) {
      const ob = layout.overflowBadge;
      const badgeHit = el('g', {
        class: 'svg-hit curb-overflow-hit',
        'data-act': 'openBuildingCommunal',
        'data-zone': 'B1',
        'aria-label': `ดูรถจอดล้นหน้าหออีก ${ob.count} คัน`,
        style: 'cursor:pointer',
      });
      badgeHit.appendChild(el('rect', {
        x: (ob.x - OVERFLOW_BADGE_HIT_W / 2).toFixed(1),
        y: (ob.y - OVERFLOW_BADGE_HIT_H / 2).toFixed(1),
        width: OVERFLOW_BADGE_HIT_W,
        height: OVERFLOW_BADGE_HIT_H,
        rx: 10,
        fill: 'transparent',
      }));
      hitsGroup.appendChild(badgeHit);
    }
  }

  return layout;
}

/**
 * Stateful Live Vehicle Controller for rAF loop (commute drive-out/drive-in + B1 ramp transitions).
 */
export function createVehicleController(initialWorldEl, geomProvider, opts = {}) {
  let worldEl = initialWorldEl;
  const prefersReducedMotion = typeof opts.prefersReducedMotion === 'function'
    ? opts.prefersReducedMotion
    : () => (typeof window !== 'undefined' && typeof window.matchMedia === 'function'
        ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
        : false);
  const getBoardingIds = typeof opts.getBoardingIds === 'function' ? opts.getBoardingIds : null;
  const onVehicleParked = typeof opts.onVehicleParked === 'function' ? opts.onVehicleParked : null;

  const activeTrips = new Map(); // personId -> trip state
  const prevWorkingMap = new Map(); // personId -> boolean
  const tripNodes = new Map(); // personId -> live SVG node reused between frames
  let lastLayout = null;
  let lastTimeOfDay = 'morning';
  let lastRoadY = null;
  let lastRightX = null;
  let viewportRect = null;

  function isOutOfViewport(x, y) {
    if (!viewportRect) return false;
    return x < viewportRect.minX || x > viewportRect.maxX || y < viewportRect.minY || y > viewportRect.maxY;
  }

  function getGeom(state) {
    return typeof geomProvider === 'function' ? geomProvider(state) : geomProvider;
  }

  function buildTripWaypoints(layout, sourceInfo, direction) {
    const offRightX = layout.bX + (layout.bounds?.buildingW || 804) + 120;
    const offLeftX = layout.bX - 120;
    const exitX = (fnv1a(`${sourceInfo.personId}:exit`) % 2 === 0) ? offRightX : offLeftX;
    const rampX = layout.rampCenterX;
    const driveY = layout.driveLaneY;

    if (sourceInfo.origin === 'b1') {
      // Garage Portal: car emerges from underground tunnel mouth (#b1-ramp-clip) onto street, or descends & hides
      const ptsOut = [
        { x: rampX, y: layout.b1Y + 6, layer: 'street', clipped: true },
        { x: rampX, y: driveY, layer: 'street', clipped: true },
        { x: exitX, y: driveY, layer: 'street', clipped: false },
      ];
      return direction === 'out' ? ptsOut : ptsOut.slice().reverse();
    }

    const ptsCurbOut = [
      { x: sourceInfo.x, y: layout.curbLaneY, layer: 'street', clipped: false },
      { x: sourceInfo.x + (exitX > sourceInfo.x ? 26 : -26), y: driveY, layer: 'street', clipped: false },
      { x: exitX, y: driveY, layer: 'street', clipped: false },
    ];
    return direction === 'out' ? ptsCurbOut : ptsCurbOut.slice().reverse();
  }

  function countActiveRampTrips() {
    let n = 0;
    for (const t of activeTrips.values()) {
      if (t.origin === 'b1') n += 1;
    }
    return n;
  }

  function spawnTrip(personId, vehicleType, layout, sourceInfo, direction, { respectCap = false } = {}) {
    if (prefersReducedMotion()) return false;
    if (respectCap && sourceInfo.origin === 'b1' && countActiveRampTrips() >= MAX_CONCURRENT_RAMP_TRIPS) {
      return false;
    }
    const waypoints = buildTripWaypoints(layout, sourceInfo, direction);
    if (waypoints.length < 2) return false;
    activeTrips.set(personId, {
      personId,
      vehicleType,
      direction,
      origin: sourceInfo.origin,
      waypoints,
      segIdx: 0,
      x: waypoints[0].x,
      y: waypoints[0].y,
      alightX: sourceInfo.x,
      alightY: sourceInfo.y,
      layer: waypoints[0].layer,
      clipped: Boolean(waypoints[0].clipped),
      facing: waypoints[1].x >= waypoints[0].x ? 1 : -1,
    });
    return true;
  }

  function renderActiveTrips() {
    if (!worldEl) return;
    const actorsLayer = getWorldChild(worldEl, 'actors-layer');
    const layerLiveFx = getWorldChild(worldEl, 'layer-live-fx');
    const b1Transit = actorsLayer
      ? ensureChildGroup(actorsLayer, 'b1-vehicles-transit', { beforeFirstChild: true, pointerEvents: 'none' })
      : null;
    const streetLayer = layerLiveFx
      ? ensureChildGroup(layerLiveFx, 'street-vehicles-layer', { pointerEvents: 'none' })
      : null;

    // Drop vehicles whose trip ended, was replaced, or whose layer was rebuilt
    for (const [pid, rec] of tripNodes) {
      if (activeTrips.get(pid) !== rec.trip || (rec.parent !== b1Transit && rec.parent !== streetLayer)) {
        removeTripNode(pid, rec);
      }
    }

    for (const trip of activeTrips.values()) {
      const parent = trip.layer === 'b1' && b1Transit ? b1Transit : streetLayer;
      if (!parent) continue;
      let rec = tripNodes.get(trip.personId);
      // Rebuild only when the ramp clip wrapper or the parent layer changes (1-2 times per trip)
      if (rec && (rec.clipped !== trip.clipped || rec.parent !== parent)) {
        removeTripNode(trip.personId, rec);
        rec = null;
      }
      if (!rec) {
        const node = buildVehicleSvg(trip.vehicleType, trip.personId, {
          facing: trip.facing,
          className: 'live-vehicle driving-vehicle',
        });
        node.setAttribute('data-trip-dir', trip.direction);
        node.setAttribute('data-trip-layer', trip.layer);
        let root = node;
        if (trip.clipped) {
          root = el('g', {
            class: 'vehicle-ramp-clip-wrap',
            'clip-path': 'url(#b1-ramp-clip)',
            'pointer-events': 'none',
          });
          root.appendChild(node);
        }
        parent.appendChild(root);
        rec = { trip, node, root, parent, clipped: trip.clipped, facing: trip.facing, transform: '' };
        tripNodes.set(trip.personId, rec);
      }
      const culled = isOutOfViewport(trip.x, trip.y);
      if (rec.root.style) {
        const targetDisplay = culled ? 'none' : '';
        if (rec.root.style.display !== targetDisplay) {
          rec.root.style.display = targetDisplay;
        }
      }
      if (!culled) {
        if (rec.facing !== trip.facing) {
          rec.facing = trip.facing;
          rec.node.firstChild.setAttribute('transform', trip.facing < 0 ? 'scale(-1 1)' : 'scale(1 1)');
        }
        const transform = `translate(${trip.x.toFixed(1)} ${trip.y.toFixed(1)})`;
        if (rec.transform !== transform) {
          rec.transform = transform;
          rec.node.setAttribute('transform', transform);
        }
      }
    }
  }

  function removeTripNode(pid, rec) {
    if (rec.root.parentNode) rec.root.parentNode.removeChild(rec.root);
    tripNodes.delete(pid);
  }

  /** Keep cars on the road when the building grows taller (road moves down) or wider (right edge moves out). */
  function followBuildingResize(layout) {
    const roadY = layout.driveLaneY;
    const rightX = layout.bX + (layout.bounds?.buildingW || 804) + 120;
    const dy = lastRoadY === null ? 0 : roadY - lastRoadY;
    const oldRightX = lastRightX;
    lastRoadY = roadY;
    lastRightX = rightX;
    if (dy === 0 && (oldRightX === null || oldRightX === rightX)) return;
    for (const trip of activeTrips.values()) {
      trip.y += dy;
      if (Number.isFinite(trip.alightY)) trip.alightY += dy;
      trip.waypoints = trip.waypoints.map((p) => ({ ...p, x: p.x === oldRightX ? rightX : p.x, y: p.y + dy }));
    }
  }

  function syncVehicles(state, timeOfDay = 'morning') {
    if (!worldEl || !state) return null;
    lastTimeOfDay = timeOfDay;
    const geom = getGeom(state);
    // Compute full layout (including working owners) to track commute flips & spawn coordinates
    const fullLayout = computeVehicleLayout(state, geom, { timeOfDay, includeWorking: true });
    fullLayout.bounds = geom.bounds;
    followBuildingResize(fullLayout);

    // Detect commute transitions (isWorking flip) for residents with vehicles
    const byPid = new Map();
    for (const v of fullLayout.b1Vehicles) byPid.set(v.personId, { ...v, origin: 'b1' });
    for (const v of fullLayout.curbVehicles) byPid.set(v.personId, { ...v, origin: 'curb' });

    // Remove trips for residents who no longer own a vehicle or whose B1 parking was demolished
    for (const [pid, trip] of activeTrips.entries()) {
      const src = byPid.get(pid);
      if (!src || (trip.origin === 'b1' && !fullLayout.hasParking)) {
        activeTrips.delete(pid);
      }
    }

    const boardingIds = getBoardingIds ? getBoardingIds() : null;

    if (prefersReducedMotion()) {
      activeTrips.clear();
    } else {
      for (const [pid, src] of byPid.entries()) {
        const p = state.persons?.[pid];
        const workingNow = isPersonWorking(p, timeOfDay);
        if (prevWorkingMap.has(pid)) {
          const wasWorking = prevWorkingMap.get(pid);
          if (workingNow !== wasWorking && !activeTrips.has(pid)) {
            if (workingNow && boardingIds && boardingIds.has(pid)) {
              // Hold vehicle until the resident finishes walking to the B1 garage portal / curb car
            } else {
              spawnTrip(pid, src.vehicleType, fullLayout, src, workingNow ? 'out' : 'in', { respectCap: true });
            }
          }
        }
        prevWorkingMap.set(pid, workingNow);
      }
    }

    // Prune stale prevWorkingMap entries
    for (const pid of prevWorkingMap.keys()) {
      if (!byPid.has(pid)) prevWorkingMap.delete(pid);
    }

    const visibleLayout = syncVehiclesLayer(worldEl, state, geom, {
      timeOfDay,
      activeTransitIds: activeTrips.size > 0 ? new Set(activeTrips.keys()) : null,
      keepParkedIds: boardingIds && boardingIds.size > 0 ? boardingIds : null,
    });
    lastLayout = visibleLayout;
    renderActiveTrips();
    return visibleLayout;
  }

  function step(dtMs, state, { running = true, speed = 1, timeOfDay = 'morning' } = {}) {
    if (!running || !Number.isFinite(dtMs) || dtMs <= 0 || !state) {
      return { movedCount: 0, activeTrips: activeTrips.size };
    }
    if (prefersReducedMotion()) {
      if (activeTrips.size > 0) {
        activeTrips.clear();
        syncVehicles(state, timeOfDay);
      }
      return { movedCount: 0, activeTrips: 0 };
    }
    if (activeTrips.size === 0) {
      return { movedCount: 0, activeTrips: 0 };
    }

    const effSpeed = Math.max(0.5, Math.min(8, Number(speed) || 1));
    const stepDist = (DRIVE_SPEED_WORLD_PER_SEC * effSpeed * dtMs) / 1000;
    let movedCount = 0;
    let completedAny = false;
    const completedInTrips = [];

    for (const [pid, trip] of activeTrips.entries()) {
      let rem = stepDist;
      while (rem > 0 && trip.segIdx < trip.waypoints.length - 1) {
        const nextPt = trip.waypoints[trip.segIdx + 1];
        const dx = nextPt.x - trip.x;
        const dy = nextPt.y - trip.y;
        const dist = Math.hypot(dx, dy);
        if (Math.abs(dx) > 0.5) trip.facing = dx >= 0 ? 1 : -1;
        if (dist <= rem + 0.01) {
          trip.x = nextPt.x;
          trip.y = nextPt.y;
          trip.layer = nextPt.layer;
          trip.clipped = Boolean(nextPt.clipped);
          trip.segIdx += 1;
          rem -= dist;
        } else {
          const ratio = rem / dist;
          trip.x += dx * ratio;
          trip.y += dy * ratio;
          rem = 0;
        }
        movedCount += 1;
      }
      if (trip.segIdx >= trip.waypoints.length - 1) {
        if (trip.direction === 'in') {
          completedInTrips.push({
            personId: pid,
            origin: trip.origin,
            x: Number.isFinite(trip.alightX) ? trip.alightX : trip.x,
            y: Number.isFinite(trip.alightY) ? trip.alightY : trip.y,
            vehicleType: trip.vehicleType,
          });
        }
        activeTrips.delete(pid);
        completedAny = true;
      }
    }

    if (completedAny) {
      const geom = getGeom(state);
      const tod = timeOfDay || lastTimeOfDay;
      const boardingIds = getBoardingIds ? getBoardingIds() : null;
      lastLayout = syncVehiclesLayer(worldEl, state, geom, {
        timeOfDay: tod,
        activeTransitIds: activeTrips.size > 0 ? new Set(activeTrips.keys()) : null,
        keepParkedIds: boardingIds && boardingIds.size > 0 ? boardingIds : null,
      });
      if (onVehicleParked && completedInTrips.length > 0) {
        for (const info of completedInTrips) {
          if (!isPersonWorking(state.persons?.[info.personId], tod)) {
            onVehicleParked(info.personId, info, state, tod);
          }
        }
      }
    }
    renderActiveTrips();
    return { movedCount, activeTrips: activeTrips.size };
  }

  function triggerCommuteTrip(personId, state, direction = 'out', timeOfDay = null) {
    if (!state || !personId || prefersReducedMotion()) return false;
    const tod = timeOfDay || lastTimeOfDay;
    const geom = getGeom(state);
    const fullLayout = computeVehicleLayout(state, geom, { timeOfDay: tod, includeWorking: true });
    fullLayout.bounds = geom.bounds;
    const b1Match = fullLayout.b1Vehicles.find((v) => v.personId === personId);
    const curbMatch = fullLayout.curbVehicles.find((v) => v.personId === personId);
    const src = b1Match ? { ...b1Match, origin: 'b1' } : (curbMatch ? { ...curbMatch, origin: 'curb' } : null);
    if (!src) return false;
    const ok = spawnTrip(personId, src.vehicleType, fullLayout, src, direction === 'in' ? 'in' : 'out');
    if (ok) {
      const boardingIds = getBoardingIds ? getBoardingIds() : null;
      lastLayout = syncVehiclesLayer(worldEl, state, geom, {
        timeOfDay: tod,
        activeTransitIds: new Set(activeTrips.keys()),
        keepParkedIds: boardingIds && boardingIds.size > 0 ? boardingIds : null,
      });
      renderActiveTrips();
    }
    return ok;
  }

  function launchDeparture(personId, state, timeOfDay = null) {
    prevWorkingMap.set(personId, true);
    if (!state || !personId || prefersReducedMotion()) return false;
    const tod = timeOfDay || lastTimeOfDay;
    const geom = getGeom(state);
    const fullLayout = computeVehicleLayout(state, geom, { timeOfDay: tod, includeWorking: true });
    fullLayout.bounds = geom.bounds;
    const b1Match = fullLayout.b1Vehicles.find((v) => v.personId === personId);
    const curbMatch = fullLayout.curbVehicles.find((v) => v.personId === personId);
    const src = b1Match ? { ...b1Match, origin: 'b1' } : (curbMatch ? { ...curbMatch, origin: 'curb' } : null);
    if (!src) return false;
    const ok = spawnTrip(personId, src.vehicleType, fullLayout, src, 'out', { respectCap: true });
    if (ok) {
      const boardingIds = getBoardingIds ? getBoardingIds() : null;
      lastLayout = syncVehiclesLayer(worldEl, state, geom, {
        timeOfDay: tod,
        activeTransitIds: new Set(activeTrips.keys()),
        keepParkedIds: boardingIds && boardingIds.size > 0 ? boardingIds : null,
      });
      renderActiveTrips();
    }
    return ok;
  }

  function isDrivingIn(personId) {
    return activeTrips.get(personId)?.direction === 'in';
  }

  function hasActiveTrip(personId) {
    return activeTrips.has(personId);
  }

  function bindWorld(nextWorldEl) {
    worldEl = nextWorldEl;
  }

  function setViewport(rect) {
    if (!rect || !Number.isFinite(rect.minX) || !Number.isFinite(rect.maxX)
        || !Number.isFinite(rect.minY) || !Number.isFinite(rect.maxY)) {
      viewportRect = null;
    } else {
      viewportRect = { minX: rect.minX, maxX: rect.maxX, minY: rect.minY, maxY: rect.maxY };
    }
    renderActiveTrips();
  }

  function reset() {
    activeTrips.clear();
    prevWorkingMap.clear();
    lastLayout = null;
    lastRoadY = null;
    lastRightX = null;
    renderActiveTrips();
  }

  function getSnapshot() {
    return {
      layout: lastLayout,
      activeTrips: Array.from(activeTrips.values()).map((t) => ({
        personId: t.personId,
        vehicleType: t.vehicleType,
        direction: t.direction,
        origin: t.origin,
        x: t.x,
        y: t.y,
        layer: t.layer,
        clipped: t.clipped,
      })),
    };
  }

  return {
    bindWorld,
    setViewport,
    syncVehicles,
    step,
    triggerCommuteTrip,
    launchDeparture,
    isDrivingIn,
    hasActiveTrip,
    reset,
    getSnapshot,
  };
}
