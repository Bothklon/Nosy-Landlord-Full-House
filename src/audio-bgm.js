/**
 * Procedural Lo-fi BGM & Dynamic Soi 9 Ambient Engine (Web Audio API)
 * Nosy Landlord: Full House v0.3.8
 *
 * - Shares the single AudioContext from createAudioSfx via bgmGain / ambientGain buses
 * - Zero external audio files, zero dependencies, Node/headless safe
 * - Uses only sine/triangle oscillators and filtered pink/brown noise (soft, mobile-friendly)
 * - Uses Math.random() locally so game rngState / hrRngState never shifts
 * - Stops scheduler immediately when muted or document is hidden to save mobile battery
 */

export const AUDIO_PREFS_KEY = 'nlfh_audio_prefs_v1';

export const VOLUME_LEVELS = Object.freeze({
  low: Object.freeze({ id: 'low', label: 'เบา', mult: 0.45 }),
  medium: Object.freeze({ id: 'medium', label: 'กลาง', mult: 1.0 }),
  high: Object.freeze({ id: 'high', label: 'ดัง', mult: 1.45 }),
});

export const BASE_BGM_GAIN = 0.2;
export const BASE_AMBIENT_GAIN = 0.16;

export const DEFAULT_AUDIO_PREFS = Object.freeze({
  bgmEnabled: true,
  ambientEnabled: true,
  bgmVolume: 'medium',
  ambientVolume: 'medium',
});

/**
 * Cozy chord progressions (MIDI note numbers).
 * Soft Rhodes/electric piano voicing + bass root + pentatonic pluck scale.
 */
