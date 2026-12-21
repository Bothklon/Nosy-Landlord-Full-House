/**
 * Main Entry Point — Nosy Landlord: Full House v0.1
 * Connects Engine, TimeController, Save, Redraw, Uniform-Scale Pan/Zoom, Tutorial, and UI.
 */

import { loadDataInBrowser } from './data-store.js';
import {
  GAME_VERSION,
  initGameData,
  createInitialState,
  buildFloor,
  buildStairs,
  buildF1Amenity,
  buildRoom,
  upgradeRoom,
  buyFurniture,
  inspectRoom,
  decideShadyResident,
  acceptApplicant,
  rejectApplicant,
  refreshApplicants,
  evictHousehold,
  pickRandomBubble,
  resolveBubble,
  resolveArcChoice,
  resolvePoliceRaid,
  resolvePageExpose,
  tickWeek,
} from './engine.js';
import { createTimeController } from './time.js';
import { createVisualRng } from './rng.js';
import {
  TUTORIAL_KEY,
  saveLocal,
  loadLocal,
  clearLocal,
  exportSaveCode,
  importSaveCode,
  loadMeta,
  saveMeta,
} from './save.js';
import { getWorldBounds, getOutputAnchor } from './art.js';
import { createRedrawController } from './redraw.js';
import { initNotices } from './notices.js';
import {
  renderHud,
  updateTimeBarOnly,
  renderDock,
  renderStageBubbles,
  spawnFloatBadge,
  renderTutorialCard,
  renderSheet,
} from './ui.js';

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
const noticeBarEl = document.getElementById('notice-bar');
const appEl = document.getElementById('app');

let state = null;
const timeCtrl = createTimeController({ speed: 1 });
const redrawCtrl = createRedrawController(worldEl);
const visRng = createVisualRng(Date.now());

const uiState = {
  modal: null,
  monthlyReport: null,
  lifeNotice: null,
  lifeQueue: [],
  payWallet: 'clean',
  tutorialStep: null,
  activeBubble: null,
  nextBubbleCooldownMs: null,
  inAppWarning: false,
};

// Uniform Scale Camera on <g id="world">
const cam = { x: 0, y: 0, k: 1, minK: 0.55, maxK: 1.8 };
let activePointers = new Map();
let lastPinchDist = 0;

function applyCamera() {
  worldEl.setAttribute('transform', `translate(${cam.x.toFixed(1)} ${cam.y.toFixed(1)}) scale(${cam.k.toFixed(3)})`);
}

function fitCamera() {
  if (!state) return;
  const rect = stageEl.getBoundingClientRect();
  const bounds = getWorldBounds(state);
  if (rect.width <= 0 || rect.height <= 0) return;
  const kx = (rect.width - 12) / bounds.width;
  const ky = (rect.height - 12) / bounds.height;
  cam.k = Math.max(cam.minK, Math.min(1.15, Math.min(kx, ky)));
  cam.x = (rect.width - bounds.width * cam.k) / 2;
  cam.y = Math.max(8, rect.height - bounds.height * cam.k - 8);
  applyCamera();
}

function showToast(text) {
  toastEl.textContent = String(text || '');
  toastEl.classList.add('show');
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => toastEl.classList.remove('show'), 2200);
}

// Keep toast above modal ::backdrop using MutationObserver
const dialogObserver = new MutationObserver(() => {
  if (sheetEl.open) {
    if (toastEl.parentElement !== sheetEl) sheetEl.appendChild(toastEl);
  } else if (toastEl.parentElement !== appEl) {
    appEl.appendChild(toastEl);
  }
});
dialogObserver.observe(sheetEl, { attributes: true, attributeFilter: ['open'] });

function getTutorialTargetKey() {
  if (!uiState.tutorialStep) return null;
  if (uiState.tutorialStep === 'build_stairs') return 'stairs_2';
  if (uiState.tutorialStep === 'build_room') return 'slot_2_0';
  if (uiState.tutorialStep === 'build_f1') return 'f1_0';
  return null;
}

