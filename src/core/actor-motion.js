/**
 * Core Living Paper Glide Motion Engine (Generic, Zero .innerHTML, Zero <filter>/blur)
 *
 * Manages continuous rAF movement for diorama actors across three separated SVG layers:
 *   1. .paper-actor  -> translate(x y) scale(s)     (owned by actor-motion.js)
 *   2. .actor-flip   -> translate(0 bobY) scale(facing 1) (owned by actor-motion.js)
 *   3. .who          -> CSS keyframe mood idle/bounce/annoyed/quiet (owned by paper-base.css)
 *
 * Domain-agnostic: receives actor descriptors and waypoint routes via `adapter`.
 */

function defaultPrefersReducedMotion() {
  return typeof window !== 'undefined'
    && typeof window.matchMedia === 'function'
    && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function defaultRng() {
  return {
    next() { return Math.random(); },
    int(min, max) { return min + Math.floor(Math.random() * (max - min + 1)); },
    pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; },
    chance(p) { return Math.random() < p; },
  };
}

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

export function createActorMotion(worldEl, adapter, opts = {}) {
  const scale = Number.isFinite(opts.scale) ? opts.scale : 0.36;
  const baseSpeed = Number.isFinite(opts.baseSpeed) ? opts.baseSpeed : 88; // 75..105 SVG px/sec
  const maxDtMs = Number.isFinite(opts.maxDtMs) ? opts.maxDtMs : 100;
  const rng = opts.visRng || defaultRng();
  const checkReducedMotion = typeof opts.prefersReducedMotion === 'function'
    ? opts.prefersReducedMotion
    : defaultPrefersReducedMotion;

  let rootEl = worldEl;
  const actors = new Map();
  const domCache = new Map();

  function bindWorld(nextWorldEl) {
    rootEl = nextWorldEl;
    domCache.clear();
    // Immediately re-apply current transforms so a structural DOM rebuild never warps walking actors
    for (const [id, a] of actors.entries()) {
      applyActorDom(id, a);
    }
  }

  function getActorDom(id) {
    if (!rootEl || typeof rootEl.querySelector !== 'function') return null;
    const cached = domCache.get(id);
    if (cached && cached.outer && cached.outer.isConnected !== false) {
      return cached;
    }
    const outer = rootEl.querySelector(`.paper-actor[data-person-id="${id}"]`);
    if (!outer) return null;
    const flip = typeof outer.querySelector === 'function'
      ? outer.querySelector('.actor-flip')
      : null;
    const entry = { outer, flip };
    domCache.set(id, entry);
    return entry;
  }

  function applyActorDom(id, a) {
    const dom = getActorDom(id);
    if (!dom || !dom.outer) return;
    dom.outer.setAttribute(
      'transform',
      `translate(${a.x.toFixed(1)} ${a.y.toFixed(1)}) scale(${scale})`
    );
    dom.outer.setAttribute('data-working', a.desiredWorking ? '1' : '0');
    dom.outer.setAttribute('data-moving', a.waypoints.length > 0 ? '1' : '0');
    if (worldEl && typeof worldEl.querySelector === 'function') {
      const targetLayer = a.zone === 'street'
        ? worldEl.querySelector('#street-actors-layer')
        : worldEl.querySelector('#actors-layer');
      if (targetLayer && dom.outer.parentNode && dom.outer.parentNode !== targetLayer) {
        targetLayer.appendChild(dom.outer);
      }
    }
    if (dom.flip) {
      const bobY = a.waypoints.length > 0 ? -Math.abs(Math.sin(a.bobPhase)) * 4.2 : 0;
      dom.flip.setAttribute(
        'transform',
        `translate(0 ${bobY.toFixed(2)}) scale(${a.facing} 1)`
      );
    }
  }

  function nextRoamDelayMs() {
    return 4000 + rng.int(0, 6000); // 4..10s
  }

  function setRoute(a, waypoints, mode = 'commute', speedMul = 1) {
    if (!Array.isArray(waypoints) || waypoints.length === 0) {
      a.waypoints = [];
      a.mode = 'idle';
      a.speedMul = 1;
      return;
    }
    // Skip leading waypoint if actor is already on top of it
    const filtered = [];
    for (let i = 0; i < waypoints.length; i += 1) {
      const wp = waypoints[i];
      if (i === 0 && Math.hypot(wp.x - a.x, wp.y - a.y) < 1) continue;
      filtered.push(wp);
    }
    a.waypoints = filtered;
    a.mode = filtered.length > 0 ? mode : 'idle';
    a.speedMul = speedMul;
  }

  function syncActors(state, timeOfDay) {
    if (!adapter || typeof adapter.listActors !== 'function') return [];
    const descriptors = adapter.listActors(state, timeOfDay) || [];
    const activeIds = new Set();

    descriptors.forEach((desc, idx) => {
      activeIds.add(desc.id);
      let a = actors.get(desc.id);

      if (!a) {
        // Initial spawn: ALWAYS start inside home room (never warp straight to sidewalk on boot)
        a = {
          id: desc.id,
          x: desc.homePos.x,
          y: desc.homePos.y,
          floor: desc.floor,
          zone: 'room',
          facing: 1,
          bobPhase: 0,
          waypoints: [],
          mode: 'idle',
          speedMul: 1,
          desiredWorking: Boolean(desc.isWorking),
          startDelayMs: desc.isWorking ? Math.min(450, idx * 140) : 0,
          roamCooldownMs: nextRoamDelayMs(),
          roamStayMs: 0,
          visitingAmbient: false,
        };
        if (desc.isWorking) {
          const route = adapter.buildRoute(
            state,
            { x: a.x, y: a.y, floor: a.floor, zone: a.zone },
            { x: desc.workPos.x, y: desc.workPos.y, floor: 0, zone: 'street' }
          );
          setRoute(a, route, 'commute', 1);
        }
        actors.set(desc.id, a);
        applyActorDom(desc.id, a);
        return;
      }

      // Existing actor: detect shift transition (room <-> street)
      const nextWorking = Boolean(desc.isWorking);
      if (nextWorking !== a.desiredWorking) {
        a.desiredWorking = nextWorking;
        a.visitingAmbient = false;
        a.roamStayMs = 0;
        a.startDelayMs = 0;
        const target = nextWorking
          ? { x: desc.workPos.x, y: desc.workPos.y, floor: 0, zone: 'street' }
          : { x: desc.homePos.x, y: desc.homePos.y, floor: desc.floor, zone: 'room' };
        const route = adapter.buildRoute(
          state,
          { x: a.x, y: a.y, floor: a.floor, zone: a.zone },
          target
        );
        setRoute(a, route, 'commute', 1);
      }
    });

    // Clean up departed actors
    for (const id of Array.from(actors.keys())) {
      if (!activeIds.has(id)) {
        actors.delete(id);
        domCache.delete(id);
      }
    }

    return descriptors;
  }

  function pickAmbientActivity(a, desc, state) {
    // 1. Working on sidewalk -> gentle patrol within sidewalk bounds (never enter asphalt road)
    if (a.desiredWorking && a.zone === 'street' && desc.sidewalkBounds) {
      const { minX, maxX, y } = desc.sidewalkBounds;
      if (maxX - minX > 16) {
        const span = Math.min(90, maxX - minX);
        const offset = (rng.next() * 2 - 1) * span;
        const tx = clamp(a.x + offset, minX, maxX);
        if (Math.abs(tx - a.x) >= 10) {
          setRoute(a, [{ x: tx, y, floor: 0, zone: 'street' }], 'roam', 0.55);
        }
      }
      a.roamCooldownMs = nextRoamDelayMs();
      return;
    }

    // 2. Currently visiting an F1 amenity -> return upstairs to own room
    if (a.visitingAmbient) {
      a.visitingAmbient = false;
      const route = adapter.buildRoute(
        state,
        { x: a.x, y: a.y, floor: a.floor, zone: a.zone },
        { x: desc.homePos.x, y: desc.homePos.y, floor: desc.floor, zone: 'room' }
      );
      setRoute(a, route, 'roam', 0.9);
      a.roamCooldownMs = nextRoamDelayMs();
      return;
    }

    // 3. Idle inside room -> either visit an installed F1 amenity or stroll to another spot in own room
    const hasAmbient = Array.isArray(desc.ambientTargets) && desc.ambientTargets.length > 0;
    if (hasAmbient && rng.chance(0.35)) {
      const target = rng.pick(desc.ambientTargets);
      const route = adapter.buildRoute(
        state,
        { x: a.x, y: a.y, floor: a.floor, zone: a.zone },
        { x: target.x, y: target.y, floor: target.floor ?? 1, zone: 'f1' }
      );
      setRoute(a, route, 'roam', 0.9);
      a.visitingAmbient = true;
      a.roamStayMs = 3500 + rng.int(0, 2500);
      a.roamCooldownMs = nextRoamDelayMs();
      return;
    }

    if (desc.roomBounds && desc.roomBounds.maxX - desc.roomBounds.minX > 12) {
      const { minX, maxX, y } = desc.roomBounds;
      const tx = minX + rng.next() * (maxX - minX);
      if (Math.abs(tx - a.x) >= 8) {
        setRoute(a, [{ x: tx, y, floor: desc.floor, zone: 'room' }], 'roam', 0.72);
      }
    }
    a.roamCooldownMs = nextRoamDelayMs();
  }

  function step(dtMs, state, snap = {}) {
    const timeOfDay = snap.timeOfDay || 'morning';
    const descriptors = syncActors(state, timeOfDay);
    if (!snap.running || dtMs <= 0) {
      return { movedCount: 0 };
    }

    const safeDt = Math.min(dtMs, maxDtMs);
    const dtSec = safeDt / 1000;
    const speedNum = Number(snap.speed) || 1;
    // Gentle speed scaling so 2x/4x/8x feels lively without visually teleporting
    const speedScale = speedNum >= 8 ? 1.55 : speedNum >= 4 ? 1.35 : speedNum >= 2 ? 1.18 : 1.0;
    const reduced = Boolean(checkReducedMotion());

    const descById = new Map(descriptors.map((d) => [d.id, d]));
    let movedCount = 0;

    for (const [id, a] of actors.entries()) {
      const desc = descById.get(id);
      if (!desc) continue;

      if (a.startDelayMs > 0) {
        a.startDelayMs = Math.max(0, a.startDelayMs - safeDt);
        continue;
      }

      if (a.waypoints.length > 0) {
        if (reduced) {
          const last = a.waypoints[a.waypoints.length - 1];
          const dx = last.x - a.x;
          if (Math.abs(dx) > 0.5) a.facing = dx >= 0 ? 1 : -1;
          a.x = last.x;
          a.y = last.y;
          if (Number.isFinite(last.floor)) a.floor = last.floor;
          if (last.zone) a.zone = last.zone;
          a.waypoints = [];
          a.bobPhase = 0;
          a.mode = 'idle';
          movedCount += 1;
          applyActorDom(id, a);
          continue;
        }

        let remaining = baseSpeed * speedScale * (a.speedMul || 1) * dtSec;
        let stepped = false;

        while (remaining > 0 && a.waypoints.length > 0) {
          const wp = a.waypoints[0];
          const dx = wp.x - a.x;
          const dy = wp.y - a.y;
          const dist = Math.hypot(dx, dy);

          if (Math.abs(dx) > 0.5) {
            a.facing = dx >= 0 ? 1 : -1;
          }

          if (dist <= remaining || dist < 0.01) {
            a.x = wp.x;
            a.y = wp.y;
            if (Number.isFinite(wp.floor)) a.floor = wp.floor;
            if (wp.zone) a.zone = wp.zone;
            a.waypoints.shift();
            remaining -= dist;
            stepped = true;
          } else {
            const ratio = remaining / dist;
            a.x += dx * ratio;
            a.y += dy * ratio;
            remaining = 0;
            stepped = true;
          }
        }

        if (stepped) {
          movedCount += 1;
          if (a.waypoints.length > 0) {
            a.bobPhase += dtSec * 14 * (a.speedMul || 1);
          } else {
            a.bobPhase = 0;
            a.mode = 'idle';
          }
          applyActorDom(id, a);
        }
        continue;
      }

      // Idle: count down ambient roam stay or cooldown
      if (a.visitingAmbient && a.roamStayMs > 0) {
        a.roamStayMs -= safeDt;
        if (a.roamStayMs <= 0) {
          pickAmbientActivity(a, desc, state);
        }
      } else {
        a.roamCooldownMs -= safeDt;
        if (a.roamCooldownMs <= 0) {
          pickAmbientActivity(a, desc, state);
        }
      }
    }

    return { movedCount };
  }

  function getActorSnapshot(id) {
    const a = actors.get(id);
    if (!a) return null;
    return {
      id: a.id,
      x: a.x,
      y: a.y,
      floor: a.floor,
      zone: a.zone,
      facing: a.facing,
      mode: a.mode,
      desiredWorking: a.desiredWorking,
      remainingWaypoints: a.waypoints.length,
    };
  }

  function getAllActorSnapshots() {
    return Array.from(actors.keys()).map((id) => getActorSnapshot(id));
  }

  function reset() {
    actors.clear();
    domCache.clear();
  }

  return {
    bindWorld,
    syncActors,
    step,
    getActorSnapshot,
    getAllActorSnapshots,
    reset,
  };
}
