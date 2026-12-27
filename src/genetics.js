/**
 * Modular SVG+ Appearance Generator & Genetic Inheritance (Pure JS)
 * Anchor-based parts for 100x170 paper-cut characters + bust() crop.
 */

export const SKIN_PALETTES = Object.freeze([
  ['#f7d9c4', '#e3b89c'],
  ['#eac09e', '#d29e79'],
  ['#c9936c', '#aa744f'],
  ['#fde4d2', '#e9c4ac'],
]);

export const HAIR_COLORS = Object.freeze([
  '#2c221e', '#4b3428', '#6b442c', '#2a3342', '#7a3b2e', '#8c6d46',
]);

export const TOP_COLORS = Object.freeze([
  '#d95d47', '#356b6e', '#e5a93c', '#5b6fa6', '#7b8f59', '#b86b82', '#d4844a', '#4d5d6b',
]);

export const BOTTOM_COLORS = Object.freeze([
  '#384659', '#4a413a', '#5d6b56', '#6e5246', '#2f3a45', '#7b6a58',
]);

export const HEAD_SHAPES = Object.freeze(['oval', 'round', 'softSquare']);
export const HAIR_FRONT = Object.freeze(['short', 'side', 'fringe', 'spiky', 'parted']);
export const HAIR_BACK = Object.freeze(['none', 'bob', 'long', 'bun', 'pony']);
export const HEAD_ACCS = Object.freeze(['none', 'none', 'none', 'cap', 'headband', 'bow']);
export const PROPS = Object.freeze(['none', 'none', 'cup', 'bag', 'phone', 'broom']);

// v0.3.6: Single Source of Truth for gender-safe appearance parts
export const MALE_HAIR_FRONT = Object.freeze(['short', 'side', 'spiky', 'parted']);
export const FEMALE_HAIR_FRONT = Object.freeze(['side', 'fringe', 'parted']);
export const MALE_HAIR_BACK = Object.freeze(['none']);
export const FEMALE_HAIR_BACK = Object.freeze(['bob', 'long', 'bun', 'pony']);
export const MALE_HEAD_ACCS = Object.freeze(['none', 'none', 'none', 'cap']);
export const FEMALE_HEAD_ACCS = Object.freeze(['none', 'none', 'none', 'headband', 'bow', 'cap']);
export const FEMALE_ONLY_ACCS = Object.freeze(['bow', 'headband', 'clipin']);

export function normalizeGender(g, fallback = 'm') {
  if (g === 'f' || g === 'female') return 'f';
  if (g === 'm' || g === 'male') return 'm';
  return fallback === 'f' ? 'f' : 'm';
}

export function isLookConsistentWithGender(look, gender) {
  if (!look || typeof look !== 'object') return false;
  const g = normalizeGender(gender, 'm');
  if (look.gender !== g) return false;
  const accList = Array.isArray(look.acc) ? look.acc : (look.acc ? [look.acc] : []);
  if (g === 'm') {
    if (!MALE_HAIR_FRONT.includes(look.hair)) return false;
    if ((look.back || 'none') !== 'none') return false;
    if (Number(look.skirt) !== 0) return false;
    if (accList.some((a) => FEMALE_ONLY_ACCS.includes(a))) return false;
    return true;
  }
  // Female ('f')
  if (!FEMALE_HAIR_FRONT.includes(look.hair)) return false;
  if (!FEMALE_HAIR_BACK.includes(look.back)) return false;
  if (look.facialHair && look.facialHair !== 'none') return false;
  return true;
}

/**
 * Deterministically repair ONLY look parts that conflict with `gender`.
 * Never consumes rngState/hrRngState and preserves valid parts & skin/colors.
 */
