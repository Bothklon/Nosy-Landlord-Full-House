/**
 * "เรื่องลับในหอ" rules (pure functions: no DOM, no RNG stream).
 * A story is either a scene that happens at once, or a case: clues first, then a talk or a leak.
 * Texts and effect numbers live in data/secrets.json; engine.js applies the effects.
 */
import { fillSoiText, castSoiArc, isSoiCastIntact, getSoiCastRooms } from './soi.js';

export const EMPTY_SECRETS_DATA = Object.freeze({ flirt: {}, spots: [], clues: {}, wrong: [], props: {}, stories: [], scenes: [] });
export const LOOKS_PER_WEEK = 2;
export const CASE_WEEKS = 3;
export const STORY_REPEAT_WEEKS = 24;
export const FEUD_WEEKS = 4;
export const SOOTHE_COST = 500;
export const PICKUP_WEEKS = 3;
export const MAX_WATCHERS = 6;
export const MAX_CAUGHT = 6;
const FIRST_WEEK = 6;
const DECOYS = 3;
const FLIRT_ONE_IN = 8;

const num = (v, d = 0) => (Number.isFinite(Number(v)) ? Number(v) : d);
const whole = (v) => Math.max(0, Math.floor(num(v)));
const isKey = (x) => typeof x === 'string' && /^[a-zA-Z0-9_.-]{1,64}$/.test(x);
const bound = (v, max) => Math.min(max, whole(v));

/** FNV-1a: stable picks that leave the saved RNG streams alone. */
export function secretHash(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i += 1) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  h = Math.imul(h ^ (h >>> 15), 2246822507);
  return (h ^ (h >>> 13)) >>> 0;
}

// ---------------------------------------------------------------------------
// Saved state
// ---------------------------------------------------------------------------

export function createSecretsState() {
  return {
    case: null, nextWeek: 0, storyWeeks: {}, endings: {}, flirts: {}, feuds: [], pickup: null, lost: {}, solved: 0, wrong: 0,
  };
}

function weekMap(raw) {
  const out = {};
  for (const [k, v] of Object.entries(raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {})) {
    if (isKey(k) && whole(v) > 0) out[k] = whole(v);
  }
  return out;
}

const keyList = (raw, max) => [...new Set((Array.isArray(raw) ? raw : []).filter(isKey))].slice(0, max);

function normalizeCast(raw) {
  const cast = {};
  for (const k of ['aId', 'bId', 'cId']) if (isKey(raw?.[k])) cast[k] = raw[k];
  return cast;
}

function normalizeCase(raw) {
  if (!raw || typeof raw !== 'object' || !isKey(raw.id) || !isKey(raw.cast?.aId)) return null;
  const suspects = keyList(raw.suspects, DECOYS + 1);
  if (!suspects.includes(raw.cast.aId)) return null;
  return {
    id: raw.id,
    cast: normalizeCast(raw.cast),
    suspects,
    found: keyList(raw.found, 5),
    cleared: keyList(raw.cleared, DECOYS),
    looks: bound(raw.looks, LOOKS_PER_WEEK),
    startWeek: whole(raw.startWeek),
    leakWeek: whole(raw.leakWeek),
  };
}

export function normalizeSecretsState(raw) {
  const out = createSecretsState();
  if (!raw || typeof raw !== 'object') return out;
  out.case = normalizeCase(raw.case);
  out.nextWeek = whole(raw.nextWeek);
  out.storyWeeks = weekMap(raw.storyWeeks);
  out.endings = weekMap(raw.endings);
  out.lost = weekMap(raw.lost);
  for (const [id, f] of Object.entries(raw.flirts && typeof raw.flirts === 'object' ? raw.flirts : {})) {
    if (isKey(id) && f && typeof f === 'object') out.flirts[id] = { level: bound(f.level, 2), reformed: Boolean(f.reformed) };
  }
  out.feuds = (Array.isArray(raw.feuds) ? raw.feuds : [])
    .filter((x) => isKey(x?.aId) && isKey(x?.bId) && whole(x.until) > 0)
    .slice(0, 4)
    .map((x) => ({ aId: x.aId, bId: x.bId, until: whole(x.until) }));
  const items = keyList(raw.pickup?.items, 4);
  if (items.length > 0) out.pickup = { until: whole(raw.pickup.until), floor: Math.max(1, whole(raw.pickup.floor)), items };
  out.solved = whole(raw.solved);
  out.wrong = whole(raw.wrong);
  return out;
}

export const getSecrets = (state) => state?.secrets || createSecretsState();

export function isSecretsUntouched(secrets) {
  return JSON.stringify(normalizeSecretsState(secrets)) === JSON.stringify(createSecretsState());
}

// ---------------------------------------------------------------------------
// People
// ---------------------------------------------------------------------------

