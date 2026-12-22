/**
 * Auto-Flow Time Controller + Smart Auto-Pause (Pure JS)
 * 1 week = 180s at 1x, 90s at 2x, 45s at 4x, 22.5s at 8x.
 */

export const WEEK_DURATION_MS = Object.freeze({
  1: 180000,
  2: 90000,
  4: 45000,
  8: 22500,
});

export const VALID_SPEEDS = Object.freeze([0, 1, 2, 4, 8]);

export const PAUSE_REASONS = Object.freeze([
  'modalOpen',
  'eventPending',
  'monthlyReportOpen',
  'placementMode',
  'tutorialOpen',
  'hidden',
  'pointerHeld',
  'inAppWarning',
  'ended',
]);

export function createTimeController({ speed = 1, elapsedMs = 0 } = {}) {
  let currentSpeed = VALID_SPEEDS.includes(speed) ? speed : 1;
  let lastActiveSpeed = currentSpeed > 0 ? currentSpeed : 1;
  let elapsed = Math.max(0, Number.isFinite(elapsedMs) ? elapsedMs : 0);

  const pauseFlags = {};
  for (const reason of PAUSE_REASONS) {
    pauseFlags[reason] = false;
  }

  function getDurationMs() {
    return WEEK_DURATION_MS[currentSpeed] || WEEK_DURATION_MS[lastActiveSpeed] || WEEK_DURATION_MS[1];
  }

  function setSpeed(nextSpeed) {
    if (!VALID_SPEEDS.includes(nextSpeed)) return currentSpeed;
    const prevDuration = getDurationMs();
    const ratio = prevDuration > 0 ? Math.min(0.9999, elapsed / prevDuration) : 0;
    currentSpeed = nextSpeed;
    if (nextSpeed > 0) {
      lastActiveSpeed = nextSpeed;
      elapsed = ratio * getDurationMs();
    }
    return currentSpeed;
  }

  function togglePause() {
    return setSpeed(currentSpeed === 0 ? lastActiveSpeed : 0);
  }

  function setPauseFlag(reason, value) {
    if (!Object.prototype.hasOwnProperty.call(pauseFlags, reason)) {
      throw new Error(`Unknown pause reason: ${reason}`);
    }
    pauseFlags[reason] = Boolean(value);
  }

  function getActivePauseReasons() {
    return PAUSE_REASONS.filter((r) => pauseFlags[r]);
  }

  function isAutoPaused() {
    return PAUSE_REASONS.some((r) => pauseFlags[r]);
  }

  function isRunning() {
    return currentSpeed > 0 && !isAutoPaused();
  }

  function advance(dtMs) {
    if (!isRunning()) return 0;
    let remaining = Math.max(0, Math.min(250, Number(dtMs) || 0));
    const dur = getDurationMs();
    let ticks = 0;
    const STEP_MS = 50;
    while (remaining > 0) {
      const slice = Math.min(STEP_MS, remaining);
      elapsed += slice;
      remaining -= slice;
      if (elapsed >= dur) {
        elapsed -= dur;
        ticks += 1;
        break; // At most 1 week tick per frame so weekly/decade triggers are never skipped
      }
    }
    return ticks;
  }

  function resetElapsed() {
    elapsed = 0;
  }

  function getSnapshot() {
    const dur = getDurationMs();
    const progress = dur > 0 ? Math.max(0, Math.min(1, elapsed / dur)) : 0;
    return {
      speed: currentSpeed,
      lastActiveSpeed,
      elapsedMs: elapsed,
      durationMs: dur,
      progress,
      dayOfWeek: Math.min(7, Math.floor(progress * 7) + 1),
      timeOfDay: progress < 0.34 ? 'morning' : progress < 0.68 ? 'evening' : 'night',
      autoPaused: isAutoPaused(),
      running: isRunning(),
      pauseReasons: getActivePauseReasons(),
    };
  }

  return {
    setSpeed,
    togglePause,
    setPauseFlag,
    getActivePauseReasons,
    isAutoPaused,
    isRunning,
    advance,
    resetElapsed,
    getSnapshot,
  };
}
