/**
 * Main Entry Point — Nosy Landlord: Full House v0.1
 * Connects Engine, TimeController, Save, Redraw, Uniform-Scale Pan/Zoom, Tutorial, and UI.
 */

import {
  POKDENG_BETS,
  startPokDengHand,
  resolvePokDengAction,
} from './pokdeng.js';
import {
  MAMA_CUP_RECIPES,
  playMamaCupRound,
} from './mama-cup.js';
import { loadDataInBrowser } from './data-store.js';
import { spawnMascotPetFx } from './pets.js';
import { computeFxAnchor, spawnBillboardBurst } from './billboard-fx.js';
import { createVehicleController } from './vehicles.js';
import {
  GAME_VERSION,
  initGameData,
  getBanterData,
  eavesdropBanter,
  createInitialState,
  buildFloor,
  expandBuildingWidth,
  buildStairs,
  buildF1Amenity,
  upgradeF1Amenity,
  demolishF1Amenity,
  buildCommunalAmenity,
  upgradeCommunalAmenity,
  demolishCommunalAmenity,
  digBasementFloor,
  getBasementDepth,
  petAlleyMascot,
  getUnlockStatus,
  buildRoom,
  demolishRoom,
  upgradeRoom,
  buyFurniture,
  buyRoomUpgrade,
  getBulkInstallEligibleRooms,
  bulkInstallRoomItem,
  buyFloorKeycard,
  buyFloorElevator,
  inspectRoom,
  decideShadyResident,
  cancelShadyDeal,
  setDormRule,
  askInterviewQuestion,
  negotiateApplicantDeposit,
  markChatNoticesRead,
  resolveRentDeferChat,
  startRentChaseDm,
  resolveChatChannel,
  isChatRecordNotice,
  replyJuristicChat,
  CHAT_VOUCHER_COST,
  CHAT_INVESTIGATE_COST,
  CHAT_TREAT_COST,
  resolveMajorEvent,
  placeLotteryBet,
  hireStaff,
  fireStaff,
  manageMapReview,
  equipRelic,
  unequipRelic,
  equipTitle,
  buyOrSelectTheme,
  buyPrestigeProp,
  setCustomDormName,
  DORM_NAME_MAX_LEN,
  countDormNameChars,
  getDormDisplayName,
  getDormNamePresets,
  sanitizeDormName,
  redeemGiftCode,
  acceptTenantQuest,
  declineTenantQuest,
  hostBigEvent,
  resolveBuildingEvent,
  resolveAnnualAward,
  getSeasonInfo,
  executeRoomMove,
  resolveDepositDrama,
  claimMilestone,
  acceptApplicant,
  rejectApplicant,
  refreshApplicants,
  evictHousehold,
  pickRandomBubble,
  resolveBubble,
  resolveArcChoice,
  resolvePoliceRaid,
  resolvePageExpose,
  assignParkingSlot,
  unassignParkingSlot,
  setParkingFee,
  setCurbPolicy,
  resolveCurbVehicleAction,
  resolveCurbDrama,
  getMutatorMeta,
  evaluateEnding,
  continueEndlessMode,
  startNewGameWithMutator,
  tickWeek,
  formatDeductionSummary,
} from './engine.js';
import { createTimeController } from './time.js';
import { createVisualRng } from './rng.js';
import {
  TUTORIAL_KEY,
  SAVE_STORAGE_WARNING_MSG,
  SAVE_BACKUP_RESTORED_MSG,
  saveLocal,
  loadLocalWithRecovery,
  backupStateToLocalBak,
  clearLocal,
  exportSaveCode,
  importSaveCode,
  loadMeta,
  saveMeta,
} from './save.js';
import {
  isCloudConfigured,
  loadAuthSession,
  signUp,
  signIn,
  signOut,
  requestPasswordReset,
  parseRecoveryHash,
  updatePasswordWithRecovery,
  fetchCloudSave,
  uploadCloudSave,
  deleteCloudSave,
  decideSaveConflict,
  createCloudAutoSyncController,
} from './cloud-save.js';
import {
  DIM,
  getWorldBounds,
  getOutputAnchor,
  floorTopY,
  slotLeftX,
  getStairwellCenterX,
  clampCamera,
  zoomAroundPoint,
  createDormMotionAdapter,
  ensureShadowboxDefs,
} from './art.js';
import { createAudioSfx } from './audio-sfx.js';
import {
  createAudioBgm,
  loadAudioPrefs,
  saveAudioPrefs,
  resolveBgmMood,
  resolveAmbientScene,
} from './audio-bgm.js';
import { loadAnimPrefs, saveAnimPrefs, applyAnimPrefsToDom, syncActorAnimVisuals } from './anim.js';
import { createActorMotion } from './core/actor-motion.js';
import { createBanterController } from './core/banter.js';
import { createLayerBaker } from './core/layer-baker.js';
import { createRedrawController, isLiteDevice } from './redraw.js';
import { initNotices, detectInAppBrowser, shouldNotifyVersionChange, showUpdateBar, hideUpdateBar } from './notices.js';
import {
  renderHud,
  updateTimeBarOnly,
  renderDock,
  renderStageBubbles,
  spawnFloatBadge,
  spawnSceneJuiceFx,
  highlightRoomInWorld,
  renderTutorialCard,
  renderGuideCoachCard,
  renderTitleScreen,
  renderSheet,
  GUIDE_PAGES,
} from './ui.js';
import {
  loadGuidePrefs,
  saveGuidePrefs,
  isDormEmptyStarter,
} from './guide.js';

const hudEl = document.getElementById('hud');
const stageEl = document.getElementById('stage');
const sceneEl = document.getElementById('scene');
const worldEl = document.getElementById('world');
const bubblesEl = document.getElementById('stage-bubbles');
const floatsEl = document.getElementById('stage-floats');
const dockEl = document.getElementById('dock');
const toastEl = document.getElementById('toast');
const sheetEl = document.getElementById('sheet');
const tutorialCardEl = document.getElementById('tutorial-card');
const guideCoachEl = document.getElementById('guide-coach-card');
const titleScreenEl = document.getElementById('title-screen');
const noticeBarEl = document.getElementById('notice-bar');
const updateBarEl = document.getElementById('update-bar');
const appEl = document.getElementById('app');

const VERSION_CHECK_THROTTLE_MS = 5 * 60 * 1000;
let lastVersionCheckTs = 0;
let deferredInstallPrompt = null;

function isEmbeddedIframe() {
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
}

function isCrossOriginIframe() {
  try {
    if (window.self === window.top) return false;
    return window.top.location.origin !== window.location.origin;
  } catch {
    return true;
  }
}

function detectStandaloneMode() {
  try {
    return Boolean(
      (typeof window.matchMedia === 'function' && window.matchMedia('(display-mode: standalone)').matches)
      || window.navigator?.standalone === true
    );
  } catch {
    return false;
  }
}

function detectIosBrowser() {
  try {
    const ua = String(navigator.userAgent || '');
    return /iPad|iPhone|iPod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  } catch {
    return false;
  }
}

function registerPwaServiceWorker() {
  try {
    if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return;
    const proto = String(location.protocol || '');
    const host = String(location.hostname || '').toLowerCase();
    const isSecure = proto === 'https:' || host === 'localhost' || host === '127.0.0.1';
    if (!isSecure) return;
    if (isCrossOriginIframe()) return;
    navigator.serviceWorker.register(`./sw.js?v=${GAME_VERSION}`, { scope: './' }).catch(() => {});
  } catch {}
}

async function checkRemoteVersionThrottled(force = false) {
  try {
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return false;
    const now = Date.now();
    if (!force && now - lastVersionCheckTs < VERSION_CHECK_THROTTLE_MS) return false;
    lastVersionCheckTs = now;
    const res = await fetch('./version.json', { cache: 'no-cache' });
    if (!res.ok) return false;
    const data = await res.json();
    const remoteVer = data?.version || '';
    if (shouldNotifyVersionChange(GAME_VERSION, remoteVer)) {
      showUpdateBar(updateBarEl, remoteVer, { onReload: () => location.reload() });
      return true;
    }
    hideUpdateBar(updateBarEl);
    return false;
  } catch {
    return false;
  }
}

let state = null;
const timeCtrl = createTimeController({ speed: 1 });
const visRng = createVisualRng(Date.now());
const audioSfx = createAudioSfx({ muted: false });
const initialAudioPrefs = loadAudioPrefs();
const initialAnimPrefs = loadAnimPrefs();
const audioBgm = createAudioBgm({ audioSfx, prefs: initialAudioPrefs });
ensureShadowboxDefs(sceneEl);
// Lite devices: smaller plates rasterized one at a time (same limits as iOS) but still caching all 3 times of day
const liteDevice = isLiteDevice(navigator, Boolean(detectInAppBrowser()));
const layerBaker = createLayerBaker(sceneEl, liteDevice
  ? { targetDpr: 2, isIOS: true, maxCacheEntries: 3 }
  : { targetDpr: 2 });
const LITE_MOTION_STEP_MS = 30;
let vehicleCtrl = null;
const actorMotion = createActorMotion(worldEl, createDormMotionAdapter(), {
  visRng,
  maxDtMs: 250,
  onBoardVehicle: (pid, _spot, st, tod) => vehicleCtrl?.launchDeparture(pid, st, tod),
  isVehicleDrivingIn: (pid) => Boolean(vehicleCtrl?.isDrivingIn(pid)),
});
vehicleCtrl = createVehicleController(
  worldEl,
  (st) => ({
    DIM,
    slotLeftX,
    floorTopY,
    bounds: getWorldBounds(st || state),
  }),
  {
    getBoardingIds: () => actorMotion.getBoardingVehicleIds(),
    onVehicleParked: (pid, spot, st) => actorMotion.alightFromVehicle(pid, st, spot),
  }
);
const banterCtrl = createBanterController(worldEl, {
  actorMotion,
  visRng,
  getBanterPairs: () => getBanterData()?.pairs || [],
  getBuildingBounds: (st) => {
    const b = getWorldBounds(st || state);
    return { minX: DIM.padX, maxX: DIM.padX + b.buildingW };
  },
});
const redrawCtrl = createRedrawController(worldEl, { actorMotion, layerBaker, banterCtrl, vehicleCtrl });
if (typeof window !== 'undefined') {
  window.__nlfhBake = Object.freeze({
    getStats: () => layerBaker.getStats(),
    waitForBake: () => redrawCtrl.waitForBake(),
  });
  window.__nlfhAudio = Object.freeze({
    isMuted: () => audioSfx.isMuted(),
    setMuted: (m) => audioSfx.setMuted(m),
    play: (name, opts) => audioSfx.play(name, opts),
    getStatus: () => ({
      sfx: audioSfx.getDebugInfo(),
      bgm: audioBgm.getState(),
    }),
    isBgmEnabled: () => audioBgm.getPrefs().bgmEnabled,
    isAmbientEnabled: () => audioBgm.getPrefs().ambientEnabled,
    setBgmEnabled: (v) => {
      const next = audioBgm.setBgmEnabled(v);
      uiState.bgmEnabled = next;
      saveAudioPrefs(audioBgm.getPrefs());
      return next;
    },
    setAmbientEnabled: (v) => {
      const next = audioBgm.setAmbientEnabled(v);
      uiState.ambientEnabled = next;
      saveAudioPrefs(audioBgm.getPrefs());
      return next;
    },
  });
  window.__nlfhAnim = Object.freeze({
    isEnabled: () => uiState.sceneAnimEnabled !== false,
    setEnabled: (v) => {
      uiState.sceneAnimEnabled = Boolean(v);
      saveAnimPrefs({ enabled: uiState.sceneAnimEnabled });
      applyAnimPrefsToDom(stageEl, { enabled: uiState.sceneAnimEnabled }, {
        hidden: document.hidden,
        speed: timeCtrl.getSnapshot().speed,
      });
      return uiState.sceneAnimEnabled;
    },
    fastForwardToTod: (targetTod) => {
      const prevSpeed = timeCtrl.getSnapshot().speed;
      timeCtrl.setSpeed(4);
      for (let i = 0; i < 240; i += 1) {
        if (timeCtrl.getSnapshot().timeOfDay === targetTod) break;
        timeCtrl.advance(250);
      }
      timeCtrl.setSpeed(prevSpeed);
      return timeCtrl.getSnapshot().timeOfDay;
    },
    getDomState: () => ({
      animOff: stageEl.classList.contains('anim-off'),
      isHidden: stageEl.classList.contains('is-hidden'),
      isPaused: stageEl.classList.contains('is-paused'),
    }),
  });
  window.__nlfhJuice = Object.freeze({
    spawn: (opts) => spawnSceneJuiceFx(worldEl, opts),
    highlightRoom: (roomId, dur) => state && highlightRoomInWorld(worldEl, state, roomId, dur),
  });
  window.__nlfhMotion = Object.freeze({
    getAll: () => actorMotion.getAllActorSnapshots(),
    get: (id) => actorMotion.getActorSnapshot(id),
    step: (dtMs, overrides) => state && actorMotion.step(dtMs, state, {
      running: true,
      speed: timeCtrl.getSnapshot().speed || 1,
      timeOfDay: timeCtrl.getSnapshot().timeOfDay,
      ...(overrides || {}),
    }),
    triggerF1Errand: (id, slotIdx) => state && actorMotion.triggerF1Errand?.(id, state, slotIdx),
    triggerNightSneak: (id) => state && actorMotion.triggerNightSneak?.(id, state),
    triggerVehicleCommuteOut: (id) => state && actorMotion.triggerVehicleCommuteOut?.(id, state),
    fitCamera: (mode) => fitCamera(mode),
  });
  window.__nlfhBanter = Object.freeze({
    getActive: () => banterCtrl.getActiveBanter(),
    forceStart: (opts) => state && banterCtrl.forceStartBanter(state, opts),
    step: (dtMs, overrides) => state && banterCtrl.step(dtMs, state, {
      running: true,
      speed: timeCtrl.getSnapshot().speed || 1,
      timeOfDay: timeCtrl.getSnapshot().timeOfDay,
      weather: getSeasonInfo(state.week, state.mutator).isRainy ? 'rain' : 'clear',
      ...(overrides || {}),
    }),
    clear: () => banterCtrl.clear(),
  });
  window.__nlfhVehicles = Object.freeze({
    getSnapshot: () => vehicleCtrl.getSnapshot(),
    sync: (tod) => state && vehicleCtrl.syncVehicles(state, tod || timeCtrl.getSnapshot().timeOfDay),
    triggerTrip: (pid, dir) => state && vehicleCtrl.triggerCommuteTrip(pid, state, dir),
    step: (dtMs, overrides) => state && vehicleCtrl.step(dtMs, state, {
      running: true,
      speed: timeCtrl.getSnapshot().speed || 1,
      timeOfDay: timeCtrl.getSnapshot().timeOfDay,
      ...(overrides || {}),
    }),
  });
  window.__nlfhEnding = Object.freeze({
    getEnding: () => state?.endingReached || null,
    evaluate: () => state && evaluateEnding(state),
    previewEnding: (endingObj) => {
      if (!state || !endingObj) return false;
      const syncedWeek = Number.isFinite(Number(endingObj.week)) ? Math.max(1, Math.floor(Number(endingObj.week))) : state.week;
      state = { ...state, week: syncedWeek, endingReached: endingObj };
      uiState.modal = null;
      uiState.showTitle = false;
      renderAll();
      return true;
    },
    openNgPlus: () => {
      uiState.showTitle = false;
      uiState.modal = { kind: 'ngPlus' };
      renderAll();
      return true;
    },
    openSettings: () => {
      uiState.showTitle = false;
      uiState.modal = { kind: 'settings' };
      renderAll();
      return true;
    },
    openGuide: (tab = 'start') => {
      uiState.showTitle = false;
      uiState.modal = { kind: 'guide', tab: String(tab || 'start'), returnTo: null };
      renderAll();
      return true;
    },
    openGuideImages: (page = 0) => {
      const idx = Math.max(0, Math.min(GUIDE_PAGES.length - 1, Math.floor(Number(page) || 0)));
      uiState.showTitle = false;
      uiState.modal = { kind: 'guideImages', page: idx, zoomed: false, returnTo: null };
      renderAll();
      return true;
    },
    openAccount: () => {
      uiState.showTitle = false;
      uiState.modal = { kind: 'account' };
      renderAll();
      return true;
    },
    getPauseSnapshot: () => timeCtrl.getSnapshot(),
    tickWeeksFast: (n = 1) => {
      const count = Math.max(0, Math.min(400, Math.floor(Number(n) || 0)));
      let lastReport = null;
      for (let i = 0; i < count; i++) {
        const res = tickWeek(state);
        state = res.state;
        lastReport = res.report;
        if (state.pendingEvent) state.pendingEvent = null;
        if (state.endingReached) state.endingReached = null;
      }
      persistState(state);
      renderAll();
      return { week: state.week, cash: state.cash, lastReport };
    },
    openDecadeHistory: () => {
      uiState.showTitle = false;
      uiState.modal = { kind: 'decadeHistory' };
      renderAll();
      return true;
    },
    openConfirmReset: (mutatorId = null) => {
      uiState.showTitle = false;
      uiState.modal = { kind: 'confirmNewGame', mode: mutatorId ? 'mutator' : 'reset', mutatorId: mutatorId || null, returnTo: 'settings' };
      renderAll();
      return true;
    },
    seedDecadeReports: (reports) => {
      if (!state || !Array.isArray(reports)) return false;
      state = { ...state, decadeReports: reports.slice(-10) };
      renderAll();
      return true;
    },
    showUpdateBar: (ver) => showUpdateBar(updateBarEl, ver, { onReload: () => location.reload() }),
    startMutator: (mutatorId) => {
      clearLocal();
      uiState.modal = null;
      uiState.monthlyReport = null;
      uiState.lifeNotice = null;
      uiState.lifeQueue = [];
      uiState.activeBubble = null;
      uiState.showTitle = false;
      uiState.tutorialStep = null;
      state = startNewGameWithMutator(mutatorId || null, Date.now());
      saveLocal(state);
      actorMotion.reset();
      vehicleCtrl.reset();
      banterCtrl.clear();
      fitCamera();
      renderAll(true);
      return state.mutator;
    },
  });
}