export const BGM_PROGRESSIONS = Object.freeze({
  cozy: Object.freeze({
    id: 'cozy',
    label: 'ซอย 9 ชิล ๆ',
    bpm: 78,
    filterCutoff: 1480,
    bassCutoff: 270,
    swing: 0.08,
    // 8-bar progression: Fmaj7 - Em7 - Dm9 - Cmaj9 - Bbmaj7 - Am7 - Gm9 - C13sus
    chords: Object.freeze([
      Object.freeze({ name: 'Fmaj7', bass: 41, notes: [53, 57, 60, 64] }),
      Object.freeze({ name: 'Em7', bass: 40, notes: [52, 55, 59, 62] }),
      Object.freeze({ name: 'Dm9', bass: 38, notes: [50, 53, 57, 60, 64] }),
      Object.freeze({ name: 'Cmaj9', bass: 36, notes: [48, 52, 55, 59, 62] }),
      Object.freeze({ name: 'Bbmaj7', bass: 46, notes: [53, 58, 62, 65] }),
      Object.freeze({ name: 'Am7', bass: 45, notes: [52, 55, 60, 64] }),
      Object.freeze({ name: 'Gm9', bass: 43, notes: [50, 53, 58, 62, 65] }),
      Object.freeze({ name: 'C9sus', bass: 36, notes: [48, 53, 55, 58, 62] }),
    ]),
    // Warm C/F major pentatonic
    pluckScale: Object.freeze([65, 67, 69, 72, 74, 76, 79]),
  }),
  rainy: Object.freeze({
    id: 'rainy',
    label: 'ซอย 9 หน้าฝน',
    bpm: 74,
    filterCutoff: 1080,
    bassCutoff: 240,
    swing: 0.1,
    // 8-bar mellow rainy progression: Cmaj9 - Am9 - Dm9 - G9sus - Em7 - Am9 - Dm9 - G13sus
    chords: Object.freeze([
      Object.freeze({ name: 'Cmaj9', bass: 36, notes: [48, 52, 55, 59, 62] }),
      Object.freeze({ name: 'Am9', bass: 45, notes: [52, 55, 59, 60, 64] }),
      Object.freeze({ name: 'Dm9', bass: 38, notes: [50, 53, 57, 60, 64] }),
      Object.freeze({ name: 'G9sus', bass: 43, notes: [50, 55, 57, 60, 62] }),
      Object.freeze({ name: 'Em7', bass: 40, notes: [52, 55, 59, 62] }),
      Object.freeze({ name: 'Am9', bass: 45, notes: [52, 55, 59, 64] }),
      Object.freeze({ name: 'Dm9', bass: 38, notes: [50, 53, 57, 64] }),
      Object.freeze({ name: 'G13sus', bass: 43, notes: [50, 53, 57, 60, 64] }),
    ]),
    pluckScale: Object.freeze([60, 62, 64, 67, 69, 72, 74]),
  }),
  haunted: Object.freeze({
    id: 'haunted',
    label: 'หอผีดุเบา ๆ',
    bpm: 74,
    filterCutoff: 1120,
    bassCutoff: 230,
    swing: 0.09,
    // 4-bar playful eerie progression: Dm9 - Bbmaj7 - Gm9 - A7sus
    chords: Object.freeze([
      Object.freeze({ name: 'Dm9', bass: 38, notes: [50, 53, 57, 60, 64] }),
      Object.freeze({ name: 'Bbmaj7', bass: 46, notes: [53, 58, 62, 65] }),
      Object.freeze({ name: 'Gm9', bass: 43, notes: [50, 53, 58, 62, 65] }),
      Object.freeze({ name: 'A7sus', bass: 45, notes: [50, 55, 57, 62] }),
    ]),
    // D minor pentatonic with soft upper notes
    pluckScale: Object.freeze([62, 65, 67, 69, 72, 74]),
  }),
  festive: Object.freeze({
    id: 'festive',
    label: 'ซอย 9 งานบุญ-ตลาดนัด',
    bpm: 84,
    filterCutoff: 1620,
    bassCutoff: 290,
    swing: 0.11,
    // 8-bar bright warm progression: Gmaj7 - Em9 - Cmaj7 - D9sus - Gmaj7 - Bm7 - Am9 - D13sus
    chords: Object.freeze([
      Object.freeze({ name: 'Gmaj7', bass: 43, notes: [55, 59, 62, 66] }),
      Object.freeze({ name: 'Em9', bass: 40, notes: [52, 55, 59, 62, 66] }),
      Object.freeze({ name: 'Cmaj7', bass: 36, notes: [48, 52, 55, 59, 64] }),
      Object.freeze({ name: 'D9sus', bass: 38, notes: [50, 55, 57, 60, 64] }),
      Object.freeze({ name: 'Gmaj7', bass: 43, notes: [55, 59, 62, 66] }),
      Object.freeze({ name: 'Bm7', bass: 47, notes: [54, 57, 59, 62] }),
      Object.freeze({ name: 'Am9', bass: 45, notes: [52, 55, 59, 60, 64] }),
      Object.freeze({ name: 'D13sus', bass: 38, notes: [50, 55, 57, 60, 66] }),
    ]),
    // Warm G major pentatonic with gentle festive sparkle
    pluckScale: Object.freeze([67, 69, 71, 74, 76, 79, 81]),
  }),
  tense: Object.freeze({
    id: 'tense',
    label: 'ช่วงลุ้นระทึก',
    bpm: 68,
    filterCutoff: 960,
    bassCutoff: 215,
    swing: 0.04,
    // 4-bar calm tension progression: Am9 - Fmaj7 - Dm9 - E7sus
    chords: Object.freeze([
      Object.freeze({ name: 'Am9', bass: 45, notes: [52, 55, 59, 60, 64] }),
      Object.freeze({ name: 'Fmaj7', bass: 41, notes: [53, 57, 60, 64] }),
      Object.freeze({ name: 'Dm9', bass: 38, notes: [50, 53, 57, 60] }),
      Object.freeze({ name: 'E7sus', bass: 40, notes: [50, 52, 57, 59] }),
    ]),
    pluckScale: Object.freeze([57, 60, 62, 64, 67, 69]),
  }),
});

export function midiToFreq(midi) {
  return 440 * Math.pow(2, (Number(midi) - 69) / 12);
}

export function normalizeVolumeLevel(level) {
  if (level === 'low' || level === 'medium' || level === 'high') return level;
  return 'medium';
}

export function getVolumeMultiplier(level) {
  const key = normalizeVolumeLevel(level);
  return VOLUME_LEVELS[key].mult;
}

