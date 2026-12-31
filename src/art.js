/**
 * Building Diorama SVG+ Renderer (Shadowbox 5-Layer Sandwich Engine)
 * - Zero <filter> / blur / .innerHTML
 * - Strict 5-Layer Sandwich DOM order inside <g id="world">:
 *   1. #layer-l1-sky (Live SVG: .far skyline, clouds/moon/stars, width="6000" street)
 *   2. #layer-l2-l3  (Bakeable -> #baked-l2-l3: cavities, 8-step stairs, rooms Lv.1-3, 8 furniture items)
 *   3. #actors-layer (L4 LIVE Animated Actors: .paper-actor -> .actor-flip -> .who)
 *   4. #layer-l5     (Bakeable -> #baked-l5: transparent Deep Navy facade, F1..Fn pillar badges,
 *                     handrails, F1 front counters, low room tables, roof & edge props)
 *   5. #layer-live-fx (Live SVG, pointer-events="none": #street-actors-layer, steam .waft, lamp cones)
 *   6. #layer-hits    (Live SVG on top: transparent click targets, .svg-spotlight-ring, .night-clue-badge)
 */

import { el, rect, thaiLabel, createShadowboxDefs } from './scene-kit.js';
import { createPersonGroup } from './avatar.js';
import { createVisualRng, fnv1a } from './rng.js';
import { isShadySecret, hasActiveSecretTrait, getMoveInPropForPerson, getUnlockStatus, getBasementDepth, getBasementItemDepth, getLegendCatalog, getCollectionProgress, getRoomCurtainState } from './engine.js';
import { renderAlleyMascots, syncRoomPetsLayer } from './pets.js';
import { syncVehiclesLayer, computeVehicleLayout } from './vehicles.js';
import {
  applyShadowboxTod,
  buildBackdropLayer,
  buildStreetLayer,
  buildLiveFxLayer,
  buildRoofLayer,
  buildRoofSignLayer,
  buildOuterEdgeProps,
  buildShadowboxFacadeL5,
  buildStairwell,
  drawStairHandrailL5,
  drawFloorElevatorL2,
  drawFloorKeycardL5,
  drawUnbuiltRoomSlot,
  drawVacantRoomScene,
  drawVacantRoomOverlayL5,
  drawOccupiedRoomScene,
  drawOccupiedRoomOverlayL5,
  drawF1AmenityScene,
  drawF1AmenityOverlayL5,
  drawEmptyF1Slot,
  drawCommunalBasementB1,
  drawCommunalRooftopR,
  B1_GROUND_GAP,
  B1_HEIGHT,
  BASEMENT_FLOOR_STEP,
} from './theme/dorm-scenes.js';

export { applyShadowboxTod };

export const DIM = Object.freeze({
  core: 64,
  slot: 148,
  floor: 104,
  roof: 86,
  street: 104,
  // Legacy aliases synced to Paper Mall scale
  stairW: 64,
  slotW: 148,
  floorH: 104,
  roofH: 86,
  streetH: 104,
  padX: 30,
});

export const SIDEWALK_OFFSET_Y = 21;
export const ROOF_SIGN_PAD_TOP = 64;

export function getWorldBounds(state) {
  const floorsCount = Math.max(2, state?.floors?.length || 2);
  const floorSlotsMax = Array.isArray(state?.floors)
    ? state.floors.reduce((m, f) => Math.max(m, f?.slots || 0), 0)
    : 0;
  const maxSlots = Math.max(5, state?.buildingWidth || 0, floorSlotsMax);
  const buildingW = DIM.core + maxSlots * DIM.slot;
  const width = buildingW + DIM.padX * 2;
  const hasB1 = (state?.communal?.B1?.length || 0) > 0 || getUnlockStatus(state, 'zone_B1').unlocked;
  const basementDepth = getBasementDepth(state);
  const b1Extra = hasB1
    ? Math.max(116, (B1_GROUND_GAP + B1_HEIGHT + 36) - (DIM.street + 24)) + (basementDepth - 1) * BASEMENT_FLOOR_STEP
    : 0;
  const height = DIM.roof + ROOF_SIGN_PAD_TOP + floorsCount * DIM.floor + DIM.street + 24 + b1Extra;
  return { width, height, buildingW, floorsCount, maxSlots, minX: -48, minY: -ROOF_SIGN_PAD_TOP, hasB1, basementDepth };
}

/**
 * Computes the tight building bounding box for Baked Canvas (excludes 6000px sky/street).
 * Includes ROOF_SIGN_PAD_TOP so the elevated rooftop signboard & title plaque are never clipped.
 */
export function getBuildingBakeBox(state) {
  const bounds = getWorldBounds(state);
  const bX = DIM.padX;
  const bTop = DIM.roofH + 10;
  const buildingH = bounds.floorsCount * DIM.floorH;
  const b1Extra = bounds.hasB1
    ? Math.max(116, (B1_GROUND_GAP + B1_HEIGHT + 36) - (DIM.streetH + 24)) + (bounds.basementDepth - 1) * BASEMENT_FLOOR_STEP
    : 0;
  return {
    x: bX - 76,
    y: bTop - DIM.roofH - 12 - ROOF_SIGN_PAD_TOP,
    w: bounds.buildingW + 114,
    h: DIM.roofH + ROOF_SIGN_PAD_TOP + buildingH + DIM.streetH + 24 + b1Extra,
  };
}

export function floorTopY(state, floorNum) {
  const floorsCount = Math.max(2, state.floors?.length || 2);
  return DIM.roofH + (floorsCount - floorNum) * DIM.floorH + 10;
}

export function floorBaseY(state, floorNum) {
  return floorTopY(state, floorNum) + DIM.floorH - 10;
}

export function slotLeftX(slotIndex) {
  return DIM.padX + DIM.stairW + slotIndex * DIM.slotW;
}

export function getStairwellCenterX() {
  return DIM.padX + DIM.stairW / 2;
}

export function getRoomWorldRect(state, roomId) {
  const room = state?.rooms?.[roomId];
  if (!room) return null;
  const rx = slotLeftX(room.slot);
  const ry = floorTopY(state, room.floor);
  const rw = (room.width || 1) * DIM.slotW;
  const rh = DIM.floorH - 8;
  return { x: rx, y: ry, w: rw, h: rh, cx: rx + rw / 2, cy: ry + rh / 2 };
}

export function getOutputAnchor(state, outputKey) {
  if (!outputKey) return null;
  if (outputKey.startsWith('F1_')) {
    const slotIdx = Number(outputKey.slice(3));
    if (!Number.isFinite(slotIdx)) return null;
    return {
      x: slotLeftX(slotIdx) + DIM.slotW / 2,
      y: floorTopY(state, 1) + 22,
    };
  }
  const room = state.rooms?.[outputKey];
  if (!room) return null;
  const rw = (room.width || 1) * DIM.slotW;
  return {
    x: slotLeftX(room.slot) + rw / 2,
    y: floorTopY(state, room.floor) + 22,
  };
}

export function applyWorldTimeOfDay(worldEl, timeOfDay = 'morning') {
  if (!worldEl) return;
  const tod = timeOfDay || 'morning';
  worldEl.setAttribute('data-tod', tod);
  applyShadowboxTod(worldEl, tod);
}

/**
 * Toggles lightweight seasonal FX (#fx-rain & #fx-bunting) inside #layer-live-fx
 * WITHOUT clearing <g id="world"> or invalidating Baked Canvas @2x!
 */
