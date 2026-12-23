/**
 * Core Living Paper Glide Motion Engine v0.2.1 (Generic, Zero .innerHTML, Zero <filter>/blur)
 *
 * Manages continuous rAF movement for diorama actors across three separated SVG layers:
 *   1. .paper-actor  -> translate(x y) scale(s) + opacity + display (owned by actor-motion.js)
 *   2. .actor-flip   -> translate(0 bobY) scale(facing 1) (owned by actor-motion.js)
 *   3. .who          -> CSS keyframe mood idle/bounce/annoyed/quiet + .carry-prop-slot
 *
 * Features:
 *   - Back-Corridor Fade/Warp (door <-> stair landing; never clips through neighbor rooms)
 *   - Staggered Commute Out/In to off-map left/right edges with off_map display:none hiding
 *   - F1 Errands via sidewalk + 5 Shadowbox temporary carry props
 *   - Room Idle + Night Sleep Mode + Shady Night Sneak visual clue
 *   - Door 99/1 threshold layer swap (#actors-layer <-> #street-actors-layer)
 *   - Strict pause safety (delta === 0 when running === false)
 */

import { setActorCarryProp } from './avatar-base.js';

export const CORRIDOR_FADE_MS = 180;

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

function f1ReturnPropFor(amenityId) {
  if (amenityId === 'vending_noodle') return 'convenience_bag';
  if (amenityId === 'coin_laundry') return 'laundry_folded';
  if (amenityId === 'parcel_desk') return 'parcel_box';
  return null;
}

