/**
 * Building Diorama SVG+ Renderer (Papercut Thai Shophouse Apartment)
 * - Zero <filter> / blur
 * - Renders F1 Social Hub, F2..Fn Residential floors, Stairwell, Rooms Lv.1-3, Furniture,
 *   Residents with Paper Glide shift positions, and Night Clues for secret shady traits.
 */

import { el, rect, path, hardShadow, thaiLabel, INK } from './scene-kit.js';
import { createPersonGroup } from './avatar.js';
import { createVisualRng, fnv1a } from './rng.js';
import { getGameData } from './engine.js';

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

function drawFurnitureProps(g, room, x, y, w, h) {
  const furn = room.furniture || {};
  if (furn.bed) {
    const isBunk = furn.bed === 'bed_bunk';
    g.appendChild(rect(x + 10, y + h - 26, 44, 18, '#c77a58', INK, 1.6, 2));
    g.appendChild(rect(x + 12, y + h - 30, 14, 7, '#fffdf7', INK, 1.4, 2));
    if (isBunk) {
      g.appendChild(rect(x + 10, y + h - 50, 44, 12, '#a35b3a', INK, 1.5, 2));
    }
  }
  if (furn.cooling) {
    if (furn.cooling === 'cool_ac') {
      g.appendChild(rect(x + w - 42, y + 16, 32, 12, '#fffdf7', INK, 1.5, 2));
      g.appendChild(el('line', { x1: x + w - 38, y1: y + 24, x2: x + w - 14, y2: y + 24, stroke: '#2f6b57', 'stroke-width': 2 }));
    } else {
      g.appendChild(el('circle', { cx: x + w - 22, cy: y + h - 28, r: 9, fill: '#dce8e6', stroke: INK, 'stroke-width': 1.5 }));
      g.appendChild(el('line', { x1: x + w - 22, y1: y + h - 19, x2: x + w - 22, y2: y + h - 8, stroke: INK, 'stroke-width': 2 }));
    }
  }
  if (furn.decor) {
    if (furn.decor === 'decor_amulet') {
      g.appendChild(rect(x + w / 2 - 7, y + 14, 14, 18, '#e6a930', INK, 1.4, 1));
    } else {
      g.appendChild(rect(x + w - 26, y + h - 18, 12, 10, '#b84a39', INK, 1.4, 1));
      g.appendChild(el('circle', { cx: x + w - 20, cy: y + h - 24, r: 7, fill: '#2f6b57', stroke: INK, 'stroke-width': 1.4 }));
    }
  }
  if (furn.security) {
    g.appendChild(rect(x + 8, y + 14, 10, 10, '#384659', INK, 1.4, 2));
    g.appendChild(el('circle', { cx: x + 13, cy: y + 19, r: 2.2, fill: '#e6a930' }));
  }
}