export function applyWorldSeason(worldEl, seasonInfo = null) {
  if (!worldEl || !seasonInfo) return;
  const seasonId = seasonInfo.id || 'summer';
  worldEl.setAttribute('data-season', seasonId);
  if (typeof worldEl.querySelector !== 'function') return;
  const rainEl = worldEl.querySelector('#fx-rain');
  if (rainEl) {
    rainEl.setAttribute('display', seasonInfo.isRainy ? 'inline' : 'none');
  }
  const buntEl = worldEl.querySelector('#fx-bunting');
  if (buntEl) {
    buntEl.setAttribute('display', seasonInfo.isFestival ? 'inline' : 'none');
  }
}

export function ensureShadowboxDefs(svgRoot) {
  if (!svgRoot || typeof svgRoot.querySelector !== 'function') return null;
  let defs = svgRoot.querySelector('#shadowbox-defs');
  if (!defs) {
    defs = createShadowboxDefs();
    if (svgRoot.firstChild && typeof svgRoot.insertBefore === 'function') {
      svgRoot.insertBefore(defs, svgRoot.firstChild);
    } else if (typeof svgRoot.appendChild === 'function') {
      svgRoot.appendChild(defs);
    }
  }
  return defs;
}

export function clampCamera(cam, viewportW, viewportH, bounds) {
  const minK = Number.isFinite(cam.minK) ? cam.minK : 0.3;
  const maxK = Number.isFinite(cam.maxK) ? cam.maxK : 1.8;
  const k = Math.max(minK, Math.min(maxK, Number.isFinite(cam.k) ? cam.k : 1));
  if (!Number.isFinite(viewportW) || !Number.isFinite(viewportH) || viewportW <= 0 || viewportH <= 0 || !bounds) {
    return { ...cam, k };
  }
  const sw = bounds.width * k;
  const sh = bounds.height * k;
  const overscroll = 24;
  // Floating controls cover the edges of the stage: the page says how much (cam.padTop / padRight / padBottom)
  const hudClearance = Math.max(126, Number(cam.padTop) || 0);
  const padRight = Math.max(0, Number(cam.padRight) || 0);
  const padBottom = Math.max(0, Number(cam.padBottom) || 0);

  let minX = sw <= viewportW ? 0 : viewportW - sw - overscroll;
  // The last room on the right and the lowest basement can always be pulled clear of the controls
  if (padRight) minX = Math.min(minX, viewportW - padRight - (bounds.width - DIM.padX) * k);
  const maxX = sw <= viewportW ? viewportW - sw : overscroll;
  const topPad = Math.abs(bounds.minY || 0) * k;
  let minY = sh <= viewportH ? 0 : viewportH - sh - overscroll;
  if (padBottom) minY = Math.min(minY, viewportH - padBottom - (bounds.height - Math.abs(bounds.minY || 0)) * k);
  const maxY = sh <= viewportH
    ? Math.max(viewportH - sh, topPad + overscroll + hudClearance)
    : topPad + overscroll + hudClearance;

  const x = Math.max(minX, Math.min(maxX, Number.isFinite(cam.x) ? cam.x : 0));
  const y = Math.max(minY, Math.min(maxY, Number.isFinite(cam.y) ? cam.y : 0));
  return { ...cam, x, y, k };
}

export function zoomAroundPoint(cam, nextK, cx, cy, viewportW, viewportH, bounds) {
  const minK = Number.isFinite(cam.minK) ? cam.minK : 0.3;
  const maxK = Number.isFinite(cam.maxK) ? cam.maxK : 1.8;
  const prevK = Number.isFinite(cam.k) && cam.k > 0 ? cam.k : 1;
  const k = Math.max(minK, Math.min(maxK, nextK));
  const wx = (cx - cam.x) / prevK;
  const wy = (cy - cam.y) / prevK;
  const nx = cx - wx * k;
  const ny = cy - wy * k;
  return clampCamera({ ...cam, x: nx, y: ny, k }, viewportW, viewportH, bounds);
}

export function createSvgSpotlightRect(x, y, w, h, rx = 6) {
  return el('rect', {
    class: 'svg-spotlight-ring',
    x,
    y,
    width: w,
    height: h,
    rx,
    fill: 'none',
    stroke: '#e6a930',
    'stroke-width': 3.5,
    'stroke-dasharray': '8 5',
    'pointer-events': 'none',
  });
}

export function isPersonWorkingAt(person, timeOfDay) {
  return Boolean(person && person.status === 'active' && person.jobId && person.age >= 18 && person.shift === timeOfDay);
}

function getWorkingRoster(state, timeOfDay) {
  const workers = [];
  for (const room of Object.values(state.rooms || {})) {
    if (!room.householdId) continue;
    const hh = state.households?.[room.householdId];
    if (!hh) continue;
    for (const pid of hh.memberIds || []) {
      const p = state.persons?.[pid];
      if (isPersonWorkingAt(p, timeOfDay)) workers.push(pid);
    }
  }
  workers.sort();
  return workers;
}

export function computeRoomStandingPosition(state, room, memberIndex, memberCount = 1) {
  const rx = slotLeftX(room.slot);
  const rw = (room.width || 1) * DIM.slotW;
  const y = floorBaseY(state, room.floor);
  const count = Math.max(1, memberCount);
  const idx = Math.max(0, Math.min(memberIndex, count - 1));

  if (count === 1) {
    return { x: rx + rw / 2, y };
  }
  const pad = room.width <= 1 ? 22 : 28;
  const usable = Math.max(24, rw - pad * 2);
  const maxStep = room.width <= 1 ? 37 : 52;
  const step = Math.min(maxStep, usable / (count - 1));
  const totalSpan = step * (count - 1);
  const startX = rx + (rw - totalSpan) / 2;
  return { x: startX + idx * step, y };
}

export function computeStreetStandingPosition(state, personId, workerIndex = 0, workerCount = 1) {
  const bounds = getWorldBounds(state);
  // Stand in the center of the cream sidewalk (0..35 of street band), >= 17px above asphalt road (40..92)
  const streetBaseY = floorTopY(state, 1) + DIM.floor + SIDEWALK_OFFSET_Y;
  const count = Math.max(1, workerCount);
  const idx = Math.max(0, Math.min(workerIndex, count - 1));
  const marginX = DIM.padX + 26;
  const usableW = Math.max(60, bounds.width - marginX * 2);

  if (count === 1) {
    const slightOffset = ((fnv1a(personId || 'p') % 41) - 20);
    return { x: bounds.width / 2 + slightOffset, y: streetBaseY };
  }
  const step = Math.min(46, usableW / (count - 1));
  const totalSpan = step * (count - 1);
  const startX = (bounds.width - totalSpan) / 2;
  const laneOffset = idx % 2 === 0 ? -2 : 2;
  return {
    x: startX + idx * step,
    y: streetBaseY + laneOffset,
  };
}

export function computeActorPosition(state, person, room, memberIndex, timeOfDay, opts = {}) {
  const working = isPersonWorkingAt(person, timeOfDay);
  if (working) {
    let workerIndex = opts.workerIndex;
    let workerCount = opts.workerCount;
    if (workerIndex === undefined || workerCount === undefined) {
      const roster = getWorkingRoster(state, timeOfDay);
      workerCount = Math.max(1, roster.length);
      const found = roster.indexOf(person.id);
      workerIndex = found >= 0 ? found : 0;
    }
    const streetPos = computeStreetStandingPosition(state, person.id, workerIndex, workerCount);
    return { x: streetPos.x, y: streetPos.y, working: true };
  }
  const hh = room.householdId ? state.households?.[room.householdId] : null;
  const memberCount = opts.memberCount ?? (hh?.memberIds?.length || 1);
  const roomPos = computeRoomStandingPosition(state, room, memberIndex, memberCount);
  return { x: roomPos.x, y: roomPos.y, working: false };
}