const uiState = {
  showTitle: true,
  hasSavedGame: false,
  soundMuted: false,
  bgmEnabled: initialAudioPrefs.bgmEnabled,
  ambientEnabled: initialAudioPrefs.ambientEnabled,
  sceneAnimEnabled: initialAnimPrefs.enabled,
  bgmVolume: initialAudioPrefs.bgmVolume,
  ambientVolume: initialAudioPrefs.ambientVolume,
  bgmMoodLabel: 'ซอย 9 ชิล ๆ',
  ambientLabel: 'ลมซอย 9 เบา ๆ และเสียงนก',
  modal: null,
  monthlyReport: null,
  lifeNotice: null,
  lifeQueue: [],
  tutorialStep: null,
  cloud: {
    configured: isCloudConfigured(),
    session: loadAuthSession(),
    authTab: 'login',
    recovery: null,
    draftEmail: '',
    busy: false,
    statusMsg: '',
    errorMsg: '',
    lastSyncedAt: '',
    conflict: null,
  },
  guidePrefs: loadGuidePrefs(),
  guideCoachEnabled: false,
  activeBubble: null,
  nextBubbleCooldownMs: null,
  pwa: {
    isStandalone: detectStandaloneMode(),
    inIframe: isEmbeddedIframe(),
    inAppBrowser: null,
    canPrompt: false,
    installed: false,
    isIos: detectIosBrowser(),
  },
};

try {
  window.addEventListener('beforeinstallprompt', (e) => {
    try {
      e.preventDefault();
      deferredInstallPrompt = e;
      uiState.pwa.canPrompt = true;
      if (uiState.modal?.kind === 'settings') renderAll();
    } catch {}
  });
  window.addEventListener('appinstalled', () => {
    deferredInstallPrompt = null;
    uiState.pwa.canPrompt = false;
    uiState.pwa.installed = true;
    uiState.pwa.isStandalone = true;
    if (uiState.modal?.kind === 'settings' || uiState.modal?.kind === 'installGuide') renderAll();
  });
} catch {}

// Uniform Scale Camera on <g id="world"> with viewport clamping & pinch-center zoom
const DRAG_THRESHOLD_PX = 8;
let cam = { x: 0, y: 0, k: 0.72, minK: 0.3, maxK: 1.8 };
let cameraMode = 'play'; // 'play' (stairwell + ~3.2 slots) | 'fitAll' (entire building)
const activePointers = new Map();
let isDraggingStage = false;
let lastStagePointerTs = 0;
let suppressClickUntil = 0;
let lastPinchDist = 0;
let lastPinchMid = null;
let cachedStageRect = { width: 0, height: 0, left: 0, top: 0 };
let cachedBoundsState = null;
let cachedWorldBounds = null;
let lastCamTransform = '';

function refreshStageRect() {
  const rect = stageEl.getBoundingClientRect();
  if (rect.width > 0 && rect.height > 0) {
    cachedStageRect = { width: rect.width, height: rect.height, left: rect.left, top: rect.top };
  }
  return cachedStageRect;
}

function getCachedStageRect() {
  if (cachedStageRect.width <= 0 || cachedStageRect.height <= 0) {
    return refreshStageRect();
  }
  return cachedStageRect;
}

function getCachedBounds(st) {
  if (!st) return null;
  if (cachedBoundsState !== st || !cachedWorldBounds) {
    cachedBoundsState = st;
    cachedWorldBounds = getWorldBounds(st);
  }
  return cachedWorldBounds;
}

/** Always allow zooming out far enough to see the full width of a wide dorm. */
function getMinZoom(rect, bounds) {
  if (!bounds || !(rect?.width > 0)) return 0.3;
  const fullWidthK = (rect.width - 12) / (bounds.width + Math.abs(bounds.minX || -48) + 8);
  return Math.max(0.1, Math.min(0.3, fullWidthK));
}

function applyCamera() {
  if (state) {
    const rect = getCachedStageRect();
    const bounds = getCachedBounds(state);
    cam.minK = getMinZoom(rect, bounds);
    cam = clampCamera(cam, rect.width, rect.height, bounds);
  }
  const nextTf = `translate(${cam.x.toFixed(1)} ${cam.y.toFixed(1)}) scale(${cam.k.toFixed(3)})`;
  if (nextTf !== lastCamTransform) {
    lastCamTransform = nextTf;
    worldEl.setAttribute('transform', nextTf);
    const rect = getCachedStageRect();
    if (rect && rect.width > 0 && rect.height > 0 && cam.k > 0) {
      const pad = 180;
      const vp = {
        minX: (-cam.x) / cam.k - pad,
        maxX: (rect.width - cam.x) / cam.k + pad,
        minY: (-cam.y) / cam.k - pad,
        maxY: (rect.height - cam.y) / cam.k + pad,
      };
      actorMotion.setViewport(vp);
      vehicleCtrl.setViewport(vp);
    }
  }
}

function fitCamera(mode = cameraMode) {
  if (!state) return;
  const rect = refreshStageRect();
  const bounds = getCachedBounds(state);
  if (rect.width <= 0 || rect.height <= 0) return;

  cameraMode = mode === 'fitAll' ? 'fitAll' : 'play';
  cam.minK = getMinZoom(rect, bounds);
  const topPadWorld = Math.abs(bounds.minY || 0);
  if (cameraMode === 'fitAll') {
    const leftMarginW = Math.abs(bounds.minX || -48);
    const totalSpanW = bounds.width + leftMarginW + 8;
    const kx = (rect.width - 12) / totalSpanW;
    const ky = (rect.height - 12) / bounds.height;
    cam.k = Math.max(cam.minK, Math.min(1.05, Math.min(kx, ky)));
    cam.x = (rect.width - totalSpanW * cam.k) / 2 + leftMarginW * cam.k;
    cam.y = Math.max(topPadWorld * cam.k + 8, rect.height - (bounds.height - topPadWorld) * cam.k - 8);
  } else {
    // Default play view: show Soi 9 sign + stairwell + ~3.1 slots without clipping left edge
    const leftPadPx = 8;
    const soiLeftX = DIM.padX - 34;
    const playSpanW = (DIM.padX - soiLeftX) + DIM.core + 3.1 * DIM.slot;
    const playK = (rect.width - leftPadPx - 4) / playSpanW;
    cam.k = Math.max(cam.minK, Math.min(1.05, playK));
    cam.x = -soiLeftX * cam.k + leftPadPx;
    cam.y = Math.max(topPadWorld * cam.k + 8, rect.height - (bounds.height - topPadWorld) * cam.k - 6);
  }
  applyCamera();
}

function showToast(text) {
  toastEl.textContent = String(text || '');
  toastEl.classList.add('show');
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => toastEl.classList.remove('show'), 2200);
}

// Keep toast above modal ::backdrop & hide floating zoom controls while modal is open
const dialogObserver = new MutationObserver(() => {
  appEl.classList.toggle('is-modal-open', Boolean(sheetEl.open));
  if (sheetEl.open) {
    resetStagePointers();
    if (toastEl.parentElement !== sheetEl) sheetEl.appendChild(toastEl);
    if (updateBarEl && updateBarEl.parentElement !== sheetEl) sheetEl.appendChild(updateBarEl);
  } else {
    if (toastEl.parentElement !== appEl) appEl.appendChild(toastEl);
    if (updateBarEl && updateBarEl.parentElement !== document.body) document.body.insertBefore(updateBarEl, appEl);
  }
});
dialogObserver.observe(sheetEl, { attributes: true, attributeFilter: ['open'] });

// Prevent Escape / native dialog cancel from desyncing modalOpen / eventPending pause flags
sheetEl.addEventListener('cancel', (ev) => {
  if (state?.pendingEvent || state?.endingReached) {
    ev.preventDefault();
    return;
  }
  if (uiState.modal) {
    uiState.modal = null;
    renderAll();
  } else if (uiState.lifeNotice) {
    uiState.lifeNotice = uiState.lifeQueue.shift() || null;
    renderAll();
  } else if (uiState.monthlyReport) {
    uiState.monthlyReport = null;
    renderAll();
  }
});

function getTutorialTargetKey() {
  if (!uiState.tutorialStep) return null;
  if (uiState.tutorialStep === 'build_stairs') return 'stairs_2';
  if (uiState.tutorialStep === 'build_room') return 'slot_2_0';
  if (uiState.tutorialStep === 'build_f1') return 'f1_any';
  return null;
}

function syncPauseFlags() {
  timeCtrl.setPauseFlag('modalOpen', Boolean(uiState.showTitle || uiState.modal || uiState.lifeNotice || state?.endingReached));
  timeCtrl.setPauseFlag('eventPending', Boolean(state?.pendingEvent));
  timeCtrl.setPauseFlag('monthlyReportOpen', Boolean(uiState.monthlyReport));
  timeCtrl.setPauseFlag('tutorialOpen', Boolean(uiState.tutorialStep && uiState.tutorialStep !== 'start_time'));
  timeCtrl.setPauseFlag('hidden', document.hidden);
}

function syncAudioContext() {
  if (!state) return;
  const snap = timeCtrl.getSnapshot();
  const seasonInfo = getSeasonInfo(state.week, state.mutator);
  const activeMajorId = state.majorEvent?.id || null;
  const isWhiteMajor = (activeMajorId === 'pha_pa_unity' || activeMajorId === 'alley_market')
    && state.majorEvent?.outcome !== 'declined';
  const mamaCupOpen = Boolean(uiState.modal && uiState.modal.kind === 'mamaCup');
  const whiteEditionActive = Boolean(isWhiteMajor || mamaCupOpen);
  const majorEventOpen = Boolean(
    !isWhiteMajor && (
      (uiState.modal && uiState.modal.kind === 'majorEvent')
      || (state.majorEvent && state.majorEvent.pendingChoice)
    )
  );
  const params = {
    seasonInfo,
    timeOfDay: snap.timeOfDay,
    mutator: state.mutator || null,
    majorEventOpen,
    whiteEditionActive,
    attentionLevel: Number(state.heat || 0),
  };
  const mood = resolveBgmMood(params);
  const amb = resolveAmbientScene(params);
  uiState.bgmMoodLabel = mood.label;
  uiState.ambientLabel = amb.label;
  audioBgm.updateContext(params);
}

function renderAll(forceWorld = false) {
  if (!state) return;
  syncPauseFlags();
  syncAudioContext();
  const snap = timeCtrl.getSnapshot();
  stageEl.dataset.tod = snap.timeOfDay;
  stageEl.classList.toggle('is-paused', !timeCtrl.isRunning());
  applyAnimPrefsToDom(stageEl, { enabled: uiState.sceneAnimEnabled }, {
    hidden: document.hidden,
    speed: snap.speed,
  });
  appEl.classList.toggle('is-title-open', Boolean(uiState.showTitle));
  renderHud(hudEl, state, snap, uiState);
  renderDock(dockEl, state, snap, uiState);
  renderStageBubbles(bubblesEl, uiState.showTitle ? null : uiState.activeBubble);
  renderTitleScreen(titleScreenEl, state, uiState);
  renderTutorialCard(tutorialCardEl, uiState);
  renderGuideCoachCard(guideCoachEl, state, uiState);
  renderSheet(sheetEl, state, uiState);
  appEl.classList.toggle('is-modal-open', Boolean(sheetEl.open));
  redrawCtrl.redraw(state, {
    timeOfDay: snap.timeOfDay,
    tutorialTarget: getTutorialTargetKey(),
    seasonInfo: getSeasonInfo(state.week),
    force: forceWorld,
  });
}

const cloudSyncCtrl = createCloudAutoSyncController();

function refreshCloudRuntimeState() {
  uiState.cloud.configured = isCloudConfigured();
  if (!uiState.cloud.session) {
    uiState.cloud.session = loadAuthSession();
  }
}

async function checkCloudConflictAfterAuth({ openModal = true, quiet = false } = {}) {
  refreshCloudRuntimeState();
  if (!uiState.cloud.configured || !uiState.cloud.session || !state) return;
  uiState.cloud.busy = true;
  if (!quiet) {
    uiState.cloud.errorMsg = '';
    uiState.cloud.statusMsg = 'กำลังตรวจข้อมูลเซฟบนคลาวด์...';
    renderAll();
  }
  try {
    const res = await fetchCloudSave();
    uiState.cloud.busy = false;
    if (!res.ok) {
      if (res.code === 'SESSION_EXPIRED') {
        uiState.cloud.session = null;
        uiState.cloud.conflict = null;
        cloudSyncCtrl.disarm();
      }
      if (!quiet) {
        uiState.cloud.statusMsg = '';
        uiState.cloud.errorMsg = res.error;
      }
      renderAll();
      return;
    }
    if (res.session) uiState.cloud.session = res.session;
    const decision = decideSaveConflict(state, res.record);
    if (decision.status === 'cloud_empty') {
      uiState.cloud.conflict = { ...decision, cloudRecord: null };
      uiState.cloud.lastSyncedAt = '';
      cloudSyncCtrl.disarm();
      if (!quiet) {
        uiState.cloud.statusMsg = 'เข้าสู่ระบบแล้ว ยังไม่มีเซฟบนคลาวด์ สามารถกดอัปโหลดเซฟในเครื่องได้เลย';
      }
    } else {
      const sameProgress = decision.localMeta.week === decision.cloudMeta.week
        && decision.localMeta.cash === decision.cloudMeta.cash
        && decision.localMeta.dormName === decision.cloudMeta.dormName;
      uiState.cloud.lastSyncedAt = decision.cloudMeta.updatedAt || '';
      if (quiet && sameProgress) {
        uiState.cloud.conflict = null;
        cloudSyncCtrl.arm();
      } else {
        uiState.cloud.conflict = { ...decision, cloudRecord: res.record };
        cloudSyncCtrl.disarm();
        if (!quiet) {
          uiState.cloud.statusMsg = '';
          uiState.cloud.errorMsg = '';
        }
      }
    }
    if (openModal) {
      uiState.modal = { kind: 'cloudSave' };
    }
    renderAll();
  } catch {
    uiState.cloud.busy = false;
    if (!quiet) {
      uiState.cloud.statusMsg = '';
      uiState.cloud.errorMsg = 'ตรวจสอบเซฟบนคลาวด์ไม่สำเร็จ ระบบยังคงบันทึกในเครื่องตามปกติ';
    }
    renderAll();
  }
}

async function triggerCloudUpload(reason = 'manual', { keepalive = false, silent = false } = {}) {
  refreshCloudRuntimeState();
  if (!uiState.cloud.configured || !uiState.cloud.session || !state) return false;
  if (reason !== 'manual' && uiState.cloud.conflict) return false;
  const gate = cloudSyncCtrl.canUpload(reason);
  if (!gate.allowed) {
    if (!silent && reason === 'manual' && gate.reason === 'throttled') {
      showToast(`เพิ่งซิงก์ไปสักครู่ รออีก ${gate.waitSec} วินาทีแล้วลองใหม่`);
    }
    return false;
  }
  cloudSyncCtrl.beginUpload();
  if (!silent) {
    uiState.cloud.busy = true;
    uiState.cloud.errorMsg = '';
    renderAll();
  }
  try {
    const res = await uploadCloudSave(state, { keepalive });
    if (res.ok) {
      if (res.session) uiState.cloud.session = res.session;
      const syncedAt = res.record?.updated_at || new Date().toISOString();
      cloudSyncCtrl.arm();
      cloudSyncCtrl.finishUpload(true, syncedAt);
      uiState.cloud.lastSyncedAt = syncedAt;
      uiState.cloud.conflict = null;
      if (!silent) {
        uiState.cloud.busy = false;
        uiState.cloud.statusMsg = res.message;
        showToast(res.message);
        renderAll();
      }
      return true;
    }
    cloudSyncCtrl.finishUpload(false);
    if (res.code === 'SESSION_EXPIRED') {
      uiState.cloud.session = null;
      uiState.cloud.conflict = null;
      cloudSyncCtrl.disarm();
    }
    if (!silent) {
      uiState.cloud.busy = false;
      uiState.cloud.statusMsg = '';
      uiState.cloud.errorMsg = res.error;
      showToast(res.error);
      renderAll();
    }
    return false;
  } catch {
    cloudSyncCtrl.finishUpload(false);
    if (!silent) {
      uiState.cloud.busy = false;
      uiState.cloud.errorMsg = 'อัปโหลดขึ้นคลาวด์ไม่สำเร็จ เซฟในเครื่องยังปลอดภัย';
      showToast(uiState.cloud.errorMsg);
      renderAll();
    }
    return false;
  }
}

