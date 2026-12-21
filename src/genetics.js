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

export function generateRandomLook(rng) {
  const skin = rng.int(0, SKIN_PALETTES.length - 1);
  const head = rng.pick(HEAD_SHAPES);
  const hair = rng.pick(HAIR_FRONT);
  const back = rng.pick(HAIR_BACK);
  const hc = rng.pick(HAIR_COLORS);
  const top = rng.pick(TOP_COLORS);
  const bottom = rng.pick(BOTTOM_COLORS);
  const skirt = rng.chance(0.38) ? 1 : 0;
  const glasses = rng.chance(0.24) ? 1 : 0;
  const acc = rng.pick(HEAD_ACCS);
  const prop = rng.pick(PROPS);
  return { skin, head, hair, back, hc, top, bottom, skirt, glasses, acc, prop };
}

export function inheritLook(parentA, parentB, rng) {
  const a = parentA?.look || generateRandomLook(rng);
  const b = parentB?.look || generateRandomLook(rng);
  const pickAB = (ka, kb, pool, mutationRate = 0.12) => {
    if (rng.chance(mutationRate)) return rng.pick(pool);
    return rng.chance(0.5) ? ka : kb;
  };
  const skinBlend = rng.chance(0.2)
    ? Math.round((a.skin + b.skin) / 2)
    : (rng.chance(0.5) ? a.skin : b.skin);

  return {
    skin: Math.max(0, Math.min(SKIN_PALETTES.length - 1, skinBlend)),
    head: pickAB(a.head, b.head, HEAD_SHAPES, 0.1),
    hair: pickAB(a.hair, b.hair, HAIR_FRONT, 0.2),
    back: pickAB(a.back, b.back, HAIR_BACK, 0.25),
    hc: pickAB(a.hc, b.hc, HAIR_COLORS, 0.1),
    top: rng.pick(TOP_COLORS),
    bottom: rng.pick(BOTTOM_COLORS),
    skirt: rng.chance(0.4) ? 1 : 0,
    glasses: (a.glasses || b.glasses) ? (rng.chance(0.45) ? 1 : 0) : (rng.chance(0.1) ? 1 : 0),
    acc: rng.pick(HEAD_ACCS),
    prop: 'none',
  };
}

export function inheritTraits(parentA, parentB, traitsData, rng) {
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

  return {
    traits: Array.from(chosen).slice(0, 2),
    secretTrait,
  };
}
