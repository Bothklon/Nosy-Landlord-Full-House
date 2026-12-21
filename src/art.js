/**
 * Building Diorama SVG+ Renderer (Papercut Thai Shophouse Apartment)
 * - Zero <filter> / blur / .innerHTML
 * - Renders .far skyline, full-bleed street, rooftop props, 8-step stairwell + F1 entrance,
 *   F1 Social Hub scenes (all slots 0..f.slots-1), Rooms Lv.1-3 with non-overlapping furniture,
 *   V4 9-layer residents wrapped in .who mood motion (compatible with Phase C .paper-actor),
 *   and Night Clues toggled cleanly via data-tod CSS.
 */

import { el, rect, hardShadow, thaiLabel, INK } from './scene-kit.js';
import { createPersonGroup } from './avatar.js';
import { createVisualRng, fnv1a } from './rng.js';
import {
  buildBackdropLayer,
  buildStreetLayer,
  buildRoofLayer,
  buildStairwell,
  drawUnbuiltRoomSlot,
  drawVacantRoomScene,
  drawOccupiedRoomScene,
  drawF1AmenityScene,
} from './theme/dorm-scenes.js';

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

export function getWorldBounds(state) {
  const floorsCount = Math.max(2, state?.floors?.length || 2);
  const floorSlotsMax = Array.isArray(state?.floors)
    ? state.floors.reduce((m, f) => Math.max(m, f?.slots || 0), 0)
    : 0;
  const maxSlots = Math.max(5, state?.buildingWidth || 0, floorSlotsMax);
  const buildingW = DIM.core + maxSlots * DIM.slot;
  const width = buildingW + DIM.padX * 2;
  const height = DIM.roof + floorsCount * DIM.floor + DIM.street + 24;
  return { width, height, buildingW, floorsCount, maxSlots };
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
  worldEl.setAttribute('data-tod', timeOfDay || 'morning');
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

  const minX = sw <= viewportW ? 0 : viewportW - sw - overscroll;
  const maxX = sw <= viewportW ? viewportW - sw : overscroll;
  const minY = sh <= viewportH ? 0 : viewportH - sh - overscroll;
  const maxY = sh <= viewportH ? viewportH - sh : overscroll;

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
  // Stand in the center of the sidewalk (0..40 of street band), >= 10px above asphalt road (40..92)
  const streetBaseY = floorTopY(state, 1) + DIM.floor + 26;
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

/**
 * Computes Paper Glide target (x, y) for each active resident based on shift & timeOfDay.
 */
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

/**
 * Computes axis-aligned Paper Glide waypoints between a resident's room and the street:
 * Room -> Floor Hallway -> Stairwell (DIM.stairW) -> F1 -> Front Door -> Street (and reverse).
 */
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

/**
 * Diagonal 8-step Stair Glide route for Phase C actor-motion.js:
 * Room -> Hallway -> Floor Landing -> Diagonal along 8 real stairs inside DIM.core (64px)
 * -> F1 Entrance Door (99/1) -> Sidewalk (streetY + 34), or to/from F1 amenities.
 * Never clips diagonally through room walls or floor slabs.
 */
export function computeStairGlideRoute(state, from, to) {
  const fromFloor = Number.isFinite(from.floor) ? from.floor : 1;
  const toFloor = Number.isFinite(to.floor) ? to.floor : 1;
  const fromZone = from.zone || (fromFloor === 0 ? 'street' : 'room');
  const toZone = to.zone || (toFloor === 0 ? 'street' : 'room');

  // Same floor & same zone (e.g. room stroll or sidewalk patrol) -> pure horizontal glide
  if (fromFloor === toFloor && fromZone === toZone) {
    return [
      { x: from.x, y: from.y, kind: fromZone, floor: fromFloor, zone: fromZone },
      { x: to.x, y: to.y, kind: toZone, floor: toFloor, zone: toZone },
    ];
  }

  const stairLeftX = DIM.padX + 12;          // bottom-left of 8-step stair run
  const stairRightX = DIM.padX + 52;         // top-right landing of 8-step stair run
  const doorX = DIM.padX + DIM.core / 2;     // F1 double-glass entrance (99/1)
  const hallX = DIM.padX + DIM.core + 8;     // hallway just outside stairwell
  const f1BaseY = floorBaseY(state, 1);
  const streetBaseY = floorTopY(state, 1) + DIM.floor + 26;

  const pts = [{ x: from.x, y: from.y, kind: fromZone, floor: fromFloor, zone: fromZone }];
  const push = (x, y, kind, floor, zone) => {
    const prev = pts[pts.length - 1];
    if (prev && Math.abs(prev.x - x) < 0.2 && Math.abs(prev.y - y) < 0.2) return;
    pts.push({ x, y, kind, floor, zone });
  };

  let curFloor = fromFloor;

  // Step 1: Enter stairwell from starting zone
  if (fromZone === 'street' || curFloor === 0) {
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
  } else {
    const fy = floorBaseY(state, curFloor);
    push(hallX, fy, 'hallway', curFloor, 'room');
    push(stairRightX, fy, 'landing', curFloor, 'stairwell');
  }

  // Step 2: Traverse floors diagonally along the 8-step staircase inside DIM.core
  const targetBuildingFloor = toFloor === 0 ? 1 : toFloor;
  if (curFloor > targetBuildingFloor) {
    // Going DOWN: right landing -> diagonal down to left landing of floor below
    while (curFloor > targetBuildingFloor) {
      push(stairRightX, floorBaseY(state, curFloor), 'landing', curFloor, 'stairwell');
      const nextFloor = curFloor - 1;
      push(stairLeftX, floorBaseY(state, nextFloor), 'stair_diag', nextFloor, 'stairwell');
      curFloor = nextFloor;
    }
  } else if (curFloor < targetBuildingFloor) {
    // Going UP: left landing -> diagonal up to right landing of floor above
    while (curFloor < targetBuildingFloor) {
      push(stairLeftX, floorBaseY(state, curFloor), 'landing', curFloor, 'stairwell');
      const nextFloor = curFloor + 1;
      push(stairRightX, floorBaseY(state, nextFloor), 'stair_diag', nextFloor, 'stairwell');
      curFloor = nextFloor;
    }
  }

  // Step 3: Exit stairwell to destination zone
  if (toZone === 'street' || toFloor === 0) {
    push(doorX, f1BaseY, 'front_door', 1, 'f1');
    push(doorX, streetBaseY, 'street_entry', 0, 'street');
    push(to.x, to.y, 'street', 0, 'street');
  } else if (toZone === 'f1') {
    push(hallX, f1BaseY, 'hallway', 1, 'f1');
    push(to.x, to.y, 'f1', 1, 'f1');
  } else {
    const destY = floorBaseY(state, targetBuildingFloor);
    push(hallX, destY, 'hallway', targetBuildingFloor, 'room');
    push(to.x, to.y, 'room', targetBuildingFloor, 'room');
  }

  return pts;
}

/**
 * Theme adapter connecting Dorm state & geometry to generic src/core/actor-motion.js.
 */
export function createDormMotionAdapter() {
  return {
    listActors(state, timeOfDay) {
      const bounds = getWorldBounds(state);
      const workingRoster = getWorkingRoster(state, timeOfDay);
      const workerCount = Math.max(1, workingRoster.length);
      const streetBaseY = floorTopY(state, 1) + DIM.floor + 26;
      const sidewalkBounds = {
        minX: DIM.padX + 22,
        maxX: bounds.width - DIM.padX - 22,
        y: streetBaseY,
      };

      // Installed F1 amenities as ambient visit targets
      const f1Floor = (state.floors || []).find((f) => f.floor === 1);
      const f1Y = floorBaseY(state, 1);
      const ambientTargets = [];
      if (f1Floor && Array.isArray(f1Floor.amenities)) {
        f1Floor.amenities.forEach((aId, slotIdx) => {
          if (!aId) return;
          ambientTargets.push({
            id: `F1_${slotIdx}`,
            x: slotLeftX(slotIdx) + DIM.slotW / 2,
            y: f1Y,
            floor: 1,
          });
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
        // Keep room stroll clear of left bed (8..56) and right door (rw-24..rw)
        const hasBed = Boolean(roomObj.furniture?.bed);
        const minRoomX = rx + (hasBed && roomObj.width === 1 ? 58 : 24);
        const maxRoomX = rx + rw - 28;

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
          list.push({
            id: p.id,
            homePos,
            workPos,
            isWorking: isPersonWorkingAt(p, timeOfDay),
            floor: roomObj.floor,
            roomBounds: {
              minX: Math.min(minRoomX, maxRoomX - 4),
              maxX: maxRoomX,
              y: roomY,
            },
            ambientTargets,
            sidewalkBounds,
          });
        });
      }
      return list;
    },
    buildRoute(state, from, to) {
      return computeStairGlideRoute(state, from, to);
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
  const pillW = Math.min(rw - 76, 72);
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

export function renderBuildingWorld(worldEl, state, { timeOfDay = 'morning', tutorialTarget = null } = {}) {
  while (worldEl.firstChild) worldEl.removeChild(worldEl.firstChild);
  applyWorldTimeOfDay(worldEl, timeOfDay);

  const bounds = getWorldBounds(state);
  const visRng = createVisualRng(state.seed || 777);
  const streetY = floorTopY(state, 1) + DIM.floor;

  // 1. Background skyline (.far) + drifting clouds + night moon & stars
  worldEl.appendChild(buildBackdropLayer(bounds, streetY, visRng));

  // 2. Full-bleed street & ground layer (width="6000", behind building foreground shadow)
  worldEl.appendChild(buildStreetLayer(bounds, streetY, DIM.street));

  // 3. Building main cardstock shell + hard offset shadow
  const bX = DIM.padX;
  const bTop = DIM.roofH + 10;
  const bH = bounds.floorsCount * DIM.floorH;
  worldEl.appendChild(hardShadow(bX + 8, bTop + 8, bounds.buildingW, bH, 0.22, 4));
  worldEl.appendChild(rect(bX, bTop, bounds.buildingW, bH, '#f5ead6', INK, 2.6, 3));

  // 4. Roof, signboard & rooftop props (water tank, clothesline, satellite dish)
  worldEl.appendChild(buildRoofLayer(bX, bTop, bounds.buildingW));

  // 5. Floors (F1..Fn)
  const floorsLayer = el('g', { class: 'layer-floors' });
  const occupiedByFloor = {};
  for (const roomObj of Object.values(state.rooms || {})) {
    if (!occupiedByFloor[roomObj.floor]) occupiedByFloor[roomObj.floor] = new Set();
    for (let i = 0; i < roomObj.width; i += 1) occupiedByFloor[roomObj.floor].add(roomObj.slot + i);
  }

  for (const f of state.floors || []) {
    const fy = floorTopY(state, f.floor);
    const fg = el('g', { class: 'floor-group', 'data-floor': f.floor });

    // Floor divider slab
    fg.appendChild(rect(bX, fy + DIM.floorH - 8, bounds.buildingW, 8, '#cbb796', INK, 1.8));

    // Stairwell shaft (8 steps + handrail + F1 entrance door)
    buildStairwell(
      fg,
      bX,
      fy,
      DIM.stairW,
      DIM.floorH,
      f.floor,
      Boolean(f.hasStairs),
      tutorialTarget === `stairs_${f.floor}`,
      createSvgSpotlightRect
    );

    if (f.kind === 'hub') {
      // F1 Social Hub (all slots 0..f.slots-1)
      const f1Slots = Math.max(f.slots || 0, f.amenities?.length || 0, bounds.maxSlots);
      for (let i = 0; i < f1Slots; i += 1) {
        const ax = slotLeftX(i);
        const aId = f.amenities?.[i] || null;
        const isSpot = tutorialTarget === `f1_${i}` || (tutorialTarget === 'f1_any' && !aId);
        const hit = el('g', {
          class: isSpot ? 'svg-hit svg-tutorial-target' : 'svg-hit',
          'data-act': 'openF1Slot',
          'data-slot': i,
          style: 'cursor:pointer',
        });
        if (aId) {
          drawF1AmenityScene(hit, aId, ax, fy, DIM.slotW, DIM.floorH);
        } else {
          const emptyBox = rect(ax + 3, fy + 4, DIM.slotW - 6, DIM.floorH - 14, '#efe7d6', '#2f6b57', 1.8, 4);
          emptyBox.setAttribute('stroke-dasharray', '6 4');
          hit.appendChild(emptyBox);
          hit.appendChild(thaiLabel(ax + DIM.slotW / 2, fy + 48, '+ ส่วนกลาง', { size: 13, fill: '#2f6b57', weight: 800 }));
          hit.appendChild(thaiLabel(ax + DIM.slotW / 2, fy + 66, `F1 ช่อง ${i + 1}`, { size: 12, fill: '#5c4a3d', weight: 600 }));
        }
        if (isSpot) {
          hit.appendChild(createSvgSpotlightRect(ax + 1, fy + 2, DIM.slotW - 2, DIM.floorH - 10, 5));
        }
        fg.appendChild(hit);
      }
    } else {
      // Residential floor unbuilt slots
      const occ = occupiedByFloor[f.floor] || new Set();
      for (let i = 0; i < f.slots; i += 1) {
        if (occ.has(i)) continue;
        const sxSlot = slotLeftX(i);
        const canBuild = Boolean(f.hasStairs);
        const isSpot = tutorialTarget === `slot_${f.floor}_${i}`;
        const hit = el('g', {
          class: isSpot ? 'svg-hit svg-tutorial-target' : 'svg-hit',
          'data-act': canBuild ? 'openBuildRoom' : 'openBuildStairs',
          'data-floor': f.floor,
          'data-slot': i,
          style: 'cursor:pointer',
        });
        drawUnbuiltRoomSlot(hit, sxSlot, fy, DIM.slotW, DIM.floorH, canBuild);
        if (isSpot) {
          hit.appendChild(createSvgSpotlightRect(sxSlot + 1, fy + 3, DIM.slotW - 2, DIM.floorH - 12, 6));
        }
        fg.appendChild(hit);
      }
    }

    floorsLayer.appendChild(fg);
  }
  worldEl.appendChild(floorsLayer);

  // 6. Built Rooms (Lv.1-3)
  const roomsLayer = el('g', { class: 'layer-rooms' });
  for (const roomObj of Object.values(state.rooms || {})) {
    const ry = floorTopY(state, roomObj.floor);
    const rx = slotLeftX(roomObj.slot);
    const rw = roomObj.width * DIM.slotW;
    const rh = DIM.floorH - 8;
    const hh = roomObj.householdId ? state.households[roomObj.householdId] : null;
    const isOccupied = Boolean(hh && hh.memberIds.length > 0);

    const isSpot = tutorialTarget === `room_${roomObj.id}`;
    const rg = el('g', {
      class: isSpot ? 'svg-hit svg-tutorial-target' : 'svg-hit',
      'data-act': 'openRoom',
      'data-room-id': roomObj.id,
      style: 'cursor:pointer',
    });

    if (isOccupied) {
      drawOccupiedRoomScene(rg, roomObj, rx, ry, rw, rh, hh.memberIds.length);
    } else {
      drawVacantRoomScene(rg, rx, ry, rw, rh, roomObj.level);
    }

    // Late-night clue badge placed inside top-right band (y: ry+2..ry+20, clear of F3 slab, header & cool_ac)
    if (hh && roomObj.lastClueWeek > 0) {
      const members = hh.memberIds.map((id) => state.persons[id]).filter(Boolean);
      const shadyP = members.find((p) => p.secretTrait);
      if (shadyP) {
        const clueText = shadyP.hiddenRevealed
          ? (shadyP.secretTrait === 'powder_dealer' ? 'สายขายแป้ง!' : 'โต๊ะบอลดึก!')
          : 'น่าสงสัยดึก!';
        rg.appendChild(createNightClueBadge(rx, ry, rw, clueText));
      }
    }

    if (isSpot) {
      rg.appendChild(createSvgSpotlightRect(rx, ry + 1, rw, rh - 1, 5));
    }

    roomsLayer.appendChild(rg);
  }
  worldEl.appendChild(roomsLayer);

  // 7. Residents Layer (3-Layer SVG: .paper-actor > .actor-flip > .who)
  // Initial DOM spawns every actor inside their home room so morning workers walk down stairs smoothly
  const actorsLayer = el('g', { id: 'actors-layer' });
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
      const { mood, motionCls } = getActorMoodClass(p, timeOfDay, false);
      const seed = fnv1a(p.id);
      const delay = (-0.2 - ((seed % 230) / 100)).toFixed(2);
      const vary = ((((seed >> 4) % 60) - 30) / 100).toFixed(2);
      const unitPx = (1.3 / actorScale).toFixed(2);

      // Layer 1: .paper-actor (x, y position & scale — owned by actor-motion.js)
      const actorG = el('g', {
        class: 'paper-actor',
        'data-person-id': p.id,
        'data-working': '0',
        transform: `translate(${homePos.x.toFixed(1)} ${homePos.y.toFixed(1)}) scale(${actorScale})`,
      });

      // Layer 2: .actor-flip (horizontal facing scaleX(±1) + gentle walk bob — owned by actor-motion.js)
      const flipG = el('g', {
        class: 'actor-flip',
        transform: 'translate(0 0) scale(1 1)',
      });

      // Layer 3: .who (CSS keyframe mood animation pivoted at feet 0,0 — owned by paper-base.css)
      const whoG = el('g', {
        class: `who ${motionCls}`,
        style: `--delay:${delay}s;--vary:${vary}s;--u:${unitPx}px`,
      });
      whoG.appendChild(createPersonGroup(p.look, mood, p.age < 15));

      flipG.appendChild(whoG);
      actorG.appendChild(flipG);
      actorsLayer.appendChild(actorG);
    });
  }
  worldEl.appendChild(actorsLayer);
}