let lastStorageWarnTs = 0;
function persistState(st) {
  let ok = false;
  try {
    ok = Boolean(saveLocal(st));
  } catch {
    ok = false;
  }
  if (ok) {
    cloudSyncCtrl.markDirty();
  } else {
    const now = Date.now();
    if (now - lastStorageWarnTs >= 30000) {
      lastStorageWarnTs = now;
      showToast(SAVE_STORAGE_WARNING_MSG);
    }
  }
  return ok;
}

function commit(nextState, toastMsg = null) {
  state = nextState;
  const savedOk = persistState(state);
  if (toastMsg && savedOk) showToast(toastMsg);
  renderAll();
}

function advanceTutorialIf(stepId, nextStepId) {
  if (uiState.tutorialStep === stepId) {
    uiState.tutorialStep = nextStepId;
    if (nextStepId === 'start_time') {
      // Start step 4 paused so player explicitly taps speed button to start time
      timeCtrl.setSpeed(0);
    }
    if (!nextStepId) {
      try { localStorage.setItem(TUTORIAL_KEY, '1'); } catch {}
    }
  }
}

function handleAction(target) {
  const act = target.dataset.act;
  if (!act || !state) return;

  if (act === 'continueGame') {
    const titleInp = document.getElementById('title-dorm-name-input');
    if (titleInp && typeof titleInp.value === 'string') {
      const nextName = sanitizeDormName(titleInp.value);
      if (nextName && nextName !== getDormDisplayName(state)) {
        const res = setCustomDormName(state, nextName);
        if (res.ok) {
          state = res.state;
          persistState(state);
        }
      }
    }
    uiState.showTitle = false;
    uiState.modal = null;
    uiState.hasSavedGame = true;
    appEl.classList.remove('is-modal-open', 'is-title-open');
    renderAll();
    fitCamera(cameraMode);
    return;
  }
  if (act === 'newGameFromTitle') {
    const titleInp = document.getElementById('title-dorm-name-input');
    const chosenName = titleInp ? sanitizeDormName(titleInp.value) : getDormDisplayName(state);
    clearLocal();
    uiState.showTitle = false;
    uiState.hasSavedGame = true;
    uiState.modal = null;
    uiState.monthlyReport = null;
    uiState.activeBubble = null;
    uiState.tutorialStep = 'build_stairs';
    state = createInitialState({ seed: Date.now(), customDormName: chosenName });
    persistState(state);
    actorMotion.reset();
    vehicleCtrl.reset();
    banterCtrl.clear();
    appEl.classList.remove('is-modal-open', 'is-title-open');
    fitCamera('play');
    renderAll(true);
    showToast(`เปิดหอ "${state.customDormName}" เรียบร้อย เริ่มสร้างบันไดชั้น 2 ได้เลย`);
    return;
  }
  if (act === 'randomDormName') {
    const targetInputId = target.dataset.targetInput || 'custom-dorm-name-input';
    const targetCountId = target.dataset.targetCount || 'custom-dorm-name-count';
    const inp = document.getElementById(targetInputId);
    const presets = getDormNamePresets();
    if (inp && presets.length > 0) {
      const curVal = String(inp.value || '').trim();
      const pool = presets.length > 1 ? presets.filter((p) => p !== curVal) : presets;
      const picked = pool[Math.floor(Math.random() * pool.length)] || presets[0];
      inp.value = picked;
      const cntEl = document.getElementById(targetCountId);
      if (cntEl) cntEl.textContent = `${countDormNameChars(picked)}/${DORM_NAME_MAX_LEN}`;
    }
    return;
  }
  if (act === 'openSettingsFromTitle') {
    uiState.modal = { kind: 'settings', fromTitle: true };
    renderAll();
    return;
  }
  if (act === 'openGuideFromTitle') {
    uiState.modal = { kind: 'guide', tab: 'start', returnTo: 'title' };
    renderAll();
    return;
  }
  if (act === 'openGuide' || act === 'openGuideFromCoach') {
    const ret = uiState.modal?.kind === 'settings' ? 'settings' : (uiState.modal?.returnTo || null);
    uiState.tutorialStep = null;
    uiState.modal = { kind: 'guide', tab: 'start', returnTo: ret };
    renderAll();
    return;
  }
  if (act === 'switchGuideTab' && uiState.modal?.kind === 'guide') {
    uiState.modal = { ...uiState.modal, tab: target.dataset.tab || 'start' };
    renderAll();
    return;
  }
  if (act === 'openGuideImages') {
    const ret = uiState.modal?.returnTo || null;
    uiState.modal = { kind: 'guideImages', page: 0, zoomed: false, returnTo: ret };
    renderAll();
    return;
  }
  if (act === 'guideGoPage' && uiState.modal?.kind === 'guideImages') {
    const idx = Math.max(0, Math.min(GUIDE_PAGES.length - 1, Math.floor(Number(target.dataset.page) || 0)));
    uiState.modal = { ...uiState.modal, page: idx, zoomed: false };
    renderAll();
    return;
  }
  if (act === 'guidePrev' && uiState.modal?.kind === 'guideImages') {
    const idx = Math.max(0, (Math.floor(Number(uiState.modal.page) || 0)) - 1);
    uiState.modal = { ...uiState.modal, page: idx, zoomed: false };
    renderAll();
    return;
  }
  if (act === 'guideNext' && uiState.modal?.kind === 'guideImages') {
    const idx = Math.min(GUIDE_PAGES.length - 1, (Math.floor(Number(uiState.modal.page) || 0)) + 1);
    uiState.modal = { ...uiState.modal, page: idx, zoomed: false };
    renderAll();
    return;
  }
  if (act === 'toggleGuideZoom' && uiState.modal?.kind === 'guideImages') {
    uiState.modal = { ...uiState.modal, zoomed: !uiState.modal.zoomed };
    renderAll();
    return;
  }
  if (act === 'dismissGuideCoach') {
    uiState.guidePrefs = { ...uiState.guidePrefs, dismissed: true };
    uiState.guideCoachEnabled = false;
    saveGuidePrefs(uiState.guidePrefs);
    renderAll();
    return;
  }
  if (act === 'finishGuideCoach') {
    uiState.guidePrefs = { ...uiState.guidePrefs, completedStep4: true };
    uiState.guideCoachEnabled = false;
    saveGuidePrefs(uiState.guidePrefs);
    renderAll();
    return;
  }
  if (act === 'restartGuideCoach') {
    uiState.guidePrefs = { dismissed: false, completedStep4: false, coachStarted: true };
    uiState.guideCoachEnabled = true;
    saveGuidePrefs(uiState.guidePrefs);
    uiState.modal = null;
    showToast('เปิดคำแนะนำก้าวแรกอีกครั้งแล้ว');
    renderAll();
    return;
  }
  if (act === 'returnToTitle') {
    uiState.modal = null;
    uiState.hasSavedGame = true;
    uiState.showTitle = true;
    if (sheetEl.open) sheetEl.close();
    appEl.classList.remove('is-modal-open');
    renderAll();
    return;
  }
  if (act === 'toggleSound') {
    audioSfx.unlock();
    uiState.soundMuted = !uiState.soundMuted;
    audioSfx.setMuted(uiState.soundMuted);
    const meta = loadMeta();
    meta.soundMuted = uiState.soundMuted;
    saveMeta(meta);
    if (!uiState.soundMuted) audioSfx.play('coin', { force: true });
    showToast(uiState.soundMuted ? 'ปิดเสียงเอฟเฟกต์แล้ว' : 'เปิดเสียงเอฟเฟกต์แล้ว');
    renderAll();
    return;
  }
  if (act === 'testSound') {
    audioSfx.unlock();
    audioBgm.unlock();
    audioSfx.play('build', { force: true });
    showToast('ทดสอบเสียงหอพักเรียบร้อย');
    return;
  }
  if (act === 'toggleBgm') {
    audioBgm.unlock();
    const next = audioBgm.setBgmEnabled(!uiState.bgmEnabled);
    uiState.bgmEnabled = next;
    saveAudioPrefs(audioBgm.getPrefs());
    showToast(next ? 'เปิดเพลงพื้นหลัง (BGM) แล้ว' : 'ปิดเพลงพื้นหลัง (BGM) แล้ว');
    renderAll();
    return;
  }
  if (act === 'setBgmVolume') {
    audioBgm.unlock();
    const vol = target.dataset.vol || 'medium';
    const next = audioBgm.setBgmVolume(vol);
    uiState.bgmVolume = next;
    saveAudioPrefs(audioBgm.getPrefs());
    renderAll();
    return;
  }
  if (act === 'toggleAmbient') {
    audioBgm.unlock();
    const next = audioBgm.setAmbientEnabled(!uiState.ambientEnabled);
    uiState.ambientEnabled = next;
    saveAudioPrefs(audioBgm.getPrefs());
    showToast(next ? 'เปิดเสียงบรรยากาศซอย 9 แล้ว' : 'ปิดเสียงบรรยากาศซอย 9 แล้ว');
    renderAll();
    return;
  }
  if (act === 'setAmbientVolume') {
    audioBgm.unlock();
    const vol = target.dataset.vol || 'medium';
    const next = audioBgm.setAmbientVolume(vol);
    uiState.ambientVolume = next;
    saveAudioPrefs(audioBgm.getPrefs());
    renderAll();
    return;
  }
  if (act === 'toggleSceneAnim') {
    const next = !(uiState.sceneAnimEnabled !== false);
    uiState.sceneAnimEnabled = next;
    saveAnimPrefs({ enabled: next });
    applyAnimPrefsToDom(stageEl, { enabled: next }, {
      hidden: document.hidden,
      speed: timeCtrl.getSnapshot().speed,
    });
    showToast(next ? 'เปิดอนิเมชั่นฉากแล้ว' : 'ปิดอนิเมชั่นฉากแล้ว');
    renderAll();
    return;
  }
  if (act === 'closeModal') {
    uiState.modal = null;
    renderAll();
    return;
  }
  if (act === 'closeMonthly') {
    uiState.monthlyReport = null;
    renderAll();
    return;
  }
  if (act === 'closeLifeNotice') {
    uiState.lifeNotice = uiState.lifeQueue.shift() || null;
    renderAll();
    return;
  }
  if (act === 'zoomIn') {
    const rect = stageEl.getBoundingClientRect();
    cam = zoomAroundPoint(cam, cam.k * 1.16, rect.width / 2, rect.height / 2, rect.width, rect.height, getWorldBounds(state));
    applyCamera();
    return;
  }
  if (act === 'zoomOut') {
    const rect = stageEl.getBoundingClientRect();
    cam = zoomAroundPoint(cam, cam.k / 1.16, rect.width / 2, rect.height / 2, rect.width, rect.height, getWorldBounds(state));
    applyCamera();
    return;
  }
  if (act === 'zoomReset') {
    fitCamera(cameraMode === 'play' ? 'fitAll' : 'play');
    return;
  }
  if (act === 'openAccount') {
    uiState.modal = { kind: 'account' };
    renderAll();
    return;
  }
  if (act === 'openScrutiny') {
    uiState.modal = { kind: 'scrutiny' };
    renderAll();
    return;
  }
  if (act === 'openChat') {
    const res = markChatNoticesRead(state);
    if (res.ok) {
      state = res.state;
      persistState(state);
    }
    let nextTab = target.dataset.tab || '';
    if (!nextTab) {
      const list = Array.isArray(state.chats) ? state.chats : [];
      const hasUrgentDm = list.some((m) => (
        m
        && !isChatRecordNotice(m)
        && resolveChatChannel(m) === 'dm'
        && ((m.kind === 'rent_defer' && m.actionState === 'pending')
          || (m.kind === 'quest' && (m.actionState === 'pending' || m.actionState === 'accepted'))
          || m.threadStatus === 'pending')
      ));
      nextTab = hasUrgentDm ? 'dm' : 'group';
    }
    uiState.modal = { kind: 'chat', tab: nextTab };
    renderAll();
    return;
  }
  if (act === 'chaseRentDm') {
    const roomId = target.dataset.roomId || '';
    const res = startRentChaseDm(state, roomId);
    if (!res.ok) {
      if (res.error === 'ALREADY_DEFERRED') return showToast('ห้องนี้ตกลงผัดจ่ายไว้สัปดาห์หน้าแล้ว');
      return showToast('ห้องนี้ไม่มียอดค้างค่าเช่า');
    }
    if (!res.alreadyOpen) {
      state = res.state;
      persistState(state);
    }
    uiState.modal = { kind: 'chat', tab: 'dm' };
    renderAll();
    showToast(res.alreadyOpen ? 'เปิดแชททวงค่าเช่าที่ค้างอยู่แล้ว' : 'เปิดแชทส่วนตัวทักทวงค่าเช่าแล้ว');
    return;
  }
  if (act === 'openMilestones') {
    uiState.modal = { kind: 'milestones', tab: target.dataset.tab || 'legend', subTab: uiState.modal?.subTab || 'tenants' };
    renderAll();
    return;
  }
  if (act === 'openLegendSubTab') {
    uiState.modal = { kind: 'milestones', tab: 'legend', subTab: target.dataset.subTab || 'tenants' };
    renderAll();
    return;
  }
  if (act === 'equipRelic') {
    const res = equipRelic(state, target.dataset.relicId);
    if (!res.ok) {
      if (res.error === 'RELIC_SLOTS_FULL') return showToast('ตู้โชว์นิติเต็มแล้ว ถอดชิ้นเดิมก่อนนะ');
      return showToast('ไม่สามารถใส่ของตกค้างชิ้นนี้ได้');
    }
    audioSfx.play('coin', { force: true });
    commit(res.state, `ติดตั้ง "${res.relic?.name || 'ของตกค้าง'}" ลงตู้โชว์นิติแล้ว`);
    return;
  }
  if (act === 'unequipRelic') {
    const res = unequipRelic(state, target.dataset.relicId);
    if (!res.ok) return showToast('ไม่พบของตกค้างในตู้โชว์');
    audioSfx.play('click', { force: true });
    commit(res.state, 'ถอดของตกค้างออกจากตู้โชว์นิติแล้ว');
    return;
  }
  if (act === 'equipTitle') {
    const tId = target.dataset.titleId || null;
    const res = equipTitle(state, tId);
    if (!res.ok) return showToast('ยังไม่ปลดล็อกฉายานี้');
    audioSfx.play('coin', { force: true });
    commit(res.state, res.title ? `ติดป้ายฉายา "${res.title.name}" หน้าตึกแล้ว!` : 'ถอดป้ายฉายาหน้าตึกแล้ว');
    return;
  }
  if (act === 'buyOrSelectTheme') {
    const res = buyOrSelectTheme(state, target.dataset.themeId);
    if (!res.ok) {
      if (res.error === 'INSUFFICIENT_CASH') return showToast('เงินหอไม่พอรีโนเวตธีมนี้');
      return showToast('ไม่สามารถสลับธีมตึกได้');
    }
    audioSfx.play('build', { force: true });
    commit(res.state, res.purchased ? `รีโนเวตตึกเป็นธีม "${res.theme?.name}" เรียบร้อย!` : `สลับใช้ธีม "${res.theme?.name}" แล้ว`);
    return;
  }
  if (act === 'buyPrestigeProp') {
    const res = buyPrestigeProp(state, target.dataset.propId);
    if (!res.ok) {
      if (res.error === 'INSUFFICIENT_CASH') return showToast('เงินหอไม่พอติดตั้งของแต่งชิ้นนี้');
      return showToast('ติดตั้งของแต่งชิ้นนี้ไปแล้ว');
    }
    audioSfx.play('unlock', { force: true });
    commit(res.state, `ติดตั้ง "${res.prop?.name}" หน้าตึกเรียบร้อย!`);
    return;
  }
  if (act === 'saveCustomDormName') {
    const inp = document.getElementById('custom-dorm-name-input');
    const rawName = inp ? inp.value : '';
    const res = setCustomDormName(state, rawName);
    if (!res.ok) return showToast('ไม่สามารถบันทึกชื่อหอได้');
    audioSfx.play('coin', { force: true });
    commit(res.state, `บันทึกชื่อหอพัก "${res.name}" แล้ว`);
    return;
  }
  if (act === 'claimMilestone') {
    const res = claimMilestone(state, target.dataset.milestoneId);
    if (!res.ok) return showToast('ยังรับรางวัลภารกิจนี้ไม่ได้');
    commit(res.state, `รับรางวัลภารกิจ "${res.milestone.title}" แล้ว!`);
    return;
  }
  if (act === 'replyRentDefer') {
    const res = resolveRentDeferChat(state, target.dataset.chatId, target.dataset.rentAct);
    if (!res.ok) return showToast('ตอบกลับข้อความนี้ไปแล้ว');
    commit(res.state, 'ตอบกลับลูกบ้านในแชทนิติแล้ว');
    return;
  }
  if (act === 'replyJuristicChat') {
    const replyAct = target.dataset.replyAct;
    const res = replyJuristicChat(state, target.dataset.chatId, replyAct);
    if (!res.ok) {
      if (res.error === 'INSUFFICIENT_CASH') {
        if (replyAct === 'treat') return showToast(`เงินหอไม่พอเลี้ยงน้ำ/คูปอง (${CHAT_TREAT_COST} บาท)`);
        if (replyAct === 'investigate') return showToast(`เงินหอไม่พอสืบต้นตอ (${CHAT_INVESTIGATE_COST} บาท)`);
        return showToast(`เงินหอไม่พอส่งสลิปปลอบใจ (${CHAT_VOUCHER_COST} บาท)`);
      }
      if (res.error === 'PIN_REVIEW_WEEKLY_LIMIT') return showToast('ใช้สิทธิ์ปักหมุดรีวิวสัปดาห์นี้แล้ว (1 ครั้ง/สัปดาห์)');
      if (res.error === 'ACTION_NOT_ALLOWED_FOR_THREAD') return showToast('คำสั่งนี้ไม่ตรงกับหัวข้อแชทนี้');
      if (res.error === 'USE_DEDICATED_ACTION') return showToast('กรุณาใช้ปุ่มเฉพาะกิจในการ์ดนี้');
      if (res.error === 'THREAD_ALREADY_RESOLVED') return showToast('เธรดนี้เคลียร์เรียบร้อยแล้ว');
      if (res.error === 'MAX_REPLY_TURNS') return showToast('โต้ตอบเธรดนี้ครบ 3 รอบแล้ว');
      return showToast('ตอบกลับเธรดนี้ไม่ได้');
    }
    audioSfx.play((replyAct === 'voucher' || replyAct === 'investigate' || replyAct === 'treat') ? 'coin' : 'click', { force: true });
    const statusLabel = res.threadStatus === 'resolved' ? 'เคลียร์แล้ว' : 'ตึงต่อ';
    commit(res.state, `ลูกบ้านตอบกลับ (${res.tenantBubble?.badge || 'ตอบกลับ'} · ${statusLabel})`);
    return;
  }
  if (act === 'resolveMajorEvent') {
    const prevEventId = state?.majorEvent?.id || null;
    const choiceId = target.dataset.choiceId;
    const res = resolveMajorEvent(state, choiceId);
    if (!res.ok) {
      if (res.error === 'INSUFFICIENT_CASH') return showToast('เงินหอไม่พอสำหรับทางเลือกนี้');
      return showToast('ไม่สามารถดำเนินการเหตุการณ์ใหญ่ได้');
    }
    audioSfx.play('coin', { force: true });
    commit(res.state, res.summary || 'จัดการเหตุการณ์ใหญ่เรียบร้อย');
    if (prevEventId === 'pha_pa_unity' && choiceId !== 'allow_phapa') {
      const pt = computeFxAnchor(res.state, { kind: 'lobby' }, { DIM, floorTopY, slotLeftX });
      spawnBillboardBurst(worldEl, pt.x, pt.y, 'celebrate');
    } else if (prevEventId === 'alley_market' && choiceId !== 'decline_market') {
      const pt = computeFxAnchor(res.state, { kind: 'lobby' }, { DIM, floorTopY, slotLeftX });
      spawnBillboardBurst(worldEl, pt.x, pt.y, choiceId === 'boost_market' ? 'celebrate' : 'steam');
    }
    return;
  }
  if (act === 'placeLotteryBet') {
    const res = placeLotteryBet(state, target.dataset.betTier);
    if (!res.ok) {
      if (res.error === 'INSUFFICIENT_CASH') return showToast('เงินหอไม่พอสำหรับลงโพยราคานี้');
      if (res.error === 'BOOKIE_BANNED') return showToast('ประกาศห้ามรับโพยไปแล้ว ฝากเจ้ามือไม่ได้');
      if (res.error === 'ALREADY_BET') return showToast('ลงโพยงวดนี้ไปแล้ว 1 ครั้ง');
      return showToast('ปิดรับลงโพยงวดนี้แล้ว');
    }
    audioSfx.play('coin', { force: true });
    commit(res.state, `ลงโพยเลข ${res.bet.number} (-${res.bet.cost.toLocaleString()} บ.) รอลุ้นบ่ายสามครึ่ง!`);
    return;
  }
  if (act === 'openPokDeng') {
    uiState.modal = { kind: 'pokdeng', bet: POKDENG_BETS[0], session: null };
    audioSfx.play('click', { force: true });
    renderAll();
    return;
  }
  if (act === 'pokDengBetSelect') {
    const b = Number(target.dataset.bet);
    if (POKDENG_BETS.includes(b) && uiState.modal?.kind === 'pokdeng') {
      uiState.modal = { ...uiState.modal, bet: b };
      renderAll();
    }
    return;
  }
  if (act === 'pokDengDeal') {
    const b = Number(target.dataset.bet || uiState.modal?.bet || POKDENG_BETS[0]);
    const res = startPokDengHand(state, b);
    if (!res.ok) {
      if (res.error === 'INSUFFICIENT_RESERVE') return showToast(`ต้องมีเงินสำรองอย่างน้อย ${(res.minReserve || b * 3).toLocaleString()} บ. เผื่อโดนเด้ง`);
      if (res.error === 'QUOTA_EXCEEDED') return showToast('เล่นครบโควตาวงไพ่ 3 ตาในสัปดาห์นี้แล้ว');
      return showToast('ยังไม่พร้อมเปิดวงป็อกเด้ง');
    }
    uiState.modal = { kind: 'pokdeng', bet: b, session: res.session };
    audioSfx.play(res.session.phase === 'settled' ? 'coin' : 'click', { force: true });
    commit(res.state, res.session.raided ? 'วงแตก! สายตรวจเคาะประตู!' : undefined);
    return;
  }
  if (act === 'pokDengDraw' || act === 'pokDengStand') {
    if (uiState.modal?.kind !== 'pokdeng' || !uiState.modal.session) return;
    const res = resolvePokDengAction(state, uiState.modal.session, act === 'pokDengDraw' ? 'draw' : 'stand');
    if (!res.ok) return;
    uiState.modal = { ...uiState.modal, session: res.session };
    audioSfx.play(res.session.outcome === 'win' ? 'coin' : 'click', { force: true });
    commit(res.state, res.session.raided ? 'วงแตก! สายตรวจเคาะประตู!' : undefined);
    return;
  }
  if (act === 'pokDengClose') {
    uiState.modal = null;
    audioSfx.play('click', { force: true });
    renderAll();
    return;
  }
  if (act === 'openMamaCup') {
    uiState.modal = { kind: 'mamaCup', recipeId: MAMA_CUP_RECIPES[0].id, session: null };
    audioSfx.play('click', { force: true });
    renderAll();
    return;
  }
  if (act === 'mamaCupSelect') {
    const rid = target.dataset.recipeId;
    if (MAMA_CUP_RECIPES.some((r) => r.id === rid) && uiState.modal?.kind === 'mamaCup') {
      uiState.modal = { ...uiState.modal, recipeId: rid };
      renderAll();
    }
    return;
  }
  if (act === 'mamaCupCook') {
    const rid = target.dataset.recipeId || uiState.modal?.recipeId || MAMA_CUP_RECIPES[0].id;
    const res = playMamaCupRound(state, rid);
    if (!res.ok) {
      if (res.error === 'NO_RESIDENTS') return showToast('ยังไม่มีลูกบ้านเข้าพัก เปิดศึกต้มมาม่าไม่ได้');
      if (res.error === 'QUOTA_EXCEEDED') return showToast('ครบโควตาศึกต้มมาม่า 2 รอบในสัปดาห์นี้แล้ว');
      return showToast('ยังไม่พร้อมเปิดหม้อมาม่า');
    }
    uiState.modal = { kind: 'mamaCup', recipeId: rid, session: res.session };
    audioSfx.play(res.session.outcome === 'win_chef' ? 'coin' : 'click', { force: true });
    commit(res.state, `${res.session.stamp} (${res.session.dishName})`);
    const pt = computeFxAnchor(res.state, { kind: 'lobby' }, { DIM, floorTopY, slotLeftX });
    spawnBillboardBurst(worldEl, pt.x, pt.y, res.session.outcome === 'win_chef' ? 'celebrate' : 'steam');
    return;
  }
  if (act === 'mamaCupClose') {
    uiState.modal = null;
    audioSfx.play('click', { force: true });
    renderAll();
    return;
  }
  if (act === 'hireStaff') {
    const res = hireStaff(state, target.dataset.role);
    if (!res.ok) {
      if (res.error === 'INSUFFICIENT_CASH') return showToast('เงินหอไม่พอจ่ายค่าจ้างแรกเข้า');
      return showToast('ไม่สามารถจ้างพนักงานตำแหน่งนี้ได้');
    }
    audioSfx.play('build', { force: true });
    commit(res.state, `จ้าง ${res.staff?.name || 'พนักงาน'} เข้าประจำหอเรียบร้อย!`);
    return;
  }
  if (act === 'fireStaff') {
    const res = fireStaff(state, target.dataset.role);
    if (!res.ok) return showToast('ไม่พบพนักงานตำแหน่งนี้');
    audioSfx.play('click', { force: true });
    commit(res.state, `เลิกจ้าง ${res.staff?.name || 'พนักงาน'} เรียบร้อย`);
    return;
  }
  if (act === 'manageMapReview') {
    const res = manageMapReview(state, target.dataset.mode);
    if (!res.ok) {
      if (res.error === 'INSUFFICIENT_CASH') return showToast('เงินหอไม่พอจัดการรีวิวแผนที่');
      return showToast('ไม่สามารถจัดการรีวิวได้');
    }
    audioSfx.play('coin', { force: true });
    commit(res.state, `อัปเดตเรตติ้งรีวิวแผนที่เป็น ${res.mapRating.toFixed(2)} ดาว`);
    return;
  }
  if (act === 'openMoveSelect') {
    uiState.modal = { kind: 'moveSelect', roomId: target.dataset.roomId };
    renderAll();
    return;
  }
  if (act === 'openMoveNegotiate') {
    uiState.modal = {
      kind: 'moveNegotiate',
      fromRoomId: target.dataset.fromRoom,
      toRoomId: target.dataset.toRoom,
    };
    renderAll();
    return;
  }
  if (act === 'confirmMove') {
    const res = executeRoomMove(state, target.dataset.fromRoom, target.dataset.toRoom, target.dataset.moveMode);
    if (!res.ok) return showToast(res.error === 'INSUFFICIENT_CASH' ? 'เงินหอไม่พอจ่ายค่าย้ายห้อง' : 'ย้ายห้องไม่สำเร็จ');
    uiState.modal = null;
    commit(res.state, 'ย้าย / สลับห้องเรียบร้อย!');
    return;
  }
  if (act === 'confirmBuyUpgrade') {
    const res = buyRoomUpgrade(state, target.dataset.roomId, target.dataset.upgradeId);
    if (!res.ok) return showToast(res.error === 'INSUFFICIENT_CASH' ? 'เงินหอไม่พอติดงานช่าง' : 'ติดงานช่างนี้ไปแล้ว');
    commit(res.state, `ติดตั้ง ${res.item.name} เรียบร้อย!`);
    return;
  }
  if (act === 'confirmBuyKeycard') {
    const res = buyFloorKeycard(state, Number(target.dataset.floor));
    if (!res.ok) return showToast(res.error === 'INSUFFICIENT_CASH' ? 'เงินหอไม่พอติดคีย์การ์ด' : 'ชั้นนี้ติดคีย์การ์ดแล้ว');
    audioSfx.play('build', { force: true });
    commit(res.state, `ติดตั้งคีย์การ์ดชั้น ${target.dataset.floor} เรียบร้อย!`);
    return;
  }
  if (act === 'confirmBuyElevator') {
    const floorNum = Number(target.dataset.floor);
    const res = buyFloorElevator(state, floorNum);
    if (!res.ok) return showToast(res.error === 'INSUFFICIENT_CASH' ? 'เงินหอไม่พอติดตั้งลิฟต์' : 'ชั้นนี้ติดตั้งลิฟต์แล้ว');
    audioSfx.play('build', { force: true });
    commit(res.state, `ติดตั้งลิฟต์เชื่อมชั้น F${floorNum} เรียบร้อย!`);
    spawnSceneJuiceFx(worldEl, {
      x: getStairwellCenterX(),
      y: floorTopY(res.state, floorNum) + 28,
      text: `ลิฟต์ F${floorNum}`,
      icon: 'elevator',
      kind: 'build',
    });
    return;
  }
  if (act === 'openInterview') {
    uiState.modal = { kind: 'interview', appId: target.dataset.appId, roomId: target.dataset.roomId || null };
    renderAll();
    return;
  }
  if (act === 'askInterview') {
    const res = askInterviewQuestion(state, target.dataset.appId, target.dataset.topic);
    if (!res.ok) return showToast('ถามหัวข้อนี้ไปแล้ว');
    if (res.walkedOut) {
      uiState.modal = { kind: 'applicants', roomId: target.dataset.roomId || null };
      commit(res.state, 'ผู้สมัครรู้สึกอึดอัดและขอถอนตัว');
    } else {
      commit(res.state);
    }
    return;
  }
  if (act === 'negotiateDeposit') {
    const res = negotiateApplicantDeposit(state, target.dataset.appId, target.dataset.mode);
    if (!res.ok) return showToast('ต่อรองมัดจำไปแล้ว');
    if (res.walkedOut) {
      uiState.modal = { kind: 'applicants', roomId: target.dataset.roomId || null };
      commit(res.state, 'ผู้สมัครไม่ตกลงและขอถอนตัว');
    } else {
      commit(res.state);
    }
    return;
  }
  if (act === 'toggleDormRule') {
    const key = target.dataset.rule;
    const cur = Boolean(state.dormRules?.[key]);
    const res = setDormRule(state, key, !cur);
    if (res.ok) commit(res.state, 'อัปเดตกฎหอพักเรียบร้อย');
    return;
  }
  if (act === 'togglePause') {
    const prev = timeCtrl.getSnapshot().speed;
    const nextSpd = timeCtrl.togglePause();
    if (uiState.tutorialStep === 'start_time' && prev === 0 && nextSpd > 0) {
      advanceTutorialIf('start_time', 'explain_hud');
    }
    renderAll();
    return;
  }
  if (act === 'cycleSpeed') {
    const snap = timeCtrl.getSnapshot();
    const order = [1, 2, 4];
    const base = snap.speed > 0 ? snap.speed : (snap.lastActiveSpeed || 1);
    const nextSpd = snap.speed === 0
      ? base
      : order[(order.indexOf(base) + 1) % order.length];
    timeCtrl.setSpeed(nextSpd);
    if (uiState.tutorialStep === 'start_time' && snap.speed === 0 && nextSpd > 0) {
      advanceTutorialIf('start_time', 'explain_hud');
    }
    renderAll();
    return;
  }
  if (act === 'skipTutorial') {
    uiState.tutorialStep = null;
    try { localStorage.setItem(TUTORIAL_KEY, '1'); } catch {}
    renderAll(true);
    return;
  }
  if (act === 'nextTutorial') {
    if (uiState.tutorialStep === 'explain_hud') uiState.tutorialStep = 'build_f1';
    renderAll(true);
    return;
  }
  if (act === 'restartTutorial') {
    uiState.modal = null;
    uiState.tutorialStep = 'build_stairs';
    renderAll(true);
    return;
  }

  // Open modals
  if (act === 'openBuildStairs') {
    uiState.modal = { kind: 'buildStairs', floor: Number(target.dataset.floor) };
    renderAll();
    return;
  }
  if (act === 'openBuildRoom') {
    uiState.modal = { kind: 'buildRoom', floor: Number(target.dataset.floor), slot: Number(target.dataset.slot) };
    renderAll();
    return;
  }
  if (act === 'openF1Slot') {
    uiState.modal = { kind: 'f1Slot', slot: Number(target.dataset.slot) };
    renderAll();
    return;
  }
  if (act === 'openRoom') {
    const fromModal = Boolean(uiState.modal && uiState.modal.kind !== 'room');
    const nextTab = target.dataset.tab || (uiState.modal?.kind === 'room' && uiState.modal.roomId === target.dataset.roomId ? uiState.modal.tab : 'occupants');
    uiState.modal = { kind: 'room', roomId: target.dataset.roomId, tab: nextTab || 'occupants' };
    if (fromModal && target.dataset.roomId) {
      highlightRoomInWorld(worldEl, state, target.dataset.roomId, 2600);
    }
    renderAll();
    return;
  }
  if (act === 'openDemolishRoomConfirm') {
    const rid = target.dataset.roomId;
    if (!state.rooms?.[rid]) return;
    uiState.modal = {
      kind: 'demolishRoomConfirm',
      roomId: rid,
      returnRoomId: target.dataset.returnRoomId || null,
    };
    renderAll();
    return;
  }
  if (act === 'jumpToRoom') {
    const roomId = target.dataset.roomId;
    if (roomId && state.rooms?.[roomId]) {
      uiState.modal = { kind: 'room', roomId, tab: 'occupants' };
      highlightRoomInWorld(worldEl, state, roomId, 2600);
      renderAll();
    }
    return;
  }
  if (act === 'switchAlumniTab') {
    uiState.modal = { kind: 'alumni', tab: target.dataset.tab || 'registry' };
    renderAll();
    return;
  }
  if (act === 'inspectFamilyMember') {
    uiState.modal = { kind: 'alumni', tab: 'family', selectedPersonId: target.dataset.personId || null };
    renderAll();
    const sheetBody = sheetEl.querySelector('.sheet-body');
    if (sheetBody) sheetBody.scrollTop = 0;
    return;
  }
  if (act === 'openBuilding') {
    uiState.modal = { kind: 'building', tab: target.dataset.tab || 'structure', zone: target.dataset.zone || 'B1' };
    renderAll();
    return;
  }
  if (act === 'petAlleyMascot') {
    const now = Date.now();
    if (now - (handleAction._lastMascotPetAt || 0) < 700) return;
    handleAction._lastMascotPetAt = now;
    const mascotId = target.dataset.mascotId || 'mascot_cat';
    const res = petAlleyMascot(state, mascotId);
    if (!res.ok) {
      showToast(res.message || 'สัปดาห์นี้ลูบเจ้าถิ่นครบโควตาแล้ว');
      return;
    }
    state = res.state;
    spawnMascotPetFx(worldEl, mascotId);
    audioSfx.play('coin', { force: true });
    commit(res.state, res.message);
    return;
  }
  if (act === 'openBuildingCommunal') {
    uiState.modal = { kind: 'building', tab: 'communal', zone: target.dataset.zone || 'B1' };
    renderAll();
    return;
  }
  if (act === 'openCurbVehicle') {
    uiState.modal = { kind: 'curb_vehicle', personId: target.dataset.personId || '' };
    renderAll();
    return;
  }
  if (act === 'adjustParkingFee') {
    const delta = Number(target.dataset.delta) || 0;
    const nextFee = Math.max(0, Math.min(2000, Math.round((state.parking?.monthlyFee ?? 450) + delta)));
    const res = setParkingFee(state, nextFee);
    if (res.ok) commit(res.state, `ปรับค่าจอดรถ B1 เป็น ${res.monthlyFee.toLocaleString()} บาท/เดือน`);
    return;
  }
  if (act === 'setCurbPolicy') {
    const res = setCurbPolicy(state, target.dataset.policy);
    if (res.ok) commit(res.state, 'อัปเดตนโยบายจอดรถหน้าหอเรียบร้อย');
    return;
  }
  if (act === 'assignParking') {
    const res = assignParkingSlot(state, target.dataset.slotId, target.dataset.personId);
    if (!res.ok) return showToast('จัดช่องจอดไม่สำเร็จ');
    commit(res.state, `จัดช่องจอด ${res.slotId} เรียบร้อย`);
    return;
  }
  if (act === 'unassignParking') {
    const res = unassignParkingSlot(state, target.dataset.slotId);
    if (!res.ok) return showToast('ยกเลิกช่องจอดไม่สำเร็จ');
    commit(res.state, 'นำรถออกจากโรงจอดแล้ว');
    return;
  }
  if (act === 'toggleB1ParkingList') {
    if (uiState.modal) uiState.modal.showAllB1Parking = !uiState.modal.showAllB1Parking;
    renderAll();
    return;
  }
  if (act === 'toggleCurbParkingList') {
    if (uiState.modal) uiState.modal.showAllCurbParking = !uiState.modal.showAllCurbParking;
    renderAll();
    return;
  }
  if (act === 'curbVehicleAction') {
    const pid = target.dataset.personId;
    const cAct = target.dataset.curbAct;
    const res = resolveCurbVehicleAction(state, pid, cAct);
    if (!res.ok) {
      if (res.error === 'ALREADY_ACTED_THIS_WEEK') return showToast('จัดการรถคันนี้ไปแล้วในสัปดาห์นี้');
      if (res.error === 'OVER_BUDGET') return showToast('ค่าจอดเกินงบที่ผู้เช่ารับได้');
      return showToast('ดำเนินการไม่สำเร็จในตอนนี้');
    }
    if (cAct === 'move_b1') {
      uiState.modal = { kind: 'building', tab: 'communal', zone: 'B1' };
      commit(res.state, `ย้ายรถเข้าช่องจอด ${res.slotId} เรียบร้อย`);
    } else if (cAct === 'fine') {
      uiState.modal = null;
      spawnFloatBadge(floatsEl, '+250 บ.', 'pos');
      commit(res.state, 'ปรับเงินรถจอดหน้าหอเรียบร้อย (+250 บาท)');
    } else {
      uiState.modal = null;
      commit(res.state, 'เตือนลูกบ้านเรื่องจอดรถหน้าหอแล้ว');
    }
    return;
  }
  if (act === 'switchBuildingTab') {
    const nextTab = target.dataset.tab || 'structure';
    uiState.modal = {
      kind: 'building',
      tab: nextTab,
      zone: uiState.modal?.zone || 'B1',
      bulkCategory: uiState.modal?.bulkCategory || 'furniture',
      bulkItemId: uiState.modal?.bulkItemId || '',
      bulkSelectedIds: nextTab === 'bulk' ? (uiState.modal?.bulkSelectedIds || []) : [],
    };
    renderAll();
    return;
  }
  if (act === 'openBulkInstall') {
    uiState.modal = {
      kind: 'building',
      tab: 'bulk',
      zone: uiState.modal?.zone || 'B1',
      bulkCategory: target.dataset.category === 'upgrade' ? 'upgrade' : 'furniture',
      bulkItemId: target.dataset.itemId || '',
      bulkSelectedIds: [],
    };
    renderAll();
    return;
  }
  if (act === 'selectBulkCategory') {
    const nextCat = target.dataset.category === 'upgrade' ? 'upgrade' : 'furniture';
    uiState.modal = {
      ...uiState.modal,
      kind: 'building',
      tab: 'bulk',
      bulkCategory: nextCat,
      bulkItemId: '',
      bulkSelectedIds: [],
    };
    renderAll();
    return;
  }
  if (act === 'bulkToggleRoom') {
    const rid = target.dataset.roomId || '';
    if (!rid) return;
    const prev = Array.isArray(uiState.modal?.bulkSelectedIds) ? uiState.modal.bulkSelectedIds : [];
    const nextSel = prev.includes(rid) ? prev.filter((id) => id !== rid) : [...prev, rid];
    uiState.modal = { ...uiState.modal, bulkSelectedIds: nextSel };
    renderAll();
    return;
  }
  if (act === 'bulkSelectAll') {
    const cat = uiState.modal?.bulkCategory === 'upgrade' ? 'upgrade' : 'furniture';
    const itemId = uiState.modal?.bulkItemId || '';
    const info = getBulkInstallEligibleRooms(state, cat, itemId);
    const allIds = info.ok ? info.eligibleRooms.map((r) => r.id) : [];
    uiState.modal = { ...uiState.modal, bulkSelectedIds: allIds };
    renderAll();
    return;
  }
  if (act === 'bulkClearSelection') {
    uiState.modal = { ...uiState.modal, bulkSelectedIds: [] };
    renderAll();
    return;
  }
  if (act === 'confirmBulkInstall') {
    const cat = uiState.modal?.bulkCategory === 'upgrade' ? 'upgrade' : 'furniture';
    const itemId = uiState.modal?.bulkItemId || '';
    const selIds = Array.isArray(uiState.modal?.bulkSelectedIds) ? uiState.modal.bulkSelectedIds : [];
    const res = bulkInstallRoomItem(state, cat, itemId, selIds);
    if (!res.ok) {
      if (res.error === 'INSUFFICIENT_CASH') {
        return showToast(`เงินหอไม่พอเหมาติด (ต้องการ ${Number(res.needed || 0).toLocaleString()} บาท)`);
      }
      return showToast('เลือกห้องที่ยังไม่ได้ติดก่อน');
    }
    audioSfx.play('build', { force: true });
    uiState.modal = { ...uiState.modal, bulkSelectedIds: [] };
    const extraMsg = res.revealedCount > 0 ? ` · กล้องจับโป๊ะได้ ${res.revealedCount} คน!` : '';
    commit(res.state, `เหมาติด ${res.item.name} ให้ ${res.installedRoomIds.length} ห้องเรียบร้อย!${extraMsg}`);
    return;
  }
  if (act === 'selectCommunalZone') {
    uiState.modal = { kind: 'building', tab: 'communal', zone: target.dataset.zone || 'B1' };
    renderAll();
    return;
  }
  if (act === 'openApplicants') {
    uiState.modal = { kind: 'applicants', roomId: target.dataset.roomId || null };
    renderAll();
    return;
  }
  if (act === 'selectApplicantRoom') {
    uiState.modal = { kind: 'applicants', roomId: target.dataset.roomId || null };
    renderAll();
    return;
  }
  if (act === 'openAlumni') {
    uiState.modal = { kind: 'alumni' };
    renderAll();
    return;
  }
  if (act === 'openSettings') {
    refreshCloudRuntimeState();
    uiState.modal = { kind: 'settings' };
    renderAll();
    return;
  }
  if (act === 'openCloudSave') {
    refreshCloudRuntimeState();
    uiState.cloud.errorMsg = '';
    uiState.cloud.statusMsg = '';
    uiState.modal = { kind: 'cloudSave' };
    renderAll();
    return;
  }
  if (act === 'setCloudAuthTab') {
    const tab = target.dataset.tab === 'signup' ? 'signup' : 'login';
    const emailInp = document.getElementById('cloud-email-input');
    if (emailInp) uiState.cloud.draftEmail = String(emailInp.value || '').trim();
    uiState.cloud.authTab = tab;
    uiState.cloud.errorMsg = '';
    uiState.cloud.statusMsg = '';
    renderAll();
    return;
  }
  if (act === 'cloudSignIn' || act === 'cloudSignUp') {
    const emailInp = document.getElementById('cloud-email-input');
    const passInp = document.getElementById('cloud-password-input');
    const email = String(emailInp?.value || '').trim();
    const password = String(passInp?.value || '');
    uiState.cloud.draftEmail = email;
    uiState.cloud.busy = true;
    uiState.cloud.errorMsg = '';
    uiState.cloud.statusMsg = '';
    renderAll();
    const authPromise = act === 'cloudSignUp' ? signUp(email, password) : signIn(email, password);
    authPromise.then((res) => {
      uiState.cloud.busy = false;
      if (!res.ok) {
        uiState.cloud.errorMsg = res.error;
        renderAll();
        return;
      }
      if (res.needsEmailConfirm) {
        uiState.cloud.statusMsg = res.message;
        uiState.cloud.authTab = 'login';
        renderAll();
        return;
      }
      uiState.cloud.session = res.session;
      uiState.cloud.statusMsg = res.message;
      checkCloudConflictAfterAuth({ openModal: true, quiet: false });
    }).catch(() => {
      uiState.cloud.busy = false;
      uiState.cloud.errorMsg = 'ไม่สามารถเชื่อมต่อเซฟออนไลน์ได้ในขณะนี้';
      renderAll();
    });
    return;
  }
  if (act === 'cloudResetPassword') {
    const emailInp = document.getElementById('cloud-email-input');
    const email = String(emailInp?.value || '').trim();
    uiState.cloud.draftEmail = email;
    uiState.cloud.busy = true;
    uiState.cloud.errorMsg = '';
    uiState.cloud.statusMsg = '';
    renderAll();
    requestPasswordReset(email).then((res) => {
      uiState.cloud.busy = false;
      if (!res.ok) {
        uiState.cloud.errorMsg = res.error;
      } else {
        uiState.cloud.statusMsg = res.message;
      }
      renderAll();
    }).catch(() => {
      uiState.cloud.busy = false;
      uiState.cloud.errorMsg = 'ส่งลิงก์รีเซ็ตรหัสผ่านไม่สำเร็จ กรุณาลองใหม่';
      renderAll();
    });
    return;
  }
  if (act === 'cloudSetNewPassword') {
    if (uiState.cloud.busy) return;
    const password = String(document.getElementById('cloud-new-password-input')?.value || '');
    const confirmPassword = String(document.getElementById('cloud-confirm-password-input')?.value || '');
    uiState.cloud.busy = true;
    uiState.cloud.errorMsg = '';
    uiState.cloud.statusMsg = '';
    renderAll();
    updatePasswordWithRecovery(password, confirmPassword, uiState.cloud.recovery).then((res) => {
      uiState.cloud.busy = false;
      if (!res.ok) {
        uiState.cloud.errorMsg = res.error;
        if (res.code === 'RECOVERY_EXPIRED') uiState.cloud.recovery = null;
        renderAll();
        return;
      }
      uiState.cloud.recovery = null;
      uiState.cloud.session = res.session;
      uiState.cloud.conflict = null;
      uiState.cloud.authTab = 'login';
      uiState.cloud.statusMsg = res.message;
      showToast(res.message);
      if (res.session) {
        checkCloudConflictAfterAuth({ openModal: true, quiet: false });
      } else {
        renderAll();
      }
    }).catch(() => {
      uiState.cloud.busy = false;
      uiState.cloud.errorMsg = 'ตั้งรหัสผ่านใหม่ไม่สำเร็จ กรุณาลองใหม่';
      renderAll();
    });
    return;
  }
  if (act === 'cloudCancelRecovery') {
    uiState.cloud.recovery = null;
    uiState.cloud.errorMsg = '';
    uiState.cloud.statusMsg = '';
    refreshCloudRuntimeState();
    renderAll();
    if (uiState.cloud.session) checkCloudConflictAfterAuth({ openModal: false, quiet: true });
    return;
  }
  if (act === 'cloudUseCloudSave') {
    const rec = uiState.cloud.conflict?.cloudRecord;
    if (!rec || !rec.save_code) {
      uiState.cloud.errorMsg = 'ไม่พบข้อมูลเซฟบนคลาวด์';
      renderAll();
      return;
    }
    backupStateToLocalBak(state);
    const imported = importSaveCode(rec.save_code);
    if (!imported.ok) {
      uiState.cloud.errorMsg = imported.error;
      renderAll();
      return;
    }
    state = imported.state;
    persistState(state);
    cloudSyncCtrl.arm();
    cloudSyncCtrl.finishUpload(true, rec.updated_at || new Date().toISOString());
    uiState.cloud.lastSyncedAt = rec.updated_at || new Date().toISOString();
    uiState.cloud.conflict = null;
    uiState.cloud.errorMsg = '';
    uiState.cloud.statusMsg = 'โหลดเซฟจากคลาวด์เรียบร้อย (สำรองเซฟเดิมไว้ในเครื่องแล้ว)';
    uiState.hasSavedGame = true;
    actorMotion.reset();
    vehicleCtrl.reset();
    banterCtrl.clear();
    fitCamera();
    renderAll(true);
    showToast('โหลดเซฟจากคลาวด์เรียบร้อย');
    return;
  }
  if (act === 'cloudKeepLocalAndUpload') {
    uiState.cloud.conflict = null;
    cloudSyncCtrl.arm();
    triggerCloudUpload('manual', { keepalive: false, silent: false });
    return;
  }
  if (act === 'cloudSyncNow') {
    if (uiState.cloud.conflict && uiState.cloud.conflict.status === 'conflict') {
      uiState.modal = { kind: 'cloudSave' };
      renderAll();
      return;
    }
    triggerCloudUpload('manual', { keepalive: false, silent: false });
    return;
  }
  if (act === 'cloudCheckRemote') {
    checkCloudConflictAfterAuth({ openModal: true, quiet: false });
    return;
  }
  if (act === 'cloudSignOut') {
    uiState.cloud.busy = true;
    renderAll();
    signOut().then((res) => {
      uiState.cloud.busy = false;
      uiState.cloud.session = null;
      uiState.cloud.conflict = null;
      uiState.cloud.lastSyncedAt = '';
      uiState.cloud.errorMsg = '';
      uiState.cloud.statusMsg = res.message;
      cloudSyncCtrl.disarm();
      showToast(res.message);
      renderAll();
    }).catch(() => {
      uiState.cloud.busy = false;
      uiState.cloud.session = null;
      uiState.cloud.conflict = null;
      cloudSyncCtrl.disarm();
      renderAll();
    });
    return;
  }
  if (act === 'cloudConfirmDelete') {
    uiState.modal = { kind: 'confirmDeleteCloudSave' };
    renderAll();
    return;
  }
  if (act === 'cloudDeleteConfirmed') {
    uiState.cloud.busy = true;
    uiState.modal = { kind: 'cloudSave' };
    renderAll();
    deleteCloudSave().then((res) => {
      uiState.cloud.busy = false;
      if (!res.ok) {
        uiState.cloud.errorMsg = res.error;
        showToast(res.error);
      } else {
        uiState.cloud.lastSyncedAt = '';
        uiState.cloud.conflict = { status: 'cloud_empty', recommended: 'upload_local', cloudRecord: null };
        uiState.cloud.statusMsg = res.message;
        cloudSyncCtrl.disarm();
        showToast(res.message);
      }
      renderAll();
    }).catch(() => {
      uiState.cloud.busy = false;
      uiState.cloud.errorMsg = 'ลบเซฟบนคลาวด์ไม่สำเร็จ กรุณาลองใหม่';
      renderAll();
    });
    return;
  }
  if (act === 'openDonate' || act === 'openSupport') {
    uiState.modal = { kind: 'support' };
    renderAll();
    return;
  }
  if (act === 'installPwa') {
    if (uiState.pwa.isStandalone || uiState.pwa.installed) {
      showToast('ติดตั้งบนเครื่องแล้ว');
      return;
    }
    if (uiState.pwa.inIframe || uiState.pwa.inAppBrowser) {
      return;
    }
    if (deferredInstallPrompt) {
      const promptEv = deferredInstallPrompt;
      deferredInstallPrompt = null;
      uiState.pwa.canPrompt = false;
      try {
        promptEv.prompt();
        Promise.resolve(promptEv.userChoice).then((choice) => {
          if (choice?.outcome === 'accepted') {
            uiState.pwa.installed = true;
            showToast('กำลังติดตั้งแอปลงหน้าจอโฮม');
          } else {
            showToast('ยกเลิกการติดตั้งแล้ว กดติดตั้งใหม่ได้ทุกเมื่อ');
          }
          renderAll();
        }).catch(() => {
          renderAll();
        });
      } catch {
        uiState.modal = { kind: 'installGuide' };
        renderAll();
      }
      return;
    }
    uiState.modal = { kind: 'installGuide' };
    renderAll();
    return;
  }
  if (act === 'openWhatsNew') {
    uiState.modal = { kind: 'whatsNew' };
    renderAll();
    return;
  }
  if (act === 'openActiveBubble' && uiState.activeBubble) {
    state = { ...state, pendingEvent: { type: 'bubble', ...uiState.activeBubble } };
    uiState.activeBubble = null;
    renderAll();
    return;
  }
  if (act === 'eavesdropBanter') {
    const activeB = banterCtrl.getActiveBanter();
    if (!activeB || activeB.eavesdropped) return;
    banterCtrl.markEavesdropped();
    const res = eavesdropBanter(state, {
      speakerAId: activeB.speakerAId,
      speakerBId: activeB.speakerBId,
      zone: activeB.zone,
      isSecret: activeB.isSecret,
      lineA: activeB.lineA,
      lineB: activeB.lineB,
    });
    const fxKind = res.outcome === 'secret_revealed' ? 'warn' : (res.ok ? 'money' : 'build');
    const fxIcon = res.outcome === 'secret_revealed' ? 'gossip' : (res.outcome === 'mole_clue' ? 'warn' : 'chat');
    spawnSceneJuiceFx(worldEl, {
      x: activeB.x,
      y: activeB.y - 26,
      text: res.resultText || 'แอบฟังแล้ว',
      icon: fxIcon,
      kind: fxKind,
    });
    if (res.ok) {
      audioSfx.play(res.outcome === 'secret_revealed' ? 'alert' : 'coin', { force: true });
      commit(res.state, res.resultText);
    } else {
      showToast(res.resultText || 'สัปดาห์นี้แอบฟังครบโควตาแล้ว');
    }
    return;
  }

  // Gameplay actions
  if (act === 'confirmBuildStairs') {
    const res = buildStairs(state, Number(target.dataset.floor));
    if (!res.ok) return showToast('เงินหอไม่พอสร้างบันได');
    uiState.modal = null;
    advanceTutorialIf('build_stairs', 'build_room');
    commit(res.state, 'สร้างบันไดเรียบร้อย');
    return;
  }
  if (act === 'confirmBuildRoom') {
    const prevUnlocked = ['room_lv2', 'room_lv3', 'zone_B1', 'zone_R'].filter((k) => getUnlockStatus(state, k).unlocked);
    const floor = Number(target.dataset.floor);
    const slot = Number(target.dataset.slot);
    const level = Number(target.dataset.level);
    const res = buildRoom(state, floor, slot, level);
    if (!res.ok) return showToast(res.error === 'LOCKED' ? res.reason : 'สร้างห้องไม่ได้ (เช็กพื้นที่หรือเงินหอ)');
    uiState.modal = null;
    advanceTutorialIf('build_room', 'accept_tenant');
    const newlyUnlocked = ['room_lv2', 'room_lv3', 'zone_B1', 'zone_R'].some((k) => !prevUnlocked.includes(k) && getUnlockStatus(res.state, k).unlocked);
    audioSfx.play(newlyUnlocked ? 'unlock' : 'build', { force: true });
    commit(res.state, newlyUnlocked ? 'สร้างห้องพักเรียบร้อย · ปลดล็อกโซน/ระดับใหม่แล้ว!' : 'สร้างห้องพักเรียบร้อย มีใบสมัครเข้ามาแล้ว!');
    const pt = computeFxAnchor(res.state, { kind: 'slot', floor, slot, span: level }, { DIM, floorTopY, slotLeftX });
    spawnBillboardBurst(worldEl, pt.x, pt.y, 'dust');
    if (newlyUnlocked) spawnBillboardBurst(worldEl, pt.x, pt.y - 16, 'celebrate');
    return;
  }
  if (act === 'confirmBuildF1') {
    const slot = Number(target.dataset.slot);
    const res = buildF1Amenity(state, slot, target.dataset.amenity);
    if (!res.ok) return showToast(res.error === 'LOCKED' ? res.reason : 'เงินหอไม่พอติดตั้งสิ่งอำนวยความสะดวก');
    uiState.modal = null;
    advanceTutorialIf('build_f1', null);
    audioSfx.play('build', { force: true });
    commit(res.state, 'ติดตั้งโซนส่วนกลางชั้น 1 เรียบร้อย');
    const pt = computeFxAnchor(res.state, { kind: 'slot', floor: 1, slot, span: 1 }, { DIM, floorTopY, slotLeftX });
    spawnBillboardBurst(worldEl, pt.x, pt.y, 'dust');
    return;
  }
  if (act === 'demolishF1') {
    const slot = Number(target.dataset.slot);
    const res = demolishF1Amenity(state, slot);
    if (!res.ok) return showToast('รื้อร้านไม่สำเร็จ');
    uiState.modal = null;
    audioSfx.play('demolish', { force: true });
    commit(res.state, `รื้อร้านแล้ว คืนเงิน +${res.refund.toLocaleString()} บาท`);
    const pt = computeFxAnchor(res.state, { kind: 'slot', floor: 1, slot, span: 1 }, { DIM, floorTopY, slotLeftX });
    spawnBillboardBurst(worldEl, pt.x, pt.y, 'dust');
    return;
  }
  if (act === 'confirmBuildCommunal') {
    const zone = target.dataset.zone || 'B1';
    const res = buildCommunalAmenity(state, zone, target.dataset.amenity);
    if (!res.ok) {
      if (res.error === 'LOCKED') return showToast(res.reason || 'ยังไม่ปลดล็อกโซนนี้');
      if (res.error === 'INSUFFICIENT_SLOTS') return showToast('พื้นที่ช่องบนชั้นนี้ไม่พอ');
      return showToast('เงินหอไม่พอติดตั้งส่วนกลางนี้');
    }
    audioSfx.play('build', { force: true });
    commit(res.state, `ติดตั้ง ${res.amenity?.name || 'ส่วนกลาง'} ชั้น ${zone} เรียบร้อย!`);
    fitCamera(cameraMode);
    const pt = computeFxAnchor(res.state, zone === 'R' ? { kind: 'roof' } : { kind: 'basement', depth: getBasementDepth(res.state) }, { DIM, floorTopY, slotLeftX });
    spawnBillboardBurst(worldEl, pt.x, pt.y, 'dust');
    return;
  }
  if (act === 'confirmDigBasement') {
    const res = digBasementFloor(state);
    if (!res.ok) {
      if (res.error === 'LOCKED') return showToast(res.reason || 'ยังไม่ปลดล็อกโซนนี้');
      if (res.error === 'MAX_DEPTH') return showToast('ขุดลึกสุดแล้ว');
      return showToast('เงินหอไม่พอขุดชั้นใต้ดิน');
    }
    uiState.modal = { kind: 'building', tab: 'communal', zone: res.zone };
    audioSfx.play('build', { force: true });
    commit(res.state, `ขุดชั้น ${res.zone} สำเร็จ!`);
    fitCamera(cameraMode);
    const pt = computeFxAnchor(res.state, { kind: 'basement', depth: getBasementDepth(res.state) }, { DIM, floorTopY, slotLeftX });
    spawnBillboardBurst(worldEl, pt.x, pt.y, 'dig');
    return;
  }
  if (act === 'upgradeCommunal') {
    const zone = target.dataset.zone || 'B1';
    const res = upgradeCommunalAmenity(state, zone, Number(target.dataset.startSlot));
    if (!res.ok) {
      if (res.error === 'INSUFFICIENT_CASH') return showToast('เงินหอไม่พออัปเกรดส่วนกลางนี้');
      if (res.error === 'MAX_LEVEL') return showToast('อัปเกรดถึงระดับสูงสุด (Lv.3) แล้ว');
      return showToast('อัปเกรดส่วนกลางไม่สำเร็จ');
    }
    state = res.state;
    audioSfx.play('build', { force: true });
    commit(res.state, `อัปเกรด ${res.amenity?.name || 'ส่วนกลาง'} เป็น Lv.${res.level} เรียบร้อย (-${res.cost.toLocaleString()} บาท)`);
    return;
  }
  if (act === 'demolishCommunal') {
    const zone = target.dataset.zone || 'B1';
    const res = demolishCommunalAmenity(state, zone, Number(target.dataset.startSlot));
    if (!res.ok) return showToast('รื้อถอนไม่สำเร็จ');
    audioSfx.play('demolish', { force: true });
    commit(res.state, `รื้อถอนเรียบร้อย คืนเงิน +${res.refund.toLocaleString()} บาท`);
    return;
  }
  if (act === 'confirmUpgradeF1') {
    const res = upgradeF1Amenity(state, Number(target.dataset.slot));
    if (!res.ok) return showToast(res.error === 'INSUFFICIENT_CASH' ? 'เงินหอไม่พออัปเกรดร้านชั้น 1' : 'อัปเกรดร้านไม่สำเร็จ');
    commit(res.state, `อัปเกรดเป็น ${res.tier.name} (Lv.${res.level}) แล้ว!`);
    return;
  }
  if (act === 'acceptQuest') {
    const res = acceptTenantQuest(state, target.dataset.chatId);
    if (res.ok) commit(res.state, 'รับคำขอพิเศษแล้ว! ทำให้ทันภายใน 4 สัปดาห์');
    return;
  }
  if (act === 'declineQuest') {
    const res = declineTenantQuest(state, target.dataset.chatId);
    if (res.ok) commit(res.state, 'ปฏิเสธคำขอพิเศษแล้ว');
    return;
  }
  if (act === 'hostBigEvent') {
    const res = hostBigEvent(state, target.dataset.bigEvent);
    if (!res.ok) {
      if (res.error === 'EVENT_ONCE_PER_YEAR') return showToast(`จัดได้ปีละครั้ง (รออีก ${res.remainWeeks} สัปดาห์)`);
      return showToast('เงินหอไม่พอจัดกิจกรรมใหญ่');
    }
    commit(res.state, `จัดงาน "${res.event.name}" เรียบร้อย!`);
    return;
  }
  if (act === 'confirmBuildFloor') {
    const res = buildFloor(state);
    if (!res.ok) return showToast('เงินหอไม่พอต่อเติมชั้นใหม่');
    uiState.modal = null;
    commit(res.state, `ต่อเติมชั้น ${res.floor} สำเร็จ!`);
    fitCamera(cameraMode);
    const pt = computeFxAnchor(res.state, { kind: 'roof' }, { DIM, floorTopY, slotLeftX });
    spawnBillboardBurst(worldEl, pt.x, pt.y, 'dust');
    spawnBillboardBurst(worldEl, pt.x, pt.y - 12, 'celebrate');
    return;
  }
  if (act === 'confirmExpandWidth') {
    const res = expandBuildingWidth(state);
    if (!res.ok) return showToast(res.error === 'MAX_WIDTH' ? 'ตึกกว้างสุดแล้ว ต่อเติมชั้นใหม่แทนได้' : 'เงินหอไม่พอขยายตึกด้านข้าง');
    uiState.modal = null;
    commit(res.state, `ขยายตึกเป็น ${res.buildingWidth} ช่อง/ชั้น สำเร็จ!`);
    applyCamera();
    const pt = computeFxAnchor(res.state, { kind: 'slot', floor: 2, slot: Math.max(0, (res.buildingWidth || 5) - 1), span: 1 }, { DIM, floorTopY, slotLeftX });
    spawnBillboardBurst(worldEl, pt.x, pt.y, 'dust');
    spawnBillboardBurst(worldEl, pt.x, pt.y - 14, 'celebrate');
    return;
  }
  if (act === 'confirmDemolishRoom') {
    const prevRoom = state?.rooms?.[target.dataset.roomId] || null;
    const res = demolishRoom(state, target.dataset.roomId);
    if (!res.ok) return showToast(res.reason || 'ไม่สามารถรื้อห้องนี้ได้');
    audioSfx.play('build', { force: true });
    uiState.modal = null;
    commit(res.state, `รื้อห้องเรียบร้อย คืน ${res.freedCols} ช่อง · ได้รับเงินคืน ${res.refund.toLocaleString()} บาท`);
    applyCamera();
    if (prevRoom) {
      const pt = computeFxAnchor(res.state, { kind: 'room', room: prevRoom }, { DIM, floorTopY, slotLeftX });
      spawnBillboardBurst(worldEl, pt.x, pt.y, 'dust');
    }
    return;
  }
  if (act === 'confirmUpgradeRoom') {
    const res = upgradeRoom(state, target.dataset.roomId);
    if (!res.ok) return showToast(res.error === 'LOCKED' ? res.reason : 'ขยายห้องไม่ได้ (ช่องข้าง ๆ ไม่ว่างหรือเงินหอไม่พอ)');
    audioSfx.play('build', { force: true });
    commit(res.state, 'ขยายห้องเรียบร้อย!');
    const upgradedRoom = res.state?.rooms?.[target.dataset.roomId] || null;
    if (upgradedRoom) {
      const pt = computeFxAnchor(res.state, { kind: 'room', room: upgradedRoom }, { DIM, floorTopY, slotLeftX });
      spawnBillboardBurst(worldEl, pt.x, pt.y, 'dust');
    }
    return;
  }
  if (act === 'confirmBuyFurn') {
    const res = buyFurniture(state, target.dataset.roomId, target.dataset.furnId);
    if (!res.ok) return showToast('เงินหอไม่พอซื้อเฟอร์นิเจอร์');
    commit(res.state, res.revealedCount > 0 ? 'ติดกล้องแล้ว จับโป๊ะในห้องได้ทันที!' : 'ติดตั้งเฟอร์นิเจอร์แล้ว');
    return;
  }
  if (act === 'inspectRoom') {
    const res = inspectRoom(state, target.dataset.roomId);
    if (!res.ok) return showToast('สัปดาห์นี้เคาะตรวจห้องนี้ไปแล้ว');
    audioSfx.play('knock', { force: true });
    if (target.dataset.roomId) highlightRoomInWorld(worldEl, res.state, target.dataset.roomId, 2200);
    commit(res.state, res.found ? 'จับโป๊ะได้แล้ว! เลือกจัดการในหน้าห้องได้เลย' : 'เคาะตรวจแล้ว ยังไม่พบหลักฐานผิดปกติ');
    if (res.found && res.state?.rooms?.[target.dataset.roomId]) {
      const pt = computeFxAnchor(res.state, { kind: 'room', room: res.state.rooms[target.dataset.roomId] }, { DIM, floorTopY, slotLeftX });
      spawnBillboardBurst(worldEl, pt.x, pt.y, 'spark');
    }
    return;
  }
  if (act === 'decideShady') {
    const res = decideShadyResident(state, target.dataset.roomId, target.dataset.shadyAct);
    if (!res.ok) {
      if (res.error === 'ALREADY_FINED') return showToast('ห้องนี้ถูกปรับตามสัญญาไปแล้ว');
      if (res.error === 'DEAL_ALREADY_ACTIVE') return showToast('ห้องนี้กำลังเปิดรับสินบนอยู่แล้ว');
      return showToast('ยังดำเนินการไม่ได้ในตอนนี้');
    }
    if (['evict', 'report', 'evict_breach'].includes(target.dataset.shadyAct)) uiState.modal = null;
    commit(res.state, 'ดำเนินการเรียบร้อย');
    return;
  }
  if (act === 'cancelShadyDeal') {
    const res = cancelShadyDeal(state, target.dataset.roomId);
    if (!res.ok) return showToast('ไม่มีดีลสินบนที่กำลังเปิดอยู่');
    commit(res.state, 'ยุติรับสินบนเรียบร้อย');
    return;
  }
  if (act === 'acceptApplicant') {
    const res = acceptApplicant(state, target.dataset.appId, target.dataset.roomId);
    if (!res.ok) return showToast('รับผู้เช่าไม่ได้');
    uiState.modal = null;
    advanceTutorialIf('accept_tenant', 'start_time');
    commit(res.state, 'รับผู้เช่าเข้าห้องเรียบร้อย!');
    return;
  }
  if (act === 'rejectApplicant') {
    const res = rejectApplicant(state, target.dataset.appId);
    if (res.ok) commit(res.state, 'ปฏิเสธใบสมัครแล้ว');
    return;
  }
  if (act === 'refreshApplicants') {
    const res = refreshApplicants(state);
    if (res.ok) commit(res.state, 'เรียกใบสมัครชุดใหม่แล้ว');
    return;
  }
  if (act === 'evictRoom') {
    const res = evictHousehold(state, target.dataset.roomId);
    if (res.ok) {
      uiState.modal = null;
      commit(res.state, 'เชิญผู้เช่าย้ายออกแล้ว');
    }
    return;
  }
  if (act === 'pickBubbleChoice' && state.pendingEvent?.type === 'bubble') {
    const prevCash = Number(state.cash || 0);
    const res = resolveBubble(state, state.pendingEvent.id, Number(target.dataset.idx));
    if (res.ok) {
      const diff = Math.round(prevCash - Number(res.state.cash || 0));
      if (diff > 0) spawnFloatBadge(floatsEl, `-${diff.toLocaleString()} บ.`, 'warn');
      commit(res.state, diff > 0 ? `จัดการเรื่องหน้าห้อง (-${diff.toLocaleString()} บาท)` : 'จัดการเรื่องหน้าห้องเรียบร้อย');
    }
    return;
  }
  if (act === 'pickArcChoice' && state.pendingEvent?.type === 'arc') {
    const prevCash = Number(state.cash || 0);
    const res = resolveArcChoice(state, Number(target.dataset.idx));
    if (res.ok) {
      const diff = Math.round(prevCash - Number(res.state.cash || 0));
      if (diff > 0) spawnFloatBadge(floatsEl, `-${diff.toLocaleString()} บ.`, 'warn');
      commit(res.state, diff > 0 ? `จ่ายค่าจัดการเหตุการณ์ -${diff.toLocaleString()} บาท` : null);
    }
    return;
  }
  if (act === 'pickRaidChoice' && state.pendingEvent?.type === 'police_raid') {
    const prevCash = Number(state.cash || 0);
    const res = resolvePoliceRaid(state, Number(target.dataset.idx));
    if (res.ok) {
      const diff = Math.round(prevCash - Number(res.state.cash || 0));
      if (diff > 0) spawnFloatBadge(floatsEl, `-${diff.toLocaleString()} บ.`, 'warn');
      commit(res.state, diff > 0 ? `เคลียร์เหตุสายตรวจบุก (-${diff.toLocaleString()} บาท)` : 'เคลียร์เหตุสายตรวจบุกแล้ว');
    }
    return;
  }
  if (act === 'pickExposeChoice' && state.pendingEvent?.type === 'page_expose') {
    const prevCash = Number(state.cash || 0);
    const res = resolvePageExpose(state, Number(target.dataset.idx));
    if (res.ok) {
      const diff = Math.round(prevCash - Number(res.state.cash || 0));
      if (diff > 0) spawnFloatBadge(floatsEl, `-${diff.toLocaleString()} บ.`, 'warn');
      commit(res.state, diff > 0 ? `ชดเชยเคลียร์เพจแฉ (-${diff.toLocaleString()} บาท)` : 'รับมือดราม่าเพจแฉแล้ว');
    }
    return;
  }
  if (act === 'pickDepositChoice' && state.pendingEvent?.type === 'deposit_drama') {
    const prevCash = Number(state.cash || 0);
    const res = resolveDepositDrama(state, Number(target.dataset.idx));
    if (res.ok) {
      const diff = Math.round(prevCash - Number(res.state.cash || 0));
      if (diff > 0) spawnFloatBadge(floatsEl, `-${diff.toLocaleString()} บ.`, 'warn');
      commit(res.state, diff > 0 ? `ออกค่าซ่อมห้องเอง (-${diff.toLocaleString()} บาท)` : 'เคลียร์เรื่องคืนมัดจำเรียบร้อย');
    }
    return;
  }
  if (act === 'pickBuildingEventChoice' && state.pendingEvent?.type === 'building_event') {
    const prevCash = Number(state.cash || 0);
    const res = resolveBuildingEvent(state, Number(target.dataset.idx));
    if (res.ok) {
      const diff = Math.round(prevCash - Number(res.state.cash || 0));
      if (diff > 0) spawnFloatBadge(floatsEl, `-${diff.toLocaleString()} บ.`, 'warn');
      commit(res.state, diff > 0 ? `จ่ายค่าจัดการเหตุการณ์ทั้งตึก (-${diff.toLocaleString()} บาท)` : 'จัดการเหตุการณ์ทั้งตึกเรียบร้อย');
    }
    return;
  }
  if (act === 'pickCurbDramaChoice' && state.pendingEvent?.type === 'curb_drama') {
    const prevCash = Number(state.cash || 0);
    const res = resolveCurbDrama(state, Number(target.dataset.idx));
    if (res.ok) {
      const diff = Math.round(Number(res.state.cash || 0) - prevCash);
      if (diff !== 0) spawnFloatBadge(floatsEl, `${diff > 0 ? '+' : ''}${diff.toLocaleString()} บ.`, diff > 0 ? 'pos' : 'warn');
      commit(res.state, diff > 0 ? `ปรับรถจอดล้นหน้าหอ (+${diff.toLocaleString()} บาท)` : 'จัดระเบียบหน้าหอเรียบร้อย');
    }
    return;
  }
  if (act === 'ackAnnualAward' && state.pendingEvent?.type === 'annual_award') {
    const res = resolveAnnualAward(state);
    if (res.ok) commit(res.state, 'เก็บถ้วยรางวัลเข้าหน้าทะเบียนหอแล้ว!');
    return;
  }
  if (act === 'copySaveCode') {
    const code = exportSaveCode(state);
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(code).then(() => showToast('คัดลอกรหัส NLFH1. แล้ว')).catch(() => showToast(code.slice(0, 24) + '...'));
    } else {
      showToast('สร้างรหัสเซฟเรียบร้อย');
    }
    return;
  }
  if (act === 'importSaveCode') {
    const input = document.getElementById('import-code-input');
    const res = importSaveCode(input?.value || '');
    if (!res.ok) return showToast(res.error);
    uiState.modal = null;
    commit(res.state, 'นำเข้าเซฟสำเร็จ!');
    fitCamera();
    return;
  }
  if (act === 'redeemGiftCode') {
    const input = document.getElementById('gift-code-input');
    const res = redeemGiftCode(state, input?.value || '');
    if (!res.ok) return showToast(res.message);
    audioSfx.play('coin', { force: true });
    if (input) input.value = '';
    commit(res.state, res.message);
    return;
  }
  if (act === 'continueEndless') {
    const res = continueEndlessMode(state);
    if (!res.ok) return showToast('ฉากจบนี้ไม่สามารถเล่นต่อแบบ Endless ได้');
    uiState.modal = null;
    commit(res.state, 'ลุยต่อโหมด Endless ไม่จำกัดเวลา!');
    return;
  }
  if (act === 'openNgPlus') {
    uiState.modal = { kind: 'ngPlus' };
    renderAll();
    return;
  }
  if (act === 'openDecadeHistory') {
    uiState.modal = { kind: 'decadeHistory' };
    renderAll();
    return;
  }
  if (act === 'startMutatorGame') {
    const mutId = target.dataset.mutatorId || null;
    uiState.modal = { kind: 'confirmNewGame', mode: 'mutator', mutatorId: mutId, returnTo: 'ngPlus' };
    renderAll();
    return;
  }
  if (act === 'resetGame') {
    uiState.modal = { kind: 'confirmNewGame', mode: 'reset', mutatorId: null, returnTo: 'settings' };
    renderAll();
    return;
  }
  if (act === 'cancelConfirmNewGame') {
    const back = uiState.modal?.returnTo || null;
    uiState.modal = back ? { kind: back } : null;
    renderAll();
    return;
  }
  if (act === 'confirmExecuteNewGame') {
    const mode = uiState.modal?.mode || 'reset';
    const mutId = uiState.modal?.mutatorId || null;
    const confirmInp = document.getElementById('confirm-dorm-name-input');
    const chosenName = confirmInp ? sanitizeDormName(confirmInp.value) : getDormDisplayName(state);
    clearLocal();
    uiState.modal = null;
    uiState.monthlyReport = null;
    uiState.lifeNotice = null;
    uiState.lifeQueue = [];
    uiState.activeBubble = null;
    uiState.showTitle = false;
    if (mode === 'mutator') {
      uiState.tutorialStep = null;
      state = startNewGameWithMutator(mutId, Date.now(), chosenName);
      persistState(state);
      actorMotion.reset();
      vehicleCtrl.reset();
      banterCtrl.clear();
      fitCamera();
      renderAll(true);
      const mutMeta = getMutatorMeta(state.mutator);
      showToast(mutMeta ? `เริ่มโหมดท้าทาย: ${mutMeta.name}` : 'เริ่มเกมใหม่ (โหมดปกติ)');
    } else {
      uiState.tutorialStep = 'build_stairs';
      state = createInitialState({ seed: Date.now(), customDormName: chosenName });
      saveLocal(state);
      actorMotion.reset();
      vehicleCtrl.reset();
      banterCtrl.clear();
      fitCamera();
      renderAll(true);
      showToast(`เริ่มหอ "${state.customDormName}" ใหม่เรียบร้อย`);
    }
    return;
  }
}

