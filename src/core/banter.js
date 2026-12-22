/**
 * Ambient 2-Beat NPC Banter Controller (v0.3.x)
 * - Renders live SVG speech bubbles strictly inside dynamic #layer-banter (top of #world).
 * - Anchors every bubble (normal & secret) strictly to live actor coords (actor.x, actor.y - 44), never roomId.
 * - Includes a crisp downward speech-pointer tail aimed at the speaker's head with Auto-Clamp inside building bounds.
 * - NEVER touches Baked Canvas @2x or triggers computeStructureKey / DOM rebuilds.
 * - Zero .innerHTML, Zero <filter>, Zero blur(), Zero backdrop-filter, Zero emojis.
 * - Strict pause safety (pauses all timers when snap.running === false).
 */

const SVG_NS = 'http://www.w3.org/2000/svg';

export const BANTER_PHASE_A_MS = 2800;
export const BANTER_TOTAL_MS = 5800;
export const BANTER_SCAN_INTERVAL_MS = 1500;
export const BANTER_MAX_DIST_X = 140;
export const BANTER_COOLDOWN_MIN_MS = 6000;
export const BANTER_COOLDOWN_MAX_MS = 9000;
export const BANTER_HEAD_OFFSET_Y = 84;

function sEl(tag, attrs = {}) {
  const n = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v !== null && v !== undefined) n.setAttribute(k, String(v));
  }
  return n;
}

function defaultRng() {
  return {
    next() { return Math.random(); },
    int(min, max) { return min + Math.floor(Math.random() * (max - min + 1)); },
    pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; },
    chance(p) { return Math.random() < p; },
  };
}

function estimateBubbleWidth(text, isSecret) {
  const chars = Array.from(String(text || ''));
  // Thai combining marks (tone marks / above-below vowels) have ~0 advance width
  let visible = 0;
  for (const ch of chars) {
    const code = ch.codePointAt(0) || 0;
    const isCombining = (code >= 0x0E31 && code <= 0x0E3A) || (code >= 0x0E47 && code <= 0x0E4E);
    if (!isCombining) visible += 1;
  }
  const extraIcon = isSecret ? 18 : 0;
  return Math.max(76, Math.min(188, Math.round(visible * 6.4 + 24 + extraIcon)));
}

function resolveZoneGroup(actorSnap) {
  if (!actorSnap) return { groupKey: 'F1', category: 'F1' };
  const z = String(actorSnap.zone || '').toLowerCase();
  if (z === 'b1' || z === 'basement') return { groupKey: 'B1', category: 'B1' };
  if (z === 'r' || z === 'roof' || z === 'rooftop') return { groupKey: 'R', category: 'R' };
  if (z === 'street' || z === 'f1' || Number(actorSnap.floor) <= 1) {
    return { groupKey: 'F1', category: 'F1' };
  }
  const fl = Math.max(2, Math.floor(Number(actorSnap.floor) || 2));
  return { groupKey: `F${fl}`, category: 'corridor' };
}

function areFamilyRelated(pA, pB) {
  if (!pA || !pB) return false;
  if (pA.partnerId && pA.partnerId === pB.id) return true;
  if (pB.partnerId && pB.partnerId === pA.id) return true;
  if (Array.isArray(pA.parentIds) && pA.parentIds.includes(pB.id)) return true;
  if (Array.isArray(pB.parentIds) && pB.parentIds.includes(pA.id)) return true;
  if (pA.householdId && pA.householdId === pB.householdId) return true;
  return false;
}

/**
 * Small crisp inline SVG eavesdrop icon (ear + sound arcs, zero emojis, zero filters)
 */
function createEavesdropMiniIcon(x, y) {
  const g = sEl('g', { transform: `translate(${x} ${y})`, 'pointer-events': 'none' });
  g.appendChild(sEl('circle', { cx: 6, cy: 6, r: 5.6, fill: '#C94A38' }));
  // Stylized ear / listen curve inside badge
  g.appendChild(sEl('path', {
    d: 'M4.8 4.4 C5.4 3.4 7.2 3.4 7.6 4.6 C7.9 5.5 7.2 6.2 6.8 6.8 C6.5 7.3 6.5 8.1 5.7 8.4 C5.1 8.6 4.5 8.2 4.4 7.7',
    fill: 'none',
    stroke: '#FFFDF7',
    'stroke-width': 1.3,
    'stroke-linecap': 'round',
  }));
  g.appendChild(sEl('path', {
    d: 'M8.7 4.5 C9.4 5.3 9.4 6.7 8.7 7.5',
    fill: 'none',
    stroke: '#FFF4D2',
    'stroke-width': 1.1,
    'stroke-linecap': 'round',
  }));
  return g;
}