function drawF1AmenityProp(g, amenityId, x, y, w, h) {
  if (amenityId === 'coin_laundry') {
    g.appendChild(rect(x + 18, y + h - 46, 36, 38, '#fffdf7', INK, 1.8, 3));
    g.appendChild(el('circle', { cx: x + 36, cy: y + h - 25, r: 11, fill: '#9bc4c9', stroke: INK, 'stroke-width': 1.8 }));
    g.appendChild(rect(x + 60, y + h - 46, 36, 38, '#fffdf7', INK, 1.8, 3));
    g.appendChild(el('circle', { cx: x + 78, cy: y + h - 25, r: 11, fill: '#9bc4c9', stroke: INK, 'stroke-width': 1.8 }));
  } else if (amenityId === 'vending_noodle') {
    g.appendChild(rect(x + 28, y + h - 58, 56, 50, '#b84a39', INK, 1.8, 3));
    g.appendChild(rect(x + 34, y + h - 52, 34, 28, '#fffdf7', INK, 1.5, 2));
    g.appendChild(rect(x + 72, y + h - 44, 7, 14, '#e6a930', INK, 1.4, 1));
  } else if (amenityId === 'parcel_desk') {
    g.appendChild(rect(x + 18, y + h - 32, 80, 24, '#c78c56', INK, 1.8, 2));
    g.appendChild(rect(x + 26, y + h - 46, 20, 14, '#e6c590', INK, 1.5, 1));
    g.appendChild(rect(x + 52, y + h - 44, 18, 12, '#d9b27c', INK, 1.5, 1));
  }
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
  // Fit Lv.1 (3), Lv.2 (4), Lv.3 (5) cleanly inside room bounds without overlap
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
  // Stand on the sidewalk (0..40 of street band), above the asphalt road (40..92)
  const streetBaseY = floorTopY(state, 1) + DIM.floor + 34;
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
  const laneOffset = idx % 2 === 0 ? -3 : 2;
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
 * Zero diagonal wall/floor clipping.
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

export function renderBuildingWorld(worldEl, state, { timeOfDay = 'morning', tutorialTarget = null } = {}) {
  while (worldEl.firstChild) worldEl.removeChild(worldEl.firstChild);
  applyWorldTimeOfDay(worldEl, timeOfDay);

  const bounds = getWorldBounds(state);
  const visRng = createVisualRng(state.seed || 777);
  const data = getGameData();

  // 1. Background sky clouds & stars (both kept in DOM; visibility toggled via CSS data-tod, zero filter)
  const bg = el('g', { class: 'layer-bg' });
  const daySky = el('g', { class: 'sky-day' });
  for (let i = 0; i < 3; i += 1) {
    const cx = 40 + i * 155;
    const cy = 24 + (i % 2) * 18;
    daySky.appendChild(path(
      `M${cx},${cy} C${cx + 8},${cy - 14} ${cx + 34},${cy - 14} ${cx + 42},${cy} C${cx + 54},${cy} ${cx + 56},${cy + 12} ${cx + 44},${cy + 12} L${cx},${cy + 12} C${cx - 10},${cy + 12} ${cx - 8},${cy} ${cx},${cy} Z`,
      '#fffdf7',
      '#d7ccb8',
      1.4
    ));
  }
  const nightSky = el('g', { class: 'sky-night' });
  for (let i = 0; i < 12; i += 1) {
    nightSky.appendChild(el('circle', {
      cx: visRng.int(16, bounds.width - 16),
      cy: visRng.int(12, 120),
      r: visRng.chance(0.5) ? 2 : 1.3,
      fill: '#fff7d6',
      opacity: 0.85,
    }));
  }
  bg.appendChild(daySky);
  bg.appendChild(nightSky);
  worldEl.appendChild(bg);

  // 2. Building main cardstock shell + hard offset shadow
  const bX = DIM.padX;
  const bTop = DIM.roofH + 10;
  const bH = bounds.floorsCount * DIM.floorH;
  worldEl.appendChild(hardShadow(bX + 8, bTop + 8, bounds.buildingW, bH, 0.2, 4));
  worldEl.appendChild(rect(bX, bTop, bounds.buildingW, bH, '#f5ead6', INK, 2.6, 3));

  // 3. Roof & Shophouse Signboard
  const roof = el('g', { class: 'layer-roof' });
  roof.appendChild(rect(bX - 6, bTop - 16, bounds.buildingW + 12, 16, '#b84a39', INK, 2.2, 2));
  const signW = 214;
  const signX = bX + (bounds.buildingW - signW) / 2;
  roof.appendChild(hardShadow(signX + 4, bTop - 52, signW, 32, 0.2, 4));
  roof.appendChild(rect(signX, bTop - 56, signW, 32, '#fffdf7', INK, 2.2, 4));
  roof.appendChild(rect(signX + 4, bTop - 52, signW - 8, 24, '#fbf5e6', '#b84a39', 1.4, 2));
  roof.appendChild(thaiLabel(signX + signW / 2, bTop - 35, 'หอนี้มีเรื่อง · FULL HOUSE', { size: 13, fill: '#843023', weight: 800 }));
  worldEl.appendChild(roof);

  // 4. Floors (F1..Fn)
  const floorsLayer = el('g', { class: 'layer-floors' });
  const occupiedByFloor = {};
  for (const room of Object.values(state.rooms || {})) {
    if (!occupiedByFloor[room.floor]) occupiedByFloor[room.floor] = new Set();
    for (let i = 0; i < room.width; i += 1) occupiedByFloor[room.floor].add(room.slot + i);
  }

  for (const f of state.floors || []) {
    const fy = floorTopY(state, f.floor);
    const fg = el('g', { class: 'floor-group', 'data-floor': f.floor });

    // Floor divider slab
    fg.appendChild(rect(bX, fy + DIM.floorH - 8, bounds.buildingW, 8, '#cbb796', INK, 1.8));

    // Stairwell column (left side)
    const sx = bX;
    fg.appendChild(rect(sx, fy, DIM.stairW, DIM.floorH - 8, f.hasStairs ? '#e8dbc4' : '#ded6c8', INK, 1.8));
    if (f.hasStairs) {
      // Draw cut-paper zigzag staircase
      fg.appendChild(path(
        `M${sx + 10},${fy + DIM.floorH - 12} L${sx + 24},${fy + DIM.floorH - 28} L${sx + 24},${fy + DIM.floorH - 36} L${sx + 40},${fy + DIM.floorH - 52} L${sx + 40},${fy + DIM.floorH - 60} L${sx + 56},${fy + 16}`,
        'none',
        '#7d5c3f',
        4
      ));
      fg.appendChild(thaiLabel(sx + DIM.stairW / 2, fy + 18, `F${f.floor}`, { size: 13, fill: '#5c4a3d', weight: 800 }));
      if (f.floor === 1) {
        // Front doorway at bottom of F1 stairwell
        fg.appendChild(rect(sx + 16, fy + DIM.floorH - 46, DIM.stairW - 32, 38, '#7d5c3f', INK, 1.8, 3));
        fg.appendChild(rect(sx + 21, fy + DIM.floorH - 40, DIM.stairW - 42, 14, '#e7eef0', INK, 1.2, 1));
        fg.appendChild(el('circle', { cx: sx + DIM.stairW - 22, cy: fy + DIM.floorH - 22, r: 2, fill: '#e6a930' }));
      }
    } else {
      const isSpot = tutorialTarget === `stairs_${f.floor}`;
      const stairBtn = el('g', {
        class: isSpot ? 'svg-hit svg-tutorial-target' : 'svg-hit',
        'data-act': 'openBuildStairs',
        'data-floor': f.floor,
        style: 'cursor:pointer',
      });
      stairBtn.appendChild(rect(sx + 6, fy + 24, DIM.stairW - 12, 48, '#fbf5e6', '#b84a39', 2, 5));
      stairBtn.appendChild(thaiLabel(sx + DIM.stairW / 2, fy + 45, '+ บันได', { size: 12, fill: '#843023', weight: 800 }));
      stairBtn.appendChild(thaiLabel(sx + DIM.stairW / 2, fy + 62, `ชั้น ${f.floor}`, { size: 12, fill: '#5c4a3d', weight: 700 }));
      if (isSpot) {
        stairBtn.appendChild(createSvgSpotlightRect(sx + 3, fy + 21, DIM.stairW - 6, 54, 7));
      }
      fg.appendChild(stairBtn);
    }

    if (f.kind === 'hub') {
      // F1 Social Hub (dynamic width matching state.buildingWidth / f.slots)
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
        hit.appendChild(rect(ax + 3, fy + 4, DIM.slotW - 6, DIM.floorH - 14, aId ? '#f2ead8' : '#efe7d6', INK, 1.8, 3));
        if (aId) {
          const item = (data.catalog.F1_AMENITIES || []).find((a) => a.id === aId);
          drawF1AmenityProp(hit, aId, ax + 3, fy + 4, DIM.slotW - 6, DIM.floorH - 14);
          hit.appendChild(thaiLabel(ax + DIM.slotW / 2, fy + 20, item?.name?.slice(0, 14) || aId, { size: 12, fill: '#1f4b3c', weight: 800, stroke: '#fffdf7' }));
        } else {
          hit.appendChild(thaiLabel(ax + DIM.slotW / 2, fy + 48, '+ ส่วนกลาง', { size: 13, fill: '#2f6b57', weight: 800 }));
          hit.appendChild(thaiLabel(ax + DIM.slotW / 2, fy + 66, `F1 ช่อง ${i + 1}`, { size: 12, fill: '#5c4a3d', weight: 600 }));
        }
        if (isSpot) {
          hit.appendChild(createSvgSpotlightRect(ax + 1, fy + 2, DIM.slotW - 2, DIM.floorH - 10, 5));
        }
        fg.appendChild(hit);
      }
    } else {
      // Residential floor empty slots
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
        hit.appendChild(rect(sxSlot + 4, fy + 6, DIM.slotW - 8, DIM.floorH - 18, canBuild ? '#fbf5e6' : '#e6dfd1', canBuild ? '#2f6b57' : '#a89a84', 1.8, 4));
        hit.appendChild(thaiLabel(
          sxSlot + DIM.slotW / 2,
          fy + 50,
          canBuild ? '+ สร้างห้อง' : 'ต้องมีบันได',
          { size: 12, fill: canBuild ? '#1f4b3c' : '#7b6b59', weight: 800 }
        ));
        if (isSpot) {
          hit.appendChild(createSvgSpotlightRect(sxSlot + 1, fy + 3, DIM.slotW - 2, DIM.floorH - 12, 6));
        }
        fg.appendChild(hit);
      }
    }

    floorsLayer.appendChild(fg);
  }
  worldEl.appendChild(floorsLayer);

  // 5. Built Rooms (Lv.1-3)
  const roomsLayer = el('g', { class: 'layer-rooms' });
  for (const room of Object.values(state.rooms || {})) {
    const ry = floorTopY(state, room.floor);
    const rx = slotLeftX(room.slot);
    const rw = room.width * DIM.slotW;
    const rh = DIM.floorH - 8;
    const hh = room.householdId ? state.households[room.householdId] : null;
    const isOccupied = Boolean(hh && hh.memberIds.length > 0);

    const isSpot = tutorialTarget === `room_${room.id}`;
    const rg = el('g', {
      class: isSpot ? 'svg-hit svg-tutorial-target' : 'svg-hit',
      'data-act': 'openRoom',
      'data-room-id': room.id,
      style: 'cursor:pointer',
    });

    const wall = rect(rx + 2, ry + 3, rw - 4, rh - 5, isOccupied ? '#fffaf0' : '#ede4d3', INK, 2.2, 3);
    wall.setAttribute('class', 'room-wall');
    wall.setAttribute('data-occupied', isOccupied ? '1' : '0');
    rg.appendChild(wall);
    // Perspective baseboard strip
    rg.appendChild(rect(rx + 4, ry + rh - 12, rw - 8, 8, '#d9c5a0', 'none', 0));
    drawFurnitureProps(rg, room, rx + 2, ry + 3, rw - 4, rh - 5);

    // Room badge header
    const badgeText = isOccupied
      ? `Lv.${room.level} · ${hh.memberIds.length} คน`
      : `Lv.${room.level} · ว่าง (แตะรับคน)`;
    rg.appendChild(thaiLabel(rx + rw / 2, ry + 20, badgeText, {
      size: 12,
      fill: isOccupied ? INK : '#843023',
      weight: 800,
      stroke: '#fffdf7',
    }));

    // Late-night clue badge placed on top lintel (never covers resident heads or bed even in Lv.1)
    if (hh && room.lastClueWeek > 0) {
      const members = hh.memberIds.map((id) => state.persons[id]).filter(Boolean);
      const shadyP = members.find((p) => p.secretTrait);
      if (shadyP) {
        const clueText = shadyP.hiddenRevealed
          ? (shadyP.secretTrait === 'powder_dealer' ? 'สายขายแป้ง!' : 'โต๊ะบอลดึก!')
          : 'น่าสงสัยดึก!';
        const pillW = Math.min(rw - 12, 102);
        const pillX = rx + rw - pillW - 6;
        const clueG = el('g', { class: 'night-clue-badge' });
        clueG.appendChild(rect(pillX, ry - 7, pillW, 18, '#5c3b6f', '#fffdf7', 1.5, 4));
        clueG.appendChild(thaiLabel(pillX + pillW / 2, ry + 6, clueText, { size: 12, fill: '#fffdf7', weight: 800 }));
        rg.appendChild(clueG);
      }
    }

    if (isSpot) {
      rg.appendChild(createSvgSpotlightRect(rx, ry + 1, rw, rh - 1, 5));
    }

    roomsLayer.appendChild(rg);
  }
  worldEl.appendChild(roomsLayer);

  // 6. Street & Ground layer (Sidewalk 0..40, Asphalt road 40..92, Lower verge 92..street+24)
  const streetY = floorTopY(state, 1) + DIM.floor;
  const street = el('g', { class: 'layer-street', style: 'pointer-events:none' });
  street.appendChild(rect(0, streetY, bounds.width, 40, '#d2c3a8', INK, 2));
  street.appendChild(rect(0, streetY + 35, bounds.width, 5, '#b8a68a', 'none', 0));
  street.appendChild(rect(0, streetY + 40, bounds.width, 52, '#6a6560', INK, 1.8));
  for (let x = 20; x < bounds.width; x += 54) {
    street.appendChild(rect(x, streetY + 64, 26, 4, '#f2e6cf', 'none', 0, 1));
  }
  street.appendChild(rect(0, streetY + 92, bounds.width, DIM.street - 92 + 24, '#b8a88c', INK, 1.6));
  worldEl.appendChild(street);

  // 7. Residents Layer (Paper Glide Actors)
  const actorsLayer = el('g', { id: 'actors-layer' });
  const workingRoster = getWorkingRoster(state, timeOfDay);
  for (const room of Object.values(state.rooms || {})) {
    if (!room.householdId) continue;
    const hh = state.households[room.householdId];
    if (!hh) continue;
    const memberCount = hh.memberIds.length;
    hh.memberIds.forEach((pid, idx) => {
      const p = state.persons[pid];
      if (!p || p.status !== 'active') return;
      const workerIndex = workingRoster.indexOf(pid);
      const pos = computeActorPosition(state, p, room, idx, timeOfDay, {
        memberCount,
        workerIndex: workerIndex >= 0 ? workerIndex : 0,
        workerCount: Math.max(1, workingRoster.length),
      });
      const mood = p.mood >= 75 ? 'happy' : p.mood <= 30 ? 'angry' : 'main';
      const actorG = el('g', {
        class: 'paper-actor',
        'data-person-id': p.id,
        'data-working': pos.working ? '1' : '0',
      });
      actorG.style.transform = `translate(${pos.x.toFixed(1)}px, ${pos.y.toFixed(1)}px) scale(0.36)`;
      const swayG = el('g', { class: 'paper-sway' });
      swayG.style.animationDelay = `-${(fnv1a(p.id) % 2800)}ms`;
      swayG.appendChild(createPersonGroup(p.look, mood, p.age < 15));
      actorG.appendChild(swayG);
      actorsLayer.appendChild(actorG);
    });
  }
  worldEl.appendChild(actorsLayer);
}