export function sanitizeLookForGender(look, gender, stableHashNum = 0) {
  const g = normalizeGender(gender, 'm');
  const h = Math.abs(Math.floor(Number(stableHashNum) || 0));
  const src = look && typeof look === 'object' ? { ...look } : {
    skin: h % SKIN_PALETTES.length,
    head: HEAD_SHAPES[h % HEAD_SHAPES.length],
    hair: g === 'f' ? FEMALE_HAIR_FRONT[h % FEMALE_HAIR_FRONT.length] : MALE_HAIR_FRONT[h % MALE_HAIR_FRONT.length],
    back: g === 'f' ? FEMALE_HAIR_BACK[(h >>> 2) % FEMALE_HAIR_BACK.length] : 'none',
    hc: HAIR_COLORS[(h >>> 4) % HAIR_COLORS.length],
    top: TOP_COLORS[(h >>> 6) % TOP_COLORS.length],
    bottom: BOTTOM_COLORS[(h >>> 8) % BOTTOM_COLORS.length],
    skirt: g === 'f' && ((h >>> 10) % 2 === 0) ? 1 : 0,
    glasses: 0,
    acc: 'none',
    prop: 'none',
  };
  src.gender = g;
  if (g === 'm') {
    if (!MALE_HAIR_FRONT.includes(src.hair)) {
      src.hair = MALE_HAIR_FRONT[h % MALE_HAIR_FRONT.length];
    }
    src.back = 'none';
    src.skirt = 0;
    if (Array.isArray(src.acc)) {
      src.acc = src.acc.filter((a) => !FEMALE_ONLY_ACCS.includes(a));
    } else if (FEMALE_ONLY_ACCS.includes(src.acc)) {
      src.acc = 'none';
    }
  } else {
    if (!FEMALE_HAIR_FRONT.includes(src.hair)) {
      src.hair = FEMALE_HAIR_FRONT[h % FEMALE_HAIR_FRONT.length];
    }
    if (!FEMALE_HAIR_BACK.includes(src.back)) {
      src.back = FEMALE_HAIR_BACK[(h >>> 2) % FEMALE_HAIR_BACK.length];
    }
    if ('facialHair' in src) {
      delete src.facialHair;
    }
  }
  return src;
}

export function generateRandomLook(rng, gender = null) {
  const g = normalizeGender(gender, rng.chance(0.5) ? 'f' : 'm');
  const skin = rng.int(0, SKIN_PALETTES.length - 1);
  const head = rng.pick(HEAD_SHAPES);
  const hair = rng.pick(g === 'f' ? FEMALE_HAIR_FRONT : MALE_HAIR_FRONT);
  const back = g === 'f' ? rng.pick(FEMALE_HAIR_BACK) : 'none';
  const hc = rng.pick(HAIR_COLORS);
  const top = rng.pick(TOP_COLORS);
  const bottom = rng.pick(BOTTOM_COLORS);
  const skirt = g === 'f' ? (rng.chance(0.55) ? 1 : 0) : 0;
  const glasses = rng.chance(0.24) ? 1 : 0;
  const acc = rng.pick(g === 'f' ? FEMALE_HEAD_ACCS : MALE_HEAD_ACCS);
  const prop = rng.pick(PROPS);
  return { gender: g, skin, head, hair, back, hc, top, bottom, skirt, glasses, acc, prop };
}