function buildBubbleNode(text, isSecret, eavesdropped) {
  const bubbleW = estimateBubbleWidth(text, isSecret);
  const bubbleH = 28;
  // Scale-safe SVG touch hitbox (>= 44x44px even at ~0.62x mobile play camera zoom)
  const hitW = Math.max(78, bubbleW + 16);
  const hitH = Math.max(72, bubbleH + 46);

  const g = sEl('g', {
    class: isSecret ? 'banter-bubble banter-bubble-secret' : 'banter-bubble',
    'data-banter-secret': isSecret ? '1' : '0',
    'data-banter-eavesdropped': eavesdropped ? '1' : '0',
    'data-act': eavesdropped ? null : 'eavesdropBanter',
    style: eavesdropped ? 'pointer-events:none;opacity:0.78' : 'cursor:pointer',
  });

  // Invisible 44x44+ mobile touch hitbox covering the bubble cleanly
  g.appendChild(sEl('rect', {
    class: 'banter-hitbox',
    x: (-hitW / 2).toFixed(1),
    y: (-bubbleH - 12 - (hitH - (bubbleH + 12)) / 2).toFixed(1),
    width: hitW.toFixed(1),
    height: hitH.toFixed(1),
    rx: 8,
    fill: 'transparent',
  }));

  // Drop shadow shape (pure SVG offset rect, zero <filter>/blur)
  g.appendChild(sEl('rect', {
    x: (-bubbleW / 2 + 1.5).toFixed(1),
    y: (-bubbleH - 4.5).toFixed(1),
    width: bubbleW.toFixed(1),
    height: bubbleH,
    rx: 8,
    fill: '#14233C',
    opacity: 0.18,
    'pointer-events': 'none',
  }));

  // Main pill body
  const bgFill = isSecret ? '#FFF4D2' : '#FFFDF7';
  const strokeCol = isSecret ? '#C94A38' : '#2E435A';
  g.appendChild(sEl('rect', {
    class: 'banter-pill',
    x: (-bubbleW / 2).toFixed(1),
    y: (-bubbleH - 6).toFixed(1),
    width: bubbleW.toFixed(1),
    height: bubbleH,
    rx: 8,
    fill: bgFill,
    stroke: strokeCol,
    'stroke-width': isSecret ? 1.8 : 1.4,
    'pointer-events': 'none',
  }));

  // Speech pointer tail group (shifted dynamically if bubble is clamped near building edges)
  const tailGroup = sEl('g', {
    class: 'banter-tail',
    transform: 'translate(0 0)',
    'pointer-events': 'none',
  });
  tailGroup.appendChild(sEl('polygon', {
    class: 'banter-tail-poly',
    points: '-5.5,-6.8 5.5,-6.8 0,10.5',
    fill: bgFill,
    stroke: strokeCol,
    'stroke-width': isSecret ? 1.5 : 1.2,
    'stroke-linejoin': 'round',
  }));
  // Mask top seam of tail cleanly into the pill body
  tailGroup.appendChild(sEl('rect', {
    x: -6,
    y: -8.6,
    width: 12,
    height: 3.2,
    fill: bgFill,
  }));
  g.appendChild(tailGroup);

  if (isSecret) {
    g.appendChild(createEavesdropMiniIcon((-bubbleW / 2 + 6).toFixed(1), (-bubbleH + 2).toFixed(1)));
  }

  const label = sEl('text', {
    x: isSecret ? 7 : 0,
    y: (-bubbleH / 2 - 1.5).toFixed(1),
    'text-anchor': 'middle',
    'font-size': 11,
    'font-weight': 700,
    fill: isSecret ? '#7A2014' : '#14233C',
    'pointer-events': 'none',
  });
  label.textContent = String(text || '');
  g.appendChild(label);

  return { g, tailGroup, bubbleW, bubbleH };
}