// Live character counter for dorm name inputs (zero RNG mutation)
document.addEventListener('input', (e) => {
  const elTarget = e.target;
  if (!elTarget || !elTarget.id) return;
  const countMap = {
    'title-dorm-name-input': 'title-dorm-name-count',
    'custom-dorm-name-input': 'custom-dorm-name-count',
    'confirm-dorm-name-input': 'confirm-dorm-name-count',
  };
  const countId = countMap[elTarget.id];
  if (!countId) return;
  const cntEl = document.getElementById(countId);
  if (cntEl) cntEl.textContent = `${countDormNameChars(elTarget.value)}/${DORM_NAME_MAX_LEN}`;
});

// Delegated click handler (unlock Web Audio on first user gesture, play light tap SFX)
document.addEventListener('click', (e) => {
  audioSfx.unlock();
  audioBgm.unlock();
  if (performance.now() < suppressClickUntil && e.target.closest('#stage')) return;
  const target = e.target.closest('[data-act]');
  if (!target) return;
  const actName = target.dataset.act;
  if (!['toggleSound', 'testSound', 'toggleBgm', 'setBgmVolume', 'toggleAmbient', 'setAmbientVolume', 'toggleSceneAnim', 'inspectRoom', 'confirmBuyElevator', 'confirmBuyKeycard'].includes(actName)) {
    audioSfx.play('tap');
  }
  handleAction(target);
});