function syncPauseFlags() {
  timeCtrl.setPauseFlag('modalOpen', Boolean(uiState.modal || uiState.lifeNotice));
  timeCtrl.setPauseFlag('eventPending', Boolean(state?.pendingEvent));
  timeCtrl.setPauseFlag('monthlyReportOpen', Boolean(uiState.monthlyReport));
  timeCtrl.setPauseFlag('tutorialOpen', Boolean(uiState.tutorialStep && uiState.tutorialStep !== 'start_time'));
  timeCtrl.setPauseFlag('hidden', document.hidden);
  timeCtrl.setPauseFlag('inAppWarning', Boolean(uiState.inAppWarning));
}

function renderAll(forceWorld = false) {
  if (!state) return;
  syncPauseFlags();
  const snap = timeCtrl.getSnapshot();
  stageEl.dataset.tod = snap.timeOfDay;
  renderHud(hudEl, state, snap, uiState);
  renderDock(dockEl, state, snap, uiState);
  renderStageBubbles(bubblesEl, uiState.activeBubble);
  renderTutorialCard(tutorialCardEl, uiState);
  renderSheet(sheetEl, state, uiState);
  redrawCtrl.redraw(state, { timeOfDay: snap.timeOfDay, tutorialTarget: getTutorialTargetKey(), force: forceWorld });
}

function commit(nextState, toastMsg = null) {
  state = nextState;
  saveLocal(state);
  if (toastMsg) showToast(toastMsg);
  renderAll();
}

function advanceTutorialIf(stepId, nextStepId) {
  if (uiState.tutorialStep === stepId) {
    uiState.tutorialStep = nextStepId;
    if (!nextStepId) {
      try { localStorage.setItem(TUTORIAL_KEY, '1'); } catch {}
    }
  }
}