const personOf = (state, id) => state?.persons?.[id] || null;
const isAdult = (p) => Boolean(p) && p.status === 'active' && Boolean(p.householdId) && num(p.age) >= 20;

export function getAdults(state) {
  return Object.values(state?.persons || {}).filter(isAdult).sort((x, y) => String(x.id).localeCompare(String(y.id)));
}

export function roomOfPerson(state, personId) {
  const hh = state?.households?.[personOf(state, personId)?.householdId];
  return hh?.roomId ? state.rooms?.[hh.roomId] || null : null;
}

function isRelated(a, b) {
  const pa = a.parentIds || [];
  const pb = b.parentIds || [];
  return pa.includes(b.id) || pb.includes(a.id) || pa.some((id) => pb.includes(id));
}

/** Born flirts: decided by the name, so an applicant and the tenant they become always agree. Never guests. */
export function isFlirt(state, person) {
  if (!person || num(person.age) < 20 || person.vipId) return false;
  return secretHash(`${state?.seed}:flirt:${person.name}`) % FLIRT_ONE_IN === 0;
}

export const isReformed = (state, person) => Boolean(getSecrets(state).flirts[person?.id]?.reformed);

/** The player learns it from the interview answer or from the first story about them. */
export function isKnownFlirt(state, person, data) {
  if (!isFlirt(state, person)) return false;
  return Boolean(getSecrets(state).flirts[person.id]) || (person.interviewNotes || []).includes(data?.flirt?.note);
}

/** The answer that gives a flirt away, or null. A darker secret keeps its own answer. */
export function getFlirtAnswer(state, applicant, topicId, data) {
  if (topicId !== 'occupants_pets' || applicant?.secretTrait || !data?.flirt?.answer || !isFlirt(state, applicant)) return null;
  return { text: data.flirt.answer, tell: 'shifty', isLie: false, note: data.flirt.note };
}

// ---------------------------------------------------------------------------
// Casting
// ---------------------------------------------------------------------------

function isPair(state, { aId, bId }) {
  const a = personOf(state, aId);
  const b = personOf(state, bId);
  if (!isAdult(a) || !isAdult(b) || a.id === b.id || isRelated(a, b)) return false;
  const ra = roomOfPerson(state, aId);
  const rb = roomOfPerson(state, bId);
  return Boolean(ra && rb && ra.id !== rb.id);
}

const isSingle = (state, id) => !personOf(state, id)?.partnerId;

const CASTS = {
  solo: (state, cast) => isAdult(personOf(state, cast.aId)) && Boolean(roomOfPerson(state, cast.aId)),
  pair: isPair,
  crush: (state, cast) => isPair(state, cast) && isSingle(state, cast.aId) && isSingle(state, cast.bId),
  parking: (state, cast) => isPair(state, cast) && Boolean(personOf(state, cast.aId).vehicleType && personOf(state, cast.bId).vehicleType),
  /** a dates b and c at the same time. All three live apart and are single, so nobody's marriage is at stake. */
  flirt(state, cast) {
    const { aId, bId, cId } = cast;
    const a = personOf(state, aId);
    return isPair(state, { aId, bId }) && isPair(state, { aId, bId: cId }) && isPair(state, { aId: bId, bId: cId })
      && [aId, bId, cId].every((id) => isSingle(state, id)) && isFlirt(state, a) && !isReformed(state, a);
  },
};

export function isSecretCastValid(state, story, cast) {
  if (story.cast === 'affair') return isSoiCastIntact(state, { cast: 'affair' }, cast);
  return Boolean(cast && CASTS[story.cast]?.(state, cast));
}

function castStory(state, story, hash) {
  if (story.cast === 'affair') return castSoiArc(state, { cast: 'affair' }, hash);
  const adults = getAdults(state);
  if (adults.length === 0) return null;
  // Starts at a hashed place and takes the first group that fits
  const turn = (list, by) => list.map((_, i) => list[(i + by) % list.length]);
  const order = turn(adults, hash % adults.length);
  if (story.cast === 'solo') return order.map((p) => ({ aId: p.id })).find((x) => CASTS.solo(state, x)) || null;
  const others = turn(order, 1 + ((hash >>> 8) % adults.length));
  if (story.cast === 'flirt') {
    const level = (p) => num(getSecrets(state).flirts[p.id]?.level);
    for (const a of order.filter((p) => isFlirt(state, p) && level(p) === story.flirtLevel)) {
      const dates = others.filter((p) => isPair(state, { aId: a.id, bId: p.id }) && isSingle(state, p.id));
      for (const b of dates) {
        const c = dates.find((p) => CASTS.flirt(state, { aId: a.id, bId: b.id, cId: p.id }));
        if (c) return { aId: a.id, bId: b.id, cId: c.id };
      }
    }
    return null;
  }
  for (const a of order) {
    const b = others.find((p) => CASTS[story.cast](state, { aId: a.id, bId: p.id }));
    if (b) return { aId: a.id, bId: b.id };
  }
  return null;
}