// Pan & Pinch-Zoom (Uniform Scale) on #stage with iOS-safe touch capture, drag threshold & midpoint zoom
stageEl.addEventListener('pointerdown', (e) => {
  if (e.target.closest('#zoom') || e.target.closest('.room-bubble-btn')) return;
  refreshStageRect();
  // First finger of a new gesture: any older pointer lost its pointerup, so drop it
  if (e.isPrimary && activePointers.size > 0) resetStagePointers();
  lastStagePointerTs = performance.now();
  activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY, startX: e.clientX, startY: e.clientY, pointerType: e.pointerType });

  if (activePointers.size === 2) {
    isDraggingStage = true;
    timeCtrl.setPauseFlag('pointerHeld', true);
    stageEl.classList.add('moving');
    const pts = Array.from(activePointers.values());
    const rect = getCachedStageRect();
    lastPinchDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
    lastPinchMid = {
      x: (pts[0].x + pts[1].x) / 2 - rect.left,
      y: (pts[0].y + pts[1].y) / 2 - rect.top,
    };
  }
});

stageEl.addEventListener('pointermove', (e) => {
  if (!activePointers.has(e.pointerId) || !state) return;
  lastStagePointerTs = performance.now();
  const prev = activePointers.get(e.pointerId);
  const dx = e.clientX - prev.x;
  const dy = e.clientY - prev.y;
  prev.x = e.clientX;
  prev.y = e.clientY;

  if (activePointers.size === 1) {
    if (!isDraggingStage) {
      const moved = Math.hypot(e.clientX - prev.startX, e.clientY - prev.startY);
      if (moved < DRAG_THRESHOLD_PX) return;
      isDraggingStage = true;
      // Avoid explicit mid-move setPointerCapture on iOS Safari touch (triggers spurious lostpointercapture)
      if (e.pointerType !== 'touch') {
        try { stageEl.setPointerCapture?.(e.pointerId); } catch {}
      }
      timeCtrl.setPauseFlag('pointerHeld', true);
      stageEl.classList.add('moving');
    }
    cam.x += dx;
    cam.y += dy;
    applyCamera();
  } else if (activePointers.size === 2) {
    const pts = Array.from(activePointers.values());
    const rect = getCachedStageRect();
    const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
    const mid = {
      x: (pts[0].x + pts[1].x) / 2 - rect.left,
      y: (pts[0].y + pts[1].y) / 2 - rect.top,
    };
    if (lastPinchMid) {
      cam.x += mid.x - lastPinchMid.x;
      cam.y += mid.y - lastPinchMid.y;
    }
    if (lastPinchDist > 0 && dist > 0) {
      const factor = dist / lastPinchDist;
      cam = zoomAroundPoint(cam, cam.k * factor, mid.x, mid.y, rect.width, rect.height, getCachedBounds(state));
    }
    applyCamera();
    lastPinchDist = dist;
    lastPinchMid = mid;
  }
});

