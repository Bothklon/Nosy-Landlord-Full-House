/**
 * Living Papercraft Animation Controller (v0.3.14)
 * - Zero .innerHTML, Zero <filter>, Zero blur(), Zero backdrop-filter
 * - Zero RNG mutation (deterministic hash by personId / state only)
 * - Zero Baked Canvas rebake (operates solely on live SVG #actors-layer & CSS classes)
 * - Supports night sleep pose (pillow + high-contrast flat blanket + thick closed eyes + unflipped SVG Zzz),
 *   idle/walk/talk (banter speaker), happy/stressed moods, speed pacing,
 *   document.hidden pause, prefers-reduced-motion, and Settings toggle (nlfh_anim_prefs_v1).
 */

import { el } from './core/scene-kit.js';
import { AVATAR_SKIN_PALETTES } from './core/avatar-base.js';

export const ANIM_PREFS_KEY = 'nlfh_anim_prefs_v1';

const BLANKET_PALETTES = Object.freeze([
  { body: '#1E4D6B', hem: '#FFF5DC', stripe: '#D95C66' },
  { body: '#C94B57', hem: '#FFF5DC', stripe: '#E6B34B' },
  { body: '#C98A2B', hem: '#FFF5DC', stripe: '#1E4D6B' },
  { body: '#263B59', hem: '#F8E8C8', stripe: '#52A8B2' },
  { body: '#256A68', hem: '#FFF5DC', stripe: '#E6B34B' },
]);

function resolveSkinHex(skinVal) {
  if (typeof skinVal === 'string' && skinVal.startsWith('#')) return skinVal;
  const idx = Number.isInteger(skinVal) ? skinVal : 0;
  return (AVATAR_SKIN_PALETTES[idx] && AVATAR_SKIN_PALETTES[idx][0]) || '#f7d9c4';
}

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

const stageAnimStateCache = new WeakMap();

export function applyAnimPrefsToDom(stageEl, prefs, { hidden = false, speed = 1 } = {}) {
  if (!stageEl || !stageEl.classList) return;
  const enabled = prefs?.enabled !== false;
  const isHidden = Boolean(hidden);
  const scaleStr = String(computeSpeedAnimScale(speed));
  const prev = stageAnimStateCache.get(stageEl);
  if (prev && prev.enabled === enabled && prev.isHidden === isHidden && prev.scaleStr === scaleStr) {
    return;
  }
  stageAnimStateCache.set(stageEl, { enabled, isHidden, scaleStr });
  stageEl.classList.toggle('anim-off', !enabled);
  stageEl.classList.toggle('is-hidden', isHidden);
  if (stageEl.style && typeof stageEl.style.setProperty === 'function') {
    stageEl.style.setProperty('--anim-speed-scale', scaleStr);
  }
}

function buildSleepPillowNode() {
  const g = el('g', {
    class: 'actor-sleep-pillow',
    'pointer-events': 'none',
    display: 'none',
  });
  // Soft flat papercraft pillow behind the sleeping head
  g.appendChild(el('rect', {
    x: 2,
    y: 16,
    width: 96,
    height: 60,
    rx: 18,
    fill: '#FFF9EC',
    stroke: '#14233C',
    'stroke-width': 2.6,
  }));
  g.appendChild(el('path', {
    d: 'M14 48q36 9 72 0',
    fill: 'none',
    stroke: '#E3D0B2',
    'stroke-width': 2.4,
    'stroke-linecap': 'round',
  }));
  return g;
}

function buildSleepKitNode(person) {
  const pal = BLANKET_PALETTES[hashId(person?.id) % BLANKET_PALETTES.length];
  const skinCol = resolveSkinHex(person?.look?.skin);
  const g = el('g', {
    class: 'actor-sleep-kit',
    'pointer-events': 'none',
    display: 'none',
  });

  // 1. Flat papercraft closed sleeping eyes overlay (thick arcs clearly readable at 390px)
  g.appendChild(el('rect', { x: 30, y: 40, width: 40, height: 14, rx: 5, fill: skinCol }));
  g.appendChild(el('path', {
    d: 'M33 47q6.5 6.5 13 0M54 47q6.5 6.5 13 0',
    fill: 'none',
    stroke: '#14233C',
    'stroke-width': 3.8,
    'stroke-linecap': 'round',
  }));

  // 2. High-contrast flat papercraft tucked blanket covering lower body (fits cleanly inside room bounds)
  const blanket = el('g', { class: 'actor-sleep-blanket' });
  blanket.appendChild(el('rect', {
    x: 2,
    y: 80,
    width: 96,
    height: 66,
    rx: 16,
    fill: pal.body,
    stroke: '#14233C',
    'stroke-width': 2.8,
  }));
  // Accent quilt stripe across middle of blanket
  blanket.appendChild(el('rect', {
    x: 6,
    y: 112,
    width: 88,
    height: 12,
    rx: 4,
    fill: pal.stripe,
    opacity: 0.9,
  }));
  // Folded cream top cuff hem
  blanket.appendChild(el('rect', {
    x: 2,
    y: 74,
    width: 96,
    height: 20,
    rx: 8,
    fill: pal.hem,
    stroke: '#14233C',
    'stroke-width': 2.4,
  }));
  // Crisp papercraft quilt crease lines
  blanket.appendChild(el('path', {
    d: 'M16 102h68M16 134h68',
    fill: 'none',
    stroke: '#FFFDF7',
    'stroke-width': 2.2,
    'stroke-linecap': 'round',
    opacity: 0.42,
  }));
  g.appendChild(blanket);
  return g;
}

