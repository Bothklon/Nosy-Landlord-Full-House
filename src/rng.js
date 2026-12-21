/**
 * 3-Tier Deterministic RNG + FNV-1a Hash
 * - rand: Core gameplay stream (persisted in save state)
 * - hr: Applicant / Genetics / Household stream (persisted separately so it never shifts event RNG)
 * - visualRand: Ephemeral visual/animation jitter (never touches save state)
 */

export function fnv1a(input) {
  const str = String(input ?? '');
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

export function fnv1aHex(input) {
  return fnv1a(input).toString(16).padStart(8, '0');
}

export function mulberry32Step(state) {
  const nextState = (state + 0x6d2b79f5) >>> 0;
  let t = Math.imul(nextState ^ (nextState >>> 15), 1 | nextState);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  const value = ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  return { state: nextState, value };
}

function makeStream(initialSeed) {
  let state = (Number.isFinite(initialSeed) ? initialSeed : fnv1a(initialSeed)) >>> 0;
  if (state === 0) state = 0x9e3779b9;

  function next() {
    const res = mulberry32Step(state);
    state = res.state;
    return res.value;
  }

  function int(min, max) {
    const lo = Math.ceil(min);
    const hi = Math.floor(max);
    if (hi <= lo) return lo;
    return lo + Math.floor(next() * (hi - lo + 1));
  }

  function chance(prob) {
    if (prob <= 0) return false;
    if (prob >= 1) return true;
    return next() < prob;
  }

  function pick(list) {
    if (!Array.isArray(list) || list.length === 0) return null;
    return list[Math.floor(next() * list.length)];
  }

  function getState() {
    return state >>> 0;
  }

  return { next, int, chance, pick, getState };
}

/** Layer 1: Core gameplay RNG */
export function createRand(seed = 1337) {
  return makeStream(seed);
}

/** Layer 2: HR / Applicants / Genetics RNG */
export function createHrRng(seed = 424242) {
  return makeStream((Number(seed) ^ 0x5bd1e995) >>> 0);
}

/** Layer 3: Visual / Animation RNG (never saved) */
export function createVisualRng(seed = 9001) {
  return makeStream((Number(seed) ^ 0xa5a5a5a5) >>> 0);
}