// ---------------------------------------------------------------------------
// Suspects and clues
// ---------------------------------------------------------------------------

export function getSuspectFacts(state, personId) {
  const p = personOf(state, personId);
  const age = num(p?.age);
  return {
    age: age < 30 ? 'young' : (age < 50 ? 'mid' : 'old'),
    floor: whole(roomOfPerson(state, personId)?.floor),
    vehicle: p?.vehicleType || 'none',
    shift: p?.shift || 'morning',
  };
}

/** Culprit + decoys that differ in at least one fact, so the clues always point to one person. */
function pickSuspects(state, cast, hash) {
  const facts = getSuspectFacts(state, cast.aId);
  const signature = (f) => Object.values(f).join('|');
  const involved = Object.values(cast);
  const decoys = getAdults(state)
    .filter((p) => !involved.includes(p.id) && roomOfPerson(state, p.id) && signature(getSuspectFacts(state, p.id)) !== signature(facts))
    .sort((x, y) => secretHash(`${hash}:${x.id}`) - secretHash(`${hash}:${y.id}`))
    .slice(0, DECOYS);
  if (decoys.length < 2) return null;
  const all = [cast.aId, ...decoys.map((p) => p.id)];
  return all.sort((x, y) => secretHash(`${hash}#${x}`) - secretHash(`${hash}#${y}`));
}

const firstName = (state, id) => String(personOf(state, id)?.name || 'ลูกบ้าน').split(/\s+/)[0];
export const findStory = (data, id) => (data?.stories || []).find((s) => s.id === id) || null;
export const findScene = (data, id) => (data?.scenes || []).find((s) => s.id === id) || null;

/** What one spot of the building shows about the culprit of the open case. */
export function getClueText(state, data, spotId, formatRoom) {
  const open = getSecrets(state).case;
  const spot = (data?.spots || []).find((s) => s.id === spotId);
  if (!open || !spot) return '';
  if (spot.about === 'heart') return fillSoiText(findStory(data, open.id)?.heart, state, open.cast, formatRoom);
  const value = getSuspectFacts(state, open.cast.aId)[spot.about];
  const bank = data.clues?.[spot.about] || {};
  return String(bank[value] || bank.any || '').replaceAll('{v}', String(value));
}

/** Everything the case sheet shows, or null. */
export function getCaseView(state, data, formatRoom) {
  const open = getSecrets(state).case;
  const story = open && findStory(data, open.id);
  if (!story) return null;
  const fill = (t) => fillSoiText(t, state, open.cast, formatRoom);
  return {
    title: story.title,
    rumor: fill(story.rumor),
    ask: fill(story.ask),
    looks: open.looks,
    weeksLeft: Math.max(0, open.leakWeek - whole(state.week)),
    spots: data.spots.map((s) => ({ ...s, isFound: open.found.includes(s.id) })),
    clues: open.found.map((id) => ({ id, name: data.spots.find((s) => s.id === id)?.name || '', text: getClueText(state, data, id, formatRoom) })),
    suspects: open.suspects.filter((id) => isAdult(personOf(state, id))).map((id) => ({
      person: personOf(state, id), room: roomOfPerson(state, id), facts: getSuspectFacts(state, id), isCleared: open.cleared.includes(id),
    })),
  };
}

// ---------------------------------------------------------------------------
// Which story comes next
// ---------------------------------------------------------------------------

/** Next story with its cast (and suspects for a case), or null when nobody fits. */
export function pickSecretStory(state, data, hash) {
  const secrets = getSecrets(state);
  const week = whole(state.week);
  const busy = Object.values(state.activeArc?.cast || {});
  const affairWeek = Math.max(whole(state.soiArcWeeks?.arc_soi_affair), state.activeArc?.arcId === 'arc_soi_affair' ? week : 0);
  const ready = [];
  for (const story of data?.stories || []) {
    if (week < num(story.minWeek)) continue;
    const last = secrets.storyWeeks[story.id];
    if (last && week - last < STORY_REPEAT_WEEKS) continue;
    if (story.cast === 'affair' && affairWeek > 0 && week - affairWeek < STORY_REPEAT_WEEKS) continue;
    const cast = castStory(state, story, hash >>> 4);
    if (!cast || Object.values(cast).some((id) => busy.includes(id))) continue;
    const suspects = story.solved ? pickSuspects(state, cast, hash) : null;
    if (story.solved && !suspects) continue;
    ready.push({ story, cast, suspects, last: last || 0 });
  }
  if (ready.length === 0) return null;
  // Stories never seen come first; a flirt who has started goes on to the next step
  const oldest = Math.min(...ready.map((r) => r.last));
  const step = ready.filter((r) => num(r.story.flirtLevel) > 0);
  const pool = step.length > 0 && hash % 2 === 0 ? step : ready.filter((r) => r.last === oldest);
  return pool[(hash >>> 3) % pool.length];
}

