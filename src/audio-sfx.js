/**
 * Zero-Dependency Web Audio SFX Synthesizer & Shared Audio Graph (Nosy Landlord: Full House v0.3.8)
 * - Single shared AudioContext with separate GainNodes: sfxGain, bgmGain, ambientGain
 * - Unlocks cleanly on first user gesture (iOS Safari / Android Chrome / Desktop)
 * - Respects mute toggle & localStorage state
 * - Per-sound throttling prevents audio spam at 4x/8x game speeds
 * - Node/headless safe (no-ops cleanly when AudioContext is unavailable)
 */

const MIN_INTERVAL_MS = {
  tap: 55,
  coin: 140,
  chat: 220,
  knock: 180,
  build: 160,
  demolish: 180,
  unlock: 360,
  alert: 450,
  moodUp: 240,
  moodDown: 240,
};

const DEFAULT_BUS_GAINS = Object.freeze({
  sfx: 0.16,
  bgm: 0.2,
  ambient: 0.16,
});

export function createAudioSfx({ muted = false } = {}) {
  let isMutedFlag = Boolean(muted);
  let ctx = null;
  let masterGain = null; // Alias for sfxGain (backward-compatible)
  let bgmGain = null;
  let ambientGain = null;
  let busTargets = {
    sfx: isMutedFlag ? 0 : DEFAULT_BUS_GAINS.sfx,
    bgm: 0,
    ambient: 0,
  };
  const lastPlayedAt = new Map();

  function ensureContext() {
    if (ctx) return ctx;
    const AudioCtx = typeof window !== 'undefined'
      ? (window.AudioContext || window.webkitAudioContext)
      : null;
    if (!AudioCtx) return null;
    try {
      ctx = new AudioCtx();
      masterGain = ctx.createGain();
      masterGain.gain.value = busTargets.sfx;
      masterGain.connect(ctx.destination);

      bgmGain = ctx.createGain();
      bgmGain.gain.value = busTargets.bgm;
      bgmGain.connect(ctx.destination);

      ambientGain = ctx.createGain();
      ambientGain.gain.value = busTargets.ambient;
      ambientGain.connect(ctx.destination);

      return ctx;
    } catch {
      ctx = null;
      masterGain = null;
      bgmGain = null;
      ambientGain = null;
      return null;
    }
  }

  function getContext() {
    return ctx;
  }

  function getBus(name = 'sfx') {
    if (!ctx) return null;
    if (name === 'bgm') return bgmGain;
    if (name === 'ambient') return ambientGain;
    return masterGain;
  }

  function setBusGain(name, value, rampSec = 0.08) {
    const safeVal = Math.max(0, Math.min(1, Number.isFinite(Number(value)) ? Number(value) : 0));
    if (name === 'bgm' || name === 'ambient' || name === 'sfx') {
      busTargets[name] = safeVal;
    }
    const node = getBus(name);
    if (!node || !ctx) return false;
    try {
      const now = ctx.currentTime;
      node.gain.cancelScheduledValues?.(now);
      if (rampSec <= 0.001) {
        node.gain.setValueAtTime(safeVal, now);
      } else {
        node.gain.setTargetAtTime(safeVal, now, Math.max(0.01, rampSec / 3));
      }
      return true;
    } catch {
      try { node.gain.value = safeVal; } catch {}
      return false;
    }
  }

  function resume() {
    const c = ensureContext();
    if (!c) return false;
    if ((c.state === 'suspended' || c.state === 'interrupted') && typeof c.resume === 'function') {
      try {
        const res = c.resume();
        if (res && typeof res.catch === 'function') res.catch(() => {});
      } catch {}
    }
    return true;
  }

  function unlock() {
    return resume();
  }

  function suspend() {
    if (!ctx || typeof ctx.suspend !== 'function') return false;
    if (ctx.state === 'running') {
      try {
        const res = ctx.suspend();
        if (res && typeof res.catch === 'function') res.catch(() => {});
      } catch {}
      return true;
    }
    return false;
  }

  function setMuted(nextMuted) {
    isMutedFlag = Boolean(nextMuted);
    setBusGain('sfx', isMutedFlag ? 0 : DEFAULT_BUS_GAINS.sfx, 0.045);
  }

  function isMuted() {
    return isMutedFlag;
  }

  function getDebugInfo() {
    return {
      hasContext: Boolean(ctx),
      state: ctx ? ctx.state : 'none',
      busTargets: { ...busTargets },
      sfxMuted: isMutedFlag,
    };
  }

  function tone(freqStart, freqEnd, durSec, { type = 'sine', vol = 0.6, delaySec = 0 } = {}) {
    if (!ctx || !masterGain) return;
    try {
      const t0 = ctx.currentTime + delaySec;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freqStart, t0);
      if (freqEnd !== freqStart) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), t0 + durSec);
      }
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(vol, t0 + Math.min(0.014, durSec * 0.25));
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + durSec);
      osc.connect(g);
      g.connect(masterGain);
      osc.start(t0);
      osc.stop(t0 + durSec + 0.02);
    } catch {}
  }

  function play(name, { speed = 1, force = false } = {}) {
    if (isMutedFlag) return false;
    const c = ensureContext();
    if (!c) return false;
    if ((c.state === 'suspended' || c.state === 'interrupted') && typeof c.resume === 'function') {
      try {
        const res = c.resume();
        if (res && typeof res.catch === 'function') res.catch(() => {});
      } catch {}
    }

    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const baseMin = MIN_INTERVAL_MS[name] || 120;
    const speedFactor = speed >= 8 ? 2.6 : speed >= 4 ? 1.8 : 1;
    const minGap = force ? 0 : baseMin * speedFactor;
    const prev = lastPlayedAt.get(name) || 0;
    if (now - prev < minGap) return false;
    lastPlayedAt.set(name, now);

    if (name === 'tap') {
      tone(520, 390, 0.055, { type: 'triangle', vol: 0.35 });
    } else if (name === 'coin') {
      tone(660, 660, 0.08, { type: 'sine', vol: 0.45, delaySec: 0 });
      tone(988, 988, 0.14, { type: 'sine', vol: 0.5, delaySec: 0.065 });
    } else if (name === 'chat') {
      tone(587, 740, 0.07, { type: 'sine', vol: 0.4, delaySec: 0 });
      tone(784, 988, 0.09, { type: 'sine', vol: 0.42, delaySec: 0.06 });
    } else if (name === 'knock') {
      tone(190, 110, 0.06, { type: 'triangle', vol: 0.65, delaySec: 0 });
      tone(175, 105, 0.065, { type: 'triangle', vol: 0.6, delaySec: 0.11 });
    } else if (name === 'build') {
      tone(330, 330, 0.07, { type: 'triangle', vol: 0.45, delaySec: 0 });
      tone(440, 440, 0.08, { type: 'triangle', vol: 0.48, delaySec: 0.065 });
      tone(659, 659, 0.14, { type: 'sine', vol: 0.5, delaySec: 0.13 });
    } else if (name === 'demolish') {
      tone(220, 120, 0.09, { type: 'triangle', vol: 0.52, delaySec: 0 });
      tone(150, 88, 0.13, { type: 'sawtooth', vol: 0.28, delaySec: 0.07 });
    } else if (name === 'unlock') {
      tone(523, 523, 0.08, { type: 'sine', vol: 0.42, delaySec: 0 });
      tone(659, 659, 0.09, { type: 'sine', vol: 0.45, delaySec: 0.07 });
      tone(784, 1046, 0.16, { type: 'sine', vol: 0.48, delaySec: 0.14 });
    } else if (name === 'alert') {
      tone(440, 392, 0.13, { type: 'sawtooth', vol: 0.22, delaySec: 0 });
      tone(349, 330, 0.16, { type: 'sawtooth', vol: 0.2, delaySec: 0.14 });
    } else if (name === 'moodUp') {
      tone(523, 659, 0.09, { type: 'sine', vol: 0.38, delaySec: 0 });
      tone(659, 784, 0.12, { type: 'sine', vol: 0.4, delaySec: 0.07 });
    } else if (name === 'moodDown') {
      tone(440, 349, 0.1, { type: 'triangle', vol: 0.36, delaySec: 0 });
      tone(349, 293, 0.14, { type: 'triangle', vol: 0.34, delaySec: 0.08 });
    } else {
      tone(480, 420, 0.06, { type: 'triangle', vol: 0.3 });
    }
    return true;
  }

  return {
    unlock,
    resume,
    suspend,
    setMuted,
    isMuted,
    play,
    ensureContext,
    getContext,
    getBus,
    setBusGain,
    getDebugInfo,
  };
}