export function computeActorWaypoints(state, person, room, memberIndex, toWorking, opts = {}) {
  const hh = room.householdId ? state.households?.[room.householdId] : null;
  const memberCount = opts.memberCount ?? (hh?.memberIds?.length || 1);
  const roomPos = computeRoomStandingPosition(state, room, memberIndex, memberCount);

  let workerIndex = opts.workerIndex;
  let workerCount = opts.workerCount;
  if (workerIndex === undefined || workerCount === undefined) {
    const roster = getWorkingRoster(state, person.shift || 'morning');
    workerCount = Math.max(1, roster.length);
    const found = roster.indexOf(person.id);
    workerIndex = found >= 0 ? found : 0;
  }
  const streetPos = computeStreetStandingPosition(state, person.id, workerIndex, workerCount);

  const hallX = DIM.padX + DIM.stairW + 8;
  const stairX = getStairwellCenterX();
  const doorY = floorTopY(state, 1) + DIM.floorH + 8;

  const pathOut = [
    { x: roomPos.x, y: roomPos.y, kind: 'room', floor: room.floor },
    { x: hallX, y: roomPos.y, kind: 'hallway', floor: room.floor },
    { x: stairX, y: roomPos.y, kind: 'stairwell', floor: room.floor },
  ];

  for (let f = room.floor - 1; f >= 1; f -= 1) {
    pathOut.push({
      x: stairX,
      y: floorBaseY(state, f),
      kind: f === 1 ? 'f1' : 'stairwell',
      floor: f,
    });
  }

  pathOut.push(
    { x: stairX, y: doorY, kind: 'front_door', floor: 1 },
    { x: stairX, y: streetPos.y, kind: 'street_entry', floor: 0 },
    { x: streetPos.x, y: streetPos.y, kind: 'street', floor: 0 }
  );

  return toWorking ? pathOut : pathOut.slice().reverse();
}

export function computeCorridorDelayMs(slotIndex = 0) {
  return 220 + Math.max(0, Number(slotIndex) || 0) * 180;
}

export function computeStairGlideRoute(state, from, to, opts = {}) {
  const fromFloor = Number.isFinite(from.floor) ? from.floor : 1;
  const toFloor = Number.isFinite(to.floor) ? to.floor : 1;
  const fromZone = from.zone || (fromFloor === 0 ? 'street' : (fromFloor === -1 ? 'b1' : 'room'));
  const toZone = to.zone || (toFloor === 0 ? 'street' : (toFloor === -1 ? 'b1' : 'room'));

  if (fromFloor === toFloor && fromZone === toZone) {
    return [
      { x: from.x, y: from.y, kind: fromZone, floor: fromFloor, zone: fromZone },
      { x: to.x, y: to.y, kind: toZone, floor: toFloor, zone: toZone },
    ];
  }

  const stairLeftX = DIM.padX + 14;
  const stairRightX = DIM.padX + 50;
  const doorX = DIM.padX + DIM.core / 2;
  const hallX = DIM.padX + DIM.core + 8;
  const f1BaseY = floorBaseY(state, 1);
  const streetTopY = floorTopY(state, 1) + DIM.floor;
  const streetBaseY = Number.isFinite(opts.streetY)
    ? opts.streetY
    : (streetTopY + SIDEWALK_OFFSET_Y);
  const b1TopY = streetTopY + B1_GROUND_GAP;
  const b1BaseY = b1TopY + B1_HEIGHT - 10;
  const b1RampTopY = b1TopY + 34;
  const useCorridorWarp = Boolean(opts.corridorWarp);
  // Ramp corners between B1 and a deeper basement floor (B2/B3), listed from the top down
  const deepRampPoints = (y) => {
    const deeper = Math.max(0, Math.round((y - b1BaseY) / BASEMENT_FLOOR_STEP));
    const corners = [];
    for (let d = 0; d < deeper; d += 1) {
      corners.push([stairRightX, b1BaseY + d * BASEMENT_FLOOR_STEP]);
      corners.push([stairLeftX, b1RampTopY + (d + 1) * BASEMENT_FLOOR_STEP]);
    }
    return corners;
  };

  const pts = [{ x: from.x, y: from.y, kind: fromZone, floor: fromFloor, zone: fromZone }];
  const push = (x, y, kind, floor, zone) => {
    const prev = pts[pts.length - 1];
    if (prev && prev.kind !== 'corridor_warp' && Math.abs(prev.x - x) < 0.2 && Math.abs(prev.y - y) < 0.2) return;
    pts.push({ x, y, kind, floor, zone });
  };

  let curFloor = fromFloor;

  if (fromZone === 'b1' || curFloor === -1) {
    const startY = Number.isFinite(from.y) ? from.y : b1BaseY;
    push(stairRightX, startY, 'b1_ramp', -1, 'b1');
    for (const [rx, ry] of deepRampPoints(startY).reverse()) push(rx, ry, 'b1_ramp', -1, 'b1');
    push(stairLeftX, b1RampTopY, 'b1_ramp', -1, 'b1');
    push(stairLeftX, f1BaseY, 'landing', 1, 'stairwell');
    curFloor = 1;
  } else if (fromZone === 'street' || curFloor === 0) {
    push(doorX, streetBaseY, 'street_entry', 0, 'street');
    push(doorX, f1BaseY, 'front_door', 1, 'f1');
    curFloor = 1;
  } else if (fromZone === 'f1') {
    if (toZone === 'street' || toFloor === 0) {
      push(doorX, f1BaseY, 'front_door', 1, 'f1');
      push(doorX, streetBaseY, 'street_entry', 0, 'street');
      push(to.x, to.y, 'street', 0, 'street');
      return pts;
    }
    push(stairLeftX, f1BaseY, 'landing', 1, 'f1');
  } else if (fromZone === 'stairwell') {
    // Already inside stairwell shaft
    curFloor = fromFloor;
  } else {
    const fy = floorBaseY(state, curFloor);
    if (useCorridorWarp && Number.isFinite(from.doorX)) {
      push(from.doorX, fy, 'room_door', curFloor, 'room');
      pts.push({
        kind: 'corridor_warp',
        toX: stairRightX,
        toY: fy,
        floor: curFloor,
        zone: 'stairwell',
        delayMs: computeCorridorDelayMs(from.slot),
      });
    } else {
      push(hallX, fy, 'hallway', curFloor, 'room');
      push(stairRightX, fy, 'landing', curFloor, 'stairwell');
    }
  }

  const targetBuildingFloor = (toFloor === 0 || toFloor === -1 || toZone === 'street' || toZone === 'b1') ? 1 : toFloor;
  const elevX = DIM.padX + 20;
  const floorHasElevator = (fNum) => Boolean((state.floors || []).find((fl) => fl.floor === fNum)?.hasElevator);

  if (curFloor > targetBuildingFloor) {
    while (curFloor > targetBuildingFloor) {
      const nextFloor = curFloor - 1;
      if (floorHasElevator(curFloor)) {
        push(elevX, floorBaseY(state, curFloor), 'landing', curFloor, 'stairwell');
        pts.push({
          x: elevX,
          y: floorBaseY(state, nextFloor),
          kind: 'elevator_ride',
          floor: nextFloor,
          zone: 'stairwell',
          speedMul: 2.4,
        });
      } else {
        push(stairRightX, floorBaseY(state, curFloor), 'landing', curFloor, 'stairwell');
        push(stairLeftX, floorBaseY(state, nextFloor), 'stair_diag', nextFloor, 'stairwell');
      }
      curFloor = nextFloor;
    }
  } else if (curFloor < targetBuildingFloor) {
    while (curFloor < targetBuildingFloor) {
      const nextFloor = curFloor + 1;
      if (floorHasElevator(nextFloor)) {
        push(elevX, floorBaseY(state, curFloor), 'landing', curFloor, 'stairwell');
        pts.push({
          x: elevX,
          y: floorBaseY(state, nextFloor),
          kind: 'elevator_ride',
          floor: nextFloor,
          zone: 'stairwell',
          speedMul: 2.4,
        });
      } else {
        push(stairLeftX, floorBaseY(state, curFloor), 'landing', curFloor, 'stairwell');
        push(stairRightX, floorBaseY(state, nextFloor), 'stair_diag', nextFloor, 'stairwell');
      }
      curFloor = nextFloor;
    }
  }

  if (toZone === 'street' || toFloor === 0) {
    push(doorX, f1BaseY, 'front_door', 1, 'f1');
    push(doorX, streetBaseY, 'street_entry', 0, 'street');
    push(to.x, to.y, 'street', 0, 'street');
  } else if (toZone === 'b1' || toFloor === -1) {
    const destY = Number.isFinite(to.y) ? to.y : b1BaseY;
    push(stairLeftX, f1BaseY, 'landing', 1, 'stairwell');
    push(stairLeftX, b1RampTopY, 'b1_ramp', -1, 'b1');
    for (const [rx, ry] of deepRampPoints(destY)) push(rx, ry, 'b1_ramp', -1, 'b1');
    push(stairRightX, destY, 'b1_ramp', -1, 'b1');
    push(to.x, destY, 'b1', -1, 'b1');
  } else if (toZone === 'f1') {
    push(hallX, f1BaseY, 'hallway', 1, 'f1');
    push(to.x, to.y, 'f1', 1, 'f1');
  } else {
    const destY = floorBaseY(state, targetBuildingFloor);
    if (useCorridorWarp && Number.isFinite(to.doorX)) {
      push(stairRightX, destY, 'landing', targetBuildingFloor, 'stairwell');
      pts.push({
        kind: 'corridor_warp',
        toX: to.doorX,
        toY: destY,
        floor: targetBuildingFloor,
        zone: 'room',
        delayMs: computeCorridorDelayMs(to.slot),
      });
      push(to.x, to.y, 'room', targetBuildingFloor, 'room');
    } else {
      push(hallX, destY, 'hallway', targetBuildingFloor, 'room');
      push(to.x, to.y, 'room', targetBuildingFloor, 'room');
    }
  }

  return pts;
}

