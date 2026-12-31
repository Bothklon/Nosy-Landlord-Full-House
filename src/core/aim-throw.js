/**
 * Aim-and-throw game logic (reusable ES module, pure functions, no DOM, no RNG).
 * The aim sweeps over a board by itself, one tap throws at the point it has reached.
 * board = { w, h, targets: [{ x, y, r }] }
 */
export function createThrowSession(key, throws) {
  return { key, throws, left: throws, popped: [], marks: [], result: null };
}

/** Where the aim is at a given time (ms). Two waves that never line up, so there is no safe rhythm. */
export function aimAt(ms, { w, h }) {
  return { x: w / 2 + Math.sin(ms / 700) * w * 0.42, y: h / 2 + Math.sin(ms / 980 + 1) * h * 0.38 };
}

/** Throws once and writes the outcome into the session. Returns the mark, or null when none is left. */
export function throwAt(session, board, ms) {
  if (session.left <= 0) return null;
  const { x, y } = aimAt(ms, board);
  const target = board.targets.findIndex((t, i) => !session.popped.includes(i) && Math.hypot(t.x - x, t.y - y) <= t.r);
  const mark = { x, y, isHit: target >= 0 };
  session.left -= 1;
  session.marks.push(mark);
  if (mark.isHit) session.popped.push(target);
  return mark;
}