const STALE_DRAG_MS = 4000;
function resetStagePointers() {
  if (activePointers.size > 0) {
    for (const pid of Array.from(activePointers.keys())) {
      try {
        if (stageEl.hasPointerCapture?.(pid)) stageEl.releasePointerCapture(pid);
      } catch {}
    }
    activePointers.clear();
  }
  lastPinchDist = 0;
  lastPinchMid = null;
  isDraggingStage = false;
  timeCtrl.setPauseFlag('pointerHeld', false);
  stageEl.classList.remove('moving');
}

function endPointer(e) {
  if (!activePointers.has(e.pointerId)) return;
  try {
    if (stageEl.hasPointerCapture?.(e.pointerId)) stageEl.releasePointerCapture(e.pointerId);
  } catch {}
  activePointers.delete(e.pointerId);
  if (activePointers.size < 2) {
    lastPinchDist = 0;
    lastPinchMid = null;
  }
  if (activePointers.size === 0) {
    if (isDraggingStage) suppressClickUntil = performance.now() + 120;
    isDraggingStage = false;
    timeCtrl.setPauseFlag('pointerHeld', false);
    stageEl.classList.remove('moving');
  }
}
window.addEventListener('pointerup', endPointer);
window.addEventListener('pointercancel', endPointer);
stageEl.addEventListener('lostpointercapture', (e) => {
  if (e.pointerType !== 'touch') endPointer(e);
});
window.addEventListener('blur', resetStagePointers);