export function createDormMotionAdapter() {
  return {
    listActors(state, timeOfDay) {
      const bounds = getWorldBounds(state);
      const workingRoster = getWorkingRoster(state, timeOfDay);
      const workerCount = Math.max(1, workingRoster.length);
      const streetTopY = floorTopY(state, 1) + DIM.floor;
      const streetBaseY = streetTopY + SIDEWALK_OFFSET_Y;
      const streetThresholdY = streetTopY - 2;
      const b1BaseY = streetTopY + B1_GROUND_GAP + B1_HEIGHT - 10;
      const frontDoorX = DIM.padX + DIM.core / 2;
      const offMapLeftX = DIM.padX - 180;
      const offMapRightX = DIM.padX + bounds.buildingW + 180;
      const soiSignX = DIM.padX - 18;
      const sidewalkBounds = {
        minX: DIM.padX - 24,
        maxX: bounds.width - DIM.padX + 24,
        y: streetBaseY,
      };

      const f1Floor = (state.floors || []).find((f) => f.floor === 1);
      const f1Targets = [];
      if (f1Floor && Array.isArray(f1Floor.amenities)) {
        f1Floor.amenities.forEach((aId, slotIdx) => {
          if (!aId) return;
          const offsetX = aId === 'vending_noodle' ? 106 : aId === 'parcel_desk' ? 58 : DIM.slotW / 2;
          f1Targets.push({
            id: `F1_${slotIdx}`,
            amenityId: aId,
            slotIdx,
            sidewalkX: slotLeftX(slotIdx) + offsetX,
            x: slotLeftX(slotIdx) + offsetX,
            y: streetBaseY,
            floor: 0,
          });
        });
      }

      const b1Targets = [];
      for (const it of (Array.isArray(state.communal?.B1) ? state.communal.B1 : [])) {
        if (!it || typeof it.id !== 'string') continue;
        const start = Math.max(0, Math.floor(Number(it.startSlot) || 0));
        const slots = Math.max(1, Math.floor(Number(it.slots) || 1));
        const centerX = slotLeftX(start) + (slots * DIM.slotW) / 2;
        const depth = getBasementItemDepth(it);
        b1Targets.push({
          id: `B${depth}_${start}_${it.id}`,
          amenityId: it.id,
          startSlot: start,
          slots,
          x: centerX,
          y: b1BaseY + (depth - 1) * BASEMENT_FLOOR_STEP,
          floor: -1,
          zone: 'b1',
        });
      }

      const vehicleLayout = computeVehicleLayout(
        state,
        { DIM, slotLeftX, floorTopY, bounds },
        { timeOfDay, includeWorking: true }
      );
      const vehicleSpotByPid = new Map();
      for (const v of vehicleLayout.b1Vehicles) {
        vehicleSpotByPid.set(v.personId, {
          origin: 'b1',
          x: v.x,
          y: v.y,
          floor: -1,
          zone: 'b1',
          vehicleType: v.vehicleType,
          slotId: v.slotId,
        });
      }
      for (const cv of vehicleLayout.curbVehicles) {
        vehicleSpotByPid.set(cv.personId, {
          origin: 'curb',
          x: cv.x,
          y: cv.y,
          floor: 0,
          zone: 'street',
          vehicleType: cv.vehicleType,
        });
      }

      const list = [];
      for (const roomObj of Object.values(state.rooms || {})) {
        if (!roomObj.householdId) continue;
        const hh = state.households?.[roomObj.householdId];
        if (!hh) continue;
        const memberCount = hh.memberIds.length;
        const rx = slotLeftX(roomObj.slot);
        const rw = (roomObj.width || 1) * DIM.slotW;
        const roomY = floorBaseY(state, roomObj.floor);
        const hasBed = Boolean(roomObj.furniture?.bed);
        const minRoomX = rx + (hasBed && roomObj.width === 1 ? 56 : 24);
        const maxRoomX = rx + rw - 28;
        const doorX = rx + rw - 15;
        const bedX = rx + (roomObj.width === 1 ? 38 : 44);

        hh.memberIds.forEach((pid, idx) => {
          const p = state.persons?.[pid];
          if (!p || p.status !== 'active') return;
          const homePos = computeRoomStandingPosition(state, roomObj, idx, memberCount);
          const workerIndex = workingRoster.indexOf(pid);
          const workPos = computeStreetStandingPosition(
            state,
            pid,
            workerIndex >= 0 ? workerIndex : 0,
            workerCount
          );
          const laneOffset = (fnv1a(p.id) % 3) - 1; // -1, 0, +1 (strictly within ±2px)
          const roomOccluded = getRoomCurtainState(state, roomObj, timeOfDay) !== 'open';
          list.push({
            id: p.id,
            homePos,
            workPos,
            isWorking: isPersonWorkingAt(p, timeOfDay),
            hasSecretTrait: hasActiveSecretTrait(p) && isShadySecret(p.secretTrait),
            roomOccluded,
            justMovedIn: Boolean(p.moveInWeek && p.moveInWeek === state.week),
            moveInProp: p.moveInProp || getMoveInPropForPerson(p),
            floor: roomObj.floor,
            slot: roomObj.slot,
            roomId: roomObj.id,
            roomY,
            doorX,
            bedPos: { x: bedX, y: roomY },
            laneOffset,
            streetY: streetBaseY + laneOffset,
            streetThresholdY,
            frontDoorX,
            offMapLeftX,
            offMapRightX,
            soiSignX,
            roomBounds: {
              minX: Math.min(minRoomX, maxRoomX - 4),
              maxX: maxRoomX,
              y: roomY,
            },
            ambientTargets: f1Targets,
            f1Targets,
            b1Targets,
            b1Y: b1BaseY,
            sidewalkBounds,
            vehicleSpot: vehicleSpotByPid.get(p.id) || null,
          });
        });
      }
      return list;
    },
    buildRoute(state, from, to, opts = {}) {
      return computeStairGlideRoute(state, from, to, opts);
    },
  };
}