/** A story that is due now, or null. */
export function getDueStory(state, data) {
  const secrets = getSecrets(state);
  if (secrets.case || whole(state.week) < Math.max(FIRST_WEEK, secrets.nextWeek)) return null;
  return pickSecretStory(state, data, secretHash(`${state.seed}:${state.week}:secret`));
}

// ---------------------------------------------------------------------------
// Scenes
// ---------------------------------------------------------------------------

const signed = (n) => `${n > 0 ? '+' : '-'}${Math.abs(n).toLocaleString()}`;

/** Player-facing summary built from the real numbers. */
export function describeSecretChoice(state, choice, cast) {
  const fx = choice.effects || {};
  const a = firstName(state, cast?.aId);
  const parts = [];
  if (num(fx.cash)) parts.push(`${signed(fx.cash)} บาท`);
  const moods = [['mood', 'อารมณ์ทั้งหอ'], ['moodFloor', 'อารมณ์ทั้งชั้น'], ['moodCast', 'อารมณ์คนในเรื่อง'], ['moodVictims', cast?.cId ? 'อารมณ์อีกสองคน' : `อารมณ์ ${firstName(state, cast?.bId)}`], ['moodA', `อารมณ์ ${a}`]];
  for (const [key, label] of moods) if (num(fx[key])) parts.push(`${label} ${signed(fx[key])}`);
  if (num(fx.pageRisk)) parts.push(`เพจแฉ ${signed(fx.pageRisk)}%`);
  if (fx.castEnd === 'evictA' || fx.castEnd === 'breakup') parts.push(`${a} ย้ายออก`);
  if (fx.reform) parts.push(`${a} เลิกเจ้าชู้`);
  if (fx.revealSecret && getHiddenTraits(state, cast?.aId).length > 0) parts.push(`รู้นิสัย ${a} เพิ่ม`);
  if (fx.feud) parts.push(`งอนกันต่อ ${FEUD_WEEKS} สัปดาห์`);
  if (choice.goto) parts.push('รอดูว่าจะจบแบบไหน');
  if (choice.next) parts.push('แล้วค่อยตัดสิน');
  return parts.length > 0 ? `(${parts.join(' · ')})` : '(ไม่มีผลเพิ่ม)';
}

export function getHiddenTraits(state, personId) {
  const p = personOf(state, personId);
  return (p?.traits || []).filter((t) => !(p.revealedTraits || []).includes(t));
}

/** Choices of a scene, or the verdicts after the choice `step`. */
export function getSceneChoices(scene, step = null) {
  return (step ? scene?.choices.find((c) => c.id === step)?.next : scene?.choices) || [];
}

export function buildSecretEvent(state, data, { storyId, sceneId, cast, step = null, stepText = '' }, formatRoom) {
  const scene = findScene(data, sceneId);
  if (!scene) return null;
  const fill = (t) => fillSoiText(t, state, cast, formatRoom);
  const { roomA, roomB } = getSoiCastRooms(state, cast);
  return {
    type: 'arc',
    secret: true,
    arcId: `secret_${storyId}`,
    arcTitle: fill(scene.title),
    epIndex: step ? 1 : 0,
    storyId,
    sceneId,
    step,
    cast,
    episode: {
      id: step || sceneId,
      title: fill(scene.title),
      text: step ? stepText : fill(scene.text),
      choices: getSceneChoices(scene, step).map((c) => ({
        id: c.id, title: fill(c.label), label: fill(c.label), subLabel: describeSecretChoice(state, c, cast), cash: num(c.effects?.cash), pageRisk: num(c.effects?.pageRisk),
      })),
    },
    targetRoomId: (scene.place === 'b' ? roomB : roomA)?.id || roomA?.id || null,
  };
}

/** Every way a story can end: used by the story book. */
export function listEndings(data) {
  return (data?.scenes || []).flatMap((s) => s.choices.flatMap((c) => {
    if (c.goto) return [];
    const ends = c.next || [c];
    return ends.map((e) => ({ key: `${s.id}.${e.id}`, sceneId: s.id, sceneTitle: s.title, label: e.label }));
  }));
}

/** Extra effects of what happened on the stage while they were shouting. */
export function getStageBonus(opts) {
  return {
    pageRisk: Math.floor(bound(opts?.watchers, MAX_WATCHERS) / 2),
    moodCast: Math.ceil(bound(opts?.caught, MAX_CAUGHT) / 2),
  };
}

export { firstName as getFirstName };
