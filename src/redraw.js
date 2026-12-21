/**
 * Partial & Smooth SVG Redraw Controller
 * - Rebuilds building world on structural state changes
 * - Updates Paper Glide actor transforms smoothly on shift/timeOfDay changes without wiping DOM
 */

import { renderBuildingWorld, computeActorPosition } from './art.js';

export function createRedrawController(worldEl) {
  let lastStructureKey = '';
  let lastTimeOfDay = '';

  function computeStructureKey(state, tutorialTarget) {
    const floorSig = (state.floors || []).map((f) => `${f.floor}:${f.hasStairs ? 1 : 0}:${(f.amenities || []).join(',')}`).join('|');
    const roomSig = Object.values(state.rooms || {})
      .map((r) => `${r.id}:${r.level}:${r.householdId || ''}:${Object.values(r.furniture || {}).join(',')}`)
      .join('|');
    const popSig = Object.values(state.persons || {})
      .filter((p) => p.status === 'active')
      .map((p) => `${p.id}:${Math.round(p.mood / 10)}`)
      .join('|');
    return `${floorSig}#${roomSig}#${popSig}#${tutorialTarget || ''}`;
  }

  function syncActorGlide(state, timeOfDay) {
    for (const room of Object.values(state.rooms || {})) {
      if (!room.householdId) continue;
      const hh = state.households[room.householdId];
      if (!hh) continue;
      hh.memberIds.forEach((pid, idx) => {
        const p = state.persons[pid];
        if (!p || p.status !== 'active') return;
        const node = worldEl.querySelector(`.paper-actor[data-person-id="${pid}"]`);
        if (!node) return;
        const pos = computeActorPosition(state, p, room, idx, timeOfDay);
        node.setAttribute('transform', `translate(${pos.x.toFixed(1)} ${pos.y.toFixed(1)}) scale(0.36)`);
      });
    }
  }

  function redraw(state, { timeOfDay = 'morning', tutorialTarget = null, force = false } = {}) {
    const key = computeStructureKey(state, tutorialTarget);
    if (force || key !== lastStructureKey || (timeOfDay === 'night') !== (lastTimeOfDay === 'night')) {
      renderBuildingWorld(worldEl, state, { timeOfDay, tutorialTarget });
      lastStructureKey = key;
      lastTimeOfDay = timeOfDay;
    } else if (timeOfDay !== lastTimeOfDay) {
      syncActorGlide(state, timeOfDay);
      lastTimeOfDay = timeOfDay;
    }
  }

  return { redraw, syncActorGlide };
}