export function getActorMoodClass(person, timeOfDay, isWorking = false) {
  const mood = person.mood >= 75
    ? 'happy'
    : person.mood <= 30
      ? 'angry'
      : (timeOfDay === 'night' && !isWorking ? 'sleepy' : 'main');
  const motionCls = mood === 'happy'
    ? 'bounce'
    : mood === 'angry'
      ? 'annoyed'
      : mood === 'sleepy'
        ? 'quiet'
        : 'idle';
  return { mood, motionCls };
}

export function createNightClueBadge(rx, ry, rw, clueText) {
  const pillW = Math.min(rw - 74, 70);
  const pillH = 18;
  const pillX = rx + rw - pillW - 4;
  const pillY = ry + 2;
  const clueG = el('g', { class: 'night-clue-badge' });
  clueG.appendChild(rect(pillX, pillY, pillW, pillH, '#5c3b6f', '#fffdf7', 1.4, 4));
  clueG.appendChild(thaiLabel(pillX + pillW / 2, pillY + 13.5, clueText, {
    size: 12,
    fill: '#fffdf7',
    weight: 800,
  }));
  return clueG;
}

/**
 * Options used by the redraw controller to keep tall dorms smooth:
 * - pieces: createPieceCache(); unchanged rooms and residents keep their nodes
 * - keepPlates: [backImage, frontImage] stay on screen until the next picture is ready
 * With `pieces` the two big drawing layers are attached last, by the returned attachVectors(),
 * so nothing that runs in between has to search through them.
 */
