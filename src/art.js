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
  stairW: 66,
  slotW: 118,
  floorH: 106,
  roofH: 64,
  streetH: 72,
  padX: 30,
});

export function getWorldBounds(state) {
  const floorsCount = Math.max(2, state.floors?.length || 2);
  const maxSlots = 3;
  const buildingW = DIM.stairW + maxSlots * DIM.slotW;
  const width = buildingW + DIM.padX * 2;
  const height = DIM.roofH + floorsCount * DIM.floorH + DIM.streetH + 24;
  return { width, height, buildingW, floorsCount };
}

export function floorTopY(state, floorNum) {
  const floorsCount = Math.max(2, state.floors?.length || 2);
  return DIM.roofH + (floorsCount - floorNum) * DIM.floorH + 10;
}

export function slotLeftX(slotIndex) {
  return DIM.padX + DIM.stairW + slotIndex * DIM.slotW;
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

/**
 * Computes Paper Glide target (x, y) for each active resident based on shift & timeOfDay.
 * Residents on active work shift smoothly glide toward the stairwell and out to the street!
 */
export function computeActorPosition(state, person, room, memberIndex, timeOfDay) {
  const fy = floorTopY(state, room.floor);
  const rx = slotLeftX(room.slot);
  const rw = room.width * DIM.slotW;
  const f1Y = floorTopY(state, 1);
  const streetY = f1Y + DIM.floorH + 34;

  const isWorking = person.jobId && person.age >= 18 && person.shift === timeOfDay;
  if (isWorking) {
    const jitter = (fnv1a(person.id) % 140) - 70;
    return {
      x: DIM.padX + DIM.stairW / 2 + 120 + jitter,
      y: streetY,
      working: true,
    };
  }
  const spacing = Math.min(34, (rw - 36) / Math.max(1, 3));
  return {
    x: rx + 32 + memberIndex * spacing,
    y: fy + DIM.floorH - 10,
    working: false,
  };
}

export function renderBuildingWorld(worldEl, state, { timeOfDay = 'morning', tutorialTarget = null } = {}) {
  while (worldEl.firstChild) worldEl.removeChild(worldEl.firstChild);

  const bounds = getWorldBounds(state);
  const visRng = createVisualRng(state.seed || 777);
  const data = getGameData();
  const isNight = timeOfDay === 'night';

  // 1. Background sky clouds / stars (zero filter)
  const bg = el('g', { class: 'layer-bg' });
  if (isNight) {
    for (let i = 0; i < 12; i += 1) {
      bg.appendChild(el('circle', {
        cx: visRng.int(16, bounds.width - 16),
        cy: visRng.int(12, 120),
        r: visRng.chance(0.5) ? 2 : 1.3,
        fill: '#fff7d6',
        opacity: 0.85,
      }));
    }
  } else {
    for (let i = 0; i < 3; i += 1) {
      const cx = 40 + i * 155;
      const cy = 24 + (i % 2) * 18;
      bg.appendChild(path(
        `M${cx},${cy} C${cx + 8},${cy - 14} ${cx + 34},${cy - 14} ${cx + 42},${cy} C${cx + 54},${cy} ${cx + 56},${cy + 12} ${cx + 44},${cy + 12} L${cx},${cy + 12} C${cx - 10},${cy + 12} ${cx - 8},${cy} ${cx},${cy} Z`,
        '#fffdf7',
        '#d7ccb8',
        1.4
      ));
    }
  }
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
    } else {
      const stairBtn = el('g', {
        class: tutorialTarget === `stairs_${f.floor}` ? 'svg-hit tutorial-spotlight' : 'svg-hit',
        'data-act': 'openBuildStairs',
        'data-floor': f.floor,
        style: 'cursor:pointer',
      });
      stairBtn.appendChild(rect(sx + 6, fy + 24, DIM.stairW - 12, 48, '#fbf5e6', '#b84a39', 2, 5));
      stairBtn.appendChild(thaiLabel(sx + DIM.stairW / 2, fy + 45, '+ บันได', { size: 12, fill: '#843023', weight: 800 }));
      stairBtn.appendChild(thaiLabel(sx + DIM.stairW / 2, fy + 62, `ชั้น ${f.floor}`, { size: 12, fill: '#5c4a3d', weight: 700 }));
      fg.appendChild(stairBtn);
    }

    if (f.kind === 'hub') {
      // F1 Social Hub (3 amenity slots)
      for (let i = 0; i < 3; i += 1) {
        const ax = slotLeftX(i);
        const aId = f.amenities?.[i] || null;
        const hit = el('g', {
          class: tutorialTarget === `f1_${i}` ? 'svg-hit tutorial-spotlight' : 'svg-hit',
          'data-act': 'openF1Slot',
          'data-slot': i,
          style: 'cursor:pointer',
        });
        hit.appendChild(rect(ax + 3, fy + 4, DIM.slotW - 6, DIM.floorH - 14, aId ? '#f2ead8' : '#efe7d6', INK, 1.8, 3));
        if (aId) {
          const item = (data.catalog.F1_AMENITIES || []).find((a) => a.id === aId);
          drawF1AmenityProp(hit, aId, ax + 3, fy + 4, DIM.slotW - 6, DIM.floorH - 14);
          hit.appendChild(thaiLabel(ax + DIM.slotW / 2, fy + 20, item?.name?.slice(0, 14) || aId, { size: 11, fill: '#1f4b3c', weight: 800, stroke: '#fffdf7' }));
        } else {
          hit.appendChild(thaiLabel(ax + DIM.slotW / 2, fy + 48, '+ ส่วนกลาง', { size: 13, fill: '#2f6b57', weight: 800 }));
          hit.appendChild(thaiLabel(ax + DIM.slotW / 2, fy + 66, `F1 ช่อง ${i + 1}`, { size: 12, fill: '#5c4a3d', weight: 600 }));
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
        const hit = el('g', {
          class: tutorialTarget === `slot_${f.floor}_${i}` ? 'svg-hit tutorial-spotlight' : 'svg-hit',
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
    const roomBg = isNight ? (isOccupied ? '#f7e5b7' : '#4a5568') : (isOccupied ? '#fffaf0' : '#ede4d3');

    const rg = el('g', {
      class: tutorialTarget === `room_${room.id}` ? 'svg-hit tutorial-spotlight' : 'svg-hit',
      'data-act': 'openRoom',
      'data-room-id': room.id,
      style: 'cursor:pointer',
    });

    rg.appendChild(rect(rx + 2, ry + 3, rw - 4, rh - 5, roomBg, INK, 2.2, 3));
    // Perspective baseboard strip
    rg.appendChild(rect(rx + 4, ry + rh - 12, rw - 8, 8, '#d9c5a0', 'none', 0));
    drawFurnitureProps(rg, room, rx + 2, ry + 3, rw - 4, rh - 5);

    // Room badge header
    const badgeText = isOccupied
      ? `Lv.${room.level} · ${hh.memberIds.length} คน`
      : `Lv.${room.level} · ว่าง (แตะรับคน)`;
    rg.appendChild(thaiLabel(rx + rw / 2, ry + 18, badgeText, {
      size: 12,
      fill: isOccupied ? INK : '#843023',
      weight: 800,
      stroke: '#fffdf7',
    }));

    // Late-night clue badge if shady resident left clues (never reveal exact secretTrait before hiddenRevealed)
    if (isNight && hh && room.lastClueWeek > 0) {
      const members = hh.memberIds.map((id) => state.persons[id]).filter(Boolean);
      const shadyP = members.find((p) => p.secretTrait);
      if (shadyP) {
        const clueText = shadyP.hiddenRevealed
          ? (shadyP.secretTrait === 'powder_dealer' ? 'สายขายแป้ง!' : 'โต๊ะบอลดึก!')
          : 'น่าสงสัยตอนดึก!';
        rg.appendChild(rect(rx + 6, ry + 26, 92, 20, '#5c3b6f', '#fffdf7', 1.5, 4));
        rg.appendChild(thaiLabel(rx + 52, ry + 40, clueText, { size: 11, fill: '#fffdf7', weight: 800 }));
      }
    }

    roomsLayer.appendChild(rg);
  }
  worldEl.appendChild(roomsLayer);

  // 6. Street & Ground layer
  const streetY = floorTopY(state, 1) + DIM.floorH;
  const street = el('g', { class: 'layer-street', style: 'pointer-events:none' });
  street.appendChild(rect(0, streetY, bounds.width, DIM.streetH + 24, '#c7b89e', INK, 2));
  street.appendChild(rect(0, streetY + 18, bounds.width, 40, '#6a6560', INK, 1.8));
  for (let x = 20; x < bounds.width; x += 54) {
    street.appendChild(rect(x, streetY + 36, 26, 4, '#f2e6cf', 'none', 0, 1));
  }
  worldEl.appendChild(street);

  // 7. Residents Layer (Paper Glide Actors)
  const actorsLayer = el('g', { id: 'actors-layer' });
  for (const room of Object.values(state.rooms || {})) {
    if (!room.householdId) continue;
    const hh = state.households[room.householdId];
    if (!hh) continue;
    hh.memberIds.forEach((pid, idx) => {
      const p = state.persons[pid];
      if (!p || p.status !== 'active') return;
      const pos = computeActorPosition(state, p, room, idx, timeOfDay);
      const mood = p.mood >= 75 ? 'happy' : p.mood <= 30 ? 'angry' : (isNight && !pos.working ? 'sleepy' : 'main');
      const actorG = el('g', {
        class: 'paper-actor',
        'data-person-id': p.id,
        transform: `translate(${pos.x.toFixed(1)} ${pos.y.toFixed(1)}) scale(0.36)`,
      });
      const swayG = el('g', { class: 'paper-sway' });
      swayG.style.animationDelay = `-${(fnv1a(p.id) % 2800)}ms`;
      swayG.appendChild(createPersonGroup(p.look, mood, p.age < 15));
      actorG.appendChild(swayG);
      actorsLayer.appendChild(actorG);
    });
  }
  worldEl.appendChild(actorsLayer);
}
