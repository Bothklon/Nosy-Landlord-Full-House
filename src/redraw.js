/**
 * Partial & Smooth SVG Redraw Controller
 * - Rebuilds building world ONLY on structural state changes (never on morning/evening/night transitions)
 * - Switches lighting via data-tod attribute on <g id="world">
 * - Drives Paper Glide waypoint paths through the stairwell (Room -> Hallway -> Stairwell -> F1 -> Front Door -> Street)
 */

import {
  renderBuildingWorld,
  applyWorldTimeOfDay,
  computeActorPosition,
  computeActorWaypoints,
  isPersonWorkingAt,
} from './art.js';

function prefersReducedMotion() {
  return typeof window !== 'undefined'
    && typeof window.matchMedia === 'function'
    && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function createRedrawController(worldEl) {
  let lastStructureKey = '';
  let lastTimeOfDay = '';
  const actorTimers = new Map();

  function clearActorTimer(pid) {
    const t = actorTimers.get(pid);
    if (t) {
      clearTimeout(t);
      actorTimers.delete(pid);
    }
  }

  function clearAllTimers() {
    for (const t of actorTimers.values()) clearTimeout(t);
    actorTimers.clear();
  }

  function computeStructureKey(state, tutorialTarget) {
    const floorSig = (state.floors || [])
      .map((f) => `${f.floor}:${f.slots || 0}:${f.hasStairs ? 1 : 0}:${(f.amenities || []).join(',')}`)
      .join('|');
    const roomSig = Object.values(state.rooms || {})
      .map((r) => `${r.id}:${r.level}:${r.householdId || ''}:${r.lastClueWeek > 0 ? 1 : 0}:${Object.values(r.furniture || {}).join(',')}`)
      .join('|');
    const popSig = Object.values(state.persons || {})
      .filter((p) => p.status === 'active')
      .map((p) => `${p.id}:${Math.round(p.mood / 10)}:${p.hiddenRevealed ? 1 : 0}`)
      .join('|');
    return `${state.buildingWidth || 5}#${floorSig}#${roomSig}#${popSig}#${tutorialTarget || ''}`;
  }

  function setActorTransform(node, x, y, durationMs = 420, easing = 'ease-out') {
    node.style.transitionDuration = `${Math.round(durationMs)}ms`;
    node.style.transitionTimingFunction = easing;
    node.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) scale(0.36)`;
  }

  function runWaypointSequence(pid, node, waypoints) {
    clearActorTimer(pid);
    if (!waypoints || waypoints.length === 0) return;

    if (prefersReducedMotion() || waypoints.length === 1) {
      const end = waypoints[waypoints.length - 1];
      setActorTransform(node, end.x, end.y, 0, 'linear');
      return;
    }

    let stepIdx = 1;
    const stepNext = () => {
      if (!node.isConnected) {
        actorTimers.delete(pid);
        return;
      }
      if (stepIdx >= waypoints.length) {
        actorTimers.delete(pid);
        return;
      }
      const prev = waypoints[stepIdx - 1];
      const next = waypoints[stepIdx];
      const dist = Math.abs(next.x - prev.x) + Math.abs(next.y - prev.y);
      const isLast = stepIdx === waypoints.length - 1;
      const segMs = Math.max(140, Math.min(620, Math.round(dist * 3.0)));
      const easing = isLast ? 'cubic-bezier(0.25, 0.1, 0.25, 1)' : 'linear';
      setActorTransform(node, next.x, next.y, segMs, easing);
      stepIdx += 1;
      if (stepIdx < waypoints.length) {
        actorTimers.set(pid, setTimeout(stepNext, segMs));
      } else {
        actorTimers.delete(pid);
      }
    };

    stepNext();
  }

  function syncActorGlide(state, timeOfDay) {
    const workingIds = [];
    for (const room of Object.values(state.rooms || {})) {
      if (!room.householdId) continue;
      const hh = state.households?.[room.householdId];
      if (!hh) continue;
      for (const pid of hh.memberIds || []) {
        if (isPersonWorkingAt(state.persons?.[pid], timeOfDay)) workingIds.push(pid);
      }
    }
    workingIds.sort();
    const workerCount = Math.max(1, workingIds.length);

    for (const room of Object.values(state.rooms || {})) {
      if (!room.householdId) continue;
      const hh = state.households?.[room.householdId];
      if (!hh) continue;
      const memberCount = hh.memberIds.length;
      hh.memberIds.forEach((pid, idx) => {
        const p = state.persons?.[pid];
        if (!p || p.status !== 'active') return;
        const node = worldEl.querySelector(`.paper-actor[data-person-id="${pid}"]`);
        if (!node) return;

        const nowWorking = isPersonWorkingAt(p, timeOfDay);
        const wasWorking = node.getAttribute('data-working') === '1';
        const workerIndex = workingIds.indexOf(pid);
        const opts = {
          memberCount,
          workerIndex: workerIndex >= 0 ? workerIndex : 0,
          workerCount,
        };

        node.setAttribute('data-working', nowWorking ? '1' : '0');

        if (nowWorking !== wasWorking) {
          const waypoints = computeActorWaypoints(state, p, room, idx, nowWorking, opts);
          runWaypointSequence(pid, node, waypoints);
        } else {
          clearActorTimer(pid);
          const pos = computeActorPosition(state, p, room, idx, timeOfDay, opts);
          setActorTransform(node, pos.x, pos.y, 450, 'ease-out');
        }
      });
    }
  }

  function redraw(state, { timeOfDay = 'morning', tutorialTarget = null, force = false } = {}) {
    const key = computeStructureKey(state, tutorialTarget);
    if (force || key !== lastStructureKey) {
      clearAllTimers();
      renderBuildingWorld(worldEl, state, { timeOfDay, tutorialTarget });
      lastStructureKey = key;
      lastTimeOfDay = timeOfDay;
      return { rebuilt: true };
    }
    if (timeOfDay !== lastTimeOfDay) {
      applyWorldTimeOfDay(worldEl, timeOfDay);
      syncActorGlide(state, timeOfDay);
      lastTimeOfDay = timeOfDay;
    }
    return { rebuilt: false };
  }

  return { redraw, syncActorGlide, clearAllTimers };
}