export function createBanterController(worldEl, opts = {}) {
  const actorMotion = opts.actorMotion || null;
  const rng = opts.visRng || defaultRng();
  const getBanterPairs = typeof opts.getBanterPairs === 'function' ? opts.getBanterPairs : () => [];
  const getBuildingBounds = typeof opts.getBuildingBounds === 'function'
    ? opts.getBuildingBounds
    : () => ({ minX: 30, maxX: 834 });

  let rootEl = worldEl;
  let layerEl = null;
  let active = null;
  let cooldownMs = 2500;
  let scanAccumMs = 0;

  function ensureLayer() {
    if (!rootEl || typeof rootEl.querySelector !== 'function') return null;
    if (layerEl && layerEl.parentNode === rootEl) return layerEl;
    let existing = rootEl.querySelector('#layer-banter');
    if (!existing && typeof document !== 'undefined' && typeof document.createElementNS === 'function') {
      existing = sEl('g', { id: 'layer-banter', class: 'layer-banter' });
      rootEl.appendChild(existing);
    }
    layerEl = existing || null;
    return layerEl;
  }

  function clearLayerDom() {
    const lay = ensureLayer();
    if (!lay) return;
    while (lay.firstChild) lay.removeChild(lay.firstChild);
  }

  function bindWorld(nextWorldEl) {
    rootEl = nextWorldEl;
    layerEl = null;
    ensureLayer();
    if (active) {
      renderActivePhase();
    }
  }

  function clampBubbleX(rawX, bubbleW, state) {
    const b = getBuildingBounds(state);
    const minX = (Number.isFinite(b?.minX) ? b.minX : 30) + bubbleW / 2 + 4;
    const maxX = (Number.isFinite(b?.maxX) ? b.maxX : 834) - bubbleW / 2 - 4;
    if (minX >= maxX) return rawX;
    return Math.max(minX, Math.min(maxX, rawX));
  }

  function pickBanterPair(state, pA, pB, zoneCategory, weather) {
    const pairs = getBanterPairs() || [];
    if (!Array.isArray(pairs) || pairs.length === 0) return null;

    const hasUnrevealedSecret = Boolean(
      (pA && pA.secretTrait && !pA.hiddenRevealed) ||
      (pB && pB.secretTrait && !pB.hiddenRevealed)
    );
    const hasActiveMole = Boolean(state?.moleRoomId);

    // 45% chance for gossip_secret when either speaker has an unrevealed secretTrait or moleRoomId is active
    if ((hasUnrevealedSecret || hasActiveMole) && rng.chance(0.45)) {
      const secretPool = pairs.filter((p) => p && (p.category === 'gossip_secret' || p.secret));
      if (secretPool.length > 0) return rng.pick(secretPool);
    }

    // Context dialogues: rain, family, or active building staff
    const contextPool = [];
    if (weather === 'rain') {
      contextPool.push(...pairs.filter((p) => p && p.category === 'context' && p.context === 'rain'));
    }
    if (areFamilyRelated(pA, pB)) {
      contextPool.push(...pairs.filter((p) => p && p.category === 'context' && p.context === 'family'));
    }
    if (state?.staff?.guard) {
      contextPool.push(...pairs.filter((p) => p && p.category === 'context' && p.context === 'staff_guard'));
    }
    if (state?.staff?.maid) {
      contextPool.push(...pairs.filter((p) => p && p.category === 'context' && p.context === 'staff_maid'));
    }
    if (contextPool.length > 0 && rng.chance(0.35)) {
      return rng.pick(contextPool);
    }

    // Zone-specific pool (B1 / F1 / R / corridor)
    const zonePool = pairs.filter((p) => p && p.category === zoneCategory);
    if (zonePool.length > 0) return rng.pick(zonePool);

    // Fallback to any non-secret pair
    const normalPool = pairs.filter((p) => p && !p.secret);
    return normalPool.length > 0 ? rng.pick(normalPool) : rng.pick(pairs);
  }

  function renderActivePhase(stateRef = null) {
    clearLayerDom();
    const lay = ensureLayer();
    if (!lay || !active) return;

    const isPhaseA = active.phase === 'A';
    const text = isPhaseA ? active.pair.lineA : active.pair.lineB;
    const { g, tailGroup, bubbleW, bubbleH } = buildBubbleNode(text, active.isSecret, active.eavesdropped);
    active.currentNode = g;
    active.currentTail = tailGroup;
    active.currentW = bubbleW;
    active.currentH = bubbleH;
    lay.appendChild(g);
    updateActivePosition(stateRef);
  }

  function resolveLiveActorCoords(speakerId) {
    const snap = actorMotion?.getActorSnapshot?.(speakerId) || null;
    if (snap && !snap.hidden && Number.isFinite(snap.x) && Number.isFinite(snap.y)) {
      return { x: snap.x, y: snap.y };
    }
    return null;
  }

  function updateActivePosition(stateRef = null) {
    if (!active || !active.currentNode) return;
    const speakerId = active.phase === 'A' ? active.speakerAId : active.speakerBId;
    const live = resolveLiveActorCoords(speakerId);
    if (live) {
      if (active.phase === 'A') {
        active.lastAX = live.x;
        active.lastAY = live.y;
      } else {
        active.lastBX = live.x;
        active.lastBY = live.y;
      }
    }
    const rawX = active.phase === 'A' ? active.lastAX : active.lastBX;
    const rawY = active.phase === 'A' ? active.lastAY : active.lastBY;
    const bubbleW = active.currentW || 120;
    const clampedX = clampBubbleX(rawX, bubbleW, stateRef);
    // Anchor strictly above live actor's head & room Lv. header pill (never covering eyes/face or Lv. badges)
    const bubbleY = rawY - BANTER_HEAD_OFFSET_Y;
    active.lastRenderX = clampedX;
    active.lastRenderY = bubbleY;
    active.currentNode.setAttribute('transform', `translate(${clampedX.toFixed(1)} ${bubbleY.toFixed(1)})`);
    if (active.currentTail) {
      const maxShift = Math.max(0, bubbleW / 2 - 14);
      const tailShiftX = Math.max(-maxShift, Math.min(maxShift, rawX - clampedX));
      active.currentTail.setAttribute('transform', `translate(${tailShiftX.toFixed(1)} 0)`);
    }
  }

  function startBanter(state, actorA, actorB, zoneCategory, pair) {
    if (!pair) return false;
    const liveA = resolveLiveActorCoords(actorA?.id);
    const liveB = resolveLiveActorCoords(actorB?.id);
    const ax = liveA ? liveA.x : (Number.isFinite(actorA?.x) ? actorA.x : 180);
    const ay = liveA ? liveA.y : (Number.isFinite(actorA?.y) ? actorA.y : 200);
    const bx = liveB ? liveB.x : (Number.isFinite(actorB?.x) ? actorB.x : 250);
    const by = liveB ? liveB.y : (Number.isFinite(actorB?.y) ? actorB.y : 200);
    active = {
      id: `ban_${Date.now()}_${rng.int(100, 999)}`,
      pair,
      speakerAId: actorA.id,
      speakerBId: actorB.id,
      zone: zoneCategory,
      isSecret: Boolean(pair.secret || pair.category === 'gossip_secret'),
      elapsedMs: 0,
      phase: 'A',
      eavesdropped: false,
      lastAX: ax,
      lastAY: ay,
      lastBX: bx,
      lastBY: by,
      lastRenderX: ax,
      lastRenderY: ay - BANTER_HEAD_OFFSET_Y,
      currentNode: null,
      currentTail: null,
      currentW: 120,
      currentH: 26,
    };
    renderActivePhase(state);
    return true;
  }

  function trySpawnBanter(state, weather) {
    if (!actorMotion || typeof actorMotion.getAllActorSnapshots !== 'function') return false;
    const snaps = (actorMotion.getAllActorSnapshots() || []).filter((a) => a && !a.hidden && a.state !== 'off_map');
    if (snaps.length < 2) return false;

    const groups = new Map();
    for (const a of snaps) {
      const { groupKey, category } = resolveZoneGroup(a);
      if (!groups.has(groupKey)) groups.set(groupKey, { category, list: [] });
      groups.get(groupKey).list.push(a);
    }

    const candidates = [];
    for (const { category, list } of groups.values()) {
      if (list.length < 2) continue;
      for (let i = 0; i < list.length; i += 1) {
        for (let j = i + 1; j < list.length; j += 1) {
          const dist = Math.abs(list[i].x - list[j].x);
          if (dist <= BANTER_MAX_DIST_X) {
            candidates.push({ a: list[i], b: list[j], category });
          }
        }
      }
    }

    if (candidates.length === 0) return false;
    const chosen = rng.pick(candidates);
    const pA = state?.persons?.[chosen.a.id] || null;
    const pB = state?.persons?.[chosen.b.id] || null;
    const pair = pickBanterPair(state, pA, pB, chosen.category, weather);
    if (!pair) return false;
    return startBanter(state, chosen.a, chosen.b, chosen.category, pair);
  }

  function step(dtMs, state, snap = {}) {
    ensureLayer();
    // Strict pause safety: freeze timers when game is paused
    if (!snap.running || dtMs <= 0) return { active: Boolean(active) };
    const safeDt = Math.min(dtMs, 100);

    if (active) {
      active.elapsedMs += safeDt;
      if (active.elapsedMs >= BANTER_TOTAL_MS) {
        clearLayerDom();
        active = null;
        cooldownMs = BANTER_COOLDOWN_MIN_MS + rng.int(0, BANTER_COOLDOWN_MAX_MS - BANTER_COOLDOWN_MIN_MS);
        return { active: false };
      }
      const nextPhase = active.elapsedMs < BANTER_PHASE_A_MS ? 'A' : 'B';
      if (nextPhase !== active.phase) {
        active.phase = nextPhase;
        renderActivePhase(state);
      } else {
        updateActivePosition(state);
      }
      return { active: true, phase: active.phase };
    }

    if (cooldownMs > 0) {
      cooldownMs = Math.max(0, cooldownMs - safeDt);
      return { active: false };
    }

    scanAccumMs += safeDt;
    if (scanAccumMs >= BANTER_SCAN_INTERVAL_MS) {
      scanAccumMs = 0;
      const weather = snap.weather || 'clear';
      trySpawnBanter(state, weather);
    }
    return { active: Boolean(active) };
  }

  function markEavesdropped() {
    if (!active || active.eavesdropped) return false;
    active.eavesdropped = true;
    if (active.currentNode) {
      active.currentNode.removeAttribute('data-act');
      active.currentNode.setAttribute('data-banter-eavesdropped', '1');
      active.currentNode.setAttribute('style', 'pointer-events:none;opacity:0.78');
    }
    return true;
  }

  function getActiveBanter() {
    if (!active) return null;
    return {
      id: active.id,
      speakerAId: active.speakerAId,
      speakerBId: active.speakerBId,
      zone: active.zone,
      isSecret: active.isSecret,
      lineA: active.pair.lineA,
      lineB: active.pair.lineB,
      phase: active.phase,
      elapsedMs: active.elapsedMs,
      eavesdropped: active.eavesdropped,
      x: active.lastRenderX,
      y: active.lastRenderY,
    };
  }

  function forceStartBanter(state, forceOpts = {}) {
    const pairs = getBanterPairs() || [];
    let pair = null;
    if (forceOpts.pairId) {
      pair = pairs.find((p) => p && p.id === forceOpts.pairId) || null;
    }
    if (!pair && forceOpts.category) {
      const pool = pairs.filter((p) => p && p.category === forceOpts.category);
      if (pool.length > 0) pair = pool[0];
    }
    if (!pair && forceOpts.secret) {
      const pool = pairs.filter((p) => p && p.secret);
      if (pool.length > 0) pair = pool[0];
    }
    if (!pair) pair = pairs[0] || null;
    if (!pair) return false;

    const snaps = (actorMotion?.getAllActorSnapshots?.() || []).filter((a) => a && !a.hidden);
    const zoneFilter = forceOpts.zone ? String(forceOpts.zone).toUpperCase() : null;
    const matchingSnaps = zoneFilter
      ? snaps.filter((a) => resolveZoneGroup(a).groupKey === zoneFilter)
      : snaps;
    const poolSnaps = matchingSnaps.length >= 2 ? matchingSnaps : snaps;
    const aA = forceOpts.actorA || poolSnaps[0] || { id: 'p_a', x: 240, y: 260, floor: 1, zone: 'f1' };
    const aB = forceOpts.actorB || poolSnaps[1] || poolSnaps[0] || { id: 'p_b', x: 320, y: 260, floor: 1, zone: 'f1' };
    const zoneCat = forceOpts.zone || resolveZoneGroup(aA).category || pair.category || 'F1';
    cooldownMs = 0;
    const ok = startBanter(state, aA, aB, zoneCat, pair);
    if (ok && forceOpts.phase === 'B') {
      active.elapsedMs = BANTER_PHASE_A_MS + 100;
      active.phase = 'B';
      renderActivePhase(state);
    }
    return ok;
  }

  function clear() {
    clearLayerDom();
    active = null;
    scanAccumMs = 0;
  }

  return {
    bindWorld,
    step,
    markEavesdropped,
    getActiveBanter,
    forceStartBanter,
    clear,
  };
}