export function renderBuildingWorld(worldEl, state, { timeOfDay = 'morning', tutorialTarget = null, pieces = null, keepPlates = null } = {}) {
  for (const child of keepPlates ? Array.from(worldEl.childNodes) : []) {
    if (!keepPlates.includes(child)) worldEl.removeChild(child);
  }
  while (!keepPlates && worldEl.firstChild) worldEl.removeChild(worldEl.firstChild);
  pieces?.begin();
  const put = (layer, key, pos, draw) => (pieces ? pieces.piece(layer, key, pos, draw) : draw(layer));
  if (worldEl.ownerSVGElement) {
    ensureShadowboxDefs(worldEl.ownerSVGElement);
  }

  const bounds = getWorldBounds(state);
  const visRng = createVisualRng(state.seed || 777);
  const bX = DIM.padX;
  const bTop = DIM.roofH + 10;
  const bH = bounds.floorsCount * DIM.floorH;
  const streetY = floorTopY(state, 1) + DIM.floor;

  // --- LAYER 1: #layer-l1-sky (Live SVG: .far skyline, clouds/moon, width="6000" street) ---
  const layerL1Sky = el('g', { id: 'layer-l1-sky', 'pointer-events': 'none' });
  layerL1Sky.appendChild(buildBackdropLayer(bounds, streetY, visRng));
  layerL1Sky.appendChild(buildStreetLayer(bounds, streetY, DIM.street, bX));

  // --- LAYER 2-3: #layer-l2-l3 (Bakeable back cavities + 8-step stairs + rooms + 8 furniture items) ---
  const layerL2L3 = el('g', { id: 'layer-l2-l3', 'pointer-events': 'none' });

  // --- LAYER 4: #actors-layer (LIVE animated actors: .paper-actor -> .actor-flip -> .who) ---
  const actorsLayer = el('g', { id: 'actors-layer', 'pointer-events': 'none' });

  // --- LAYER 5: #layer-l5 (Bakeable transparent foreground: Navy facade, F1..Fn badges, handrails, counters, tables, roof) ---
  const layerL5 = el('g', { id: 'layer-l5', 'pointer-events': 'none' });

  // --- LAYER 6: #layer-hits (Live SVG on top: transparent click targets, spotlights, night clue badges) ---
  const layerHits = el('g', { id: 'layer-hits' });

  const occupiedByFloor = {};
  for (const roomObj of Object.values(state.rooms || {})) {
    if (!occupiedByFloor[roomObj.floor]) occupiedByFloor[roomObj.floor] = new Set();
    for (let i = 0; i < roomObj.width; i += 1) occupiedByFloor[roomObj.floor].add(roomObj.slot + i);
  }

  // L5 Structural Shadowbox Facade Frame (perforated with evenodd cutouts) + Roof + Edge Props
  // Facade goes in BEFORE room/F1 L5 overlays so tables/counters/handrails/badges render cleanly on top of the frame edges
  const equippedTitleObj = state.equippedTitleId
    ? (getLegendCatalog().titles || []).find((t) => t && t.id === state.equippedTitleId)
    : null;
  const colProgress = getCollectionProgress(state);
  const themeOpts = {
    themeId: state.buildingTheme || 'classic',
    prestigeProps: state.prestigeProps || {},
    customDormName: state.customDormName || '',
    equippedTitleLabel: equippedTitleObj?.name || '',
    isLegendGold: Boolean(colProgress?.bonuses?.legendGoldSign),
  };
  const frameKey = `${bounds.floorsCount}:${bounds.buildingW}:${JSON.stringify(themeOpts)}`;
  const holesKey = `${JSON.stringify((state.floors || []).map((fl) => [fl.floor, fl.slots, fl.amenities?.length || 0]))}:${Object.values(state.rooms || {}).filter((rm) => rm.width > 1).map((rm) => `${rm.floor}.${rm.slot}.${rm.width}`).sort().join()}`;
  put(layerL5, `facade:${frameKey}:${holesKey}`, bTop, (layer) => {
    layer.appendChild(buildShadowboxFacadeL5(bX, bTop, bounds.buildingW, bH, state.floors, state.rooms, floorTopY, slotLeftX, DIM, themeOpts));
  });

  // Build Floors (Stairwells, F1 Social Hub, Unbuilt Residential Slots)
  for (const fl of state.floors || []) {
    const fy = floorTopY(state, fl.floor);
    const cavityH = DIM.floorH - 8;

    // Stairwell L2-L3 (+ Elevator shaft/doors when installed on F2..Fn)
    put(layerL2L3, `stair:${fl.floor}:${fl.hasStairs ? 1 : 0}`, fy, (layer) => buildStairwell(layer, bX, fy, DIM.stairW, DIM.floorH, fl.floor, Boolean(fl.hasStairs)));
    if (fl.hasElevator && fl.floor > 1) {
      put(layerL2L3, `lift:${fl.floor}`, fy, (layer) => drawFloorElevatorL2(layer, bX, fy, DIM.stairW, DIM.floorH, fl.floor));
    }

    // Stairwell L5 handrail occluder (F2..Fn when stairs exist) + Floor Keycard scanner
    if (fl.hasStairs && fl.floor > 1) {
      put(layerL5, `rail:${fl.floor}`, fy, (layer) => drawStairHandrailL5(layer, bX, fy, DIM.floorH));
    }
    if (fl.hasKeycard && fl.floor > 1) {
      put(layerL5, `keycard:${fl.floor}`, fy, (layer) => drawFloorKeycardL5(layer, bX, fy, fl.floor));
    }

    // Floor badge measurement rect in #layer-hits (matches L5 pillar badge exact bounds for Baked QA)
    layerHits.appendChild(el('rect', {
      x: bX - 18,
      y: fy + 4,
      width: 24,
      height: 18,
      fill: 'none',
      'pointer-events': 'none',
      'data-floor-badge': `F${fl.floor}`,
    }));

    // Unbuilt stairs hit area in #layer-hits
    if (!fl.hasStairs) {
      const isSpot = tutorialTarget === `stairs_${fl.floor}`;
      const stairHit = el('g', {
        class: isSpot ? 'svg-hit svg-tutorial-target' : 'svg-hit',
        'data-act': 'openBuildStairs',
        'data-floor': fl.floor,
        style: 'cursor:pointer',
      });
      stairHit.appendChild(el('rect', {
        x: bX + 2,
        y: fy + 2,
        width: DIM.stairW - 4,
        height: cavityH - 4,
        fill: 'transparent',
      }));
      if (isSpot) {
        stairHit.appendChild(createSvgSpotlightRect(bX + 3, fy + 21, DIM.stairW - 6, 54, 7));
      }
      layerHits.appendChild(stairHit);
    }

    if (fl.kind === 'hub') {
      const f1Slots = Math.max(fl.slots || 0, fl.amenities?.length || 0, bounds.maxSlots);
      for (let i = 0; i < f1Slots; i += 1) {
        const ax = slotLeftX(i);
        const aId = fl.amenities?.[i] || null;
        const aLv = Math.max(1, Math.min(3, Number(fl.amenityLevels?.[i]) || 1));
        if (aId) {
          put(layerL2L3, `shop:${i}:${aId}:${aLv}`, fy, (layer) => drawF1AmenityScene(layer, aId, ax, fy, DIM.slotW, DIM.floorH, aLv));
          put(layerL5, `shopfront:${i}:${aId}:${aLv}`, fy, (layer) => drawF1AmenityOverlayL5(layer, aId, ax, fy, DIM.slotW, DIM.floorH, aLv));
        } else {
          put(layerL2L3, `shop:${i}:none`, fy, (layer) => drawEmptyF1Slot(layer, ax, fy, DIM.slotW, DIM.floorH, i));
        }
        const isSpot = tutorialTarget === `f1_${i}` || (tutorialTarget === 'f1_any' && !aId);
        const hit = el('g', {
          class: isSpot ? 'svg-hit svg-tutorial-target' : 'svg-hit',
          'data-act': 'openF1Slot',
          'data-slot': i,
          style: 'cursor:pointer',
        });
        hit.appendChild(el('rect', {
          x: ax + 1,
          y: fy + 2,
          width: DIM.slotW - 2,
          height: cavityH - 2,
          fill: 'transparent',
        }));
        if (isSpot) {
          hit.appendChild(createSvgSpotlightRect(ax + 1, fy + 2, DIM.slotW - 2, DIM.floorH - 10, 5));
        }
        layerHits.appendChild(hit);
      }
    } else {
      const occ = occupiedByFloor[fl.floor] || new Set();
      for (let i = 0; i < fl.slots; i += 1) {
        if (occ.has(i)) continue;
        const sxSlot = slotLeftX(i);
        const canBuild = Boolean(fl.hasStairs);
        put(layerL2L3, `slot:${fl.floor}:${i}:${canBuild ? 1 : 0}`, fy, (layer) => drawUnbuiltRoomSlot(layer, sxSlot, fy, DIM.slotW, DIM.floorH, canBuild));

        const isSpot = tutorialTarget === `slot_${fl.floor}_${i}`;
        const hit = el('g', {
          class: isSpot ? 'svg-hit svg-tutorial-target' : 'svg-hit',
          'data-act': canBuild ? 'openBuildRoom' : 'openBuildStairs',
          'data-floor': fl.floor,
          'data-slot': i,
          style: 'cursor:pointer',
        });
        hit.appendChild(el('rect', {
          x: sxSlot + 1,
          y: fy + 2,
          width: DIM.slotW - 2,
          height: cavityH - 2,
          fill: 'transparent',
        }));
        if (isSpot) {
          hit.appendChild(createSvgSpotlightRect(sxSlot + 1, fy + 3, DIM.slotW - 2, DIM.floorH - 12, 6));
        }
        layerHits.appendChild(hit);
      }
    }
  }

  // Build Rooms (Lv.1-3)
  for (const roomObj of Object.values(state.rooms || {})) {
    const ry = floorTopY(state, roomObj.floor);
    const rx = slotLeftX(roomObj.slot);
    const rw = roomObj.width * DIM.slotW;
    const rh = DIM.floorH - 8;
    const hh = roomObj.householdId ? state.households[roomObj.householdId] : null;
    const isOccupied = Boolean(hh && hh.memberIds.length > 0);

    const roomKey = `${roomObj.floor}:${roomObj.slot}:${roomObj.width}:${roomObj.level}`;
    if (isOccupied) {
      const lookKey = `${roomKey}:${roomObj.id}:${JSON.stringify(roomObj.furniture || {})}:${JSON.stringify(roomObj.upgrades || {})}`;
      put(layerL2L3, `room:${lookKey}`, ry, (layer) => drawOccupiedRoomScene(layer, roomObj, rx, ry, rw, rh));
      put(layerL5, `roomfront:${lookKey}:${hh.memberIds.length}`, ry, (layer) => drawOccupiedRoomOverlayL5(layer, roomObj, rx, ry, rw, rh, hh.memberIds.length));
    } else {
      put(layerL2L3, `vacant:${roomKey}`, ry, (layer) => drawVacantRoomScene(layer, rx, ry, rw, rh));
      put(layerL5, `vacantfront:${roomKey}`, ry, (layer) => drawVacantRoomOverlayL5(layer, rx, ry, rw, roomObj.level));
    }

    const isSpot = tutorialTarget === `room_${roomObj.id}`;
    const roomHit = el('g', {
      class: isSpot ? 'svg-hit svg-tutorial-target' : 'svg-hit',
      'data-act': 'openRoom',
      'data-room-id': roomObj.id,
      style: 'cursor:pointer',
    });
    roomHit.appendChild(el('rect', {
      x: rx + 1,
      y: ry + 1,
      width: rw - 2,
      height: rh - 2,
      fill: 'transparent',
    }));

    if (hh && roomObj.lastClueWeek > 0) {
      const members = hh.memberIds.map((id) => state.persons[id]).filter(Boolean);
      const shadyP = members.find((p) => hasActiveSecretTrait(p) && !(p.secretTrait === 'secret_pet' && state.dormRules?.allowPets));
      if (shadyP) {
        const clueMap = {
          powder_dealer: 'สายขายแป้ง!',
          secret_gamble: 'โต๊ะบอลดึก!',
          mule_account: 'แก๊งบัญชีม้า!',
          secret_pet: 'แอบเลี้ยงสัตว์!',
          secret_roommate: 'แอบหารห้อง!',
          secret_hoarder: 'สต็อกของล้น!',
        };
        const clueText = shadyP.hiddenRevealed
          ? (clueMap[shadyP.secretTrait] || 'จับโป๊ะแล้ว!')
          : 'น่าสงสัยดึก!';
        roomHit.appendChild(createNightClueBadge(rx, ry, rw, clueText));
      }
    }

    if (isSpot) {
      roomHit.appendChild(createSvgSpotlightRect(rx, ry + 1, rw, rh - 1, 5));
    }
    layerHits.appendChild(roomHit);
  }

  put(layerL5, `roof:${frameKey}`, bTop, (layer) => layer.appendChild(buildRoofLayer(bX, bTop, bounds.buildingW, themeOpts)));
  put(layerL5, `edge:${frameKey}`, streetY, (layer) => layer.appendChild(buildOuterEdgeProps(bX, bX + bounds.buildingW, streetY, themeOpts)));

  // v0.2.7: Slot-based Communal Zones (B1 Underground & R Rooftop)
  // Their tap areas are drawn together with the art, so these are always drawn again
  const drawCommunal = (key, draw) => {
    if (!pieces) return draw(layerL2L3, layerL5);
    return pieces.drawn(layerL5, `${key}:front`, (front) => {
      pieces.drawn(layerL2L3, `${key}:back`, (back) => draw(back, front));
    });
  };
  if (bounds.hasB1) {
    for (let depth = 1; depth <= bounds.basementDepth; depth += 1) {
      const floorItems = (state.communal?.B1 || []).filter((it) => it && getBasementItemDepth(it) === depth);
      drawCommunal(`basement:${depth}:${bounds.buildingW}:${JSON.stringify(floorItems)}`, (back, front) => {
        drawCommunalBasementB1(back, front, layerHits, bX, streetY, bounds.buildingW, floorItems, slotLeftX, DIM, depth);
      });
    }
  }
  if (Array.isArray(state.communal?.R) && state.communal.R.length > 0) {
    drawCommunal(`rooftop:${bounds.floorsCount}:${bounds.buildingW}:${JSON.stringify(state.communal.R)}`, (back, front) => {
      drawCommunalRooftopR(front, layerHits, bX, bTop, state.communal.R, slotLeftX, DIM, bounds.buildingW);
    });
  }
  // v0.3.1: Elevated Rooftop Signboard & Equipped Title Plaque on top of layerL5 (never occluded by R communal props)
  put(layerL5, `sign:${frameKey}`, bTop, (layer) => layer.appendChild(buildRoofSignLayer(bX, bTop, bounds.buildingW, themeOpts)));

  // L4 Residents (3-Layer SVG: .paper-actor > .actor-flip > .who)
  const actorScale = 0.36;
  for (const roomObj of Object.values(state.rooms || {})) {
    if (!roomObj.householdId) continue;
    const hh = state.households[roomObj.householdId];
    if (!hh) continue;
    const memberCount = hh.memberIds.length;
    hh.memberIds.forEach((pid, idx) => {
      const p = state.persons[pid];
      if (!p || p.status !== 'active') return;
      const homePos = computeRoomStandingPosition(state, roomObj, idx, memberCount);
      put(actorsLayer, `actor:${p.id}:${JSON.stringify(p.look)}:${p.age < 15 ? 1 : 0}`, '', (layer) => {
        const { mood, motionCls } = getActorMoodClass(p, timeOfDay, false);
        const seed = fnv1a(p.id);
        const delay = (-0.2 - ((seed % 230) / 100)).toFixed(2);
        const vary = ((((seed >> 4) % 60) - 30) / 100).toFixed(2);
        const unitPx = (1.3 / actorScale).toFixed(2);

        const actorG = el('g', {
          class: 'paper-actor',
          'data-person-id': p.id,
          'data-working': '0',
          transform: `translate(${homePos.x.toFixed(1)} ${homePos.y.toFixed(1)}) scale(${actorScale})`,
        });
        const flipG = el('g', {
          class: 'actor-flip',
          transform: 'translate(0 0) scale(1 1)',
        });
        const whoG = el('g', {
          class: `who ${motionCls}`,
          style: `--delay:${delay}s;--vary:${vary}s;--u:${unitPx}px`,
        });
        whoG.appendChild(createPersonGroup(p.look, mood, p.age < 15));

        flipG.appendChild(whoG);
        actorG.appendChild(flipG);
        layer.appendChild(actorG);
      });
    });
  }

  // Live FX Layer (#layer-live-fx)
  const layerLiveFx = buildLiveFxLayer(bounds, streetY, bX, state, slotLeftX, floorTopY);
  // v0.3.16: Soi 9 Alley Mascots on sidewalk (zero rebake, >= 44x44px hitboxes in #layer-hits)
  renderAlleyMascots(layerLiveFx, layerHits, bounds, streetY, bX);

  // Append in exact 5-Layer Sandwich order!
  if (pieces) {
    const [backPlate = null, frontPlate = null] = keepPlates || [];
    worldEl.insertBefore(layerL1Sky, backPlate);
    worldEl.insertBefore(actorsLayer, frontPlate);
    worldEl.appendChild(layerLiveFx);
    worldEl.appendChild(layerHits);
    applyWorldTimeOfDay(worldEl, timeOfDay);
    return {
      streetY,
      keys: pieces.end(),
      layers: [layerL2L3, layerL5],
      attachVectors() {
        worldEl.insertBefore(layerL2L3, actorsLayer);
        worldEl.insertBefore(layerL5, layerLiveFx);
        applyShadowboxTod(layerL2L3, timeOfDay);
        applyShadowboxTod(layerL5, timeOfDay);
      },
    };
  }
  worldEl.appendChild(layerL1Sky);
  worldEl.appendChild(layerL2L3);
  worldEl.appendChild(actorsLayer);
  worldEl.appendChild(layerL5);
  worldEl.appendChild(layerLiveFx);
  worldEl.appendChild(layerHits);

  // v0.3.16: Room Pets inside #actors-layer (#room-pets-layer, zero rebake, zero RNG drift)
  syncRoomPetsLayer(worldEl, state, { timeOfDay, slotLeftX, floorBaseY, DIM });

  // Privacy / Lights-off overlay inside #actors-layer (#room-privacy-layer, zero rebake, zero <filter>)
  syncRoomPrivacyLayer(worldEl, state, timeOfDay);

  // Phase 3: Live SVG Vehicles (B1 parked behind actors, B1 ramp tunnel, curb overflow + hitboxes, zero rebake)
  syncVehiclesLayer(worldEl, state, { DIM, slotLeftX, floorTopY, bounds }, { timeOfDay });

  // Apply initial timeOfDay attributes onto worldEl and all [data-sb-tod] elements
  applyWorldTimeOfDay(worldEl, timeOfDay);
  return null;
}

