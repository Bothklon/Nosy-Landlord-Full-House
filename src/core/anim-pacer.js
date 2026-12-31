/**
 * Endless CSS animation pacer (reusable ES module).
 * CSS animations run at the screen refresh rate and would repaint the scene between
 * locked frames. This takes over the endless ones (rain, pets, flags, steam) and moves
 * them only when step() is called. Short one-shot animations stay with the browser so
 * their end events keep firing. Browsers without getAnimations() simply keep the old way.
 */
const RESCAN_MS = 200;

export function createAnimPacer({ list, isFrozen = () => false, rescanMs = RESCAN_MS } = {}) {
  const paced = new Map(); // Animation -> own time in ms
  let sinceScan = Infinity;

  function adopt() {
    let found = [];
    try { found = list() || []; } catch { return; }
    for (const a of found) {
      if (paced.has(a) || a.effect?.getTiming?.().iterations !== Infinity) continue;
      const t = Number(a.currentTime);
      a.pause();
      paced.set(a, Number.isFinite(t) ? t : 0);
    }
  }

  return {
    step(dtMs) {
      sinceScan += dtMs;
      if (sinceScan >= rescanMs) {
        sinceScan = 0;
        adopt();
      }
      // Read everything first, then write: mixing them would force a style pass per animation
      const moving = [];
      for (const a of paced.keys()) {
        // A cancelled animation (node removed, animations turned off) must never be revived
        if (a.playState === 'idle') paced.delete(a);
        else if (!isFrozen(a.effect?.target)) moving.push(a);
      }
      for (const a of moving) {
        const t = paced.get(a) + dtMs;
        paced.set(a, t);
        a.currentTime = t;
      }
    },
    size: () => paced.size,
  };
}
