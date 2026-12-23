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
  getParkingAmenity,
  getParkingBayIds,
  getCurbParkedList,
  VALID_VEHICLE_TYPES,
} from './engine.js';
import { B1_GROUND_GAP, B1_HEIGHT } from './theme/dorm-scenes.js';

export const VEHICLE_CURB_LANE_OFFSET_Y = 48;
export const VEHICLE_DRIVE_LANE_OFFSET_Y = 76;
export const CURB_MIN_SPACING_WORLD = 84;
export const CURB_HIT_W = 76;
export const CURB_HIT_H = 68;
export const OVERFLOW_BADGE_HIT_W = 72;
export const OVERFLOW_BADGE_HIT_H = 68;

const SCOOTER_PAIR_OFFSET_X = 30;
const DRIVE_SPEED_WORLD_PER_SEC = 115;

const BODY_PALETTES = Object.freeze({
  scooter: ['#D95C66', '#2A727E', '#E3A72F', '#5C8D76', '#D47A42', '#4D6B99'],
  sedan: ['#D95C66', '#2A727E', '#E3A72F', '#4E7AA8', '#6B8F71', '#C86D51'],
  pickup: ['#3D5A73', '#2A727E', '#C45B4B', '#7B6854', '#4B7258', '#B8842E'],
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
 * Builds a flat papercut SVG vehicle anchored at (0, 0) = ground contact center.
 * Zero <filter>, zero blur(), zero .innerHTML.
 */
export function buildVehicleSvg(vehicleType, personId, { facing = 1, pressureLevel = 0, policy = 'warn', className = 'live-vehicle' } = {}) {
  const vt = VALID_VEHICLE_TYPES.includes(vehicleType) ? vehicleType : 'sedan';
  const bodyCol = pickVehicleColor(vt, personId);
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

  if (vt === 'scooter') {
    // Ground contact shadow oval (flat opacity, no blur)
    bodyWrap.appendChild(el('ellipse', { cx: 0, cy: -1, rx: 16, ry: 2.6, fill: '#14233C', opacity: 0.28 }));
    // Rear & front wheels
    bodyWrap.appendChild(el('circle', { cx: -10, cy: -5.5, r: 5, fill: '#14233C' }));
    bodyWrap.appendChild(el('circle', { cx: 10, cy: -5.5, r: 5, fill: '#14233C' }));
    bodyWrap.appendChild(el('circle', { cx: -10, cy: -5.5, r: 2.1, fill: '#D7E3F0' }));
    bodyWrap.appendChild(el('circle', { cx: 10, cy: -5.5, r: 2.1, fill: '#D7E3F0' }));
    // Scooter deck & rear cowl
    bodyWrap.appendChild(el('path', {
      d: 'M-15 -7 L-13 -14 L-3 -14 L0 -9 L8 -9 L10 -18 L13 -18 L12 -7 Z',
      fill: bodyCol,
      stroke: '#14233C',
      'stroke-width': 1.4,
      'stroke-linejoin': 'round',
    }));
    // Seat & handlebar + headlight
    bodyWrap.appendChild(el('rect', { x: -12.5, y: -16.5, width: 10, height: 3.2, rx: 1.4, fill: '#2B3A4D' }));
    bodyWrap.appendChild(el('path', { d: 'M8 -18 L14 -19.5', stroke: '#14233C', 'stroke-width': 2.1, 'stroke-linecap': 'round' }));
    bodyWrap.appendChild(el('rect', { x: 12.5, y: -17.5, width: 3, height: 3.2, rx: 1, fill: '#FFF3B8' }));
  } else if (vt === 'pickup') {
    // Ground contact shadow
    bodyWrap.appendChild(el('ellipse', { cx: 0, cy: -1, rx: 34, ry: 3.4, fill: '#14233C', opacity: 0.28 }));
    // Cargo bed + lower chassis
    bodyWrap.appendChild(el('rect', {
      x: -35,
      y: -19,
      width: 70,
      height: 13.5,
      rx: 3.5,
      fill: bodyCol,
      stroke: '#14233C',
      'stroke-width': 1.4,
    }));
    // Bed liner top rail
    bodyWrap.appendChild(el('rect', { x: -33, y: -20.5, width: 28, height: 2.5, rx: 1, fill: '#263952' }));
    // Front cab
    bodyWrap.appendChild(el('path', {
      d: 'M-3 -19 L0 -29.5 L18 -29.5 L24 -19 Z',
      fill: bodyCol,
      stroke: '#14233C',
      'stroke-width': 1.4,
      'stroke-linejoin': 'round',
    }));
    // Cab window
    bodyWrap.appendChild(el('path', {
      d: 'M1 -20.5 L3 -27 L16.5 -27 L20.5 -20.5 Z',
      fill: '#BCE6F2',
    }));
    // Headlight & taillight
    bodyWrap.appendChild(el('rect', { x: 31.5, y: -16, width: 3.5, height: 4.5, rx: 1, fill: '#FFF3B8' }));
    bodyWrap.appendChild(el('rect', { x: -35, y: -16, width: 3, height: 4.5, rx: 1, fill: '#E85D68' }));
    // Wheels
    bodyWrap.appendChild(el('circle', { cx: -21, cy: -6, r: 6.2, fill: '#14233C' }));
    bodyWrap.appendChild(el('circle', { cx: 21, cy: -6, r: 6.2, fill: '#14233C' }));
    bodyWrap.appendChild(el('circle', { cx: -21, cy: -6, r: 2.6, fill: '#D7E3F0' }));
    bodyWrap.appendChild(el('circle', { cx: 21, cy: -6, r: 2.6, fill: '#D7E3F0' }));
  } else {
    // Sedan
    bodyWrap.appendChild(el('ellipse', { cx: 0, cy: -1, rx: 31, ry: 3.2, fill: '#14233C', opacity: 0.28 }));
    // Lower body
    bodyWrap.appendChild(el('rect', {
      x: -31,
      y: -18,
      width: 62,
      height: 12.5,
      rx: 4.5,
      fill: bodyCol,
      stroke: '#14233C',
      'stroke-width': 1.4,
    }));
    // Cabin roof
    bodyWrap.appendChild(el('path', {
      d: 'M-19 -17.5 L-12 -27.5 L12 -27.5 L20 -17.5 Z',
      fill: bodyCol,
      stroke: '#14233C',
      'stroke-width': 1.4,
      'stroke-linejoin': 'round',
    }));
    // Windows
    bodyWrap.appendChild(el('path', {
      d: 'M-15 -19 L-10 -25.2 L10 -25.2 L15.5 -19 Z',
      fill: '#BCE6F2',
    }));
    bodyWrap.appendChild(el('rect', { x: -1, y: -25.2, width: 2, height: 6.2, fill: bodyCol }));
    // Headlight & taillight
    bodyWrap.appendChild(el('rect', { x: 27.5, y: -15, width: 3.5, height: 4, rx: 1, fill: '#FFF3B8' }));
    bodyWrap.appendChild(el('rect', { x: -31, y: -15, width: 3, height: 4, rx: 1, fill: '#E85D68' }));
    // Wheels
    bodyWrap.appendChild(el('circle', { cx: -18, cy: -5.8, r: 5.8, fill: '#14233C' }));
    bodyWrap.appendChild(el('circle', { cx: 18, cy: -5.8, r: 5.8, fill: '#14233C' }));
    bodyWrap.appendChild(el('circle', { cx: -18, cy: -5.8, r: 2.5, fill: '#D7E3F0' }));
    bodyWrap.appendChild(el('circle', { cx: 18, cy: -5.8, r: 2.5, fill: '#D7E3F0' }));
  }

  g.appendChild(bodyWrap);

  // Pressure / Policy indicator badge on curb-parked vehicles (flat papercut, zero <filter>/blur)
  if (pressureLevel > 0 || policy === 'fine') {
    const isFine = policy === 'fine' || pressureLevel >= 2;
    const badgeY = vt === 'scooter' ? -27 : -35;
    const badgeG = el('g', {
      class: isFine ? 'curb-status-badge curb-status-fine' : 'curb-status-badge curb-status-warn',
      'data-curb-status': isFine ? 'fine' : 'warn',
      transform: `translate(0 ${badgeY})`,
    });
    const w = isFine ? 34 : 22;
    badgeG.appendChild(el('rect', {
      x: -w / 2,
      y: -9,
      width: w,
      height: 15,
      rx: 4,
      fill: isFine ? '#D95C66' : '#F2C14E',
      stroke: '#14233C',
      'stroke-width': 1.3,
    }));
    badgeG.appendChild(thaiLabel(0, 2.2, isFine ? 'ปรับ' : '!', {
      size: 11,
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

/**
 * Pure deterministic layout resolver for B1 parked & curb-parked vehicles.
 * When `timeOfDay` is provided (and `includeWorking` is false), hides vehicles whose
 * owner is currently working (`isPersonWorking(p, timeOfDay)`) so cars never warp back
 * into bays/curb while the resident is away at work.
 * Does NOT touch DOM or RNG.
 */
export function computeVehicleLayout(state, { DIM, slotLeftX, floorTopY, bounds }, { timeOfDay = null, includeWorking = false } = {}) {
  const bX = DIM.padX;
  const streetY = floorTopY(state, 1) + DIM.floor;
  const parkItem = getParkingAmenity(state);
  const b1FloorY = streetY + B1_GROUND_GAP + B1_HEIGHT - 10;
  const curbLaneY = streetY + VEHICLE_CURB_LANE_OFFSET_Y;
  const driveLaneY = streetY + VEHICLE_DRIVE_LANE_OFFSET_Y;
  const hideWorking = Boolean(timeOfDay && !includeWorking);

  // 1. B1 parked vehicles (P1..P3 + P1b..P3b), positioned dynamically from parkItem.startSlot
  const b1Vehicles = [];
  if (parkItem) {
    const startSlot = Math.max(0, Math.floor(Number(parkItem.startSlot) || 0));
    const bayIds = getParkingBayIds(state);
    const assign = state?.parking?.assignments || {};
    bayIds.forEach((bayId, bayIdx) => {
      const bayCenterX = slotLeftX(startSlot + bayIdx) + DIM.slotW / 2;
      const mainPid = assign[bayId];
      const subPid = assign[`${bayId}b`];
      const mainP = mainPid ? state.persons?.[mainPid] : null;
      const subP = subPid ? state.persons?.[subPid] : null;
      const hasMain = Boolean(mainP && mainP.status === 'active' && VALID_VEHICLE_TYPES.includes(mainP.vehicleType));
      const hasSub = Boolean(subP && subP.status === 'active' && subP.vehicleType === 'scooter');
      const mainAway = hideWorking && hasMain && isPersonWorking(mainP, timeOfDay);
      const subAway = hideWorking && hasSub && isPersonWorking(subP, timeOfDay);

      if (hasMain && hasSub && mainP.vehicleType === 'scooter') {
        if (!mainAway) {
          b1Vehicles.push({
            personId: mainP.id,
            slotId: bayId,
            bayIdx,
            vehicleType: 'scooter',
            x: bayCenterX - SCOOTER_PAIR_OFFSET_X,
            y: b1FloorY,
            facing: 1,
          });
        }
        if (!subAway) {
          b1Vehicles.push({
            personId: subP.id,
            slotId: `${bayId}b`,
            bayIdx,
            vehicleType: 'scooter',
            x: bayCenterX + SCOOTER_PAIR_OFFSET_X,
            y: b1FloorY,
            facing: -1,
          });
        }
      } else if (hasMain) {
        if (!mainAway) {
          b1Vehicles.push({
            personId: mainP.id,
            slotId: bayId,
            bayIdx,
            vehicleType: mainP.vehicleType,
            x: bayCenterX,
            y: b1FloorY,
            facing: (fnv1a(mainP.id) % 2 === 0) ? 1 : -1,
          });
        }
      } else if (hasSub) {
        if (!subAway) {
          b1Vehicles.push({
            personId: subP.id,
            slotId: `${bayId}b`,
            bayIdx,
            vehicleType: 'scooter',
            x: bayCenterX,
            y: b1FloorY,
            facing: 1,
          });
        }
      }
    });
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
    if (hideWorking && isPersonWorking(state.persons?.[item.personId], timeOfDay)) return;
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
    ? overflowPool.filter((item) => !isPersonWorking(state.persons?.[item.personId], timeOfDay)).length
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
    curbVehicles,
    overflowBadge,
    totalCurbCount: curbVehicles.length + overflowCount,
  };
}

/**
 * Stateless one-shot sync used during renderBuildingWorld() and redraw.patchDynamicVisuals().
 */
export function syncVehiclesLayer(worldEl, state, geom, { activeTransitIds = null, timeOfDay = null } = {}) {
  if (!worldEl || !state || !geom) return null;
  const layout = computeVehicleLayout(state, geom, { timeOfDay });
  const actorsLayer = getWorldChild(worldEl, 'actors-layer');
  const layerLiveFx = getWorldChild(worldEl, 'layer-live-fx');
  const layerHits = getWorldChild(worldEl, 'layer-hits');

  // 1. B1 Parked Vehicles sub-layer INSIDE #actors-layer BEFORE walking actors (.paper-actor)
  if (actorsLayer) {
    const b1Layer = ensureChildGroup(actorsLayer, 'b1-vehicles-layer', {
      beforeFirstChild: true,
      pointerEvents: 'none',
    });
    clearChildren(b1Layer);
    for (const v of layout.b1Vehicles) {
      if (activeTransitIds && activeTransitIds.has(v.personId)) continue;
      const node = buildVehicleSvg(v.vehicleType, v.personId, {
        facing: v.facing,
        className: 'live-vehicle b1-vehicle',
      });
      node.setAttribute('data-slot-id', v.slotId);
      node.setAttribute('transform', `translate(${v.x.toFixed(1)} ${v.y.toFixed(1)})`);
      b1Layer.appendChild(node);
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

  const activeTrips = new Map(); // personId -> trip state
  const prevWorkingMap = new Map(); // personId -> boolean
  let lastLayout = null;
  let lastTimeOfDay = 'morning';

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
      const ptsOut = [
        { x: sourceInfo.x, y: layout.b1FloorY, layer: 'b1', clipped: false },
        { x: rampX, y: layout.b1FloorY, layer: 'b1', clipped: false },
        { x: rampX, y: layout.b1Y - 2, layer: 'street', clipped: true },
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

  function spawnTrip(personId, vehicleType, layout, sourceInfo, direction) {
    if (prefersReducedMotion()) return false;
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

    clearChildren(b1Transit);
    clearChildren(streetLayer);

    for (const trip of activeTrips.values()) {
      const node = buildVehicleSvg(trip.vehicleType, trip.personId, {
        facing: trip.facing,
        className: 'live-vehicle driving-vehicle',
      });
      node.setAttribute('data-trip-dir', trip.direction);
      node.setAttribute('data-trip-layer', trip.layer);
      node.setAttribute('transform', `translate(${trip.x.toFixed(1)} ${trip.y.toFixed(1)})`);
      let renderTarget = node;
      if (trip.clipped) {
        const clipWrap = el('g', {
          class: 'vehicle-ramp-clip-wrap',
          'clip-path': 'url(#b1-ramp-clip)',
          'pointer-events': 'none',
        });
        clipWrap.appendChild(node);
        renderTarget = clipWrap;
      }
      if (trip.layer === 'b1' && b1Transit) {
        b1Transit.appendChild(renderTarget);
      } else if (streetLayer) {
        streetLayer.appendChild(renderTarget);
      }
    }
  }

  function syncVehicles(state, timeOfDay = 'morning') {
    if (!worldEl || !state) return null;
    lastTimeOfDay = timeOfDay;
    const geom = getGeom(state);
    // Compute full layout (including working owners) to track commute flips & spawn coordinates
    const fullLayout = computeVehicleLayout(state, geom, { timeOfDay, includeWorking: true });
    fullLayout.bounds = geom.bounds;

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

    if (prefersReducedMotion()) {
      activeTrips.clear();
    } else {
      for (const [pid, src] of byPid.entries()) {
        const p = state.persons?.[pid];
        const workingNow = isPersonWorking(p, timeOfDay);
        if (prevWorkingMap.has(pid)) {
          const wasWorking = prevWorkingMap.get(pid);
          if (workingNow !== wasWorking && !activeTrips.has(pid)) {
            spawnTrip(pid, src.vehicleType, fullLayout, src, workingNow ? 'out' : 'in');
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
        activeTrips.delete(pid);
        completedAny = true;
      }
    }

    if (completedAny) {
      const geom = getGeom(state);
      const tod = timeOfDay || lastTimeOfDay;
      lastLayout = syncVehiclesLayer(worldEl, state, geom, {
        timeOfDay: tod,
        activeTransitIds: activeTrips.size > 0 ? new Set(activeTrips.keys()) : null,
      });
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
      lastLayout = syncVehiclesLayer(worldEl, state, geom, {
        timeOfDay: tod,
        activeTransitIds: new Set(activeTrips.keys()),
      });
      renderActiveTrips();
    }
    return ok;
  }

  function bindWorld(nextWorldEl) {
    worldEl = nextWorldEl;
  }

  function reset() {
    activeTrips.clear();
    prevWorkingMap.clear();
    lastLayout = null;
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
    syncVehicles,
    step,
    triggerCommuteTrip,
    reset,
    getSnapshot,
  };
}