document.addEventListener('visibilitychange', () => {
  if (document.hidden) resetStagePointers();
  syncPauseFlags();
  applyAnimPrefsToDom(stageEl, { enabled: uiState.sceneAnimEnabled }, {
    hidden: document.hidden,
    speed: timeCtrl.getSnapshot().speed,
  });
  if (document.hidden) {
    audioBgm.setHidden(true);
    audioSfx.suspend();
    try {
      Promise.resolve(triggerCloudUpload('hide', { keepalive: true, silent: true })).catch(() => {});
    } catch {}
  } else {
    audioBgm.setHidden(false);
    try {
      Promise.resolve(checkRemoteVersionThrottled(false)).catch(() => {});
    } catch {}
  }
});
window.addEventListener('pagehide', () => {
  resetStagePointers();
  audioBgm.setHidden(true);
  audioSfx.suspend();
  try {
    Promise.resolve(triggerCloudUpload('hide', { keepalive: true, silent: true })).catch(() => {});
  } catch {}
});
window.addEventListener('pageshow', () => {
  if (!document.hidden) {
    audioBgm.setHidden(false);
  }
});
let lastObservedStageW = 0;
new ResizeObserver(() => {
  const prevW = lastObservedStageW;
  const rect = refreshStageRect();
  if (rect.width <= 0 || rect.height <= 0) return;
  if (prevW === 0 || Math.abs(rect.width - prevW) > 2) {
    lastObservedStageW = rect.width;
    fitCamera();
  } else {
    // Height-only jitter (e.g. iOS Safari address bar) must not reset the user's pan/zoom
    applyCamera();
  }
}).observe(stageEl);