export function loadAudioPrefs(customStorage = null) {
  let store = customStorage;
  if (!store) {
    try {
      store = typeof localStorage !== 'undefined' ? localStorage : null;
    } catch {
      store = null;
    }
  }
  if (!store) return { ...DEFAULT_AUDIO_PREFS };
  try {
    const raw = store.getItem(AUDIO_PREFS_KEY);
    if (!raw) return { ...DEFAULT_AUDIO_PREFS };
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return { ...DEFAULT_AUDIO_PREFS };
    return {
      bgmEnabled: parsed.bgmEnabled !== undefined ? Boolean(parsed.bgmEnabled) : true,
      ambientEnabled: parsed.ambientEnabled !== undefined ? Boolean(parsed.ambientEnabled) : true,
      bgmVolume: normalizeVolumeLevel(parsed.bgmVolume),
      ambientVolume: normalizeVolumeLevel(parsed.ambientVolume),
    };
  } catch {
    return { ...DEFAULT_AUDIO_PREFS };
  }
}

export function saveAudioPrefs(prefs, customStorage = null) {
  let store = customStorage;
  if (!store) {
    try {
      store = typeof localStorage !== 'undefined' ? localStorage : null;
    } catch {
      store = null;
    }
  }
  if (!store) return false;
  try {
    const safe = {
      bgmEnabled: Boolean(prefs?.bgmEnabled),
      ambientEnabled: Boolean(prefs?.ambientEnabled),
      bgmVolume: normalizeVolumeLevel(prefs?.bgmVolume),
      ambientVolume: normalizeVolumeLevel(prefs?.ambientVolume),
    };
    store.setItem(AUDIO_PREFS_KEY, JSON.stringify(safe));
    return true;
  } catch {
    return false;
  }
}

/**
 * Pure mood resolver (no RNG, no DOM).
 */
export function resolveBgmMood({
  seasonInfo = null,
  mutator = null,
  majorEventOpen = false,
  whiteEditionActive = false,
  attentionLevel = 0,
} = {}) {
  const isRainy = Boolean(seasonInfo?.isRainy || seasonInfo?.id === 'rainy' || mutator === 'permanent_flood');
  if (mutator === 'haunted_dorm') {
    return BGM_PROGRESSIONS.haunted;
  }
  if (Number(attentionLevel) >= 70) {
    return BGM_PROGRESSIONS.tense;
  }
  if (whiteEditionActive) {
    return BGM_PROGRESSIONS.festive;
  }
  if (majorEventOpen) {
    return BGM_PROGRESSIONS.tense;
  }
  if (isRainy) {
    return BGM_PROGRESSIONS.rainy;
  }
  return BGM_PROGRESSIONS.cozy;
}

/**
 * Pure ambient scene resolver (no RNG, no DOM).
 */
export function resolveAmbientScene({
  seasonInfo = null,
  timeOfDay = 'morning',
  mutator = null,
} = {}) {
  const isRainy = Boolean(seasonInfo?.isRainy || seasonInfo?.id === 'rainy' || mutator === 'permanent_flood');
  const isNight = timeOfDay === 'night';

  if (isRainy && isNight) {
    return {
      id: 'rainy_night',
      label: 'ฝนตกปรอย ๆ ยามค่ำคืน',
      layers: { rain: 0.9, crickets: 0.25, breeze: 0.22, birds: 0 },
    };
  }
  if (isRainy) {
    return {
      id: 'rainy_day',
      label: mutator === 'permanent_flood' ? 'ฝนซอยน้ำท่วมปรอย ๆ' : 'ฝนตกปรอย ๆ หน้าฝน',
      layers: { rain: 0.92, crickets: 0, breeze: 0.24, birds: 0 },
    };
  }
  if (isNight) {
    return {
      id: 'night_crickets',
      label: 'ยามค่ำคืน จิ้งหรีดแผ่ว ๆ',
      layers: { rain: 0, crickets: 0.85, breeze: 0.32, birds: 0 },
    };
  }
  return {
    id: 'day_breeze',
    label: seasonInfo?.id === 'cool' ? 'ลมหนาวเบา ๆ และเสียงนก' : 'ลมซอย 9 เบา ๆ และเสียงนก',
    layers: { rain: 0, crickets: 0, breeze: 0.68, birds: 0.55 },
  };
}

/**
 * Build a soft pink-tinted noise buffer for rain & breeze synthesis.
 * Uses Paul Kellet's pink noise filter with Math.random() (never game RNG).
 */