export function inheritLook(parentA, parentB, rng, childGender = null) {
  const g = normalizeGender(childGender, rng.chance(0.5) ? 'f' : 'm');
  const a = parentA?.look || generateRandomLook(rng, 'm');
  const b = parentB?.look || generateRandomLook(rng, 'f');
  const pickAB = (ka, kb, pool, mutationRate = 0.12) => {
    const validCandidates = [ka, kb].filter((v) => pool.includes(v));
    if (validCandidates.length === 0 || rng.chance(mutationRate)) return rng.pick(pool);
    return validCandidates.length === 1 ? validCandidates[0] : (rng.chance(0.5) ? validCandidates[0] : validCandidates[1]);
  };
  const skinBlend = rng.chance(0.2)
    ? Math.round((a.skin + b.skin) / 2)
    : (rng.chance(0.5) ? a.skin : b.skin);

  const frontPool = g === 'f' ? FEMALE_HAIR_FRONT : MALE_HAIR_FRONT;
  const backPool = g === 'f' ? FEMALE_HAIR_BACK : MALE_HAIR_BACK;
  const accPool = g === 'f' ? FEMALE_HEAD_ACCS : MALE_HEAD_ACCS;

  return {
    gender: g,
    skin: Math.max(0, Math.min(SKIN_PALETTES.length - 1, skinBlend)),
    head: pickAB(a.head, b.head, HEAD_SHAPES, 0.1),
    hair: pickAB(a.hair, b.hair, frontPool, 0.2),
    back: g === 'f' ? pickAB(a.back, b.back, backPool, 0.25) : 'none',
    hc: pickAB(a.hc, b.hc, HAIR_COLORS, 0.1),
    top: rng.pick(TOP_COLORS),
    bottom: rng.pick(BOTTOM_COLORS),
    skirt: g === 'f' ? (rng.chance(0.55) ? 1 : 0) : 0,
    glasses: (a.glasses || b.glasses) ? (rng.chance(0.45) ? 1 : 0) : (rng.chance(0.1) ? 1 : 0),
    acc: rng.pick(accPool),
    prop: 'none',
  };
}

export function inheritSecretTrait(parentA, parentB, traitsData, rng) {
  let secretTrait = null;
  const parentSecrets = [parentA?.secretTrait, parentB?.secretTrait].filter(Boolean);
  if (parentSecrets.length > 0) {
    const candidateId = rng.pick(parentSecrets);
    const meta = (traitsData?.secretTraits || []).find((s) => s.id === candidateId);
    const chance = meta?.inheritChance ?? 0.35;
    if (rng.chance(chance)) {
      secretTrait = candidateId;
    }
  } else if ((traitsData?.secretTraits || []).length > 0 && rng.chance(0.05)) {
    secretTrait = rng.pick(traitsData.secretTraits).id;
  }
  return secretTrait;
}

export function inheritTraits(parentA, parentB, traitsData, rng, opts = {}) {
  const allowSecret = opts?.allowSecret !== false;
  const allNormal = traitsData?.traits || [];
  const normalPool = allNormal.map((t) => t.id);
  const habitIds = allNormal.filter((t) => t.layer === 'roomHabit').map((t) => t.id);
  const socialIds = allNormal.filter((t) => t.layer === 'socialTrait').map((t) => t.id);

  const parentPool = [
    ...(Array.isArray(parentA?.traits) ? parentA.traits : []),
    ...(Array.isArray(parentB?.traits) ? parentB.traits : []),
  ].filter((id) => normalPool.includes(id));

  const chosen = new Set();
  if (habitIds.length > 0 && socialIds.length > 0) {
    const parentHabits = parentPool.filter((id) => habitIds.includes(id));
    const parentSocials = parentPool.filter((id) => socialIds.includes(id));
    const h = parentHabits.length > 0 && rng.chance(0.7) ? rng.pick(parentHabits) : rng.pick(habitIds);
    const s = parentSocials.length > 0 && rng.chance(0.7) ? rng.pick(parentSocials) : rng.pick(socialIds);
    if (h) chosen.add(h);
    if (s) chosen.add(s);
  } else {
    if (parentPool.length > 0) chosen.add(rng.pick(parentPool));
    if (normalPool.length > 0 && (chosen.size === 0 || rng.chance(0.55))) {
      const second = rng.chance(0.5) && parentPool.length > 0
        ? rng.pick(parentPool)
        : rng.pick(normalPool);
      if (second) chosen.add(second);
    }
  }

  const secretTrait = allowSecret ? inheritSecretTrait(parentA, parentB, traitsData, rng) : null;

  return {
    traits: Array.from(chosen).slice(0, 2),
    secretTrait,
  };
}