// Main rAF loop (hardened against dt spikes, stuck pointerHeld & uncaught exceptions at 8x)
const BUBBLE_TTL_MS = 8000;
const MAX_LIFE_QUEUE = 8;
const ANIM_VISUAL_SYNC_MS = 250;
let lastTs = performance.now();
let lastLoopTod = '';
let lastLoopErrTs = 0;
let lastLoopPaused = null;
let lastHudPauseKey = '';
let motionAccumMs = 0;
let lastAnimSyncTs = 0;
let lastAnimSyncKey = '';
function loop(ts) {
  const nowTs = Number.isFinite(ts) ? ts : performance.now();
  const rawDt = Number.isFinite(lastTs) ? (nowTs - lastTs) : 16;
  lastTs = nowTs;
  const safeDt = Math.max(0, Math.min(rawDt, 250));

  try {
    if (state) {
      if (isDraggingStage) {
        // Dedicate 100% of frame budget to smooth panning while finger is dragging
        if (performance.now() - lastStagePointerTs < STALE_DRAG_MS) return;
        // Pointerup never arrived (in-app browsers, system gestures): release so time cannot freeze
        resetStagePointers();
      }
      syncPauseFlags();
      const ticks = timeCtrl.advance(safeDt);
    const snap = timeCtrl.getSnapshot();
    const running = timeCtrl.isRunning();
    updateTimeBarOnly(snap);
    if (stageEl.dataset.tod !== snap.timeOfDay) {
      stageEl.dataset.tod = snap.timeOfDay;
    }
    if (lastLoopPaused !== !running) {
      lastLoopPaused = !running;
      stageEl.classList.toggle('is-paused', !running);
    }
    const hudPauseKey = `${snap.autoPaused ? 1 : 0}|${snap.speed}`;
    if (hudPauseKey !== lastHudPauseKey) {
      // Pause flags can change without renderAll(): keep the play button in step with the clock
      lastHudPauseKey = hudPauseKey;
      renderHud(hudEl, state, snap, uiState);
    }
    applyAnimPrefsToDom(stageEl, { enabled: uiState.sceneAnimEnabled }, {
      hidden: document.hidden,
      speed: snap.speed,
    });
    if (snap.timeOfDay !== lastLoopTod) {
      lastLoopTod = snap.timeOfDay;
      syncAudioContext();
      redrawCtrl.redraw(state, {
        timeOfDay: snap.timeOfDay,
        tutorialTarget: getTutorialTargetKey(),
        seasonInfo: getSeasonInfo(state.week, state.mutator),
        animCtx: {
          isPaused: !running,
          activeBanter: banterCtrl.getActiveBanter(),
          animEnabled: uiState.sceneAnimEnabled !== false,
        },
      });
    }
    // Lite devices repaint moving residents/vehicles at ~30fps instead of 60 (same travel speed)
    motionAccumMs = Math.min(250, motionAccumMs + safeDt);
    if (!liteDevice || motionAccumMs >= LITE_MOTION_STEP_MS) {
      const motionSnap = {
        running: running && uiState.sceneAnimEnabled !== false,
        speed: snap.speed,
        timeOfDay: snap.timeOfDay,
      };
      actorMotion.step(motionAccumMs, state, motionSnap);
      vehicleCtrl.step(motionAccumMs, state, motionSnap);
      motionAccumMs = 0;
    }
    banterCtrl.step(safeDt, state, {
      running,
      speed: snap.speed,
      timeOfDay: snap.timeOfDay,
      weather: getSeasonInfo(state.week, state.mutator).isRainy ? 'rain' : 'clear',
    });
    const activeBanter = banterCtrl.getActiveBanter();
    const animSyncKey = `${snap.timeOfDay}|${running ? 1 : 0}|${uiState.sceneAnimEnabled !== false ? 1 : 0}|${activeBanter ? `${activeBanter.id}:${activeBanter.phase}` : ''}`;
    if (animSyncKey !== lastAnimSyncKey || (running && (nowTs - lastAnimSyncTs) >= ANIM_VISUAL_SYNC_MS)) {
      lastAnimSyncKey = animSyncKey;
      lastAnimSyncTs = nowTs;
      syncActorAnimVisuals(worldEl, state, {
        timeOfDay: snap.timeOfDay,
        isPaused: !running,
        activeBanter,
        animEnabled: uiState.sceneAnimEnabled !== false,
      });
    }

    // Bubble TTL (8000ms) & spawn cooldown decrement ONLY while timeCtrl.isRunning() === true
    if (running) {
      if (uiState.activeBubble) {
        uiState.activeBubble.remainingMs -= safeDt;
        if (uiState.activeBubble.remainingMs <= 0) {
          uiState.activeBubble = null;
          renderStageBubbles(bubblesEl, null);
        }
      } else if (!uiState.tutorialStep && Object.keys(state.households).length > 0) {
        if (uiState.nextBubbleCooldownMs === null) {
          uiState.nextBubbleCooldownMs = 10000 + visRng.int(0, 5000);
        } else if (uiState.nextBubbleCooldownMs <= 0) {
          const bub = pickRandomBubble(state, visRng);
          if (bub) {
            uiState.activeBubble = { ...bub, remainingMs: BUBBLE_TTL_MS };
            renderStageBubbles(bubblesEl, uiState.activeBubble);
          }
          uiState.nextBubbleCooldownMs = 14000 + visRng.int(0, 6000);
        } else {
          uiState.nextBubbleCooldownMs -= safeDt;
        }
      }
    }

    if (ticks > 0) {
      const prevUnread = (Array.isArray(state.chats) ? state.chats : []).filter((m) => !m.read).length;
      const prevMajor = state.majorEvent;
      const res = tickWeek(state);
      state = res.state;
      persistState(state);
      if (state.week % 4 === 0 && uiState.cloud.session && uiState.cloud.configured) {
        try {
          Promise.resolve(triggerCloudUpload('month_end', { keepalive: false, silent: true })).catch(() => {});
        } catch {}
      }
      const nextMajor = state.majorEvent;
      const isNewMajorPending = Boolean(
        nextMajor && nextMajor.pendingChoice
        && (!prevMajor || prevMajor.startedWeek !== nextMajor.startedWeek || prevMajor.id !== nextMajor.id)
      );
      if (isNewMajorPending) {
        timeCtrl.setSpeed(0);
        showToast('เกิดเหตุการณ์ใหญ่! หยุดเวลาชั่วคราวให้ตัดสินใจ');
      }
      const nextUnread = (Array.isArray(state.chats) ? state.chats : []).filter((m) => !m.read).length;
      if (nextUnread > prevUnread) {
        audioSfx.play('chat', { speed: snap.speed });
      }
      if (res.report.pendingEvent && ['police_raid', 'page_expose'].includes(res.report.pendingEvent.type)) {
        audioSfx.play('alert', { speed: snap.speed, force: true });
      }
      if (Array.isArray(res.report.lifeNotices) && res.report.lifeNotices.length > 0) {
        uiState.lifeQueue.push(...res.report.lifeNotices);
        if (uiState.lifeQueue.length > MAX_LIFE_QUEUE) {
          uiState.lifeQueue.splice(0, uiState.lifeQueue.length - MAX_LIFE_QUEUE);
        }
        if (!uiState.lifeNotice) uiState.lifeNotice = uiState.lifeQueue.shift();
      }
      let playedCoin = false;
      if (res.report.monthlyReport) {
        uiState.monthlyReport = res.report.monthlyReport;
        audioSfx.play('coin', { speed: snap.speed });
        playedCoin = true;
      }
      const dedSummary = formatDeductionSummary(res.report.deductions);
      if (dedSummary) {
        showToast(dedSummary.toastText);
        spawnFloatBadge(floatsEl, dedSummary.floatText, 'warn');
      }
      const outEntries = Object.entries(res.report.roomOutputs || {});
      if (outEntries.length > 0) {
        if (!playedCoin) audioSfx.play('coin', { speed: snap.speed });
        // The FX layer keeps 10 floats at most, so never build more than that per week
        outEntries.slice(0, 10).forEach(([key, out], idx) => {
          const anchor = getOutputAnchor(state, key);
          if (anchor) {
            const jKind = out.kind === 'dirty' ? 'bribe' : (out.kind === 'warn' ? 'warn' : 'money');
            const jIcon = out.kind === 'warn' ? 'warn' : 'coin';
            spawnSceneJuiceFx(worldEl, {
              x: anchor.x,
              y: anchor.y,
              text: out.label,
              icon: jIcon,
              kind: jKind,
              delayMs: idx * 140,
            });
          }
        });
      }
      renderAll();
    }
    }
  } catch (err) {
    const errNow = Date.now();
    if (errNow - lastLoopErrTs >= 10000) {
      lastLoopErrTs = errNow;
      try { showToast('ระบบรีเฟรชจังหวะเวลาชั่วคราว เล่นต่อได้ตามปกติ'); } catch {}
    }
    resetStagePointers();
  } finally {
    requestAnimationFrame(loop);
  }
}

// Boot
async function boot() {
  const loaded = await loadDataInBrowser('./');
  initGameData(loaded);

  // Informational only: never pauses time (players read the paused clock as a frozen game)
  const notice = initNotices(noticeBarEl);
  uiState.pwa.inAppBrowser = notice.inApp || null;
  uiState.pwa.isStandalone = detectStandaloneMode();
  uiState.pwa.inIframe = isEmbeddedIframe();
  registerPwaServiceWorker();

  const loadRes = loadLocalWithRecovery();
  if (loadRes.state) {
    state = loadRes.state;
    uiState.hasSavedGame = true;
    if (loadRes.restoredFromBackup) {
      showToast(SAVE_BACKUP_RESTORED_MSG);
    }
  } else {
    state = createInitialState(Date.now());
    persistState(state);
    uiState.hasSavedGame = false;
  }

  refreshCloudRuntimeState();
  const recovery = uiState.cloud.configured ? parseRecoveryHash(location.hash) : null;
  if (recovery) {
    // Drop the one-time token from the address bar and history right away
    try { history.replaceState(null, '', location.pathname + location.search); } catch {}
    if (recovery.status === 'ok') {
      uiState.cloud.recovery = recovery;
    } else {
      uiState.cloud.errorMsg = recovery.error;
    }
    uiState.modal = { kind: 'cloudSave' };
  }
  if (uiState.cloud.configured && uiState.cloud.session && !uiState.cloud.recovery) {
    try {
      Promise.resolve(checkCloudConflictAfterAuth({ openModal: false, quiet: true })).catch(() => {});
    } catch {}
  }

  uiState.guidePrefs = loadGuidePrefs();
  if (!uiState.guidePrefs.dismissed && !uiState.guidePrefs.completedStep4) {
    if (isDormEmptyStarter(state)) {
      uiState.guideCoachEnabled = true;
      if (!uiState.guidePrefs.coachStarted) {
        uiState.guidePrefs = { ...uiState.guidePrefs, coachStarted: true };
        saveGuidePrefs(uiState.guidePrefs);
      }
    } else if (uiState.guidePrefs.coachStarted) {
      uiState.guideCoachEnabled = true;
    }
  }

  const meta = loadMeta();
  uiState.soundMuted = Boolean(meta.soundMuted);
  audioSfx.setMuted(uiState.soundMuted);
  const remoteVer = loaded?.version?.version || '';
  lastVersionCheckTs = Date.now();
  if (shouldNotifyVersionChange(GAME_VERSION, remoteVer)) {
    showUpdateBar(updateBarEl, remoteVer, { onReload: () => location.reload() });
  } else {
    hideUpdateBar(updateBarEl);
  }
  if (shouldNotifyVersionChange(meta.lastSeenVersion, GAME_VERSION)) {
    uiState.showTitle = true;
  }
  meta.lastSeenVersion = GAME_VERSION;
  saveMeta(meta);

  renderAll(true);
  fitCamera();
  requestAnimationFrame(loop);
}

// Guide carousel horizontal swipe & keyboard navigation (no RNG/state mutation)
let guideSwipeStart = null;
sheetEl.addEventListener('pointerdown', (ev) => {
  if (uiState.modal?.kind !== 'guideImages' || uiState.modal.zoomed) return;
  if (!ev.target?.closest?.('[data-guide-swipe]')) return;
  guideSwipeStart = { x: ev.clientX, y: ev.clientY };
});
sheetEl.addEventListener('pointerup', (ev) => {
  if (!guideSwipeStart) return;
  const start = guideSwipeStart;
  guideSwipeStart = null;
  if (uiState.modal?.kind !== 'guideImages' || uiState.modal.zoomed) return;
  const dx = ev.clientX - start.x;
  const dy = ev.clientY - start.y;
  if (Math.abs(dx) < 44 || Math.abs(dx) <= Math.abs(dy) * 1.2) return;
  const cur = Math.floor(Number(uiState.modal.page) || 0);
  const next = dx < 0 ? Math.min(GUIDE_PAGES.length - 1, cur + 1) : Math.max(0, cur - 1);
  if (next !== cur) {
    uiState.modal = { ...uiState.modal, page: next, zoomed: false };
    renderAll();
  }
});
sheetEl.addEventListener('pointercancel', () => {
  guideSwipeStart = null;
});
sheetEl.addEventListener('change', (ev) => {
  const sel = ev.target?.closest?.('select[data-act="selectBulkItem"]');
  if (!sel || uiState.modal?.kind !== 'building' || uiState.modal?.tab !== 'bulk') return;
  uiState.modal = {
    ...uiState.modal,
    bulkItemId: sel.value || '',
    bulkSelectedIds: [],
  };
  renderAll();
});
// Desktop mouse-wheel zoom around cursor (zero conflict with mobile pinch-zoom)
stageEl.addEventListener('wheel', (ev) => {
  if (!state || uiState.showTitle) return;
  ev.preventDefault();
  const rect = refreshStageRect();
  if (rect.width <= 0 || rect.height <= 0) return;
  const cx = ev.clientX - rect.left;
  const cy = ev.clientY - rect.top;
  const factor = ev.deltaY < 0 ? 1.12 : (1 / 1.12);
  cam = zoomAroundPoint(cam, cam.k * factor, cx, cy, rect.width, rect.height, getCachedBounds(state));
  applyCamera();
}, { passive: false });

window.addEventListener('keydown', (ev) => {
  const tag = String(ev.target?.tagName || '').toUpperCase();
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || ev.target?.isContentEditable) return;

  if (uiState.modal?.kind === 'guideImages') {
    if (ev.key === 'ArrowRight') {
      const cur = Math.floor(Number(uiState.modal.page) || 0);
      if (cur < GUIDE_PAGES.length - 1) {
        ev.preventDefault();
        uiState.modal = { ...uiState.modal, page: cur + 1, zoomed: false };
        renderAll();
      }
      return;
    }
    if (ev.key === 'ArrowLeft') {
      const cur = Math.floor(Number(uiState.modal.page) || 0);
      if (cur > 0) {
        ev.preventDefault();
        uiState.modal = { ...uiState.modal, page: cur - 1, zoomed: false };
        renderAll();
      }
      return;
    }
  }

  if (!state || uiState.showTitle) return;
  if (ev.key === 'Escape' && uiState.modal) {
    if (uiState.modal.kind === 'pokdeng' && uiState.modal.session?.phase === 'playing') return;
    ev.preventDefault();
    uiState.modal = null;
    renderAll();
    return;
  }
  if (uiState.modal || state.pendingEvent || uiState.monthlyReport) return;
  if (ev.code === 'Space') {
    ev.preventDefault();
    timeCtrl.toggleManualPause();
    renderAll();
  } else if (ev.key === '1') {
    timeCtrl.setSpeed(1);
    renderAll();
  } else if (ev.key === '2') {
    timeCtrl.setSpeed(2);
    renderAll();
  } else if (ev.key === '3') {
    timeCtrl.setSpeed(4);
    renderAll();
  }
});

boot().catch((err) => {
  showToast(`โหลดข้อมูลเกมไม่สำเร็จ: ${err.message}`);
});
