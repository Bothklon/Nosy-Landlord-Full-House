/**
 * Take-it-off-in-time game logic (reusable ES module, pure functions, no DOM, no RNG).
 * Several pieces cook at once, each at its own pace. Taking one off grades it and puts the next one on.
 * A piece that is left too long stays burnt until it is taken off, so no timer is needed.
 * rules = { slots, total, paces: [ms from raw to burnt], golden: [from, to], near }
 */
export function createCookSession(key, rules, ms) {
  const { slots, total, paces } = rules;
  const session = { key, rules, used: 0, grades: [], score: 0, last: null, result: null, slots: [] };
  for (let i = 0; i < Math.min(slots, total); i += 1) session.slots.push(nextPiece(session, paces, ms + i * 700));
  return session;
}

function nextPiece(session, paces, start) {
  const piece = { no: session.used, start, pace: paces[session.used % paces.length] };
  session.used += 1;
  return piece;
}

/** 0 = raw, 1 = burnt. */
export const donenessAt = (piece, ms) => Math.max(0, Math.min(1, (ms - piece.start) / piece.pace));

export function gradeOf(doneness, { golden: [from, to], near }) {
  if (doneness >= from && doneness <= to) return 'golden';
  if (doneness >= from - near && doneness <= to + near) return 'near';
  return doneness < from ? 'raw' : 'burnt';
}

const POINTS = { golden: 2, near: 1, raw: 0, burnt: 0 };
export const maxCookScore = ({ total }) => total * POINTS.golden;

/** Takes one piece off and writes the outcome into the session. Returns its grade, or null for an empty slot. */
export function takeOff(session, slot, ms) {
  const piece = session.slots[slot];
  if (!piece) return null;
  const grade = gradeOf(donenessAt(piece, ms), session.rules);
  session.grades.push(grade);
  session.score += POINTS[grade];
  session.last = { slot, grade };
  session.slots[slot] = session.used < session.rules.total ? nextPiece(session, session.rules.paces, ms + 350) : null;
  return grade;
}

export const isCookDone = (session) => session.slots.every((piece) => !piece);
