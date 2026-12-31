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
  getBasementDigInfo,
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
  getGameData,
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
  buySoi9Plot,
  upgradeSoi9Shop,
  placeSoi9Item,
  buySoi9Project,
  holdSoi9Festival,
  finishSoi9Darts,
  finishSoi9Grill,
  getSoi9FortuneOptions,
  drawSoi9Card,
  hearSoi9News,
  getSoi9Data,
  setSoi9Theme,
  accuseSecretSuspect,
  lookForSecretClue,
  pickUpSecretItem,
  sootheSecretFeud,
} from './engine.js';
import { getSecretChip, getSecretStageResult, setSecretSound } from './secrets-ui.js';
import { createSoi9View } from './soi9-view.js';
import { createThrowSession, throwAt } from './core/aim-throw.js';
import { DART_BOARD, getSoi9Plots, getDartsStatus } from './soi9.js';
import { getDartsRules, getFortuneStatus, getGrillRules, getGrillStatus } from './soi9-play.js';
import { createCookSession, isCookDone, takeOff } from './core/timing-cook.js';
import { createTimeController } from './time.js';
import { createVisualRng } from './rng.js';
import { createSaveVault, createWriteGuard, pickBootCopy, listRestorable, describeSave, buildMoveUrl, readMoveCode } from './save-vault.js';
import {
  SAVE_KEY,
  SAVE_BAK_KEY,
  SAVE_NEWER_KEY,
  TUTORIAL_KEY,
  SAVE_STORAGE_WARNING_MSG,
  SAVE_BACKUP_RESTORED_MSG,
  saveLocal,
  loadLocalWithRecovery,
  backupStateToLocalBak,
  clearLocal,
  exportSaveCode,
  importSaveCode,
  exportPackedSaveCode,
  serializeSaveJson,
  normalizeState,
  isNewerVersion,
  getNewerSaveMsg,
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
  buildSavePreviewMeta,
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
import { createUiIcon } from './ui-icons.js';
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
import { createFrameLimiter } from './core/frame-limiter.js';
import { createQuietView } from './core/quiet-view.js';
import { createAnimPacer } from './core/anim-pacer.js';
import { initNotices, detectSafariPrivate, detectInAppBrowser, shouldNotifyVersionChange, showUpdateBar, hideUpdateBar } from './notices.js';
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
const zoomEl = document.getElementById('zoom');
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
const VIEW_PREFS_KEY = 'nlfh_view_prefs_v1';
function loadViewPrefs() {
  try {
    return { autoHide: JSON.parse(localStorage.getItem(VIEW_PREFS_KEY) || '{}')?.autoHide === true };
  } catch {
    return { autoHide: false };
  }
}
function saveViewPrefs(prefs) {
  try {
    localStorage.setItem(VIEW_PREFS_KEY, JSON.stringify({ autoHide: prefs.autoHide === true }));
  } catch {
    // Private mode: the choice lasts until the page is closed
  }
}
const initialViewPrefs = loadViewPrefs();
const audioBgm = createAudioBgm({ audioSfx, prefs: initialAudioPrefs });
ensureShadowboxDefs(sceneEl);
// Lite devices: smaller plates rasterized one at a time (same limits as iOS) but still caching all 3 times of day
const liteDevice = isLiteDevice(navigator, Boolean(detectInAppBrowser()));
const layerBaker = createLayerBaker(sceneEl, liteDevice
  ? { targetDpr: 2, isIOS: true, maxCacheEntries: 3 }
  : { targetDpr: 2 });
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
      persistState(state);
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
  keptDorms: [],
  soundMuted: false,
  bgmEnabled: initialAudioPrefs.bgmEnabled,
  ambientEnabled: initialAudioPrefs.ambientEnabled,
  sceneAnimEnabled: initialAnimPrefs.enabled,
  autoHideControls: initialViewPrefs.autoHide,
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
/** How much of the stage the floating controls cover. It stays the same while they are hidden, so the view never jumps. */
const stagePads = { padTop: 172, padRight: 0, padBottom: 78 };
let hudPadTop = 126; // where the roof starts: below the money bar, beside the view strip

function refreshStageRect() {
  const rect = stageEl.getBoundingClientRect();
  if (rect.width > 0 && rect.height > 0) {
    cachedStageRect = { width: rect.width, height: rect.height, left: rect.left, top: rect.top };
    const dock = dockEl.getBoundingClientRect();
    const hud = hudEl.getBoundingClientRect();
    if (dock.height > 0) stagePads.padBottom = Math.max(0, rect.top + rect.height - dock.top) + 6;
    if (hud.height > 0) hudPadTop = Math.max(126, hud.bottom - rect.top + 24);
    // The view strip sits under the top bar, or below the guide card while that is open
    const strip = zoomEl.getBoundingClientRect();
    const stripOnTop = strip.height > 0 && strip.top - rect.top < rect.height / 2;
    stagePads.padTop = stripOnTop ? Math.max(hudPadTop, strip.bottom - rect.top + 8) : hudPadTop;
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

/** Finger moves only mark the camera; the locked frame loop paints it. */
let cameraDirty = false;
/** Seen from this far a person is under 26 px tall. In a crowded dorm breathing rests there. */
const FAR_ZOOM = 0.42;
const CROWD = 40;

function applyCamera() {
  cameraDirty = false;
  if (state) {
    const rect = getCachedStageRect();
    const bounds = getCachedBounds(state);
    cam.minK = getMinZoom(rect, bounds);
    cam = clampCamera({ ...cam, ...stagePads }, rect.width, rect.height, bounds);
  }
  const nextTf = `translate(${cam.x.toFixed(1)} ${cam.y.toFixed(1)}) scale(${cam.k.toFixed(3)})`;
  if (nextTf !== lastCamTransform) {
    lastCamTransform = nextTf;
    worldEl.setAttribute('transform', nextTf);
    const rect = getCachedStageRect();
    if (rect && rect.width > 0 && rect.height > 0 && cam.k > 0) {
      const getView = (pad) => ({
        minX: (-cam.x) / cam.k - pad,
        maxX: (rect.width - cam.x) / cam.k + pad,
        minY: (-cam.y) / cam.k - pad,
        maxY: (rect.height - cam.y) / cam.k + pad,
      });
      // A person is about 36 wide and 62 tall and stands on the point that is checked
      actorMotion.setViewport(getView(80));
      vehicleCtrl.setViewport(getView(180));
      stageEl.classList.toggle('is-far', cam.k < FAR_ZOOM && Object.keys(state?.persons || {}).length > CROWD);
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
    const ky = (rect.height - stagePads.padTop - stagePads.padBottom) / bounds.height;
    cam.k = Math.max(cam.minK, Math.min(1.05, Math.min(kx, ky)));
    cam.x = (rect.width - totalSpanW * cam.k) / 2 + leftMarginW * cam.k;
    cam.y = rect.height - stagePads.padBottom - (bounds.height - topPadWorld) * cam.k;
  } else {
    // Default play view: show Soi 9 sign + stairwell + ~3.1 slots without clipping left edge
    const leftPadPx = 8;
    const soiLeftX = DIM.padX - 34;
    const playSpanW = (DIM.padX - soiLeftX) + DIM.core + 3.1 * DIM.slot;
    const playK = (rect.width - leftPadPx - 4) / playSpanW;
    cam.k = Math.max(cam.minK, Math.min(1.05, playK));
    cam.x = -soiLeftX * cam.k + leftPadPx;
    const bottomPad = bounds.hasB1 ? stagePads.padBottom : 6; // rooms below the street start above the menu
    cam.y = Math.max(topPadWorld * cam.k + hudPadTop - 16, rect.height - (bounds.height - topPadWorld) * cam.k - bottomPad);
  }
  applyCamera();
}

const supportsPopover = Boolean(toastEl && typeof toastEl.showPopover === 'function');
if (supportsPopover) {
  toastEl.setAttribute('popover', 'manual');
}

function showToast(text) {
  const msg = String(text || '');
  let pill = toastEl.querySelector('.toast-pill');
  if (!pill) {
    pill = document.createElement('div');
    pill.className = 'toast-pill';
    toastEl.replaceChildren(pill);
  }
  pill.textContent = msg;
  toastEl.classList.add('show');
  if (supportsPopover) {
    try {
      if (toastEl.matches(':popover-open')) toastEl.hidePopover();
      toastEl.showPopover();
    } catch {}
  }
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => {
    toastEl.classList.remove('show');
    if (supportsPopover) {
      try {
        if (toastEl.matches(':popover-open')) toastEl.hidePopover();
      } catch {}
    }
  }, 2400);
}

// Keep toast above modal ::backdrop & hide floating zoom controls while modal is open
const dialogObserver = new MutationObserver(() => {
  appEl.classList.toggle('is-modal-open', Boolean(sheetEl.open));
  if (sheetEl.open) {
    resetStagePointers();
    if (!supportsPopover && toastEl.parentElement !== sheetEl) sheetEl.appendChild(toastEl);
    if (supportsPopover && toastEl.classList.contains('show')) {
      try {
        if (toastEl.matches(':popover-open')) toastEl.hidePopover();
        toastEl.showPopover();
      } catch {}
    }
    if (updateBarEl && updateBarEl.parentElement !== sheetEl) sheetEl.appendChild(updateBarEl);
  } else {
    if (!supportsPopover && toastEl.parentElement !== document.body) document.body.appendChild(toastEl);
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

const soi9View = createSoi9View({ appEl, hudEl });

function getSoi9Context() {
  return {
    state,
    timeOfDay: timeCtrl.getSnapshot().timeOfDay,
    season: getSeasonInfo(state.week, state.mutator),
  };
}

const SECRET_ERRORS = {
  NO_LOOKS_LEFT: 'สัปดาห์นี้สืบครบ 2 จุดแล้ว สัปดาห์หน้ามาใหม่',
  EVENT_PENDING: 'จัดการเรื่องที่ค้างอยู่ก่อน',
  CAST_GONE: 'คนในเรื่องย้ายไปแล้ว เรื่องกำลังจะเงียบเอง',
  NOT_ENOUGH_CASH: 'เงินหอยังไม่พอ',
};
setSecretSound((name) => audioSfx.play(name, { force: true }));

const SOI9_ERRORS = {
  INSUFFICIENT_CASH: 'เงินหอยังไม่พอ',
  FESTIVAL_NOT_READY: 'เพิ่งจัดงานไป คนในซอยขอพักก่อน',
  NOT_OPEN: 'แปลงนี้ยังไม่เปิดขาย',
  THEME_LOCKED: 'หน้าตานี้ยังไม่เปิด ดูเงื่อนไขในสมุดตลาด',
  NO_STALL: 'วางแผงปาโป่งในตลาดก่อน',
  NO_GRILL: 'วางแผงหมูปิ้งในตลาดก่อน',
  NO_FORTUNE: 'วางแผงหมอดูในตลาดก่อน',
  CARD_DRAWN: 'สัปดาห์นี้เปิดไพ่ไปแล้ว สัปดาห์หน้ามาใหม่',
  NO_NEWS: 'สัปดาห์นี้ฟังหมดทุกปากแล้ว',
  PLAYED: 'สัปดาห์นี้ปาไปแล้ว สัปดาห์หน้ามาใหม่',
};

const firstName = (person) => String(person.name).split(/\s+/)[0];
const themeToast = (themes) => (themes?.length ? [`เปิดหน้าตาตลาดใหม่ ${themes.map((t) => t.name).join(' ')}`] : []);

/** What happened when a stall came out: the most exciting news first, two at most. */
function describePlacement(r, slot) {
  const news = [
    ...(r.served ? [`${firstName(r.served.person)}ได้${r.served.item.name}สมใจ อารมณ์ดีขึ้น`] : []),
    ...(r.found || []).map((x) => `เจอคู่เด็ด ${x.name} ทั้งหออารมณ์ดีขึ้น`),
  ];
  return [...news.slice(0, 1), ...themeToast(r.themes), ...news.slice(1)].slice(0, 2).join(' · ') || `${r.item.name}อยู่ล็อก ${slot + 1} แล้ว`;
}

/** The balloon game of this week. It survives closing the sheet, so a bad throw cannot be undone. */
function openDarts(plotIndex) {
  const data = getSoi9Data();
  const plot = getSoi9Plots(state)[plotIndex];
  const key = `${state.seed}:${plotIndex}:${state.week}`;
  const status = getDartsStatus(state, data, plot);
  if (!status.ok) return showToast(SOI9_ERRORS[status.reason] || 'เล่นไม่ได้ตอนนี้');
  const { throws } = getDartsRules(state, data, plot);
  if (uiState.darts?.key !== key) uiState.darts = createThrowSession(key, throws);
  // A card drawn in the middle of the game still helps
  uiState.darts.left += throws - uiState.darts.throws;
  uiState.darts.throws = throws;
  uiState.modal = { kind: 'soi9Darts', plotIndex };
  return renderAll();
}

function throwDart(plotIndex) {
  const game = uiState.darts;
  const mark = game && uiState.modal?.kind === 'soi9Darts' ? throwAt(game, DART_BOARD, performance.now()) : null;
  if (!mark) return;
  audioSfx.play(mark.isHit ? 'coin' : 'knock', { force: true });
  if (game.left > 0) {
    renderAll();
    return;
  }
  const res = finishSoi9Darts(state, plotIndex, game.popped.length);
  if (!res.ok) {
    uiState.modal = null;
    showToast(SOI9_ERRORS[res.error] || 'เล่นไม่ได้ตอนนี้');
    renderAll();
    return;
  }
  game.result = { score: res.score, friendName: res.friend ? firstName(res.friend) : null, doll: res.doll };
  if (res.doll) audioSfx.play('unlock', { force: true });
  commit(res.state, themeToast(res.themes)[0]);
}

/** A new grill round, or the one that is still on the fire. */
function openGrill(plotIndex) {
  const data = getSoi9Data();
  const plot = getSoi9Plots(state)[plotIndex];
  const status = getGrillStatus(state, data, plot);
  if (!status.ok) return showToast(SOI9_ERRORS[status.reason] || 'เล่นไม่ได้ตอนนี้');
  const rules = getGrillRules(state, data, plot);
  const key = `${state.seed}:${plotIndex}:${rules.golden.join()}`;
  if (uiState.grill?.key !== key || uiState.grill.result) uiState.grill = createCookSession(key, rules, performance.now() + 500);
  uiState.modal = { kind: 'soi9Grill', plotIndex };
  return renderAll();
}

function takeOffSkewer(plotIndex, slot) {
  const game = uiState.grill;
  const grade = game && uiState.modal?.kind === 'soi9Grill' ? takeOff(game, slot, performance.now()) : null;
  if (!grade) return;
  audioSfx.play(grade === 'golden' ? 'coin' : 'knock', { force: true });
  if (!isCookDone(game)) {
    renderAll();
    return;
  }
  const res = finishSoi9Grill(state, plotIndex, game.score);
  if (!res.ok) {
    uiState.modal = null;
    showToast(SOI9_ERRORS[res.error] || 'เล่นไม่ได้ตอนนี้');
    renderAll();
    return;
  }
  game.result = { score: res.score, isBest: res.isBest, isShared: res.isShared };
  if (res.isBest) audioSfx.play('unlock', { force: true });
  commit(res.state, themeToast(res.themes)[0]);
}

/** Shows what an action in the market gave, or why it did not work. */
function showSoi9Result(res, sound, modal) {
  if (!res.ok) return showToast(SOI9_ERRORS[res.error] || 'ทำรายการนี้ไม่ได้ตอนนี้');
  audioSfx.play(sound, { force: true });
  uiState.modal = modal(res);
  return commit(res.state, themeToast(res.themes)[0]);
}

function openFortune(plotIndex) {
  const status = getFortuneStatus(state, getSoi9Data(), getSoi9Plots(state)[plotIndex]);
  if (!status.ok) return showToast(SOI9_ERRORS[status.reason] || 'เล่นไม่ได้ตอนนี้');
  uiState.modal = { kind: 'soi9Cards', plotIndex, options: getSoi9FortuneOptions(state, plotIndex) };
  return renderAll();
}

/** A sheet button that points at a room brings the player back to the dorm first. */
function returnToDorm() {
  if (!soi9View.isOpen()) return;
  soi9View.close();
  renderAll(true);
}

/** Shared ending of every Soi 9 purchase: pay, close the sheet and show the result in the street. */
function finishSoi9Purchase(res, { toast, sound = 'build', plotIndex = null, slot = null, nextModal = null }) {
  if (!res.ok) {
    showToast(SOI9_ERRORS[res.error] || 'ทำรายการนี้ไม่ได้ตอนนี้');
    return;
  }
  audioSfx.play(sound, { force: true });
  uiState.modal = nextModal;
  commit(res.state, toast(res));
  soi9View.celebrate({ plotIndex, slot });
}

function handleSoi9Action(act, target) {
  const plotIndex = Number(target.dataset.plot);
  const slot = Number(target.dataset.slot);
  const id = target.dataset.id;
  const openSheet = (modal) => {
    uiState.modal = modal;
    renderAll();
  };
  switch (act) {
    case 'openSoi9':
      if (uiState.tutorialStep) return showToast('ทำขั้นแรกของหอให้เสร็จก่อน แล้วค่อยออกไปเดินซอย');
      uiState.modal = null;
      soi9View.open(getSoi9Context());
      return renderAll();
    case 'closeSoi9':
      soi9View.close();
      uiState.modal = null;
      return renderAll(true);
    case 'soi9Enter':
    case 'soi9Street':
      uiState.modal = null;
      soi9View.go(act === 'soi9Enter' ? plotIndex : null, getSoi9Context());
      return renderAll();
    case 'soi9Retry': return soi9View.retry(getSoi9Context());
    case 'soi9Projects': return openSheet({ kind: 'soi9Projects' });
    case 'soi9Plot': return openSheet({ kind: 'soi9Plot', plotIndex });
    case 'soi9Slot': return openSheet({ kind: 'soi9Slot', plotIndex, slot });
    case 'soi9Book': return openSheet({ kind: 'soi9Book', plotIndex });
    case 'soi9Darts': return openDarts(plotIndex);
    case 'soi9Throw': return throwDart(plotIndex);
    case 'soi9Grill': return openGrill(plotIndex);
    case 'soi9TakeOff': return takeOffSkewer(plotIndex, slot);
    case 'soi9Cards': return openFortune(plotIndex);
    case 'soi9Draw':
      return showSoi9Result(drawSoi9Card(state, plotIndex, slot), 'unlock', (r) => ({ kind: 'soi9Cards', plotIndex, options: r.options, drawn: r }));
    case 'soi9News':
      return showSoi9Result(hearSoi9News(state, plotIndex), 'knock', (r) => ({ kind: 'soi9News', plotIndex, story: r.news }));
    case 'soi9Theme':
      return finishSoi9Purchase(setSoi9Theme(state, plotIndex, id), { toast: (r) => `ตลาดเปลี่ยนเป็น${r.theme.name}แล้ว`, plotIndex });
    case 'soi9Buy':
      return finishSoi9Purchase(buySoi9Plot(state, plotIndex), {
        toast: (r) => (r.shop.slotUnlock ? `เปิด${r.shop.name}แล้ว แตะที่ร้านเพื่อเข้าไปจัดแผง` : `เปิด${r.shop.name}แล้ว`),
        plotIndex,
      });
    case 'soi9Place':
      return finishSoi9Purchase(placeSoi9Item(state, plotIndex, slot, id || null), {
        toast: (r) => (r.item ? describePlacement(r, slot) : 'เก็บเข้าโกดังแล้ว'),
        sound: id ? 'build' : 'coin',
        plotIndex,
        slot: id ? slot : null,
      });
    case 'soi9Upgrade':
      return finishSoi9Purchase(upgradeSoi9Shop(state, plotIndex), { toast: (r) => `${r.shop.name}ขยายเป็นขั้น ${r.level} แล้ว`, plotIndex });
    case 'soi9BuyProject':
      return finishSoi9Purchase(buySoi9Project(state, id), { toast: (r) => `${r.project.name}เสร็จแล้ว`, sound: 'unlock' });
    case 'soi9Festival':
      return finishSoi9Purchase(holdSoi9Festival(state, id), { toast: (r) => `เริ่ม${r.festival.name}แล้ว ทั้งหออารมณ์ดีขึ้น`, sound: 'unlock' });
    default: return undefined;
  }
}

/** Every tap of the secret stories. The scene itself is played by the sheet. */
function handleSecretAction(act, target) {
  const { id } = target.dataset;
  const show = (modal) => {
    uiState.modal = { kind: 'secretCase', ...modal };
    renderAll();
  };
  if (act === 'openSecrets') return show({});
  if (act === 'secretPick') return show({ pick: id || null });

  const res = {
    secretLook: () => lookForSecretClue(state, id),
    secretAccuse: () => accuseSecretSuspect(state, id),
    secretPickUp: () => pickUpSecretItem(state, id),
    secretSoothe: () => sootheSecretFeud(state, Number(target.dataset.idx)),
  }[act]?.();
  if (!res) return undefined;
  if (!res.ok) return showToast(SECRET_ERRORS[res.error] || 'ทำรายการนี้ไม่ได้ตอนนี้');
  audioSfx.play({ secretLook: 'knock', secretPickUp: 'coin', secretSoothe: 'moodUp' }[act] || (res.isRight ? 'unlock' : 'moodDown'), { force: true });
  if (act === 'secretLook') uiState.modal = { kind: 'secretCase', newClue: id };
  else if (act === 'secretPickUp') uiState.modal = { kind: 'secretCase', note: res.isNew ? 'ของแบบใหม่ จดลงสมุดเรื่องลับแล้ว' : 'คืนเจ้าของแล้ว เจ้าของรับไปเงียบ ๆ' };
  else if (act === 'secretSoothe') uiState.modal = { kind: 'secretCase', note: res.text };
  // A right answer, or a leak after a wrong one, opens a scene at once
  else uiState.modal = res.state.pendingEvent ? null : { kind: 'secretCase', wrongText: res.text };
  return commit(res.state, act === 'secretAccuse' && !res.isRight && res.state.pendingEvent ? res.text : null);
}

function renderBubbles() {
  const isHidden = uiState.showTitle || uiState.tutorialStep;
  renderStageBubbles(bubblesEl, uiState.showTitle ? null : uiState.activeBubble, isHidden ? null : getSecretChip(state));
}

function renderAll(forceWorld = false) {
  if (!state) return;
  if (uiState.showTitle || uiState.tutorialStep) soi9View.close();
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
  renderBubbles();
  renderTitleScreen(titleScreenEl, state, uiState);
  renderTutorialCard(tutorialCardEl, uiState);
  renderGuideCoachCard(guideCoachEl, state, uiState);
  renderSheet(sheetEl, state, uiState);
  appEl.classList.toggle('is-modal-open', Boolean(sheetEl.open));
  if (soi9View.isOpen()) {
    // The dorm is hidden: it is redrawn once when the player walks back
    soi9View.update(getSoi9Context());
    return;
  }
  redrawCtrl.redraw(state, {
    timeOfDay: snap.timeOfDay,
    tutorialTarget: getTutorialTargetKey(),
    seasonInfo: getSeasonInfo(state.week),
    force: forceWorld,
  });
}

const cloudSyncCtrl = createCloudAutoSyncController();
let cloudDormSeed = null; // the dorm the cloud copy belongs to; another dorm never replaces it silently

function armCloudForDorm() {
  cloudDormSeed = state?.seed ?? null;
  cloudSyncCtrl.arm();
}

function isCloudOfThisDorm() {
  return cloudSyncCtrl.isArmed() && cloudDormSeed !== null && cloudDormSeed === state?.seed;
}

/** True when the cloud holds an earlier point of this very dorm, so replacing it loses nothing. */
function isCloudBehindThisDorm(record) {
  try {
    if (!record?.save_code || isNewerVersion(record.app_version) || Number(record.save_week) > state.week) return false;
    const cloud = importSaveCode(record.save_code);
    return Boolean(cloud.ok) && cloud.state.seed === state.seed && cloud.state.week <= state.week;
  } catch {
    return false;
  }
}

const readSaveRaw = () => localStorage.getItem(SAVE_KEY);
const saveVault = createSaveVault();
const writeGuard = createWriteGuard(readSaveRaw);
let isSaveTakenOver = false;

/** Another tab saved this game later: writing now would erase that progress, so this tab opens the later save. */
function yieldToOtherTab() {
  if (isSaveTakenOver) return;
  isSaveTakenOver = true;
  timeCtrl.setSpeed(0);
  showToast('มีหน้าเกมอีกแท็บที่บันทึกล่าสุด กำลังเปิดเซฟล่าสุดให้');
  setTimeout(() => location.reload(), 1200);
}

function refreshKeptDorms() {
  return saveVault.list().then((all) => {
    let raw = null;
    try { raw = readSaveRaw(); } catch {}
    uiState.keptDorms = listRestorable(all, raw);
  });
}
const CLOSING_PLAIN_MAX = 58000; // the rest of the request needs a little room too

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
      const isCloudNewer = isNewerVersion(decision.cloudMeta.version);
      if (quiet && sameProgress && !isCloudNewer) {
        uiState.cloud.conflict = null;
        armCloudForDorm();
      } else if (quiet && isCloudBehindThisDorm(res.record)) {
        uiState.cloud.conflict = null;
        armCloudForDorm();
        cloudSyncCtrl.markDirty();
      } else {
        uiState.cloud.conflict = { ...decision, cloudRecord: res.record };
        cloudSyncCtrl.disarm();
        if (!quiet || isCloudNewer) {
          uiState.cloud.statusMsg = '';
          uiState.cloud.errorMsg = isCloudNewer ? getNewerSaveMsg(decision.cloudMeta.version) : '';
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

/** A closing page may only send about 60 KB. A big dorm is packed then; every other upload keeps the usual code. */
function getCloudPayload(isClosing) {
  if (!isClosing) return state;
  try {
    if (exportSaveCode(state).length < CLOSING_PLAIN_MAX) return state;
    const code = exportPackedSaveCode(state);
    if (!importSaveCode(code).ok) return state;
    const meta = buildSavePreviewMeta(state);
    return { save_code: code, app_version: meta.version, save_year: meta.year, save_week: meta.week, dorm_name: meta.dormName, cash: meta.cash };
  } catch {
    return state;
  }
}

async function triggerCloudUpload(reason = 'manual', { keepalive = false, silent = false } = {}) {
  refreshCloudRuntimeState();
  if (!uiState.cloud.configured || !uiState.cloud.session || !state) return false;
  if (isSaveTakenOver) return false;
  if (reason !== 'manual' && (uiState.cloud.conflict || !isCloudOfThisDorm())) return false;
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
    const res = await uploadCloudSave(getCloudPayload(keepalive), { keepalive });
    if (res.ok) {
      if (res.session) uiState.cloud.session = res.session;
      const syncedAt = res.record?.updated_at || new Date().toISOString();
      armCloudForDorm();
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
  if (isSaveTakenOver) return false;
  if (writeGuard.isForeign()) {
    yieldToOtherTab();
    return false;
  }
  let ok = false;
  try {
    ok = Boolean(saveLocal(st));
  } catch {
    ok = false;
  }
  if (ok) {
    writeGuard.note();
    saveVault.mirror(readSaveRaw);
    cloudSyncCtrl.markDirty();
  } else {
    saveVault.mirror(() => JSON.stringify(state)); // storage full: the vault still gets this dorm
    const now = Date.now();
    if (now - lastStorageWarnTs >= 30000) {
      lastStorageWarnTs = now;
      showToast(SAVE_STORAGE_WARNING_MSG);
    }
  }
  return ok;
}

function recheckCloudForDorm() {
  cloudSyncCtrl.disarm();
  cloudDormSeed = null;
  uiState.cloud.conflict = null;
  if (uiState.cloud.configured && uiState.cloud.session) {
    Promise.resolve(checkCloudConflictAfterAuth({ openModal: false, quiet: true })).catch(() => {});
  }
}

/** Opens another dorm instead of the current one. The current one is kept in the vault first. */
function replaceDorm(nextState, toastMsg) {
  saveVault.put(JSON.stringify(state));
  Object.assign(uiState, {
    modal: null,
    showTitle: false,
    hasSavedGame: true,
    tutorialStep: null,
    monthlyReport: null,
    lifeNotice: null,
    lifeQueue: [],
    activeBubble: null,
  });
  appEl.classList.remove('is-modal-open', 'is-title-open');
  actorMotion.reset();
  vehicleCtrl.reset();
  banterCtrl.clear();
  state = nextState;
  const savedOk = persistState(state);
  saveVault.flush();
  if (savedOk) showToast(toastMsg);
  fitCamera();
  renderAll(true);
  recheckCloudForDorm();
}

/** Leaves the page the game is embedded in, and takes the open dorm along. */
function openFullPage() {
  let code = '';
  try {
    if (describeSave(JSON.stringify(state))) code = exportPackedSaveCode(state);
  } catch {}
  const move = buildMoveUrl(location.href, code);
  let page = null;
  try { page = window.open(move.url, '_blank'); } catch {}
  if (!page) return showToast('เปิดหน้าใหม่ไม่ได้ ลองเปิดลิงก์เกมใน Safari โดยตรง');
  try { page.opener = null; } catch {}
  if (code && !move.hasDorm) showToast('หอนี้ใหญ่เกินกว่าจะย้ายไปเอง ใช้ปุ่มคัดลอกรหัสย้ายเซฟในหน้าตั้งค่า');
}

/** A dorm that came along from an embedded page. It never replaces a dorm that is already here. */
async function receiveMovedDorm() {
  const code = readMoveCode(location.hash);
  if (code === null) return null;
  try { history.replaceState(null, '', location.pathname + location.search); } catch {}
  const res = importSaveCode(code);
  if (!res.ok) return { error: res.error };
  const raw = serializeSaveJson(res.state);
  try {
    if (!describeSave(readSaveRaw())) {
      localStorage.setItem(SAVE_KEY, raw);
      return { opened: true };
    }
  } catch {}
  return await saveVault.put(raw) ? { kept: true } : { error: 'ย้ายหอมาไม่สำเร็จ หอเดิมยังอยู่ในหน้าก่อนหน้า' };
}

function handleSaveRiskAction(kind) {
  if (kind === 'framed') return openFullPage();
  refreshCloudRuntimeState();
  uiState.cloud.errorMsg = '';
  uiState.cloud.statusMsg = '';
  uiState.modal = { kind: 'cloudSave', returnTo: uiState.showTitle ? 'title' : null };
  renderAll();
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
  if (/soi9/i.test(act)) {
    handleSoi9Action(act, target);
    return;
  }
  if (/secret/i.test(act)) {
    handleSecretAction(act, target);
    return;
  }

  if (act === 'continueGame') {
    uiState.showTitle = false;
    uiState.modal = null;
    uiState.hasSavedGame = true;
    appEl.classList.remove('is-modal-open', 'is-title-open');
    renderAll();
    fitCamera(cameraMode);
    return;
  }
  if (act === 'startNewDormFromTitle') {
    uiState.modal = { kind: 'confirmNewGame', mode: 'firstStart', mutatorId: null, returnTo: 'title', dormName: getDormDisplayName(state) };
    renderAll();
    return;
  }
  if (act === 'confirmStartFirstDorm') {
    const confirmInp = document.getElementById('confirm-dorm-name-input');
    if (confirmInp && typeof confirmInp.value === 'string') {
      const nextName = sanitizeDormName(confirmInp.value);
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
    const chosenName = getDormDisplayName(state);
    // The save is wiped only after the player confirms on the next sheet
    uiState.modal = { kind: 'confirmNewGame', mode: 'reset', mutatorId: null, returnTo: 'title', dormName: chosenName };
    renderAll();
    return;
  }
  if (act === 'openCloudSaveFromTitle') {
    refreshCloudRuntimeState();
    uiState.cloud.errorMsg = '';
    uiState.cloud.statusMsg = '';
    uiState.modal = { kind: 'cloudSave', returnTo: 'title' };
    renderAll();
    return;
  }
  if (act === 'openKeptDorms') {
    const from = uiState.modal?.kind === 'settings' ? 'settings' : null;
    refreshKeptDorms().finally(() => {
      uiState.modal = { kind: 'keptDorms', returnTo: from };
      renderAll();
    });
    return;
  }
  if (act === 'restoreKeptDorm') {
    const rec = (uiState.keptDorms || []).find((r) => r.key === target.dataset.key);
    let next = null;
    try {
      const parsed = JSON.parse(rec.raw);
      if (isNewerVersion(parsed.savedVersion)) return showToast(getNewerSaveMsg(parsed.savedVersion));
      next = normalizeState(parsed);
    } catch {
      return showToast('เปิดหอนี้ไม่ได้ หอปัจจุบันยังอยู่ครบ');
    }
    replaceDorm(next, 'เปิดหอเดิมเรียบร้อย');
    return;
  }
  if (act === 'openFullPage') return openFullPage();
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
  if (act === 'toggleQuiet') {
    quietView.toggle(performance.now());
    if (quietView.getMode()) showToast('ซ่อนไอคอนแล้ว แตะรูปตาเพื่อเรียกคืน');
    return;
  }
  if (act === 'toggleAutoHide') {
    uiState.autoHideControls = !uiState.autoHideControls;
    quietView.setAutoHide(uiState.autoHideControls, performance.now());
    saveViewPrefs({ autoHide: uiState.autoHideControls });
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
    const prevChat = uiState.modal?.kind === 'chat' ? uiState.modal : null;
    uiState.modal = {
      kind: 'chat',
      tab: nextTab,
      pinnedOpen: prevChat ? prevChat.pinnedOpen : undefined,
      richMenuOpen: prevChat ? prevChat.richMenuOpen : false,
      selectedDmKey: prevChat && nextTab === 'dm' ? prevChat.selectedDmKey : undefined,
      selectedThreadId: prevChat && nextTab === prevChat.tab ? prevChat.selectedThreadId : undefined,
    };
    renderAll();
    return;
  }
  if (act === 'toggleChatPinned') {
    if (uiState.modal?.kind === 'chat') {
      const cur = uiState.modal.pinnedOpen !== undefined
        ? Boolean(uiState.modal.pinnedOpen)
        : Boolean(state.majorEvent?.pendingChoice);
      uiState.modal = { ...uiState.modal, pinnedOpen: !cur };
      renderAll();
    }
    return;
  }
  if (act === 'toggleChatRichMenu') {
    if (uiState.modal?.kind === 'chat') {
      uiState.modal = { ...uiState.modal, richMenuOpen: !uiState.modal.richMenuOpen, scrollToBottom: true };
      renderAll();
    }
    return;
  }
  if (act === 'selectDmThread') {
    if (uiState.modal?.kind === 'chat') {
      uiState.modal = {
        ...uiState.modal,
        tab: 'dm',
        selectedDmKey: target.dataset.dmKey || '',
        selectedThreadId: undefined,
      };
      renderAll();
    }
    return;
  }
  if (act === 'selectGroupThread') {
    if (uiState.modal?.kind === 'chat') {
      const tid = target.dataset.threadId || target.closest('[data-thread-id]')?.dataset.threadId || '';
      if (tid) {
        uiState.modal = { ...uiState.modal, selectedThreadId: tid };
        renderAll();
      }
    }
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
  if (act === 'toggleDormNameEditor') {
    if (uiState.modal?.kind === 'building') {
      uiState.modal = { ...uiState.modal, renameOpen: !uiState.modal.renameOpen };
      renderAll();
    }
    return;
  }
  if (act === 'saveCustomDormName') {
    const inp = document.getElementById('custom-dorm-name-input');
    const rawName = inp ? inp.value : '';
    const res = setCustomDormName(state, rawName);
    if (!res.ok) return showToast('ไม่สามารถบันทึกชื่อหอได้');
    if (uiState.modal?.kind === 'building') {
      uiState.modal = { ...uiState.modal, renameOpen: false };
    }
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
    if (uiState.modal?.kind === 'chat') uiState.modal = { ...uiState.modal, scrollToBottom: true };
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
    if (uiState.modal?.kind === 'chat') uiState.modal = { ...uiState.modal, scrollToBottom: true };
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
      returnToDorm();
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
      returnToDorm();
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
  if (act === 'selectBulkItemCard') {
    const nextItemId = target.dataset.itemId || '';
    if (!nextItemId || uiState.modal?.kind !== 'building' || uiState.modal?.tab !== 'bulk') return;
    uiState.modal = {
      ...uiState.modal,
      bulkItemId: nextItemId,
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
    uiState.modal = { kind: 'cloudSave', returnTo: uiState.modal?.kind === 'settings' ? 'settings' : (uiState.showTitle ? 'title' : 'settings') };
    renderAll();
    return;
  }
  if (act === 'toggleCloudPass') {
    const inpId = target.dataset.targetInput || 'cloud-password-input';
    const inp = document.getElementById(inpId);
    if (inp) {
      const reveal = inp.type === 'password';
      inp.type = reveal ? 'text' : 'password';
      target.setAttribute('aria-pressed', String(reveal));
      target.replaceChildren(createUiIcon(reveal ? 'eye_off' : 'eye', 18));
    }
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
    saveVault.put(JSON.stringify(state));
    const imported = importSaveCode(rec.save_code);
    if (!imported.ok) {
      uiState.cloud.errorMsg = imported.error;
      renderAll();
      return;
    }
    state = imported.state;
    persistState(state);
    armCloudForDorm();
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
    armCloudForDorm();
    triggerCloudUpload('manual', { keepalive: false, silent: false });
    return;
  }
  if (act === 'cloudSyncNow') {
    if (uiState.cloud.conflict && uiState.cloud.conflict.status === 'conflict') {
      uiState.modal = { kind: 'cloudSave' };
      renderAll();
      return;
    }
    if (!isCloudOfThisDorm()) {
      // A different or unchecked dorm: compare first, so one tap cannot replace a bigger dorm
      checkCloudConflictAfterAuth({ openModal: true, quiet: false });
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
  if (act === 'askDigBasement') {
    const zone = target.dataset.zone;
    if (Math.round(state.cash || 0) < getBasementDigInfo(state, Number(String(zone).slice(1))).cost) return showToast('เงินหอไม่พอขุดชั้นใต้ดิน');
    uiState.modal = { kind: 'building', tab: 'communal', zone, askDig: true };
    renderAll();
    return;
  }
  if (act === 'confirmDigBasement') {
    if (!uiState.modal?.askDig) return;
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
    if (res.ok) {
      if (uiState.modal?.kind === 'chat') uiState.modal = { ...uiState.modal, scrollToBottom: true };
      commit(res.state, `รับคำขอพิเศษแล้ว! ทำให้ทันภายใน ${res.remainWeeks || 4} สัปดาห์`);
    }
    return;
  }
  if (act === 'declineQuest') {
    const res = declineTenantQuest(state, target.dataset.chatId);
    if (res.ok) {
      if (uiState.modal?.kind === 'chat') uiState.modal = { ...uiState.modal, scrollToBottom: true };
      commit(res.state, 'ปฏิเสธคำขอพิเศษแล้ว');
    }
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
    const { roomId, furnId } = target.dataset;
    const furnSlot = getGameData().catalog.FURNITURE.find((f) => f.id === furnId)?.slot;
    const isReplaceConfirmed = uiState.modal?.kind === 'replaceFurnConfirm';
    if (!isReplaceConfirmed && furnSlot && state.rooms?.[roomId]?.furniture?.[furnSlot]) {
      uiState.modal = { kind: 'replaceFurnConfirm', roomId, furnId };
      renderAll();
      return;
    }
    const res = buyFurniture(state, roomId, furnId);
    if (!res.ok) return showToast('เงินหอไม่พอซื้อเฟอร์นิเจอร์');
    if (isReplaceConfirmed) uiState.modal = { kind: 'room', roomId, tab: 'furniture' };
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
    if (res.ok) commit(res.state, res.farewell ? `“${res.farewell}”` : 'ปฏิเสธใบสมัครแล้ว');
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
    const before = state;
    const res = resolveArcChoice(state, Number(target.dataset.idx), getSecretStageResult());
    if (res.ok) {
      // The verdict that follows a first choice already tells its result
      if (res.result && !res.state.pendingEvent?.step) uiState.modal = { kind: 'secretResult', before, ev: before.pendingEvent, result: res.result };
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
    replaceDorm(res.state, 'นำเข้าเซฟสำเร็จ!');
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
  if (act === 'saveEndingNewspaper') {
    try {
      const ending = state.endingReached || {};
      const stats = ending.stats || {};
      const endWeek = Math.max(1, Math.floor(ending.week || state.week || 240));
      const endYear = Math.max(1, Math.floor(stats.year || (Math.floor((endWeek - 1) / 4) + 1)));
      const isBad = ending.id === 'shutdown_bad';
      const W = 780;
      const H = 1040;
      const canvas = document.createElement('canvas');
      canvas.width = W;
      canvas.height = H;
      const ctx = canvas.getContext('2d');
      if (!ctx) return showToast('ไม่สามารถสร้างภาพบนเบราว์เซอร์นี้ได้');

      // Newsprint background + crisp ink frame (zero blur)
      ctx.fillStyle = '#F7F0E1';
      ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = '#1F2D3A';
      ctx.lineWidth = 8;
      ctx.strokeRect(24, 24, W - 48, H - 48);
      ctx.lineWidth = 2;
      ctx.strokeRect(36, 36, W - 72, H - 72);

      const fontSans = '"Kanit", "Sarabun", "Noto Sans Thai", "Segoe UI", sans-serif';
      const wrapLines = (text, maxW, maxLines = 4) => {
        const str = String(text || '').trim();
        if (!str) return [];
        const lines = [];
        let cur = '';
        for (const ch of str) {
          const test = cur + ch;
          if (ctx.measureText(test).width > maxW && cur) {
            lines.push(cur);
            cur = ch;
            if (lines.length >= maxLines) break;
          } else {
            cur = test;
          }
        }
        if (cur && lines.length < maxLines) lines.push(cur);
        return lines;
      };

      // Masthead
      ctx.fillStyle = '#5B5347';
      ctx.font = `700 20px ${fontSans}`;
      ctx.textAlign = 'center';
      ctx.fillText('หนังสือพิมพ์ประจำชุมชน · ฉบับประวัติศาสตร์', W / 2, 82);

      ctx.fillStyle = '#14233C';
      ctx.font = `900 54px ${fontSans}`;
      ctx.fillText('เดลินิวส์ซอย 9', W / 2, 146);

      // Meta rule bar
      ctx.fillStyle = '#1F2D3A';
      ctx.fillRect(54, 166, W - 108, 4);
      ctx.fillRect(54, 212, W - 108, 2);
      ctx.font = `700 22px ${fontSans}`;
      ctx.fillStyle = '#22303D';
      ctx.textAlign = 'left';
      ctx.fillText(`ฉบับที่ ${endWeek}`, 62, 198);
      ctx.textAlign = 'center';
      ctx.fillText(getDormDisplayName(state), W / 2, 198);
      ctx.textAlign = 'right';
      ctx.fillText(`ครบ ${endYear} ปี`, W - 62, 198);

      // Badge ribbon + ending name
      const badgeTxt = ending.badge || 'ฉบับพิเศษ';
      ctx.font = `800 22px ${fontSans}`;
      const bw = Math.min(260, ctx.measureText(badgeTxt).width + 36);
      ctx.fillStyle = isBad ? '#D95C66' : '#E5A93B';
      ctx.fillRect(54, 236, bw, 42);
      ctx.strokeStyle = '#1F2D3A';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(54, 236, bw, 42);
      ctx.fillStyle = isBad ? '#FFFDF7' : '#14233C';
      ctx.textAlign = 'center';
      ctx.fillText(badgeTxt, 54 + bw / 2, 265);

      ctx.fillStyle = '#2A727E';
      ctx.font = `800 26px ${fontSans}`;
      ctx.textAlign = 'left';
      ctx.fillText(ending.title || 'หอในฝันแห่งซอย 9', 54 + bw + 18, 266);

      // Headline
      ctx.fillStyle = '#14233C';
      ctx.font = `900 38px ${fontSans}`;
      const headLines = wrapLines(ending.headline || ending.title || '', W - 116, 3);
      let y = 330;
      for (const ln of headLines) {
        ctx.fillText(ln, 58, y);
        y += 48;
      }

      // Editorial summary box
      ctx.fillStyle = '#EFE7D4';
      ctx.fillRect(54, y + 6, W - 108, 170);
      ctx.strokeStyle = '#C9BFA9';
      ctx.lineWidth = 2;
      ctx.strokeRect(54, y + 6, W - 108, 170);
      ctx.fillStyle = '#22303D';
      ctx.font = `600 24px ${fontSans}`;
      const sumLines = wrapLines(ending.summary || '', W - 150, 4);
      let sy = y + 48;
      for (const ln of sumLines) {
        ctx.fillText(ln, 76, sy);
        sy += 36;
      }

      // 2x2 Stats Grid
      const gridTop = y + 206;
      const statCards = [
        { label: 'เงินหอสะสม', val: `${Math.round(stats.cash ?? state.cash ?? 0).toLocaleString()} บ.` },
        { label: 'เรตติ้งแผนที่', val: `${Number(stats.mapRating ?? state.mapRating ?? 4.2).toFixed(2)} / 5.00` },
        { label: 'สมุดตำนานซอย 9', val: `${stats.collectionUnlocked ?? 0}/${stats.collectionTotal ?? 54} (${stats.collectionPct ?? 0}%)` },
        { label: 'ตระกูล / รุ่นสูงสุด', val: `${stats.familyTrees ?? 0} ตระกูล · รุ่นที่ ${stats.maxGen ?? 1}` },
      ];
      const cellW = (W - 124) / 2;
      const cellH = 104;
      statCards.forEach((sc, idx) => {
        const col = idx % 2;
        const row = Math.floor(idx / 2);
        const cx = 54 + col * (cellW + 16);
        const cy = gridTop + row * (cellH + 16);
        ctx.fillStyle = '#FFFDF7';
        ctx.fillRect(cx, cy, cellW, cellH);
        ctx.strokeStyle = '#1F2D3A';
        ctx.lineWidth = 2.5;
        ctx.strokeRect(cx, cy, cellW, cellH);
        ctx.fillStyle = '#5E6B78';
        ctx.font = `700 20px ${fontSans}`;
        ctx.textAlign = 'left';
        ctx.fillText(sc.label, cx + 18, cy + 38);
        ctx.fillStyle = '#14233C';
        ctx.font = `900 28px ${fontSans}`;
        ctx.fillText(sc.val, cx + 18, cy + 80);
      });

      // Footer colophon
      ctx.fillStyle = '#5E6B78';
      ctx.font = `700 20px ${fontSans}`;
      ctx.textAlign = 'center';
      ctx.fillText(`หอนี้มีเรื่อง: Full House (v${GAME_VERSION}) · ซอย 9`, W / 2, H - 56);

      canvas.toBlob(async (blob) => {
        if (!blob) return showToast('ไม่สามารถบันทึกภาพได้ในขณะนี้');
        const fname = `nosy-landlord-newspaper-y${endYear}.png`;
        try {
          if (typeof File === 'function' && navigator.canShare) {
            const file = new File([blob], fname, { type: 'image/png' });
            if (navigator.canShare({ files: [file] })) {
              await navigator.share({ files: [file], title: 'หนังสือพิมพ์ซอย 9 ฉบับพิเศษ' });
              showToast('เปิดหน้าต่างแชร์ภาพหน้าหนึ่งเรียบร้อย!');
              return;
            }
          }
        } catch {}
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = fname;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 4000);
        showToast('บันทึกภาพหน้าหนึ่งหนังสือพิมพ์เรียบร้อย!');
      }, 'image/png');
    } catch {
      showToast('ไม่สามารถสร้างภาพหน้าหนึ่งได้ในขณะนี้');
    }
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
    uiState.modal = back && back !== 'title' ? { kind: back } : null;
    renderAll();
    return;
  }
  if (act === 'confirmExecuteNewGame') {
    const fromTitle = uiState.modal?.returnTo === 'title';
    const mode = uiState.modal?.mode || 'reset';
    const mutId = uiState.modal?.mutatorId || null;
    const confirmInp = document.getElementById('confirm-dorm-name-input');
    const chosenName = confirmInp ? sanitizeDormName(confirmInp.value) : getDormDisplayName(state);
    // The old dorm stays in the vault; the cloud copy stays too until the player picks one
    try { saveVault.put(readSaveRaw() || JSON.stringify(state)); } catch {}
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
      uiState.hasSavedGame = true;
      persistState(state);
      actorMotion.reset();
      vehicleCtrl.reset();
      banterCtrl.clear();
      if (fromTitle) appEl.classList.remove('is-title-open');
      fitCamera(fromTitle ? 'play' : undefined);
      renderAll(true);
      showToast(`เริ่มหอ "${state.customDormName}" ใหม่เรียบร้อย`);
    }
    recheckCloudForDorm();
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

// Hide the controls to look at the dorm: the eye button, or by itself after a while (setting)
const quietBtnEl = document.getElementById('quiet-btn');
function paintQuietView(mode) {
  appEl.classList.toggle('is-quiet', Boolean(mode));
  appEl.classList.toggle('is-quiet-idle', mode === 'idle');
  quietBtnEl.setAttribute('aria-pressed', mode ? 'true' : 'false');
  quietBtnEl.setAttribute('aria-label', mode ? 'แสดงไอคอน' : 'ซ่อนไอคอน');
  quietBtnEl.replaceChildren(createUiIcon(mode ? 'eye_off' : 'eye', 22));
}
const quietView = createQuietView({ autoHide: initialViewPrefs.autoHide, onChange: paintQuietView });
paintQuietView('');
function tickQuietView(nowTs) {
  quietView.tick(nowTs, {
    blocked: Boolean(uiState.showTitle || uiState.tutorialStep || soi9View.isOpen()),
    urgent: state.pendingEvent ? 'event' : (state.endingReached ? 'ending' : ((state.cash || 0) < 0 ? 'debt' : '')),
    busy: Boolean(sheetEl.open || document.hidden),
  });
}
let isWakeTouch = false;
window.addEventListener('pointerdown', (e) => {
  const woke = quietView.touch(performance.now());
  if (e.isPrimary || woke) isWakeTouch = woke;
}, true);
for (const type of ['pointermove', 'wheel', 'keydown']) {
  window.addEventListener(type, () => {
    if (type === 'keydown') isWakeTouch = false;
    quietView.touch(performance.now());
  }, { capture: true, passive: true });
}
window.addEventListener('click', (e) => {
  if (!isWakeTouch) return;
  // The first tap only brings the controls back: it must not press what is under the finger
  isWakeTouch = false;
  e.preventDefault();
  e.stopPropagation();
}, true);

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
    cameraDirty = true;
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
    cameraDirty = true;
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

const CLOUD_RECHECK_MS = 5 * 60000;
let hiddenSinceTs = 0;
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
    hiddenSinceTs = Date.now();
    saveVault.flush();
    try {
      Promise.resolve(triggerCloudUpload('hide', { keepalive: true, silent: true })).catch(() => {});
    } catch {}
  } else {
    audioBgm.setHidden(false);
    if (state && writeGuard.isForeign()) {
      yieldToOtherTab();
    } else if (state && hiddenSinceTs && Date.now() - hiddenSinceTs > CLOUD_RECHECK_MS && !uiState.cloud.busy && !uiState.cloud.conflict) {
      recheckCloudForDorm(); // another device may have played on meanwhile
    }
    try {
      Promise.resolve(checkRemoteVersionThrottled(false)).catch(() => {});
    } catch {}
  }
});
window.addEventListener('pagehide', () => {
  resetStagePointers();
  audioBgm.setHidden(true);
  audioSfx.suspend();
  saveVault.flush();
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
const frameLimiter = createFrameLimiter();
/** Where an animated node lives never changes, so it is looked up once per node. */
const animHomes = new WeakMap();
const frozenHomes = { stage: false, soi9: false };
function getAnimHome(node) {
  let home = animHomes.get(node);
  if (!home) {
    const view = node.closest?.('#stage, #soi9-view');
    if (!view) return null;
    home = { view: view.id === 'stage' ? 'stage' : 'soi9', actor: node.closest('.paper-actor') };
    animHomes.set(node, home);
  }
  return home;
}
const animPacer = createAnimPacer({
  list: () => document.getAnimations?.(),
  onStep() {
    frozenHomes.stage = stageEl.classList.contains('is-paused') || appEl.classList.contains('is-soi9');
    frozenHomes.soi9 = Boolean(document.getElementById('soi9-view')?.classList.contains('is-paused'));
  },
  isFrozen(node) {
    const home = node ? getAnimHome(node) : null;
    // People outside the screen (or behind a curtain) are hidden: nobody sees them breathe
    return Boolean(home && (frozenHomes[home.view] || home.actor?.style.display === 'none'));
  },
});
let lastAnimSyncTs = 0;
let lastAnimSyncKey = '';
function loop(ts) {
  const nowTs = Number.isFinite(ts) ? ts : performance.now();
  if (!frameLimiter.ready(nowTs)) {
    requestAnimationFrame(loop);
    return;
  }
  const rawDt = Number.isFinite(lastTs) ? (nowTs - lastTs) : 16;
  lastTs = nowTs;
  const safeDt = Math.max(0, Math.min(rawDt, 250));

  try {
    if (state) {
      if (cameraDirty) applyCamera();
      if (isDraggingStage) {
        // Dedicate 100% of frame budget to smooth panning while finger is dragging
        if (performance.now() - lastStagePointerTs < STALE_DRAG_MS) return;
        // Pointerup never arrived (in-app browsers, system gestures): release so time cannot freeze
        resetStagePointers();
      }
      tickQuietView(performance.now());
      animPacer.step(safeDt);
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
    const isSoi9Open = soi9View.isOpen();
    if (snap.timeOfDay !== lastLoopTod) {
      lastLoopTod = snap.timeOfDay;
      syncAudioContext();
      if (isSoi9Open) soi9View.update(getSoi9Context());
      else redrawCtrl.redraw(state, {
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
    const motionSnap = {
      running: running && uiState.sceneAnimEnabled !== false,
      speed: snap.speed,
      timeOfDay: snap.timeOfDay,
    };
    if (isSoi9Open) {
      soi9View.step(safeDt, motionSnap.running);
    } else {
    actorMotion.step(safeDt, state, motionSnap);
    vehicleCtrl.step(safeDt, state, motionSnap);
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
          renderBubbles();
        }
      } else if (!uiState.tutorialStep && Object.keys(state.households).length > 0) {
        if (uiState.nextBubbleCooldownMs === null) {
          uiState.nextBubbleCooldownMs = 10000 + visRng.int(0, 5000);
        } else if (uiState.nextBubbleCooldownMs <= 0) {
          const bub = pickRandomBubble(state, visRng);
          if (bub) {
            uiState.activeBubble = { ...bub, remainingMs: BUBBLE_TTL_MS };
            renderBubbles();
          }
          uiState.nextBubbleCooldownMs = 14000 + visRng.int(0, 6000);
        } else {
          uiState.nextBubbleCooldownMs -= safeDt;
        }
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
      if (outEntries.length > 0 && !soi9View.isOpen()) {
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
/** Before the save is read: keep the old spare copies, and put the vault copy back if the save is gone or fell behind. */
async function bringBackLostSave() {
  try {
    let kept = await saveVault.list();
    for (const key of [SAVE_BAK_KEY, SAVE_NEWER_KEY]) {
      const spare = localStorage.getItem(key);
      const seed = spare ? String((JSON.parse(spare)?.seed ?? 0) >>> 0) : '';
      if (spare && !kept.some((r) => r.seed === seed) && await saveVault.put(spare, 1)) kept = await saveVault.list();
    }
    const raw = readSaveRaw();
    const copy = pickBootCopy(raw || localStorage.getItem(SAVE_BAK_KEY), kept);
    if (!copy) return false;
    localStorage.setItem(SAVE_KEY, copy.raw);
    if (raw) localStorage.setItem(SAVE_BAK_KEY, raw);
    return true;
  } catch {
    return false; // storage blocked or full: the normal load goes on
  }
}

async function boot() {
  const loaded = await loadDataInBrowser('./');
  initGameData(loaded);

  // Informational only: never pauses time (players read the paused clock as a frozen game)
  const risk = { isIos: detectIosBrowser(), isFramed: isCrossOriginIframe(), onAction: handleSaveRiskAction };
  const notice = initNotices(noticeBarEl, risk);
  detectSafariPrivate().then((isPrivate) => {
    if (isPrivate) initNotices(noticeBarEl, { ...risk, isPrivate });
  });
  uiState.pwa.inAppBrowser = notice.inApp || null;
  uiState.pwa.isStandalone = detectStandaloneMode();
  uiState.pwa.inIframe = isEmbeddedIframe();
  registerPwaServiceWorker();

  const hasBootCopy = await bringBackLostSave();
  const moved = await receiveMovedDorm();
  const loadRes = loadLocalWithRecovery();
  if (loadRes.state) {
    state = loadRes.state;
    uiState.hasSavedGame = true;
    writeGuard.note();
    saveVault.mirror(readSaveRaw);
    if (loadRes.restoredFromBackup || hasBootCopy) {
      showToast(SAVE_BACKUP_RESTORED_MSG);
    }
    if (loadRes.newerVersion) showToast(`เซฟนี้มาจากเกมรุ่นใหม่กว่า (v${loadRes.newerVersion}) เก็บสำเนาไว้ให้แล้ว กดรีโหลดอัปเดตก่อนเล่นต่อ`);
  } else {
    state = createInitialState(Date.now());
    persistState(state);
    uiState.hasSavedGame = false;
  }

  if (moved) {
    showToast(moved.error || (moved.opened ? 'ย้ายหอมาแล้ว ครั้งหน้าเปิดเกมจากหน้านี้ได้เลย' : 'หอที่ย้ายมาอยู่ในหน้า "หอที่เก็บไว้"'));
  }
  refreshKeptDorms().then(() => {
    if (moved?.kept) uiState.modal = { kind: 'keptDorms', returnTo: null };
    if (uiState.showTitle && uiState.keptDorms.length > 0) renderAll();
  }).catch(() => {});
  try {
    // Ask the phone not to clear the dorm when space runs low (Firefox would show a question, so it is skipped)
    if (!/Firefox/i.test(navigator.userAgent)) navigator.storage?.persist?.().catch(() => {});
  } catch {}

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
  if (shouldNotifyVersionChange(GAME_VERSION, remoteVer) || loadRes.newerVersion) {
    showUpdateBar(updateBarEl, loadRes.newerVersion || remoteVer, { onReload: () => location.reload() });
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
  if (ev.key === 'Escape' && soi9View.isOpen()) {
    ev.preventDefault();
    handleSoi9Action(soi9View.isInShop() ? 'soi9Street' : 'closeSoi9', document.body);
    return;
  }
  if (ev.key === 'Enter' && ev.target?.classList?.contains('soi9-hit')) {
    ev.preventDefault();
    handleAction(ev.target);
    return;
  }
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
