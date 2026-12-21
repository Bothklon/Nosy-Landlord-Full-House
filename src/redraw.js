/**
 * Partial & Smooth SVG Redraw Controller
 * - Rebuilds <g id="world"> ONLY on genuine structural changes:
 *   floors count, buildingWidth, stairs, F1 amenities, rooms, room level, furniture, active resident IDs, tutorialTarget.
 * - NEVER rebuilds DOM when only timeOfDay, mood, lastClueWeek, or hiddenRevealed change;
 *   applies targeted partial patches directly on existing .who and .night-clue-badge nodes instead.
 * - Preserves live actor-motion.js positions across modal open/close and structural updates.
 */

import { el, rect, thaiLabel } from './scene-kit.js';
import {
  DIM,
  floorTopY,
  slotLeftX,
  renderBuildingWorld,
  applyWorldTimeOfDay,
  getActorMoodClass,
  isPersonWorkingAt,
} from './art.js';

function getRoomClueText(state, roomObj) {
  if (!roomObj?.householdId || !(roomObj.lastClueWeek > 0)) return null;
  const hh = state.households?.[roomObj.householdId];
  if (!hh) return null;
  const shadyP = (hh.memberIds || [])
    .map((id) => state.persons?.[id])
    .find((p) => p && p.secretTrait);
  if (!shadyP) return null;
  if (shadyP.hiddenRevealed) {
    return shadyP.secretTrait === 'powder_dealer' ? 'สายขายแป้ง!' : 'โต๊ะบอลดึก!';
  }
  return 'น่าสงสัยดึก!';
}

export function createRedrawController(worldEl, { actorMotion = null } = {}) {
  let lastStructureKey = '';
  let lastTimeOfDay = '';

  function computeStructureKey(state, tutorialTarget) {
    const floorSig = (state.floors || [])
      .map((f) => `${f.floor}:${f.slots || 0}:${f.hasStairs ? 1 : 0}:${(f.amenities || []).join(',')}`)
      .join('|');
    const roomSig = Object.values(state.rooms || {})
      .map((r) => `${r.id}:${r.level}:${r.householdId || ''}:${Object.values(r.furniture || {}).join(',')}`)
      .join('|');
    const activeIds = Object.values(state.persons || {})
      .filter((p) => p.status === 'active')
      .map((p) => p.id)
      .sort()
      .join(',');
    return `${state.buildingWidth || 5}#${floorSig}#${roomSig}#${activeIds}#${tutorialTarget || ''}`;
  }

  function patchDynamicVisuals(state, timeOfDay) {
    if (!worldEl || typeof worldEl.querySelector !== 'function') return;

    // 1. Patch resident .who mood class without touching .paper-actor or .actor-flip transforms
    for (const p of Object.values(state.persons || {})) {
      if (!p || p.status !== 'active') continue;
      const actorNode = worldEl.querySelector(`.paper-actor[data-person-id="${p.id}"]`);
      if (!actorNode || typeof actorNode.querySelector !== 'function') continue;
      const whoNode = actorNode.querySelector('.who');
      if (!whoNode) continue;
      const working = actorNode.getAttribute('data-working') === '1' || isPersonWorkingAt(p, timeOfDay);
      const { motionCls } = getActorMoodClass(p, timeOfDay, working);
      const nextCls = `who ${motionCls}`;
      if (whoNode.getAttribute('class') !== nextCls) {
        whoNode.setAttribute('class', nextCls);
      }
    }

    // 2. Patch .night-clue-badge on each built room in place
    for (const roomObj of Object.values(state.rooms || {})) {
      const roomNode = worldEl.querySelector(`[data-room-id="${roomObj.id}"]`);
      if (!roomNode || typeof roomNode.querySelector !== 'function') continue;
      const expectedText = getRoomClueText(state, roomObj);
      const existing = roomNode.querySelector('.night-clue-badge');

      if (!expectedText) {
        if (existing && typeof roomNode.removeChild === 'function') {
          roomNode.removeChild(existing);
        }
        continue;
      }

      if (existing) {
        const textNode = typeof existing.querySelector === 'function' ? existing.querySelector('text') : null;
        if (textNode && textNode.textContent !== expectedText) {
          textNode.textContent = expectedText;
        }
      } else {
        const ry = floorTopY(state, roomObj.floor);
        const rx = slotLeftX(roomObj.slot);
        const rw = (roomObj.width || 1) * DIM.slotW;
        const pillW = Math.min(rw - 12, 102);
        const pillX = rx + rw - pillW - 6;
        const clueG = el('g', { class: 'night-clue-badge' });
        clueG.appendChild(rect(pillX, ry - 8, pillW, 18, '#5c3b6f', '#fffdf7', 1.5, 4));
        clueG.appendChild(thaiLabel(pillX + pillW / 2, ry + 5, expectedText, { size: 12, fill: '#fffdf7', weight: 800 }));
        roomNode.appendChild(clueG);
      }
    }
  }

  function redraw(state, { timeOfDay = 'morning', tutorialTarget = null, force = false } = {}) {
    const key = computeStructureKey(state, tutorialTarget);
    if (force || key !== lastStructureKey) {
      renderBuildingWorld(worldEl, state, { timeOfDay, tutorialTarget });
      lastStructureKey = key;
      lastTimeOfDay = timeOfDay;
      if (actorMotion) {
        actorMotion.bindWorld(worldEl);
        actorMotion.syncActors(state, timeOfDay);
      }
      return { rebuilt: true };
    }

    if (timeOfDay !== lastTimeOfDay) {
      applyWorldTimeOfDay(worldEl, timeOfDay);
      lastTimeOfDay = timeOfDay;
      if (actorMotion) {
        actorMotion.syncActors(state, timeOfDay);
      }
    }

    patchDynamicVisuals(state, timeOfDay);
    return { rebuilt: false };
  }

  function clearAllTimers() {
    // Kept for backward compatibility; motion is now driven cleanly in rAF by actor-motion.js
  }

  return { redraw, patchDynamicVisuals, clearAllTimers };
}