function handleAction(target) {
  const act = target.dataset.act;
  if (!act || !state) return;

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
    cam.k = Math.min(cam.maxK, cam.k * 1.16);
    applyCamera();
    return;
  }
  if (act === 'zoomOut') {
    cam.k = Math.max(cam.minK, cam.k / 1.16);
    applyCamera();
    return;
  }
  if (act === 'zoomReset') {
    fitCamera();
    return;
  }
  if (act === 'setWallet') {
    uiState.payWallet = target.dataset.wallet === 'dirty' ? 'dirty' : 'clean';
    renderAll();
    return;
  }
  if (act === 'cycleSpeed') {
    const cur = timeCtrl.getSnapshot().speed;
    const order = [1, 2, 4, 8, 0];
    const nextSpd = order[(order.indexOf(cur) + 1) % order.length];
    timeCtrl.setSpeed(nextSpd);
    if (uiState.tutorialStep === 'start_time' && nextSpd > 0) {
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
    uiState.modal = { kind: 'room', roomId: target.dataset.roomId };
    renderAll();
    return;
  }
  if (act === 'openBuilding') {
    uiState.modal = { kind: 'building' };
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
    uiState.modal = { kind: 'settings' };
    renderAll();
    return;
  }
  if (act === 'openDonate') {
    uiState.modal = { kind: 'donate' };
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

  // Gameplay actions
  if (act === 'confirmBuildStairs') {
    const res = buildStairs(state, Number(target.dataset.floor), uiState.payWallet);
    if (!res.ok) return showToast('เงินในกระเป๋าที่เลือกไม่พอสร้างบันได');
    uiState.modal = null;
    advanceTutorialIf('build_stairs', 'build_room');
    commit(res.state, 'สร้างบันไดเรียบร้อย');
    return;
  }
  if (act === 'confirmBuildRoom') {
    const res = buildRoom(state, Number(target.dataset.floor), Number(target.dataset.slot), Number(target.dataset.level), uiState.payWallet);
    if (!res.ok) return showToast('สร้างห้องไม่ได้ (เช็กพื้นที่หรือเงินในกระเป๋า)');
    uiState.modal = null;
    advanceTutorialIf('build_room', 'accept_tenant');
    commit(res.state, 'สร้างห้องพักเรียบร้อย มีใบสมัครเข้ามาแล้ว!');
    return;
  }
  if (act === 'confirmBuildF1') {
    const res = buildF1Amenity(state, Number(target.dataset.slot), target.dataset.amenity, uiState.payWallet);
    if (!res.ok) return showToast('เงินไม่พอติดตั้งสิ่งอำนวยความสะดวก');
    uiState.modal = null;
    advanceTutorialIf('build_f1', null);
    commit(res.state, 'ติดตั้งโซนส่วนกลางชั้น 1 เรียบร้อย');
    return;
  }
  if (act === 'confirmBuildFloor') {
    const res = buildFloor(state, uiState.payWallet);
    if (!res.ok) return showToast('เงินไม่พอต่อเติมชั้นใหม่');
    uiState.modal = null;
    commit(res.state, `ต่อเติมชั้น ${res.floor} สำเร็จ!`);
    fitCamera();
    return;
  }
  if (act === 'confirmUpgradeRoom') {
    const res = upgradeRoom(state, target.dataset.roomId, uiState.payWallet);
    if (!res.ok) return showToast('ขยายห้องไม่ได้ (ช่องข้าง ๆ ไม่ว่างหรือเงินไม่พอ)');
    commit(res.state, 'ขยายห้องเรียบร้อย!');
    return;
  }
  if (act === 'confirmBuyFurn') {
    const res = buyFurniture(state, target.dataset.roomId, target.dataset.furnId, uiState.payWallet);
    if (!res.ok) return showToast('เงินในกระเป๋าที่เลือกไม่พอ');
    commit(res.state, res.revealedCount > 0 ? 'ติดกล้องแล้ว จับโป๊ะสายเทาในห้องได้ทันที!' : 'ติดตั้งเฟอร์นิเจอร์แล้ว');
    return;
  }
  if (act === 'inspectRoom') {
    const res = inspectRoom(state, target.dataset.roomId);
    if (!res.ok) return showToast('สัปดาห์นี้เคาะตรวจห้องนี้ไปแล้ว');
    commit(res.state, res.found ? 'จับโป๊ะได้แล้ว! เลือกจัดการในหน้าห้องได้เลย' : 'เคาะตรวจแล้ว ยังไม่พบหลักฐานผิดปกติ');
    return;
  }
  if (act === 'decideShady') {
    const res = decideShadyResident(state, target.dataset.roomId, target.dataset.shadyAct);
    if (!res.ok) return showToast('ยังไม่ได้จับโป๊ะสายเทาในห้องนี้');
    if (target.dataset.shadyAct !== 'extort') uiState.modal = null;
    commit(res.state, 'ดำเนินการกับผู้เช่าสายเทาเรียบร้อย');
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
    const res = resolveBubble(state, state.pendingEvent.id, Number(target.dataset.idx));
    if (res.ok) commit(res.state, 'จัดการเรื่องหน้าห้องเรียบร้อย');
    return;
  }
  if (act === 'pickArcChoice' && state.pendingEvent?.type === 'arc') {
    const res = resolveArcChoice(state, Number(target.dataset.idx));
    if (res.ok) commit(res.state);
    return;
  }
  if (act === 'pickRaidChoice' && state.pendingEvent?.type === 'police_raid') {
    const res = resolvePoliceRaid(state, Number(target.dataset.idx));
    if (res.ok) commit(res.state, 'เคลียร์เหตุสายตรวจบุกแล้ว');
    return;
  }
  if (act === 'pickExposeChoice' && state.pendingEvent?.type === 'page_expose') {
    const res = resolvePageExpose(state, Number(target.dataset.idx));
    if (res.ok) commit(res.state, 'รับมือดราม่าเพจแฉแล้ว');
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
  if (act === 'resetGame') {
    clearLocal();
    uiState.modal = null;
    uiState.monthlyReport = null;
    uiState.activeBubble = null;
    uiState.tutorialStep = 'build_stairs';
    state = createInitialState(Date.now());
    saveLocal(state);
    fitCamera();
    renderAll(true);
    showToast('เริ่มเกมใหม่เรียบร้อย');
  }
}

// Delegated click handler
document.addEventListener('click', (e) => {
  const target = e.target.closest('[data-act]');
  if (!target) return;
  handleAction(target);
});

// Pan & Pinch-Zoom (Uniform Scale) on #stage
stageEl.addEventListener('pointerdown', (e) => {
  if (e.target.closest('#zoom') || e.target.closest('.room-bubble-btn')) return;
  activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  timeCtrl.setPauseFlag('pointerHeld', true);
  stageEl.classList.add('moving');
});

stageEl.addEventListener('pointermove', (e) => {
  if (!activePointers.has(e.pointerId)) return;
  const prev = activePointers.get(e.pointerId);
  const dx = e.clientX - prev.x;
  const dy = e.clientY - prev.y;
  activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

  if (activePointers.size === 1) {
    cam.x += dx;
    cam.y += dy;
    applyCamera();
  } else if (activePointers.size === 2) {
    const pts = Array.from(activePointers.values());
    const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
    if (lastPinchDist > 0) {
      const factor = dist / lastPinchDist;
      cam.k = Math.max(cam.minK, Math.min(cam.maxK, cam.k * factor));
      applyCamera();
    }
    lastPinchDist = dist;
  }
});

function endPointer(e) {
  activePointers.delete(e.pointerId);
  if (activePointers.size < 2) lastPinchDist = 0;
  if (activePointers.size === 0) {
    timeCtrl.setPauseFlag('pointerHeld', false);
    stageEl.classList.remove('moving');
  }
}
stageEl.addEventListener('pointerup', endPointer);
stageEl.addEventListener('pointercancel', endPointer);

document.addEventListener('visibilitychange', () => syncPauseFlags());
new ResizeObserver(() => fitCamera()).observe(stageEl);

// Main rAF loop
const BUBBLE_TTL_MS = 8000;
let lastTs = performance.now();
function loop(ts) {
  const dt = ts - lastTs;
  lastTs = ts;
  const safeDt = Math.max(0, Math.min(dt, 250));

  if (state) {
    syncPauseFlags();
    const ticks = timeCtrl.advance(dt);
    const snap = timeCtrl.getSnapshot();
    updateTimeBarOnly(snap);
    stageEl.dataset.tod = snap.timeOfDay;
    redrawCtrl.redraw(state, { timeOfDay: snap.timeOfDay, tutorialTarget: getTutorialTargetKey() });

    // Bubble TTL (8000ms) & spawn cooldown decrement ONLY while timeCtrl.isRunning() === true
    if (timeCtrl.isRunning()) {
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
      const res = tickWeek(state);
      state = res.state;
      saveLocal(state);
      if (Array.isArray(res.report.lifeNotices) && res.report.lifeNotices.length > 0) {
        uiState.lifeQueue.push(...res.report.lifeNotices);
        if (!uiState.lifeNotice) uiState.lifeNotice = uiState.lifeQueue.shift();
      }
      if (res.report.monthlyReport) {
        uiState.monthlyReport = res.report.monthlyReport;
      }
      const outEntries = Object.entries(res.report.roomOutputs || {});
      if (outEntries.length > 0) {
        const stageRect = stageEl.getBoundingClientRect();
        outEntries.forEach(([key, out], idx) => {
          const anchor = getOutputAnchor(state, key);
          let sx = null;
          let sy = null;
          if (anchor && stageRect.width > 0 && stageRect.height > 0) {
            sx = Math.max(42, Math.min(stageRect.width - 42, cam.x + anchor.x * cam.k));
            sy = Math.max(24, Math.min(stageRect.height - 28, cam.y + anchor.y * cam.k));
          }
          spawnFloatBadge(floatsEl, out.label, out.kind, {
            x: sx,
            y: sy,
            delayMs: idx * 140,
          });
        });
      }
      renderAll();
    }
  }
  requestAnimationFrame(loop);
}

// Boot
async function boot() {
  const loaded = await loadDataInBrowser('./');
  initGameData(loaded);

  const notice = initNotices(noticeBarEl, () => {
    uiState.inAppWarning = false;
    syncPauseFlags();
  });
  uiState.inAppWarning = Boolean(notice.inApp);

  const saved = loadLocal();
  if (saved) {
    state = saved;
  } else {
    state = createInitialState(Date.now());
    saveLocal(state);
  }

  let seenTutorial = false;
  try { seenTutorial = localStorage.getItem(TUTORIAL_KEY) === '1'; } catch {}
  if (!seenTutorial && Object.keys(state.rooms).length === 0) {
    uiState.tutorialStep = 'build_stairs';
  }

  const meta = loadMeta();
  if (meta.lastSeenVersion && meta.lastSeenVersion !== GAME_VERSION) {
    uiState.modal = { kind: 'whatsNew' };
  }
  meta.lastSeenVersion = GAME_VERSION;
  saveMeta(meta);

  renderAll(true);
  fitCamera();
  requestAnimationFrame(loop);
}

boot().catch((err) => {
  showToast(`โหลดข้อมูลเกมไม่สำเร็จ: ${err.message}`);
});
