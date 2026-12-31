/**
 * Endless CSS animation pacer (reusable ES module).
 * CSS animations run at the screen refresh rate and would repaint the scene between
 * locked frames. This takes over the endless ones (rain, pets, flags, steam) and moves
 * them only when step() is called. Short one-shot animations stay with the browser so
 * their end events keep firing. Browsers without getAnimations() simply keep the old way.
 * When the device cannot keep up, decorations move on every second or third frame, with the
 * same speed, so walking people and finger moves get the time instead.
 */
const RESCAN_MS = 200;
const SLOW_FRAME_MS = 42; // clearly under 30 FPS
const VERY_SLOW_FRAME_MS = 58;

/** 1 = every frame, 2 = every second frame, 3 = every third frame */
export function pickAnimStride(avgFrameMs, stride = 1) {
  // A little sticky, so it does not flip back and forth around the limit
  const ease = stride > 1 ? 4 : 0;
  if (avgFrameMs > VERY_SLOW_FRAME_MS - (stride > 2 ? 4 : 0)) return 3;
  return avgFrameMs > SLOW_FRAME_MS - ease ? 2 : 1;
}

export function createAnimPacer({ list, isFrozen = () => false, onStep = null, rescanMs = RESCAN_MS } = {}) {
  const paced = new Map(); // Animation -> own time in ms
  let sinceScan = Infinity;
  let avgMs = 33;
  let stride = 1;
  let frame = 0;
  let owedMs = 0;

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
    step(frameMs) {
      avgMs += (Math.min(frameMs, 120) - avgMs) * 0.08;
      stride = pickAnimStride(avgMs, stride);
      owedMs += frameMs;
      frame += 1;
      if (frame % stride !== 0) return;
      const dtMs = owedMs;
      owedMs = 0;
      onStep?.();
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
    stride: () => stride,
  };
}