function createPinkNoiseBuffer(ctx, durationSec = 3.0) {
  const sampleRate = ctx.sampleRate || 44100;
  const length = Math.max(1024, Math.floor(sampleRate * durationSec));
  const buffer = ctx.createBuffer(1, length, sampleRate);
  const data = buffer.getChannelData(0);
  let b0 = 0;
  let b1 = 0;
  let b2 = 0;
  let b3 = 0;
  let b4 = 0;
  let b5 = 0;
  let b6 = 0;
  for (let i = 0; i < length; i += 1) {
    const white = Math.random() * 2 - 1;
    b0 = 0.99886 * b0 + white * 0.0555179;
    b1 = 0.99332 * b1 + white * 0.0750759;
    b2 = 0.96900 * b2 + white * 0.1538520;
    b3 = 0.86650 * b3 + white * 0.3104856;
    b4 = 0.55000 * b4 + white * 0.5329522;
    b5 = -0.7616 * b5 - white * 0.0168980;
    const pink = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.055;
    b6 = white * 0.115926;
    data[i] = Math.max(-0.95, Math.min(0.95, pink));
  }
  return buffer;
}

export function createAudioBgm({
  audioSfx,
  prefs = DEFAULT_AUDIO_PREFS,
} = {}) {
  let statePrefs = {
    bgmEnabled: prefs?.bgmEnabled !== undefined ? Boolean(prefs.bgmEnabled) : true,
    ambientEnabled: prefs?.ambientEnabled !== undefined ? Boolean(prefs.ambientEnabled) : true,
    bgmVolume: normalizeVolumeLevel(prefs?.bgmVolume),
    ambientVolume: normalizeVolumeLevel(prefs?.ambientVolume),
  };

  let unlocked = false;
  let hidden = false;
  let currentMood = BGM_PROGRESSIONS.cozy;
  let currentScene = resolveAmbientScene({});
  let currentTimeOfDay = 'morning';
  let barIndex = 0;
  let beatInBar = 0;
  let lastPluckIdx = 2;
  let nextBeatTime = 0;
  let schedulerId = null;
  let ambientNodes = null;
  let brushBuffer = null;
  let nextCricketAt = 0;
  let nextBirdAt = 0;
  let disposed = false;

  function getTargetBgmGain() {
    if (!unlocked || hidden || !statePrefs.bgmEnabled) return 0;
    return BASE_BGM_GAIN * getVolumeMultiplier(statePrefs.bgmVolume);
  }

  function getTargetAmbientGain() {
    if (!unlocked || hidden || !statePrefs.ambientEnabled) return 0;
    return BASE_AMBIENT_GAIN * getVolumeMultiplier(statePrefs.ambientVolume);
  }

  function syncBusGains(rampSec = 0.25) {
    if (!audioSfx || typeof audioSfx.setBusGain !== 'function') return;
    audioSfx.setBusGain('bgm', getTargetBgmGain(), rampSec);
    audioSfx.setBusGain('ambient', getTargetAmbientGain(), rampSec);
  }

  function ensureAmbientGraph() {
    if (ambientNodes) return ambientNodes;
    const ctx = audioSfx?.getContext?.();
    const ambBus = audioSfx?.getBus?.('ambient');
    if (!ctx || !ambBus) return null;

    try {
      const noiseBuffer = createPinkNoiseBuffer(ctx, 3.2);

      // Rain bed: pink noise -> bandpass + lowpass -> rainGain -> ambBus
      const rainSrc = ctx.createBufferSource();
      rainSrc.buffer = noiseBuffer;
      rainSrc.loop = true;
      const rainBp = ctx.createBiquadFilter();
      rainBp.type = 'bandpass';
      rainBp.frequency.value = 920;
      rainBp.Q.value = 0.55;
      const rainLp = ctx.createBiquadFilter();
      rainLp.type = 'lowpass';
      rainLp.frequency.value = 1650;
      const rainGain = ctx.createGain();
      rainGain.gain.value = 0;
      rainSrc.connect(rainBp);
      rainBp.connect(rainLp);
      rainLp.connect(rainGain);
      rainGain.connect(ambBus);
      rainSrc.start();

      // Breeze bed: soft low-passed pink noise -> breezeGain -> ambBus
      const breezeSrc = ctx.createBufferSource();
      breezeSrc.buffer = noiseBuffer;
      breezeSrc.loop = true;
      const breezeLp = ctx.createBiquadFilter();
      breezeLp.type = 'lowpass';
      breezeLp.frequency.value = 340;
      const breezeGain = ctx.createGain();
      breezeGain.gain.value = 0;
      breezeSrc.connect(breezeLp);
      breezeLp.connect(breezeGain);
      breezeGain.connect(ambBus);
      breezeSrc.start(ctx.currentTime, 0.7);

      // Shared soft filter for subtle crickets & distant birds
      const bioLp = ctx.createBiquadFilter();
      bioLp.type = 'lowpass';
      bioLp.frequency.value = 3600;
      bioLp.connect(ambBus);

      ambientNodes = {
        rainSrc,
        rainGain,
        breezeSrc,
        breezeGain,
        bioLp,
      };
      return ambientNodes;
    } catch {
      ambientNodes = null;
      return null;
    }
  }

  function applyAmbientLayerTargets(rampSec = 0.7) {
    const nodes = ambientNodes || (unlocked && statePrefs.ambientEnabled && !hidden ? ensureAmbientGraph() : null);
    const ctx = audioSfx?.getContext?.();
    if (!nodes || !ctx) return;

    const layers = statePrefs.ambientEnabled && !hidden
      ? currentScene.layers
      : { rain: 0, crickets: 0, breeze: 0, birds: 0 };

    const t = ctx.currentTime;
    const tc = Math.max(0.05, rampSec / 3);
    try {
      nodes.rainGain.gain.cancelScheduledValues?.(t);
      nodes.rainGain.gain.setTargetAtTime((layers.rain || 0) * 0.55, t, tc);
      nodes.breezeGain.gain.cancelScheduledValues?.(t);
      nodes.breezeGain.gain.setTargetAtTime((layers.breeze || 0) * 0.32, t, tc);
    } catch {}
  }

  function playRhodesChord(ctx, bus, chord, startTime, durationSec, mood, isNight = false) {
    try {
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      const cutoff = isNight ? Math.round(mood.filterCutoff * 0.84) : mood.filterCutoff;
      lp.frequency.setValueAtTime(cutoff, startTime);
      lp.Q.value = 0.7;

      const env = ctx.createGain();
      const peak = 0.22;
      env.gain.setValueAtTime(0.0001, startTime);
      env.gain.linearRampToValueAtTime(peak, startTime + 0.065);
      env.gain.exponentialRampToValueAtTime(peak * 0.42, startTime + Math.min(0.62, durationSec * 0.38));
      env.gain.exponentialRampToValueAtTime(0.0001, startTime + durationSec);

      lp.connect(env);
      env.connect(bus);

      chord.notes.forEach((midi, idx) => {
        const osc = ctx.createOscillator();
        const noteGain = ctx.createGain();
        // Warm sine fundamentals with a subtle triangle shimmer on upper tone
        osc.type = idx === chord.notes.length - 1 ? 'triangle' : 'sine';
        const freq = midiToFreq(midi);
        const detune = (idx % 2 === 0 ? -1 : 1) * 2.2;
        const noteStart = startTime + idx * 0.012;
        osc.frequency.setValueAtTime(freq, noteStart);
        if (osc.detune) osc.detune.setValueAtTime(detune, noteStart);
        noteGain.gain.value = (idx === chord.notes.length - 1 ? 0.14 : 0.24) / Math.max(1, Math.sqrt(chord.notes.length));
        osc.connect(noteGain);
        noteGain.connect(lp);
        osc.start(noteStart);
        osc.stop(startTime + durationSec + 0.06);
      });
    } catch {}
  }

  function playSoftPulse(ctx, bus, startTime, vol = 0.1) {
    try {
      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(108, startTime);
      osc.frequency.exponentialRampToValueAtTime(48, startTime + 0.075);
      env.gain.setValueAtTime(0.0001, startTime);
      env.gain.linearRampToValueAtTime(vol, startTime + 0.008);
      env.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.09);
      osc.connect(env);
      env.connect(bus);
      osc.start(startTime);
      osc.stop(startTime + 0.11);
    } catch {}
  }

  function playSoftBrush(ctx, bus, startTime, vol = 0.032) {
    try {
      if (!brushBuffer) {
        brushBuffer = createPinkNoiseBuffer(ctx, 0.18);
      }
      const src = ctx.createBufferSource();
      src.buffer = brushBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(2400, startTime);
      bp.Q.value = 1.1;
      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, startTime);
      env.gain.linearRampToValueAtTime(vol, startTime + 0.006);
      env.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.042);
      src.connect(bp);
      bp.connect(env);
      env.connect(bus);
      src.start(startTime, Math.random() * 0.08, 0.06);
    } catch {}
  }

  function pickStepwisePluckNote(scale) {
    if (!scale || scale.length === 0) return 67;
    const step = Math.floor(Math.random() * 5) - 2; // -2..+2 smooth melodic motion
    const rawIdx = lastPluckIdx + (step === 0 ? (Math.random() < 0.5 ? 1 : -1) : step);
    lastPluckIdx = Math.max(0, Math.min(scale.length - 1, rawIdx));
    return scale[lastPluckIdx];
  }

  function playSoftBass(ctx, bus, midi, startTime, durationSec, cutoff = 260) {
    try {
      const osc = ctx.createOscillator();
      const lp = ctx.createBiquadFilter();
      const env = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(midiToFreq(midi), startTime);
      lp.type = 'lowpass';
      lp.frequency.value = cutoff;
      env.gain.setValueAtTime(0.0001, startTime);
      env.gain.linearRampToValueAtTime(0.28, startTime + 0.035);
      env.gain.exponentialRampToValueAtTime(0.0001, startTime + durationSec);
      osc.connect(lp);
      lp.connect(env);
      env.connect(bus);
      osc.start(startTime);
      osc.stop(startTime + durationSec + 0.04);
    } catch {}
  }

  function playSoftPluck(ctx, bus, midi, startTime, durationSec = 0.55) {
    try {
      const osc = ctx.createOscillator();
      const lp = ctx.createBiquadFilter();
      const env = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(midiToFreq(midi), startTime);
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(1750, startTime);
      lp.frequency.exponentialRampToValueAtTime(680, startTime + durationSec);
      env.gain.setValueAtTime(0.0001, startTime);
      env.gain.linearRampToValueAtTime(0.11, startTime + 0.018);
      env.gain.exponentialRampToValueAtTime(0.0001, startTime + durationSec);
      osc.connect(lp);
      lp.connect(env);
      env.connect(bus);
      osc.start(startTime);
      osc.stop(startTime + durationSec + 0.03);
    } catch {}
  }

  function scheduleCricketChirp(ctx, targetNode, startTime, strength = 0.5) {
    try {
      const pulses = 2 + Math.floor(Math.random() * 2);
      for (let i = 0; i < pulses; i += 1) {
        const t0 = startTime + i * 0.068;
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(3050 + Math.random() * 260, t0);
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.linearRampToValueAtTime(0.032 * strength, t0 + 0.012);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.048);
        osc.connect(g);
        g.connect(targetNode);
        osc.start(t0);
        osc.stop(t0 + 0.06);
      }
    } catch {}
  }

  function scheduleBirdNote(ctx, targetNode, startTime, strength = 0.5) {
    try {
      const base = 1850 + Math.random() * 520;
      for (let i = 0; i < 2; i += 1) {
        const t0 = startTime + i * 0.14;
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(base * (i === 0 ? 1 : 1.18), t0);
        osc.frequency.exponentialRampToValueAtTime(base * (i === 0 ? 1.16 : 0.96), t0 + 0.11);
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.linearRampToValueAtTime(0.04 * strength, t0 + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.13);
        osc.connect(g);
        g.connect(targetNode);
        osc.start(t0);
        osc.stop(t0 + 0.15);
      }
    } catch {}
  }

  function stopScheduler() {
    if (schedulerId !== null) {
      clearInterval(schedulerId);
      schedulerId = null;
    }
  }

  function schedulerTick() {
    if (disposed || hidden || !unlocked) {
      stopScheduler();
      return;
    }
    if (!statePrefs.bgmEnabled && !statePrefs.ambientEnabled) {
      stopScheduler();
      return;
    }
    const ctx = audioSfx?.getContext?.();
    if (!ctx || ctx.state !== 'running') return;

    const now = ctx.currentTime;
    const lookahead = 0.42;

    // 1. BGM Lo-fi Beat Scheduler
    if (statePrefs.bgmEnabled) {
      const bgmBus = audioSfx?.getBus?.('bgm');
      if (bgmBus) {
        const beatSec = 60 / currentMood.bpm;
        if (nextBeatTime < now - 0.5 || nextBeatTime === 0) {
          nextBeatTime = now + 0.06;
        }
        let guard = 0;
        const isNight = currentTimeOfDay === 'night';
        const isFestive = currentMood.id === 'festive';
        const isTense = currentMood.id === 'tense';
        while (nextBeatTime < now + lookahead && guard < 8) {
          guard += 1;
          const chord = currentMood.chords[barIndex % currentMood.chords.length];
          const swingOffset = (beatInBar % 2 === 1) ? beatSec * currentMood.swing : 0;
          const hitTime = nextBeatTime + swingOffset;

          if (beatInBar === 0) {
            playRhodesChord(ctx, bgmBus, chord, hitTime, beatSec * 3.85, currentMood, isNight);
            playSoftBass(ctx, bgmBus, chord.bass, hitTime, beatSec * 1.9, currentMood.bassCutoff);
            if (!isTense) {
              playSoftPulse(ctx, bgmBus, hitTime, isFestive ? 0.115 : 0.09);
            }
          } else if (beatInBar === 2) {
            // Soft fifth bass pulse on beat 3
            playSoftBass(ctx, bgmBus, chord.bass + 7, hitTime, beatSec * 1.5, currentMood.bassCutoff);
            if (isFestive) {
              playSoftPulse(ctx, bgmBus, hitTime + beatSec * 0.5, 0.065);
            }
          } else if ((beatInBar === 1 || beatInBar === 3) && !isTense) {
            playSoftBrush(ctx, bgmBus, hitTime, isFestive ? 0.036 : 0.026);
          }

          // Smooth stepwise pentatonic pluck on gentle beats
          const pluckChance = isFestive
            ? (beatInBar === 1 ? 0.72 : beatInBar === 3 ? 0.62 : 0)
            : (beatInBar === 1 ? 0.58 : beatInBar === 3 ? 0.46 : 0);
          if (pluckChance > 0 && Math.random() < pluckChance) {
            const note = pickStepwisePluckNote(currentMood.pluckScale);
            playSoftPluck(ctx, bgmBus, note, hitTime, beatSec * 1.15);
            if (isFestive && beatInBar === 3 && Math.random() < 0.45) {
              const answer = pickStepwisePluckNote(currentMood.pluckScale);
              playSoftPluck(ctx, bgmBus, answer, hitTime + beatSec * 0.5, beatSec * 0.85);
            }
          }

          nextBeatTime += beatSec;
          beatInBar += 1;
          if (beatInBar >= 4) {
            beatInBar = 0;
            barIndex = (barIndex + 1) % currentMood.chords.length;
          }
        }
      }
    }

    // 2. Ambient Bio-acoustic Scheduler (crickets / distant birds)
    if (statePrefs.ambientEnabled && ambientNodes?.bioLp) {
      const layers = currentScene.layers || {};
      if ((layers.crickets || 0) > 0.05) {
        if (nextCricketAt < now) nextCricketAt = now + 1.4 + Math.random() * 2.4;
        if (nextCricketAt < now + lookahead) {
          scheduleCricketChirp(ctx, ambientNodes.bioLp, nextCricketAt, layers.crickets);
          nextCricketAt = now + 2.2 + Math.random() * 3.4;
        }
      }
      if ((layers.birds || 0) > 0.05) {
        if (nextBirdAt < now) nextBirdAt = now + 4.5 + Math.random() * 5.0;
        if (nextBirdAt < now + lookahead) {
          scheduleBirdNote(ctx, ambientNodes.bioLp, nextBirdAt, layers.birds);
          nextBirdAt = now + 7.5 + Math.random() * 7.5;
        }
      }
    }
  }

  function startSchedulerIfNeeded() {
    if (disposed || hidden || !unlocked) {
      stopScheduler();
      return;
    }
    if (!statePrefs.bgmEnabled && !statePrefs.ambientEnabled) {
      stopScheduler();
      return;
    }
    if (statePrefs.ambientEnabled) {
      ensureAmbientGraph();
      applyAmbientLayerTargets(0.45);
    }
    if (schedulerId === null) {
      schedulerId = setInterval(schedulerTick, 260);
      schedulerTick();
    }
  }

  function unlock() {
    if (disposed) return false;
    const ok = audioSfx?.unlock?.();
    if (!ok) return false;
    unlocked = true;
    const ctx = audioSfx?.getContext?.();
    if (ctx && nextBeatTime === 0) {
      nextBeatTime = ctx.currentTime + 0.08;
    }
    if (!hidden) {
      syncBusGains(0.35);
      if (statePrefs.ambientEnabled) {
        ensureAmbientGraph();
        applyAmbientLayerTargets(0.5);
      }
      startSchedulerIfNeeded();
    }
    return true;
  }

  function updateContext(params = {}) {
    const nextMood = resolveBgmMood(params);
    const nextScene = resolveAmbientScene(params);
    const moodChanged = nextMood.id !== currentMood.id;
    const sceneChanged = nextScene.id !== currentScene.id;
    currentMood = nextMood;
    currentScene = nextScene;
    if (params.timeOfDay) {
      currentTimeOfDay = params.timeOfDay;
    }

    if (moodChanged) {
      if (barIndex >= currentMood.chords.length) {
        barIndex = 0;
      }
      lastPluckIdx = Math.min(2, Math.max(0, (currentMood.pluckScale?.length || 1) - 1));
    }
    if (sceneChanged && unlocked && !hidden) {
      applyAmbientLayerTargets(0.9);
    }
  }

  function setHidden(isHiddenFlag) {
    const nextHidden = Boolean(isHiddenFlag);
    if (hidden === nextHidden) return;
    hidden = nextHidden;

    if (hidden) {
      stopScheduler();
      syncBusGains(0.06);
      applyAmbientLayerTargets(0.08);
      audioSfx?.suspend?.();
    } else if (unlocked && (statePrefs.bgmEnabled || statePrefs.ambientEnabled || !audioSfx?.isMuted?.())) {
      audioSfx?.resume?.();
      const ctx = audioSfx?.getContext?.();
      if (ctx) nextBeatTime = ctx.currentTime + 0.12;
      syncBusGains(0.35);
      applyAmbientLayerTargets(0.55);
      startSchedulerIfNeeded();
    }
  }

  function setBgmEnabled(enabled) {
    statePrefs.bgmEnabled = Boolean(enabled);
    syncBusGains(0.22);
    if (statePrefs.bgmEnabled && unlocked && !hidden) {
      audioSfx?.resume?.();
      const ctx = audioSfx?.getContext?.();
      if (ctx) nextBeatTime = ctx.currentTime + 0.08;
    }
    startSchedulerIfNeeded();
    return statePrefs.bgmEnabled;
  }

  function setAmbientEnabled(enabled) {
    statePrefs.ambientEnabled = Boolean(enabled);
    syncBusGains(0.25);
    applyAmbientLayerTargets(0.45);
    if (statePrefs.ambientEnabled && unlocked && !hidden) {
      audioSfx?.resume?.();
      ensureAmbientGraph();
    }
    startSchedulerIfNeeded();
    return statePrefs.ambientEnabled;
  }

  function setBgmVolume(level) {
    statePrefs.bgmVolume = normalizeVolumeLevel(level);
    syncBusGains(0.18);
    return statePrefs.bgmVolume;
  }

  function setAmbientVolume(level) {
    statePrefs.ambientVolume = normalizeVolumeLevel(level);
    syncBusGains(0.18);
    return statePrefs.ambientVolume;
  }

  function getPrefs() {
    return { ...statePrefs };
  }

  function getState() {
    return {
      unlocked,
      hidden,
      schedulerRunning: schedulerId !== null,
      moodId: currentMood.id,
      moodLabel: currentMood.label,
      bpm: currentMood.bpm,
      ambientId: currentScene.id,
      ambientLabel: currentScene.label,
      ambientLayers: { ...currentScene.layers },
      bgmGainTarget: getTargetBgmGain(),
      ambientGainTarget: getTargetAmbientGain(),
      prefs: { ...statePrefs },
    };
  }

  function dispose() {
    disposed = true;
    stopScheduler();
    if (ambientNodes) {
      try { ambientNodes.rainSrc.stop(); } catch {}
      try { ambientNodes.breezeSrc.stop(); } catch {}
      ambientNodes = null;
    }
  }

  return {
    unlock,
    updateContext,
    setHidden,
    setBgmEnabled,
    setAmbientEnabled,
    setBgmVolume,
    setAmbientVolume,
    getPrefs,
    getState,
    dispose,
  };
}