export function createActorMotion(worldEl, adapter, opts = {}) {
  const scale = Number.isFinite(opts.scale) ? opts.scale : 0.36;
  const baseSpeed = Number.isFinite(opts.baseSpeed) ? opts.baseSpeed : 88;
  const maxDtMs = Number.isFinite(opts.maxDtMs) ? opts.maxDtMs : 100;
  const rng = opts.visRng || defaultRng();
  const checkReducedMotion = typeof opts.prefersReducedMotion === 'function'
    ? opts.prefersReducedMotion
    : defaultPrefersReducedMotion;

  let rootEl = worldEl;
  const actors = new Map();
  const domCache = new Map();
  let lastDescs = new Map();
  let cachedActorsLayer = null;
  let cachedStreetLayer = null;
  let lastSyncedState = null;
  let lastSyncedTod = '';
  let syncAccumMs = 0;

  function resolveLayerRefs() {
    if (!rootEl || typeof rootEl.querySelector !== 'function') return;
    if (!cachedActorsLayer || cachedActorsLayer.isConnected === false) {
      cachedActorsLayer = rootEl.querySelector('#actors-layer');
    }
    if (!cachedStreetLayer || cachedStreetLayer.isConnected === false) {
      cachedStreetLayer = rootEl.querySelector('#street-actors-layer');
    }
  }

  function bindWorld(nextWorldEl) {
    rootEl = nextWorldEl;
    domCache.clear();
    cachedActorsLayer = null;
    cachedStreetLayer = null;
    lastSyncedState = null;
    resolveLayerRefs();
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
    const entry = {
      outer,
      flip,
      lastState: null,
      lastWorking: null,
      lastMoving: null,
      lastOpacity: null,
      lastTransform: null,
      lastFlipTransform: null,
      lastCarryProp: undefined,
    };
    domCache.set(id, entry);
    return entry;
  }

  function applyActorDom(id, a) {
    const dom = getActorDom(id);
    if (!dom || !dom.outer) return;

    // Off-map hiding saves layout/paint work when resident is away at work
    if (dom.outer.style) {
      const targetDisplay = a.hidden ? 'none' : '';
      if (dom.outer.style.display !== targetDisplay) {
        dom.outer.style.display = targetDisplay;
      }
    }
    const workingStr = a.desiredWorking ? '1' : '0';
    const movingStr = a.waypoints.length > 0 && !a.hidden ? '1' : '0';
    const opacityStr = a.opacity.toFixed(2);
    if (dom.lastState !== a.state) {
      dom.outer.setAttribute('data-state', a.state);
      dom.lastState = a.state;
    }
    if (dom.lastWorking !== workingStr) {
      dom.outer.setAttribute('data-working', workingStr);
      dom.lastWorking = workingStr;
    }
    if (dom.lastMoving !== movingStr) {
      dom.outer.setAttribute('data-moving', movingStr);
      dom.lastMoving = movingStr;
    }
    if (dom.lastOpacity !== opacityStr) {
      dom.outer.setAttribute('opacity', opacityStr);
      dom.lastOpacity = opacityStr;
    }

    if (!a.hidden) {
      const nextTransform = `translate(${a.x.toFixed(1)} ${a.y.toFixed(1)}) scale(${scale})`;
      if (dom.lastTransform !== nextTransform) {
        dom.outer.setAttribute('transform', nextTransform);
        dom.lastTransform = nextTransform;
      }
    }

    // Layer swap strictly at F1 door 99/1 threshold (never mid-stairs and never while in/heading to B1)
    if (rootEl) {
      resolveLayerRefs();
      const desc = lastDescs.get(id);
      const thresholdY = desc?.streetThresholdY;
      const nextWpZone = a.waypoints[0]?.zone;
      const inBasement = a.zone === 'b1' || nextWpZone === 'b1' || a.floor === -1;
      const isOutside = !inBasement && (Number.isFinite(thresholdY)
        ? a.y >= thresholdY
        : a.zone === 'street');
      const targetLayer = isOutside ? cachedStreetLayer : cachedActorsLayer;
      if (targetLayer && dom.outer.parentNode && dom.outer.parentNode !== targetLayer) {
        targetLayer.appendChild(dom.outer);
      }
    }

    if (dom.flip && !a.hidden) {
      const isWalking = a.waypoints.length > 0
        && a.waypoints[0].kind !== 'corridor_warp'
        && a.waypoints[0].kind !== 'elevator_ride'
        && a.waypoints[0].kind !== 'wait'
        && a.waypoints[0].kind !== 'hide_off_map'
        && !a.corridorPhase;
      const bobY = isWalking ? -Math.abs(Math.sin(a.bobPhase)) * 4.2 : 0;
      const nextFlip = `translate(0 ${bobY.toFixed(2)}) scale(${a.facing} 1)`;
      if (dom.lastFlipTransform !== nextFlip) {
        dom.flip.setAttribute('transform', nextFlip);
        dom.lastFlipTransform = nextFlip;
      }
    }

    if (dom.lastCarryProp !== a.carryProp) {
      setActorCarryProp(dom.outer, a.carryProp);
      dom.lastCarryProp = a.carryProp;
    }
  }

  function nextRoomIdleDelayMs(timeOfDay) {
    if (timeOfDay === 'night') return 12000 + rng.int(0, 8000);
    return 4000 + rng.int(0, 5000); // 4..9s
  }

  function nextErrandDelayMs() {
    return 6000 + rng.int(0, 8000); // 6..14s
  }

  function nextSneakDelayMs() {
    return 8000 + rng.int(0, 8000); // 8..16s
  }

  function setWaypoints(a, waypoints, stateName, speedMul = 1) {
    a.corridorPhase = null;
    a.corridorTimerMs = 0;
    a.corridorTarget = null;
    a.waitTimerMs = 0;
    a.opacity = 1;
    if (!Array.isArray(waypoints) || waypoints.length === 0) {
      a.waypoints = [];
      a.state = stateName || 'room_idle';
      a.mode = 'idle';
      a.speedMul = 1;
      return;
    }
    const filtered = [];
    for (let i = 0; i < waypoints.length; i += 1) {
      const wp = waypoints[i];
      if (i === 0 && wp.kind !== 'corridor_warp' && wp.kind !== 'wait' && wp.kind !== 'hide_off_map'
        && Math.hypot(wp.x - a.x, wp.y - a.y) < 1) {
        continue;
      }
      filtered.push(wp);
    }
    a.waypoints = filtered;
    a.state = filtered.length > 0 ? stateName : 'room_idle';
    a.mode = filtered.length > 0 ? stateName : 'idle';
    a.speedMul = speedMul;
  }

  function buildCommuteOutRoute(state, a, desc) {
    const exitX = a.commuteSide === 'left' ? desc.offMapLeftX : desc.offMapRightX;
    const from = {
      x: a.x,
      y: a.y,
      floor: a.floor,
      zone: a.zone,
      doorX: desc.doorX,
      slot: desc.slot,
    };
    const to = {
      x: exitX,
      y: desc.streetY,
      floor: 0,
      zone: 'street',
    };
    const route = adapter.buildRoute(state, from, to, {
      corridorWarp: true,
      streetY: desc.streetY,
    });
    route.push({ kind: 'hide_off_map' });
    return route;
  }

  function buildCommuteInRoute(state, a, desc) {
    const from = {
      x: a.x,
      y: a.y,
      floor: a.floor,
      zone: a.zone,
      doorX: desc.doorX,
      slot: desc.slot,
    };
    const to = {
      x: desc.homePos.x,
      y: desc.homePos.y,
      floor: desc.floor,
      zone: 'room',
      doorX: desc.doorX,
      slot: desc.slot,
    };
    return adapter.buildRoute(state, from, to, {
      corridorWarp: true,
      streetY: desc.streetY,
    });
  }

  function startF1ErrandFor(a, desc, state, forcedSlotIdx = null) {
    const targets = Array.isArray(desc.f1Targets) ? desc.f1Targets : [];
    if (targets.length === 0) return false;
    let target = null;
    if (forcedSlotIdx !== null && forcedSlotIdx !== undefined) {
      target = targets.find((t) => t.slotIdx === forcedSlotIdx) || targets[0];
    } else {
      target = rng.pick(targets);
    }
    if (!target) return false;

    // Carrying laundry basket out when heading to coin_laundry
    a.carryProp = target.amenityId === 'coin_laundry' ? 'laundry_basket' : null;
    const returnProp = f1ReturnPropFor(target.amenityId);

    const outRoute = adapter.buildRoute(
      state,
      { x: a.x, y: a.y, floor: a.floor, zone: a.zone, doorX: desc.doorX, slot: desc.slot },
      { x: target.sidewalkX, y: desc.streetY, floor: 0, zone: 'street' },
      { corridorWarp: true, streetY: desc.streetY }
    );
    const backRoute = adapter.buildRoute(
      state,
      { x: target.sidewalkX, y: desc.streetY, floor: 0, zone: 'street' },
      { x: desc.homePos.x, y: desc.homePos.y, floor: desc.floor, zone: 'room', doorX: desc.doorX, slot: desc.slot },
      { corridorWarp: true, streetY: desc.streetY }
    );

    const fullRoute = [
      ...outRoute,
      {
        kind: 'wait',
        durationMs: 1500 + rng.int(0, 1000), // 1.5..2.5s at shop front
        facing: 1,
        onCompleteProp: returnProp,
      },
      ...backRoute.slice(1),
      { kind: 'drop_prop' },
    ];

    setWaypoints(a, fullRoute, 'f1_errand', 0.92);
    a.errandCooldownMs = nextErrandDelayMs();
    applyActorDom(a.id, a);
    return true;
  }

  function startB1ErrandFor(a, desc, state, forcedAmenityId = null) {
    const targets = Array.isArray(desc.b1Targets) ? desc.b1Targets : [];
    if (targets.length === 0) return false;
    let target = null;
    if (typeof forcedAmenityId === 'string' && forcedAmenityId) {
      target = targets.find((t) => t.amenityId === forcedAmenityId) || targets[0];
    } else {
      target = rng.pick(targets);
    }
    if (!target) return false;

    const jitterX = targets.length > 0 ? rng.int(-18, 18) : 0;
    const destX = target.x + jitterX;
    const destY = Number.isFinite(target.y) ? target.y : desc.b1Y;

    const outRoute = adapter.buildRoute(
      state,
      { x: a.x, y: a.y, floor: a.floor, zone: a.zone, doorX: desc.doorX, slot: desc.slot },
      { x: destX, y: destY, floor: -1, zone: 'b1' },
      { corridorWarp: true, streetY: desc.streetY }
    );
    const backRoute = adapter.buildRoute(
      state,
      { x: destX, y: destY, floor: -1, zone: 'b1' },
      { x: desc.homePos.x, y: desc.homePos.y, floor: desc.floor, zone: 'room', doorX: desc.doorX, slot: desc.slot },
      { corridorWarp: true, streetY: desc.streetY }
    );

    const fullRoute = [
      ...outRoute,
      {
        kind: 'wait',
        durationMs: 1800 + rng.int(0, 1200), // 1.8..3.0s using B1 zone
        facing: rng.chance(0.5) ? 1 : -1,
      },
      ...backRoute.slice(1),
    ];

    a.carryProp = null;
    setWaypoints(a, fullRoute, 'b1_errand', 0.9);
    a.errandCooldownMs = nextErrandDelayMs();
    applyActorDom(a.id, a);
    return true;
  }

  function startNightSneakFor(a, desc, state) {
    const outRoute = adapter.buildRoute(
      state,
      { x: a.x, y: a.y, floor: a.floor, zone: a.zone, doorX: desc.doorX, slot: desc.slot },
      { x: desc.soiSignX, y: desc.streetY, floor: 0, zone: 'street' },
      { corridorWarp: true, streetY: desc.streetY }
    );
    const backRoute = adapter.buildRoute(
      state,
      { x: desc.soiSignX, y: desc.streetY, floor: 0, zone: 'street' },
      { x: desc.homePos.x, y: desc.homePos.y, floor: desc.floor, zone: 'room', doorX: desc.doorX, slot: desc.slot },
      { corridorWarp: true, streetY: desc.streetY }
    );

    const fullRoute = [
      ...outRoute,
      {
        kind: 'wait',
        durationMs: 1500 + rng.int(0, 500), // 1.5..2.0s by Soi 9 sign
        facing: -1,
        onCompleteProp: 'shady_bag',
      },
      ...backRoute.slice(1),
      { kind: 'drop_prop' },
    ];

    setWaypoints(a, fullRoute, 'shady_night_sneak', 0.85);
    a.sneakCooldownMs = nextSneakDelayMs();
    applyActorDom(a.id, a);
    return true;
  }

  function syncActors(state, timeOfDay) {
    if (!adapter || typeof adapter.listActors !== 'function') return [];
    const descriptors = adapter.listActors(state, timeOfDay) || [];
    const activeIds = new Set();
    lastDescs = new Map(descriptors.map((d) => [d.id, d]));

    descriptors.forEach((desc) => {
      activeIds.add(desc.id);
      let a = actors.get(desc.id);

      if (!a) {
        // Initial spawn: if newly moved in with a first-day carry prop, walk in from sidewalk up to room!
        const commuteSide = rng.chance(0.5) ? 'left' : 'right';
        const bootStagger = desc.isWorking
          ? (timeOfDay === 'morning' ? (300 + rng.int(0, 1900)) : (300 + rng.int(0, 2700)))
          : 0;
        const doMoveIn = Boolean(desc.justMovedIn && desc.moveInProp && !desc.isWorking);
        a = {
          id: desc.id,
          roomId: desc.roomId,
          x: doMoveIn ? desc.frontDoorX : desc.homePos.x,
          y: doMoveIn ? desc.streetY : desc.homePos.y,
          floor: doMoveIn ? 0 : desc.floor,
          zone: doMoveIn ? 'street' : 'room',
          facing: 1,
          bobPhase: 0,
          opacity: 1,
          hidden: false,
          carryProp: doMoveIn ? desc.moveInProp : null,
          waypoints: [],
          state: doMoveIn ? 'move_in' : 'room_idle',
          mode: doMoveIn ? 'move_in' : 'idle',
          speedMul: 1,
          commuteSide,
          desiredWorking: Boolean(desc.isWorking),
          staggerDelayMs: doMoveIn ? 0 : bootStagger,
          corridorPhase: null,
          corridorTimerMs: 0,
          corridorTarget: null,
          waitTimerMs: 0,
          roamCooldownMs: nextRoomIdleDelayMs(timeOfDay),
          errandCooldownMs: nextErrandDelayMs(),
          sneakCooldownMs: nextSneakDelayMs(),
          nightSettled: false,
        };
        if (doMoveIn) {
          const moveInRoute = buildCommuteInRoute(state, a, desc);
          moveInRoute.push({ kind: 'drop_prop' });
          setWaypoints(a, moveInRoute, 'move_in', 0.9);
        } else if (desc.isWorking) {
          const route = buildCommuteOutRoute(state, a, desc);
          setWaypoints(a, route, 'commute_out', 1);
        }
        actors.set(desc.id, a);
        applyActorDom(desc.id, a);
        return;
      }

      // Existing actor moved / swapped to a different room -> reset coordinates immediately!
      if (a.roomId !== desc.roomId) {
        a.roomId = desc.roomId;
        a.x = desc.homePos.x;
        a.y = desc.homePos.y;
        a.floor = desc.floor;
        a.zone = 'room';
        a.waypoints = [];
        a.corridorPhase = null;
        a.corridorTimerMs = 0;
        a.corridorTarget = null;
        a.waitTimerMs = 0;
        a.opacity = 1;
        a.hidden = false;
        a.carryProp = null;
        a.desiredWorking = false;
        a.state = 'room_idle';
        a.mode = 'idle';
        a.nightSettled = false;
        applyActorDom(desc.id, a);
      }

      // Existing actor: detect shift transition
      const nextWorking = Boolean(desc.isWorking);
      if (nextWorking !== a.desiredWorking) {
        a.desiredWorking = nextWorking;
        a.carryProp = null;
        a.nightSettled = false;
        a.staggerDelayMs = 300 + rng.int(0, 2700); // 0.3..3.0s stagger

        if (nextWorking) {
          a.hidden = false;
          const route = buildCommuteOutRoute(state, a, desc);
          setWaypoints(a, route, 'commute_out', 1);
        } else {
          // Returning from off_map: spawn at the SAME off-map edge they exited from
          if (a.state === 'off_map' || a.hidden) {
            const exitX = a.commuteSide === 'left' ? desc.offMapLeftX : desc.offMapRightX;
            a.x = exitX;
            a.y = desc.streetY;
            a.floor = 0;
            a.zone = 'street';
            a.hidden = true; // stays hidden during staggerDelayMs, then unhides when moving
          }
          const route = buildCommuteInRoute(state, a, desc);
          setWaypoints(a, route, 'commute_in', 1);
        }
        applyActorDom(desc.id, a);
      }

      if (timeOfDay !== 'night') {
        a.nightSettled = false;
      }
    });

    for (const id of Array.from(actors.keys())) {
      if (!activeIds.has(id)) {
        actors.delete(id);
        domCache.delete(id);
      }
    }

    return descriptors;
  }

  function anyActorSneaking() {
    for (const other of actors.values()) {
      if (other.state === 'shady_night_sneak') return true;
    }
    return false;
  }

  function stepCorridor(a, safeDt, reduced) {
    const fadeDur = reduced ? 0 : CORRIDOR_FADE_MS;
    if (a.corridorPhase === 'fade_out') {
      a.corridorTimerMs -= safeDt;
      if (fadeDur <= 0 || a.corridorTimerMs <= 0) {
        a.opacity = 0;
        a.corridorPhase = 'wait';
        a.corridorTimerMs = Math.max(0, a.corridorTarget.delayMs || 220);
      } else {
        a.opacity = Math.max(0, Math.min(1, a.corridorTimerMs / fadeDur));
      }
      return true;
    }
    if (a.corridorPhase === 'wait') {
      a.corridorTimerMs -= safeDt;
      a.opacity = 0;
      if (a.corridorTimerMs <= 0) {
        a.x = a.corridorTarget.toX;
        a.y = a.corridorTarget.toY;
        if (Number.isFinite(a.corridorTarget.floor)) a.floor = a.corridorTarget.floor;
        if (a.corridorTarget.zone) a.zone = a.corridorTarget.zone;
        if (fadeDur <= 0) {
          a.opacity = 1;
          a.corridorPhase = null;
          a.corridorTarget = null;
        } else {
          a.corridorPhase = 'fade_in';
          a.corridorTimerMs = fadeDur;
        }
      }
      return true;
    }
    if (a.corridorPhase === 'fade_in') {
      a.corridorTimerMs -= safeDt;
      if (fadeDur <= 0 || a.corridorTimerMs <= 0) {
        a.opacity = 1;
        a.corridorPhase = null;
        a.corridorTarget = null;
      } else {
        a.opacity = Math.max(0, Math.min(1, 1 - a.corridorTimerMs / fadeDur));
      }
      return true;
    }
    return false;
  }

  function step(dtMs, state, snap = {}) {
    // Strict pause safety: zero allocations & zero DOM work when paused/modal/dragging/hidden
    if (!snap.running || dtMs <= 0) {
      return { movedCount: 0 };
    }
    const timeOfDay = snap.timeOfDay || 'morning';
    const safeDt = Math.min(dtMs, maxDtMs);
    syncAccumMs += safeDt;
    if (state !== lastSyncedState || timeOfDay !== lastSyncedTod || lastDescs.size === 0 || syncAccumMs >= 250) {
      syncActors(state, timeOfDay);
      lastSyncedState = state;
      lastSyncedTod = timeOfDay;
      syncAccumMs = 0;
    }

    const dtSec = safeDt / 1000;
    const speedNum = Number(snap.speed) || 1;
    const speedScale = speedNum >= 8 ? 1.55 : speedNum >= 4 ? 1.35 : speedNum >= 2 ? 1.18 : 1.0;
    const reduced = Boolean(checkReducedMotion());

    const descById = lastDescs;
    let movedCount = 0;

    for (const [id, a] of actors.entries()) {
      const desc = descById.get(id);
      if (!desc) continue;

      // Off-map actors stay completely idle & hidden until shift change
      if (a.state === 'off_map' && a.waypoints.length === 0) {
        continue;
      }

      if (a.staggerDelayMs > 0) {
        a.staggerDelayMs = Math.max(0, a.staggerDelayMs - safeDt);
        continue;
      }

      // Unhide right when commute_in starts walking in from off-map edge
      if (a.hidden && a.waypoints.length > 0) {
        a.hidden = false;
        applyActorDom(id, a);
      }

      // Active Back-Corridor Fade/Warp phase
      if (a.corridorPhase) {
        stepCorridor(a, safeDt, reduced);
        movedCount += 1;
        applyActorDom(id, a);
        continue;
      }

      // Active wait step (at F1 shop or Soi 9 sign)
      if (a.waypoints.length > 0 && a.waypoints[0].kind === 'wait') {
        const wp = a.waypoints[0];
        if (wp.facing) a.facing = wp.facing;
        if (a.waitTimerMs <= 0) {
          a.waitTimerMs = wp.durationMs || 1500;
        }
        a.waitTimerMs -= safeDt;
        if (a.waitTimerMs <= 0) {
          if (wp.onCompleteProp !== undefined) {
            a.carryProp = wp.onCompleteProp;
          }
          a.waypoints.shift();
          a.waitTimerMs = 0;
        }
        applyActorDom(id, a);
        continue;
      }

      // Active route waypoints
      if (a.waypoints.length > 0) {
        const wpBoost = Number.isFinite(a.waypoints[0]?.speedMul) ? a.waypoints[0].speedMul : 1;
        let remaining = baseSpeed * speedScale * (a.speedMul || 1) * wpBoost * dtSec;
        let stepped = false;

        while (remaining > 0 && a.waypoints.length > 0) {
          const wp = a.waypoints[0];

          if (wp.kind === 'corridor_warp') {
            a.waypoints.shift();
            a.corridorTarget = wp;
            a.corridorPhase = reduced ? 'wait' : 'fade_out';
            a.corridorTimerMs = reduced ? Math.max(0, wp.delayMs || 220) : CORRIDOR_FADE_MS;
            if (reduced) a.opacity = 0;
            stepped = true;
            break;
          }

          if (wp.kind === 'wait') {
            a.waitTimerMs = wp.durationMs || 1500;
            if (wp.facing) a.facing = wp.facing;
            stepped = true;
            break;
          }

          if (wp.kind === 'drop_prop') {
            a.carryProp = null;
            a.waypoints.shift();
            stepped = true;
            continue;
          }

          if (wp.kind === 'hide_off_map') {
            a.waypoints = [];
            a.state = 'off_map';
            a.mode = 'off_map';
            a.hidden = true;
            a.bobPhase = 0;
            stepped = true;
            break;
          }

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
          if (a.waypoints.length > 0 && !a.corridorPhase && a.waypoints[0].kind !== 'wait') {
            a.bobPhase += dtSec * 14 * (a.speedMul || 1);
          } else {
            a.bobPhase = 0;
            if (a.waypoints.length === 0 && !a.corridorPhase && a.state !== 'off_map') {
              a.state = 'room_idle';
              a.mode = 'idle';
            }
          }
          applyActorDom(id, a);
        }
        continue;
      }

      // Idle inside room: handle Night Sleep, Shady Night Sneak, F1 Errand, and Room Idle
      if (a.zone === 'room' && !a.desiredWorking) {
        // 1. Night behavior: shady_night_sneak OR settle near bed
        if (timeOfDay === 'night') {
          if (desc.hasSecretTrait) {
            a.sneakCooldownMs -= safeDt;
            if (a.sneakCooldownMs <= 0) {
              if (!anyActorSneaking()) {
                startNightSneakFor(a, desc, state);
                continue;
              }
              a.sneakCooldownMs = nextSneakDelayMs();
            }
          }
          if (!a.nightSettled && desc.bedPos) {
            a.nightSettled = true;
            if (Math.abs(a.x - desc.bedPos.x) >= 6) {
              setWaypoints(a, [{ x: desc.bedPos.x, y: desc.bedPos.y, floor: desc.floor, zone: 'room', kind: 'room' }], 'room_idle', 0.6);
              continue;
            }
          }
          continue;
        }

        // 2. Daytime / Evening: F1 or B1 Errand every 6..14s if F1 or B1 has at least 1 amenity
        const hasF1Targets = Array.isArray(desc.f1Targets) && desc.f1Targets.length > 0;
        const hasB1Targets = Array.isArray(desc.b1Targets) && desc.b1Targets.length > 0;
        if (hasF1Targets || hasB1Targets) {
          a.errandCooldownMs -= safeDt;
          if (a.errandCooldownMs <= 0) {
            if (rng.chance(0.55)) {
              if (hasB1Targets && (!hasF1Targets || rng.chance(0.45))) {
                startB1ErrandFor(a, desc, state);
              } else {
                startF1ErrandFor(a, desc, state);
              }
              continue;
            }
            a.errandCooldownMs = nextErrandDelayMs();
          }
        }

        // 3. Room Idle stroll within own room bounds every 4..9s
        a.roamCooldownMs -= safeDt;
        if (a.roamCooldownMs <= 0) {
          if (desc.roomBounds && desc.roomBounds.maxX - desc.roomBounds.minX > 10) {
            const { minX, maxX, y } = desc.roomBounds;
            const tx = minX + rng.next() * (maxX - minX);
            if (Math.abs(tx - a.x) >= 8) {
              setWaypoints(a, [{ x: tx, y, floor: desc.floor, zone: 'room', kind: 'room' }], 'room_idle', 0.72);
            }
          }
          a.roamCooldownMs = nextRoomIdleDelayMs(timeOfDay);
        }
      }
    }

    return { movedCount };
  }

  function triggerF1Errand(id, state, slotIdx = null) {
    const a = actors.get(id);
    const desc = lastDescs.get(id);
    if (!a || !desc || a.hidden) return false;
    a.staggerDelayMs = 0;
    return startF1ErrandFor(a, desc, state, slotIdx);
  }

  function triggerB1Errand(id, state, amenityId = null) {
    const a = actors.get(id);
    const desc = lastDescs.get(id);
    if (!a || !desc || a.hidden) return false;
    a.staggerDelayMs = 0;
    return startB1ErrandFor(a, desc, state, amenityId);
  }

  function triggerNightSneak(id, state) {
    const a = actors.get(id);
    const desc = lastDescs.get(id);
    if (!a || !desc || a.hidden) return false;
    a.staggerDelayMs = 0;
    return startNightSneakFor(a, desc, state);
  }

  function getActorSnapshot(id) {
    const a = actors.get(id);
    if (!a) return null;
    const dom = getActorDom(id);
    const parentLayer = dom?.outer?.parentNode?.getAttribute?.('id') || null;
    return {
      id: a.id,
      roomId: a.roomId,
      x: a.x,
      y: a.y,
      floor: a.floor,
      zone: a.zone,
      facing: a.facing,
      state: a.corridorPhase ? `corridor_${a.corridorPhase}` : a.state,
      mode: a.mode,
      opacity: a.opacity,
      hidden: a.hidden,
      carryProp: a.carryProp,
      parentLayer,
      commuteSide: a.commuteSide,
      desiredWorking: a.desiredWorking,
      remainingWaypoints: a.waypoints.length,
      corridorRemainingMs: a.corridorTimerMs,
      staggerRemainingMs: a.staggerDelayMs,
    };
  }

  function getAllActorSnapshots() {
    return Array.from(actors.keys()).map((id) => getActorSnapshot(id));
  }

  function reset() {
    actors.clear();
    domCache.clear();
    lastDescs.clear();
  }

  return {
    bindWorld,
    syncActors,
    step,
    triggerF1Errand,
    triggerB1Errand,
    triggerNightSneak,
    getActorSnapshot,
    getAllActorSnapshots,
    reset,
  };
}