/**
 * Unflipped floating flat SVG "Z z z" attached directly to .paper-actor (outside .actor-flip)
 * so letters are never horizontally mirrored and always stay clear of the top-left Lv. pill.
 */
function buildSleepZzzNode() {
  const zzz = el('g', {
    class: 'actor-zzz-group',
    'pointer-events': 'none',
    display: 'none',
  });
  const zSpecs = [
    { cls: 'actor-zzz actor-zzz-1', x: 46, y: -96, size: 24, text: 'z' },
    { cls: 'actor-zzz actor-zzz-2', x: 68, y: -112, size: 30, text: 'Z' },
    { cls: 'actor-zzz actor-zzz-3', x: 92, y: -128, size: 36, text: 'Z' },
  ];
  for (const zs of zSpecs) {
    const t = el('text', {
      class: zs.cls,
      x: zs.x,
      y: zs.y,
      'font-size': zs.size,
      'font-weight': 900,
      'font-family': 'sans-serif',
      fill: '#FFE47A',
      stroke: '#14233C',
      'stroke-width': 4.4,
      'stroke-linejoin': 'round',
      'paint-order': 'stroke',
      'text-anchor': 'middle',
    });
    t.textContent = zs.text;
    zzz.appendChild(t);
  }
  return zzz;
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

const actorVisualCache = new WeakMap();

function getCachedActorEntry(worldEl, personId) {
  let map = actorVisualCache.get(worldEl);
  if (!map) {
    map = new Map();
    actorVisualCache.set(worldEl, map);
  }
  const existing = map.get(personId);
  if (existing && existing.actorNode && existing.actorNode.isConnected !== false) {
    return existing;
  }
  const actorNode = worldEl.querySelector(`.paper-actor[data-person-id="${personId}"]`);
  if (!actorNode || typeof actorNode.querySelector !== 'function') {
    map.delete(personId);
    return null;
  }
  const whoNode = actorNode.querySelector('.who');
  if (!whoNode) {
    map.delete(personId);
    return null;
  }
  const personWrap = whoNode.firstChild && typeof whoNode.firstChild.querySelector === 'function'
    ? whoNode.firstChild
    : null;
  const entry = {
    actorNode,
    whoNode,
    personWrap,
    sleepPillow: personWrap ? personWrap.querySelector('.actor-sleep-pillow') : null,
    sleepKit: personWrap ? personWrap.querySelector('.actor-sleep-kit') : null,
    stressFx: personWrap ? personWrap.querySelector('.actor-stress-fx') : null,
    zzzGroup: actorNode.querySelector('.actor-zzz-group'),
  };
  map.set(personId, entry);
  return entry;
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
    const entry = getCachedActorEntry(worldEl, p.id);
    if (!entry) continue;
    const { actorNode, whoNode, personWrap } = entry;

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

    // Lazily attach flat SVG sleep kit (pillow behind head, blanket+eyes in front) & stress FX
    if (personWrap) {
      if (resolved.showSleepKit && !entry.sleepPillow) {
        entry.sleepPillow = buildSleepPillowNode();
        if (typeof personWrap.insertBefore === 'function' && personWrap.firstChild) {
          personWrap.insertBefore(entry.sleepPillow, personWrap.firstChild);
        } else {
          personWrap.appendChild(entry.sleepPillow);
        }
      }
      if (entry.sleepPillow) {
        const wantDisp = resolved.showSleepKit ? 'inline' : 'none';
        if (entry.sleepPillow.getAttribute('display') !== wantDisp) {
          entry.sleepPillow.setAttribute('display', wantDisp);
        }
      }

      if (resolved.showSleepKit && !entry.sleepKit) {
        entry.sleepKit = buildSleepKitNode(p);
        personWrap.appendChild(entry.sleepKit);
      }
      if (entry.sleepKit) {
        const wantDisp = resolved.showSleepKit ? 'inline' : 'none';
        if (entry.sleepKit.getAttribute('display') !== wantDisp) {
          entry.sleepKit.setAttribute('display', wantDisp);
        }
      }

      if (resolved.showStressFx && !entry.stressFx) {
        entry.stressFx = buildStressFxNode();
        personWrap.appendChild(entry.stressFx);
      }
      if (entry.stressFx) {
        const wantDisp = resolved.showStressFx ? 'inline' : 'none';
        if (entry.stressFx.getAttribute('display') !== wantDisp) {
          entry.stressFx.setAttribute('display', wantDisp);
        }
      }
    }

    // Attach unflipped Z z z directly on .paper-actor (outside .actor-flip) so it never mirrors or collides with Lv. pill
    if (resolved.showSleepKit && !entry.zzzGroup) {
      entry.zzzGroup = buildSleepZzzNode();
      actorNode.appendChild(entry.zzzGroup);
    }
    if (entry.zzzGroup) {
      const wantDisp = resolved.showSleepKit ? 'inline' : 'none';
      if (entry.zzzGroup.getAttribute('display') !== wantDisp) {
        entry.zzzGroup.setAttribute('display', wantDisp);
      }
    }
  }
}
