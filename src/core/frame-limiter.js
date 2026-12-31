/**
 * Frame limiter (reusable ES module, no game rules inside).
 * Screens refresh at 60/90/120/144 Hz; the game draws at a fixed lower rate.
 * Skipped refreshes cost nothing, and callers keep using real elapsed time,
 * so game speed never depends on the drawing rate.
 */
export const GAME_FPS = 30;

export function createFrameLimiter(fps = GAME_FPS) {
  const interval = 1000 / fps;
  const EARLY_MS = 2; // refresh timestamps wobble a little; do not miss a frame for that
  const ABSORB_MS = 1; // 59.94 Hz style drift is absorbed instead of piling up
  let due = null;
  return {
    /** @returns {boolean} true when this screen refresh should be drawn */
    ready(ts) {
      if (due === null || ts < due - interval * 2) {
        due = ts + interval;
        return true;
      }
      if (ts < due - EARLY_MS) return false;
      const late = ts - due;
      due = Math.abs(late) <= ABSORB_MS || late > interval ? ts + interval : due + interval;
      return true;
    },
  };
}
