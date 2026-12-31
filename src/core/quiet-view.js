/**
 * Quiet view (reusable ES module, no DOM): hides the controls of a game so only the scene is left.
 * Two ways in: the player presses a button ('manual'), or nobody touches the screen for a while ('idle').
 * The page listens to onChange(mode) and shows or hides its own nodes.
 */
export const QUIET_IDLE_MS = 10000;

export function createQuietView({ idleMs = QUIET_IDLE_MS, autoHide = false, onChange = () => {} } = {}) {
  let mode = '';
  let auto = Boolean(autoHide);
  let lastInput = null;
  let lastUrgent = '';

  const setMode = (next) => {
    if (next === mode) return;
    mode = next;
    onChange(mode);
  };

  return {
    getMode: () => mode,
    isAutoHide: () => auto,
    setAutoHide(value, now = 0) {
      auto = Boolean(value);
      lastInput = now;
      if (!auto && mode === 'idle') setMode('');
    },
    toggle(now = 0) {
      lastInput = now;
      setMode(mode ? '' : 'manual');
    },
    /** Any touch, key or wheel. True = this touch only brought the controls back and must do nothing else. */
    touch(now) {
      lastInput = now;
      if (mode !== 'idle') return false;
      setMode('');
      return true;
    },
    /**
     * blocked: another screen is open that needs the controls (title, tutorial, shop...): always show.
     * urgent: a name for what needs the player: show once when the name changes, then the player may hide again.
     * busy: do not start hiding by itself now (a sheet is open, money is below zero...).
     */
    tick(now, { blocked = false, urgent = '', busy = false } = {}) {
      if (lastInput === null) lastInput = now;
      const isNewUrgent = Boolean(urgent) && urgent !== lastUrgent;
      lastUrgent = urgent;
      if (blocked || isNewUrgent) {
        lastInput = now;
        setMode('');
        return;
      }
      if (busy || urgent) {
        lastInput = now;
        if (mode === 'idle') setMode('');
        return;
      }
      if (auto && !mode && now - lastInput >= idleMs) setMode('idle');
    },
  };
}