/**
 * Synchronizes #room-privacy-layer inside #actors-layer (above actors/pets, below L5 facade).
 * Preserves existing room veil nodes across redraws so CSS curtain-draw / lights-off
 * animations trigger ONLY when a room actually changes privacy mode (never on save load).
 * Zero Baked Canvas rebake, zero <filter>, zero innerHTML.
 */
export function syncRoomPrivacyLayer(worldEl, state, timeOfDay = 'morning') {
  if (!worldEl || !state || typeof worldEl.querySelector !== 'function') return;
  const actorsLayer = worldEl.querySelector('#actors-layer');
  if (!actorsLayer) return;

  let privLayer = actorsLayer.querySelector('#room-privacy-layer');
  if (!privLayer) {
    privLayer = el('g', { id: 'room-privacy-layer', 'pointer-events': 'none' });
    actorsLayer.appendChild(privLayer);
  }

  const isInitialized = typeof privLayer.getAttribute === 'function'
    && privLayer.getAttribute('data-priv-ready') === '1';

  // Index existing veil nodes by room id
  const existingByRoom = new Map();
  const children = Array.from(privLayer.children || privLayer.childNodes || []);
  for (const child of children) {
    const rid = typeof child.getAttribute === 'function' ? child.getAttribute('data-room-privacy') : null;
    if (rid) existingByRoom.set(rid, child);
  }

  const cavityH = DIM.floor - 10;
  const activeRoomIds = new Set();

  for (const roomObj of Object.values(state.rooms || {})) {
    const mode = getRoomCurtainState(state, roomObj, timeOfDay);
    if (mode === 'open') continue;
    activeRoomIds.add(roomObj.id);

    const rx = slotLeftX(roomObj.slot) + 2;
    const ry = floorTopY(state, roomObj.floor) + 2;
    const rw = (roomObj.width || 1) * DIM.slotW - 4;
    const rh = cavityH - 2;
    const geomKey = `${rx},${ry},${rw},${rh}`;

    const prevNode = existingByRoom.get(roomObj.id);
    if (
      prevNode
      && typeof prevNode.getAttribute === 'function'
      && prevNode.getAttribute('data-privacy-mode') === mode
      && prevNode.getAttribute('data-priv-geom') === geomKey
    ) {
      continue; // Unchanged: keep DOM node intact so CSS animation does not replay
    }

    if (prevNode && prevNode.parentNode === privLayer) {
      privLayer.removeChild(prevNode);
    }

    const enterCls = isInitialized ? ' is-entering' : '';
    const g = el('g', {
      class: `room-privacy-veil is-${mode}${enterCls}`,
      'data-room-privacy': roomObj.id,
      'data-privacy-mode': mode,
      'data-priv-geom': geomKey,
      'pointer-events': 'none',
    });

    if (mode === 'lights_off') {
      // Deep twilight indigo cardstock + stepped inner shadow-box lip + warm door-slit
      g.appendChild(rect(rx, ry, rw, rh, { fill: '#16253E', opacity: '0.88', rx: 2 }));
      g.appendChild(rect(rx, ry, rw, 5, { fill: '#0E1A2E', opacity: '0.55' }));
      g.appendChild(rect(rx, ry + 5, 4, rh - 5, { fill: '#0E1A2E', opacity: '0.4' }));
      g.appendChild(rect(rx + rw - 24, ry + rh - 5, 16, 3, { fill: '#F2C14E', opacity: '0.62', rx: 1.5 }));
      if (rw >= 64) {
        g.appendChild(thaiLabel(rx + rw / 2, ry + Math.round(rh * 0.52), 'Zzz', {
          size: 12,
          fill: '#8BA8C4',
          weight: '800',
        }));
      }
    } else {
      // 'curtain_shady': Split 2-panel pleated paper-cut curtain (animates left & right inward)
      const halfW = rw / 2;
      const leftPanel = el('g', { class: 'curtain-panel curtain-panel-left' });
      const rightPanel = el('g', { class: 'curtain-panel curtain-panel-right' });

      leftPanel.appendChild(rect(rx, ry + 5, halfW + 0.6, rh - 5, { fill: '#1D304D', opacity: '0.95' }));
      rightPanel.appendChild(rect(rx + halfW - 0.6, ry + 5, halfW + 0.6, rh - 5, { fill: '#1D304D', opacity: '0.95' }));

      const halfFolds = Math.max(2, Math.floor(halfW / 20));
      const foldW = halfW / halfFolds;
      for (let i = 0; i < halfFolds; i += 1) {
        if (i % 2 === 0) {
          const lfx = rx + i * foldW;
          leftPanel.appendChild(rect(lfx, ry + 6, foldW * 0.58, rh - 6, { fill: '#2B466D', opacity: '0.8' }));
          leftPanel.appendChild(rect(lfx + foldW * 0.58, ry + 6, 2.2, rh - 6, { fill: '#122036', opacity: '0.55' }));
          const rfx = rx + halfW + i * foldW;
          rightPanel.appendChild(rect(rfx, ry + 6, foldW * 0.58, rh - 6, { fill: '#2B466D', opacity: '0.8' }));
          rightPanel.appendChild(rect(rfx + foldW * 0.58, ry + 6, 2.2, rh - 6, { fill: '#122036', opacity: '0.55' }));
        }
      }
      // Subtle mystery silhouette behind the left curtain panel
      const silX = rx + Math.round(halfW * 0.68);
      leftPanel.appendChild(el('circle', { cx: silX, cy: ry + Math.round(rh * 0.42), r: 9.5, fill: '#101B2E', opacity: '0.46' }));
      leftPanel.appendChild(el('ellipse', { cx: silX, cy: ry + Math.round(rh * 0.72), rx: 15, ry: 17, fill: '#101B2E', opacity: '0.46' }));
      // Crisp center seam highlight where the two paper curtains meet
      leftPanel.appendChild(rect(rx + halfW - 1.5, ry + 6, 1.5, rh - 6, { fill: '#0E1A2E', opacity: '0.55' }));
      rightPanel.appendChild(rect(rx + halfW, ry + 6, 1.2, rh - 6, { fill: '#4E729E', opacity: '0.45' }));

      g.appendChild(leftPanel);
      g.appendChild(rightPanel);

      // Wooden curtain rod + offset cast shadow (stays anchored across the top)
      g.appendChild(rect(rx, ry + 5, rw, 3, { fill: '#0E1A2E', opacity: '0.45' }));
      g.appendChild(rect(rx, ry, rw, 5.5, { fill: '#8B5A2B', rx: 1.5 }));

      // Hanging coral die-cut paper tag ("งดรบกวน", 12px SVG minimum) with gentle swing on close
      const tagW = Math.min(rw - 12, 72);
      const tagH = 22;
      const tagX = rx + Math.max(6, rw - tagW - 10);
      const tagY = ry + Math.round(rh * 0.34);
      const tagG = el('g', { class: 'curtain-tag' });
      tagG.appendChild(el('line', {
        x1: tagX + tagW / 2,
        y1: ry + 5.5,
        x2: tagX + tagW / 2,
        y2: tagY,
        stroke: '#F2C14E',
        'stroke-width': 1.6,
      }));
      tagG.appendChild(rect(tagX + 2, tagY + 2.5, tagW, tagH, { fill: '#0E1A2E', opacity: '0.42', rx: 5 }));
      tagG.appendChild(rect(tagX, tagY, tagW, tagH, {
        fill: '#D95C66',
        stroke: '#FFFDF8',
        'stroke-width': 1.6,
        rx: 5,
      }));
      tagG.appendChild(thaiLabel(tagX + tagW / 2, tagY + 15, 'งดรบกวน', {
        size: 12,
        fill: '#FFFDF8',
        weight: '800',
      }));
      g.appendChild(tagG);
    }
    privLayer.appendChild(g);
  }

  // Remove veils for rooms that are now open or demolished
  for (const [rid, node] of existingByRoom.entries()) {
    if (!activeRoomIds.has(rid) && node.parentNode === privLayer) {
      privLayer.removeChild(node);
    }
  }

  if (typeof privLayer.setAttribute === 'function') {
    privLayer.setAttribute('data-priv-ready', '1');
  }
}
