/**
 * Living Papercraft Animation Controller (v0.3.13)
 * - Zero .innerHTML, Zero <filter>, Zero blur(), Zero backdrop-filter
 * - Zero RNG mutation (deterministic hash by personId / state only)
 * - Zero Baked Canvas rebake (operates solely on live SVG #actors-layer & CSS classes)
 * - Supports night sleep pose (flat blanket + closed eyes + floating SVG Zzz),
 *   idle/walk/talk (banter speaker), happy/stressed moods, speed pacing,
 *   document.hidden pause, prefers-reduced-motion, and Settings toggle (nlfh_anim_prefs_v1).
 */

import { el } from './core/scene-kit.js';

export const ANIM_PREFS_KEY = 'nlfh_anim_prefs_v1';

const BLANKET_PALETTES = Object.freeze([
  { body: '#D95C66', hem: '#F7E7C8' },
  { body: '#2A727E', hem: '#F4DFC4' },
  { body: '#D89B3C', hem: '#FFFDF7' },
  { body: '#6E7F5B', hem: '#F7EBD5' },
  { body: '#7A5980', hem: '#F6E4CE' },
]);

function hashId(str) {
  let h = 2166136261;
  const s = String(str || '');
  for (let i = 0; i < s.length; i += 1) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function prefersReducedMotion() {
  try {
    return typeof window !== 'undefined'
      && typeof window.matchMedia === 'function'
      && Boolean(window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  } catch {
    return false;
  }
}

export function loadAnimPrefs() {
  const defaultEnabled = !prefersReducedMotion();
  try {
    if (typeof localStorage === 'undefined' || typeof localStorage.getItem !== 'function') {
      return { enabled: defaultEnabled };
    }
    const raw = localStorage.getItem(ANIM_PREFS_KEY);
    if (!raw) return { enabled: defaultEnabled };
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed.enabled === 'boolean') {
      return { enabled: parsed.enabled };
    }
  } catch {
    // Restricted storage fallback
  }
  return { enabled: defaultEnabled };
}

export function saveAnimPrefs(prefs) {
  const clean = { enabled: Boolean(prefs?.enabled) };
  try {
    if (typeof localStorage !== 'undefined' && typeof localStorage.setItem === 'function') {
      localStorage.setItem(ANIM_PREFS_KEY, JSON.stringify(clean));
    }
  } catch {
    // Ignore QuotaExceeded / private mode storage errors
  }
  return clean;
}

/**
 * Smooth duration scale for 1x/2x/4x/8x so fast speeds stay pleasant (never strobes).
 */
export function computeSpeedAnimScale(speed = 1) {
  const s = Number(speed) || 1;
  if (s >= 8) return 0.72;
  if (s >= 4) return 0.78;
  if (s >= 2) return 0.88;
  return 1;
}

/**
 * Deterministic night sleep check:
 * Residents sleep at night when not working, EXCEPT night-shift or night_owl residents
 * who stay awake for realism.
 */
export function shouldPersonSleepAtNight(person, { timeOfDay = 'morning', isWorking = false } = {}) {
  if (timeOfDay !== 'night' || isWorking || !person) return false;
  if (person.shift === 'night') return false;
  if (Array.isArray(person.traits) && person.traits.includes('night_owl')) return false;
  return true;
}

/**
 * Pure deterministic pose resolver for a resident actor.
 */
export function resolveActorAnimPose(person, ctx = {}) {
  const {
    timeOfDay = 'morning',
    isWorking = false,
    isMoving = false,
    isPaused = false,
    isTalking = false,
    heat = 0,
    pageRisk = 0,
    isServerBoom = false,
    animEnabled = true,
  } = ctx;

  const sleeping = shouldPersonSleepAtNight(person, { timeOfDay, isWorking }) && !isMoving;
  if (sleeping) {
    return {
      pose: 'sleep',
      showSleepKit: true,
      showStressFx: false,
      animEnabled: Boolean(animEnabled),
    };
  }

  if (isTalking) {
    return {
      pose: 'talk',
      showSleepKit: false,
      showStressFx: false,
      animEnabled: Boolean(animEnabled),
    };
  }

  const moodVal = Number.isFinite(person?.mood) ? person.mood : 65;
  const stressed = moodVal <= 30 || heat >= 65 || pageRisk >= 65 || Boolean(isServerBoom);
  if (stressed) {
    return {
      pose: 'stressed',
      showSleepKit: false,
      showStressFx: !isPaused,
      animEnabled: Boolean(animEnabled),
    };
  }

  if (moodVal >= 78 && !isMoving) {
    return {
      pose: 'happy',
      showSleepKit: false,
      showStressFx: false,
      animEnabled: Boolean(animEnabled),
    };
  }

  if (isMoving && !isPaused) {
    return {
      pose: 'walk',
      showSleepKit: false,
      showStressFx: false,
      animEnabled: Boolean(animEnabled),
    };
  }

  return {
    pose: 'idle',
    showSleepKit: false,
    showStressFx: false,
    animEnabled: Boolean(animEnabled),
  };
}

export function applyAnimPrefsToDom(stageEl, prefs, { hidden = false, speed = 1 } = {}) {
  if (!stageEl || !stageEl.classList) return;
  const enabled = prefs?.enabled !== false;
  stageEl.classList.toggle('anim-off', !enabled);
  stageEl.classList.toggle('is-hidden', Boolean(hidden));
  if (stageEl.style && typeof stageEl.style.setProperty === 'function') {
    stageEl.style.setProperty('--anim-speed-scale', String(computeSpeedAnimScale(speed)));
  }
}

function buildSleepKitNode(person) {
  const pal = BLANKET_PALETTES[hashId(person?.id) % BLANKET_PALETTES.length];
  const skinCol = person?.look?.skin || '#F4C9A4';
  const g = el('g', {
    class: 'actor-sleep-kit',
    'pointer-events': 'none',
    display: 'none',
  });

  // 1. Flat papercraft closed sleeping eyes overlay (hides awake dots cleanly without rebuilding world)
  g.appendChild(el('rect', { x: 33, y: 42, width: 34, height: 11, rx: 4, fill: skinCol }));
  g.appendChild(el('path', {
    d: 'M36 48q4 3.5 8 0M56 48q4 3.5 8 0',
    fill: 'none',
    stroke: '#14233C',
    'stroke-width': 2.3,
    'stroke-linecap': 'round',
  }));

  // 2. Flat papercraft tucked blanket across lower body/bed (fits cleanly inside 100x170 actor bounds)
  const blanket = el('g', { class: 'actor-sleep-blanket' });
  blanket.appendChild(el('rect', {
    x: 10,
    y: 100,
    width: 80,
    height: 68,
    rx: 12,
    fill: pal.body,
    stroke: '#14233C',
    'stroke-width': 2.2,
  }));
  // Folded top cuff hem
  blanket.appendChild(el('rect', {
    x: 10,
    y: 96,
    width: 80,
    height: 15,
    rx: 6,
    fill: pal.hem,
    stroke: '#14233C',
    'stroke-width': 2,
  }));
  // Subtle papercraft crease lines
  blanket.appendChild(el('path', {
    d: 'M24 128h52M20 148h60',
    fill: 'none',
    stroke: '#FFFDF7',
    'stroke-width': 2,
    'stroke-linecap': 'round',
    opacity: 0.32,
  }));
  g.appendChild(blanket);

  // 3. Floating flat SVG "Z z z" above head (strictly pointer-events: none, zero emoji)
  const zzz = el('g', { class: 'actor-zzz-group', 'pointer-events': 'none' });
  const zSpecs = [
    { cls: 'actor-zzz actor-zzz-1', x: 74, y: 20, size: 17, text: 'z' },
    { cls: 'actor-zzz actor-zzz-2', x: 85, y: 4, size: 22, text: 'Z' },
    { cls: 'actor-zzz actor-zzz-3', x: 96, y: -14, size: 26, text: 'Z' },
  ];
  for (const zs of zSpecs) {
    const t = el('text', {
      class: zs.cls,
      x: zs.x,
      y: zs.y,
      'font-size': zs.size,
      'font-weight': 900,
      'font-family': 'sans-serif',
      fill: '#FFF6DC',
      stroke: '#14233C',
      'stroke-width': 2.4,
      'paint-order': 'stroke',
      'text-anchor': 'middle',
    });
    t.textContent = zs.text;
    zzz.appendChild(t);
  }
  g.appendChild(zzz);
  return g;
}

function buildStressFxNode() {
  const g = el('g', {
    class: 'actor-stress-fx',
    'pointer-events': 'none',
    display: 'none',
  });
  // Flat SVG sweat drop at right temple
  g.appendChild(el('path', {
    d: 'M76 26q6 9 0 15q-6-6 0-15z',
    fill: '#6CC9E8',
    stroke: '#14233C',
    'stroke-width': 1.6,
  }));
  g.appendChild(el('circle', { cx: 74.8, cy: 34, r: 1.5, fill: '#FFFDF7' }));
  // Flat SVG shock marks beside upper-left head
  g.appendChild(el('path', {
    d: 'M20 22l-8-7M17 32l-10-2',
    fill: 'none',
    stroke: '#D95C66',
    'stroke-width': 2.6,
    'stroke-linecap': 'round',
  }));
  return g;
}

/**
 * Synchronizes live actor poses (sleep + blanket + Zzz, talk, stressed, happy, walk, idle)
 * directly on existing .paper-actor nodes in #actors-layer.
 * NEVER rebuilds <g id="world"> or invalidates Baked Canvas @2x.
 */
export function syncActorAnimVisuals(worldEl, state, ctx = {}) {
  if (!worldEl || !state || typeof worldEl.querySelector !== 'function') return;
  const {
    timeOfDay = 'morning',
    isPaused = false,
    activeBanter = null,
    animEnabled = true,
  } = ctx;

  const speakingId = activeBanter
    ? (activeBanter.phase === 'B' ? activeBanter.speakerBId : activeBanter.speakerAId)
    : null;
  const isServerBoom = state.pendingEvent?.eventId === 'server_boom';
  const heat = Number(state.heat) || 0;
  const pageRisk = Number(state.pageRisk) || 0;

  for (const p of Object.values(state.persons || {})) {
    if (!p || p.status !== 'active') continue;
    const actorNode = worldEl.querySelector(`.paper-actor[data-person-id="${p.id}"]`);
    if (!actorNode || typeof actorNode.querySelector !== 'function') continue;
    const whoNode = actorNode.querySelector('.who');
    if (!whoNode) continue;

    const isWorking = actorNode.getAttribute('data-working') === '1';
    const isMoving = actorNode.getAttribute('data-moving') === '1';
    const isTalking = Boolean(speakingId && speakingId === p.id);

    const resolved = resolveActorAnimPose(p, {
      timeOfDay,
      isWorking,
      isMoving,
      isPaused,
      isTalking,
      heat,
      pageRisk,
      isServerBoom,
      animEnabled,
    });

    if (actorNode.getAttribute('data-pose') !== resolved.pose) {
      actorNode.setAttribute('data-pose', resolved.pose);
    }

    const legacyCls = resolved.pose === 'happy'
      ? 'bounce'
      : resolved.pose === 'stressed'
        ? 'annoyed'
        : resolved.pose === 'sleep'
          ? 'quiet'
          : 'idle';
    const nextWhoClass = `who ${legacyCls}`;
    if (whoNode.getAttribute('class') !== nextWhoClass) {
      whoNode.setAttribute('class', nextWhoClass);
    }

    // Lazily attach flat SVG sleep kit & stress FX inside the 100x170 character wrapper
    const personWrap = whoNode.firstChild;
    if (personWrap && typeof personWrap.querySelector === 'function') {
      let sleepKit = personWrap.querySelector('.actor-sleep-kit');
      if (resolved.showSleepKit && !sleepKit) {
        sleepKit = buildSleepKitNode(p);
        personWrap.appendChild(sleepKit);
      }
      if (sleepKit) {
        const wantDisp = resolved.showSleepKit ? 'inline' : 'none';
        if (sleepKit.getAttribute('display') !== wantDisp) {
          sleepKit.setAttribute('display', wantDisp);
        }
      }

      let stressFx = personWrap.querySelector('.actor-stress-fx');
      if (resolved.showStressFx && !stressFx) {
        stressFx = buildStressFxNode();
        personWrap.appendChild(stressFx);
      }
      if (stressFx) {
        const wantDisp = resolved.showStressFx ? 'inline' : 'none';
        if (stressFx.getAttribute('display') !== wantDisp) {
          stressFx.setAttribute('display', wantDisp);
        }
      }
    }
  }
}
