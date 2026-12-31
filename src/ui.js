/**
 * UI View Layer v0.2.2 (XSS-safe: textContent only for all dynamic strings)
 * Handles HUD (Single Wallet + Chat), Dock, Bottom Sheet <dialog>, Interview, Dorm Rules,
 * Monthly Account, Upgraded Alumni, 6-Step Spotlight Tutorial, and Donate Lazy-Load.
 */

import {
  GAME_VERSION,
  FURN_SLOTS,
  BIG_EVENTS,
  WEEKS_PER_YEAR,
  ENDING_TARGET_YEAR,
  ENDING_TARGET_WEEK,
  getGameData,
  getBuildingWidth,
  getFloorUnlockCost,
  getSideExpandCost,
  canExpandBuildingWidth,
  getStairCost,
  getRoomRent,
  formatRoomNumber,
  compareRoomsByFloorSlot,
  hasActiveSecretTrait,
  getRoomDemolishRefund,
  canDemolishRoom,
  getUpgradeRoomPlan,
  getChatActionProfile,
  getChatActionSpecs,
  getChoiceAvailability,
  computeMonthlyPreview,
  getSecretTraitMeta,
  hasBindingEvidence,
  evaluateBuildingChemistry,
  evaluateMoveRequest,
  getMilestonesStatus,
  getGuestCollection,
  getGuestById,
  getSeasonInfo,
  getMarketTrendInfo,
  getF1AmenityTier,
  computeDormIdentity,
  buildFamilyTrees,
  getUnlockStatus,
  getCommunalCatalog,
  getCommunalZoneSummary,
  getBasementDigInfo,
  getBasementDepth,
  getBasementFloorUpkeep,
  getCommunalItemMeta,
  getCommunalLevelStats,
  getCommunalUpgradeCost,
  getStaffCatalog,
  getMajorEventChoices,
  getLotteryBetOptions,
  getLegendCatalog,
  getCollectionProgress,
  getBuildingThemesCatalog,
  getPrestigePropsCatalog,
  getMutatorsCatalog,
  getMutatorMeta,
  DORM_NAME_MAX_LEN,
  countDormNameChars,
  getDormDisplayName,
  getCommemorativeBadges,
  isSystemChatNotice,
  isChatRecordNotice,
  resolveChatChannel,
  canReplyJuristicChat,
  getBulkInstallEligibleRooms,
  getApplicantFirstImpression,
  VALID_VEHICLE_TYPES,
  VEHICLE_LABELS,
  CURB_GRACE_QUOTA,
  getParkingAmenities,
  getParkingAmenity,
  getParkingCapacity,
  getParkingBayIds,
  getCurbParkedList,
  getOverdueRentRooms,
} from './engine.js';
import { getSoi9Plots } from './soi9.js';
import { renderSoi9Sheet } from './soi9-ui.js';
import { classifySecretEffect, getFlirtTag, getSecretEventStage, renderSecretBook, renderSecretSheet } from './secrets-ui.js';
import { getRoomWorldRect } from './art.js';
import { createBustSvg } from './avatar.js';
import {
  POKDENG_BETS,
  POKDENG_RESERVE_MULT,
  getPokDengQuota,
} from './pokdeng.js';
import {
  MAMA_CUP_RECIPES,
  getMamaCupQuota,
} from './mama-cup.js';
import {
  createUiIcon,
  createFurnitureIcon,
  createTitleDioramaSvg,
  createMamaPotSvg,
  createSuitIcon,
  createMamaRecipeIcon,
  createFamilyTreeEmptySvg,
  createEventStageSvg,
  createNewspaperSealSvg,
} from './ui-icons.js';
import { DEFAULT_DORM_NAME } from './engine.js';
import { IN_APP_CLOUD_BANNER_MSG } from './notices.js';
import {
  GUIDE_TABS,
  GUIDE_VISUAL_PAGES,
  buildGuideSections,
  getGuideCoachStep,
} from './guide.js';

export const GUIDE_PAGES = GUIDE_VISUAL_PAGES;

const SLOT_LABELS = {
  bed: 'เตียงนอน',
  cooling: 'แอร์ & พัดลม',
  window: 'หน้าต่าง & กันแดด',
  decor: 'ของแต่งห้อง',
  security: 'ความปลอดภัย',
  work: 'มุมทำงาน & ไลฟ์สไตล์',
  comfort: 'ความสบาย & ของหรู',
  pet: 'มุมสัตว์เลี้ยง',
};

const TOD_LABELS = {
  morning: 'เช้า',
  evening: 'เย็น',
  night: 'ดึก',
};

export const TUTORIAL_STEPS = Object.freeze([
  {
    id: 'build_stairs',
    title: 'ขั้น 1/6: สร้างบันไดเชื่อมชั้น 2',
    body: 'แตะช่อง "+ บันได" ฝั่งซ้ายชั้น 2 ก่อนวางห้องพัก ทุกชั้นต้องมีบันไดเชื่อมถึงกัน',
    pos: 'bottom',
  },
  {
    id: 'build_room',
    title: 'ขั้น 2/6: สร้างห้องพักห้องแรก',
    body: 'แตะช่อง "+ สร้างห้อง" บนชั้น 2 เพื่อวางห้อง Lv.1 (จุได้ 3 คน)',
    pos: 'bottom',
  },
  {
    id: 'accept_tenant',
    title: 'ขั้น 3/6: รับผู้เช่าจากใบสมัคร',
    body: 'มีห้องว่างแล้ว แตะปุ่ม "ใบสมัคร" ด้านล่าง จะกดสัมภาษณ์จับพิรุธก่อนหรือกด "รับเข้าเลย" ก็ได้',
    pos: 'top',
  },
  {
    id: 'start_time',
    title: 'ขั้น 4/6: กดเดินเวลา',
    body: 'แตะปุ่มเดินเวลาซ้ายบน (เดิน/หยุด และ 1x·2x·4x·8x) เวลาจะไหลอัตโนมัติและเก็บค่าเช่าทุก 4 สัปดาห์',
    pos: 'top',
  },
  {
    id: 'explain_hud',
    title: 'ขั้น 5/6: เงินหอ & โดนเพ่งเล็ง',
    body: 'แตะการ์ด "เงินหอ" เพื่อดูบัญชีรายเดือน และแตะ "โดนเพ่งเล็ง" เพื่อเช็กความเคลื่อนไหวฝั่งตำรวจและนักข่าว',
    pos: 'bottom',
    hasNextBtn: true,
  },
  {
    id: 'build_f1',
    title: 'ขั้น 6/6: ติดสิ่งอำนวยความสะดวกชั้น 1',
    body: 'ชั้น 1 คือโซนส่วนกลาง แตะช่องว่างช่องใดก็ได้บนชั้น 1 เพื่อติดตู้ซักผ้าหรือตู้บะหมี่ช่วยทำเงินหอรายสัปดาห์ (หรือกดเริ่มเล่นเลย)',
    pos: 'top',
    hasFinishBtn: true,
  },
]);

function h(tag, attrs = {}, text = null) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === null || v === undefined) continue;
    if (k === 'class') node.className = v;
    else if (k === 'disabled') node.disabled = Boolean(v);
    else node.setAttribute(k, String(v));
  }
  if (text !== null && text !== undefined) node.textContent = String(text);
  return node;
}

function clear(node) {
  while (node.firstChild) node.removeChild(node.firstChild);
}

function hIcon(tag, attrs = {}, iconName = null, text = '', iconSize = 15) {
  const cls = attrs.class ? `${attrs.class} icon-inline` : 'icon-inline';
  const node = h(tag, { ...attrs, class: cls });
  if (iconName) node.appendChild(createUiIcon(iconName, iconSize));
  if (text !== null && text !== undefined && text !== '') {
    node.appendChild(document.createTextNode(String(text)));
  }
  return node;
}

function formatJobWithShift(jobName, shift) {
  const name = String(jobName || '').trim();
  const shiftLabel = shift && TOD_LABELS[shift] ? `กะ${TOD_LABELS[shift]}` : '';
  if (!name) return shiftLabel;
  if (!shiftLabel || name.includes(shiftLabel)) return name;
  return `${name} · ${shiftLabel}`;
}

export function renderTitleScreen(titleEl, state, uiState) {
  if (!titleEl) return;
  if (!uiState.showTitle) {
    titleEl.hidden = true;
    return;
  }
  clear(titleEl);
  const year = Math.floor(((state?.week || 1) - 1) / 4) + 1;
  const weekInMonth = (((state?.week || 1) - 1) % 4) + 1;
  const roomCount = Object.keys(state?.rooms || {}).length;
  const hasRealProgress = Boolean(
    uiState.hasSavedGame && ((state?.week || 1) > 1 || roomCount > 0 || Math.round(state?.cash || 0) !== 12000)
  );

  const stage = h('div', { class: 'title-stage', role: 'region', 'aria-label': 'หน้าไตเติ้ลหอนี้มีเรื่อง' });

  // Full-Bleed Shadow Box Paper-Cut Scene Backdrop
  const bgWrap = h('div', { class: 'title-bg-wrap', 'aria-hidden': 'true' });
  bgWrap.appendChild(createTitleDioramaSvg());
  stage.appendChild(bgWrap);

  // Foreground Game UI Layer (Top Utility Bar + Floating Hero Logo + Bottom Action Dock)
  const uiLayer = h('div', { class: 'title-ui-layer' });

  // 1. Top Corner Utility Bar (Version Pill Left + Help & Settings Icon Buttons Right)
  const topBar = h('div', { class: 'title-top-bar' });
  topBar.appendChild(h('span', { class: 'title-version' }, `v${GAME_VERSION}`));
  const topUtils = h('div', { class: 'title-top-utils' });
  topUtils.append(
    hIcon('button', {
      type: 'button',
      class: 'title-util-btn',
      'data-act': 'openGuideFromTitle',
      'aria-label': 'วิธีเล่น',
      title: 'วิธีเล่น',
    }, 'book', 'วิธีเล่น', 16),
    hIcon('button', {
      type: 'button',
      class: 'title-util-btn title-util-settings',
      'data-act': 'openSettingsFromTitle',
      'aria-label': 'ตั้งค่าและเสียง',
      title: 'ตั้งค่า / เสียง',
    }, 'settings', '', 18)
  );
  topBar.appendChild(topUtils);

  // 2. Floating Game Logo Emblem in Upper Sky
  const logoWrap = h('div', { class: 'title-logo-wrap' });
  const heading = h('div', { class: 'title-heading title-signboard' });
  const subPill = h('div', { class: 'title-sub' });
  subPill.append(createUiIcon('building', 14), h('span', {}, 'หอพักซอย 9 · Full House'));
  heading.append(
    h('h1', { class: 'title-main' }, 'หอนี้มีเรื่อง'),
    subPill
  );
  logoWrap.appendChild(heading);

  // 3. Bottom Floating Action Dock (Clean 2-state layout — dorm naming moved to #28)
  const bottomDock = h('div', { class: 'title-bottom-dock' });

  if (hasRealProgress) {
    const saveCard = h('div', { class: 'title-save-card' });
    const saveInfo = h('div', { class: 'title-save-info' });
    saveInfo.append(
      h('strong', { class: 'title-save-title' }, `${getDormDisplayName(state)} · ปี ${year} ส.${weekInMonth}/4`),
      h('span', { class: 'title-save-meta' }, `เงินหอ ${Math.round(state.cash || 0).toLocaleString()} บ. · ${roomCount} ห้อง`)
    );
    saveCard.appendChild(saveInfo);
    bottomDock.appendChild(saveCard);

    bottomDock.appendChild(
      hIcon('button', {
        type: 'button',
        class: 'btn btn-sage title-hero-btn',
        'data-act': 'continueGame',
      }, 'play', 'เข้าหอต่อเลย', 20)
    );
    const subRow = h('div', { class: 'title-sub-row' });
    subRow.append(
      hIcon('button', {
        type: 'button',
        class: 'title-ghost-btn',
        'data-act': 'newGameFromTitle',
      }, 'building', 'เริ่มหอใหม่', 16),
      hIcon('button', {
        type: 'button',
        class: 'title-ghost-btn',
        'data-act': 'openSupport',
      }, 'coffee', 'เลี้ยงกาแฟ', 16)
    );
    bottomDock.appendChild(subRow);
  } else {
    bottomDock.appendChild(
      hIcon('button', {
        type: 'button',
        class: 'btn btn-sage title-hero-btn',
        'data-act': 'startNewDormFromTitle',
      }, 'play', 'เริ่มเปิดหอเลย', 20)
    );
    const subRow = h('div', { class: 'title-sub-row' });
    subRow.append(
      hIcon('button', {
        type: 'button',
        class: 'title-ghost-btn',
        'data-act': 'openCloudSaveFromTitle',
      }, 'cloud', 'เซฟออนไลน์', 16),
      hIcon('button', {
        type: 'button',
        class: 'title-ghost-btn',
        'data-act': 'openSupport',
      }, 'coffee', 'เลี้ยงกาแฟ', 16)
    );
    bottomDock.appendChild(subRow);
  }
  const keptCount = (uiState.keptDorms || []).length;
  if (!hasRealProgress || keptCount > 0) {
    bottomDock.appendChild(hIcon('button', {
      type: 'button',
      class: 'title-ghost-btn',
      'data-act': 'openKeptDorms',
    }, 'building', keptCount > 0 ? `หอที่เก็บไว้ (${keptCount})` : 'เคยเล่นแล้ว แต่ไม่เจอหอเดิม', 16));
  }

  uiLayer.append(topBar, logoWrap, bottomDock);
  stage.appendChild(uiLayer);
  titleEl.appendChild(stage);
  titleEl.hidden = false;
}

export function renderHud(hudEl, state, timeSnap, uiState) {
  clear(hudEl);
  hudEl.classList.add('hud-floating');
  const year = Math.floor((state.week - 1) / 4) + 1;
  const weekInMonth = ((state.week - 1) % 4) + 1;
  const season = getSeasonInfo(state.week);
  const preview = computeMonthlyPreview(state);

  // Row 1 (Floating Top): Cash Capsule + Date/Season + Time Control + Settings
  const row1 = h('div', { class: 'hud-row hud-float-top' });

  const cashVal = h('span', { class: 'val' }, Math.round(state.cash || 0).toLocaleString());
  cashVal.appendChild(h('span', { class: 'cash-unit' }, ' บ.'));
  const cashBtn = h('button', {
    type: 'button',
    class: `stat-pill stat-pill-btn cash-btn hud-capsule${(state.cash || 0) >= 1e7 ? ' is-long' : ''}${preview.willShortfall ? ' shortfall' : ''}${uiState.tutorialStep === 'explain_hud' ? ' tutorial-spotlight' : ''}`,
    'data-act': 'openAccount',
    'aria-label': `เปิดบัญชีรายเดือน เงินหอ ${Math.round(state.cash || 0).toLocaleString()} บาท`,
  });
  cashBtn.append(
    createUiIcon('coin', 16),
    cashVal
  );

  const center = h('div', { class: 'hud-center hud-capsule' });
  const centerTop = h('div', { class: 'hud-center-line' });
  const seasonPill = hIcon('span', { class: `hud-season season-${season.id}`, title: season.desc }, season.icon, '', 14);
  const todShort = timeSnap.autoPaused
    ? 'พัก'
    : (timeSnap.speed === 0 ? 'หยุด' : `${TOD_LABELS[timeSnap.timeOfDay]}`);
  centerTop.append(
    h('span', { class: 'hud-date' }, `ป.${year} ส.${weekInMonth}/4`),
    h('span', { class: 'time-tag hud-tod', id: 'time-tag-text' }, `· ${todShort}`),
    seasonPill
  );
  const track = h('div', { class: 'time-track hud-time-track' });
  const fill = h('div', { class: 'time-fill', id: 'time-progress-fill' });
  fill.style.width = `${Math.round(timeSnap.progress * 100)}%`;
  track.appendChild(fill);
  center.append(centerTop, track);

  const timePill = h('div', {
    class: uiState.tutorialStep === 'start_time' ? 'hud-time-pill tutorial-spotlight' : 'hud-time-pill',
    role: 'group',
    'aria-label': 'ควบคุมเวลา',
  });
  const isAutoPaused = Boolean(timeSnap.autoPaused);
  const isUserPaused = timeSnap.speed === 0;
  const playCls = isAutoPaused
    ? 'hud-play-btn is-autopaused'
    : (isUserPaused ? 'hud-play-btn is-paused' : 'hud-play-btn is-running');
  const playAria = isAutoPaused ? 'พักเวลาอัตโนมัติ' : (isUserPaused ? 'เดินเวลา' : 'หยุดเวลา');
  const displaySpd = timeSnap.speed > 0 ? timeSnap.speed : (timeSnap.lastActiveSpeed || 1);
  const playBtn = h('button', {
    type: 'button',
    class: playCls,
    'data-act': 'togglePause',
    'aria-label': playAria,
  });
  if (isAutoPaused) {
    playBtn.textContent = 'พัก';
  } else {
    playBtn.appendChild(createUiIcon(isUserPaused ? 'play' : 'pause', 15));
  }
  timePill.append(
    playBtn,
    h('button', {
      type: 'button',
      class: 'hud-speed-btn',
      'data-act': 'cycleSpeed',
      'aria-label': `เปลี่ยนความเร็วเวลา ปัจจุบัน ${displaySpd}x`,
    }, `${displaySpd}x`)
  );

  const settingsBtn = h('button', { type: 'button', class: 'hud-icon-btn', 'data-act': 'openSettings', 'aria-label': 'ตั้งค่า' });
  settingsBtn.appendChild(createUiIcon('settings', 16));
  row1.append(cashBtn, center, timePill, settingsBtn);

  // Row 2 (Floating Sub): Compact Scrutiny Capsule + Legend Book + Donate
  const row2 = h('div', { class: 'hud-row hud-float-sub' });
  const policePct = Math.round(state.heat || 0);
  const pressPct = Math.round(state.pageRisk || 0);
  const maxPct = Math.max(policePct, pressPct);
  const scrutinyLevel = maxPct >= 60 ? ' warn' : (maxPct >= 35 ? ' caution' : '');
  const scrutinyBtn = h('button', {
    type: 'button',
    class: `stat-pill stat-pill-btn scrutiny-btn hud-capsule${scrutinyLevel}`,
    'data-act': 'openScrutiny',
    'aria-label': `เปิดรายละเอียดโดนเพ่งเล็ง ตำรวจ ${policePct}% นักข่าว ${pressPct}%`,
  });
  scrutinyBtn.append(
    hIcon('span', { class: 'hud-metric-chip' }, 'police', `${policePct}%`, 14),
    h('span', { class: 'hud-metric-sep', 'aria-hidden': 'true' }, '|'),
    hIcon('span', { class: 'hud-metric-chip' }, 'press', `${pressPct}%`, 14)
  );

  const msStatus = getMilestonesStatus(state);
  const colProg = getCollectionProgress(state);
  const actions = h('div', { class: 'hud-actions' });
  const msBtn = h('button', {
    type: 'button',
    class: 'hud-milestone-btn',
    'data-act': 'openMilestones',
    'data-tab': 'legend',
    'aria-label': `สมุดตำนานซอย 9 ${colProg.unlockedCount}/${colProg.totalCount}`,
    title: `สมุดตำนานซอย 9 (${colProg.unlockedCount}/${colProg.totalCount})`,
  });
  if (msStatus.claimableCount > 0) {
    msBtn.appendChild(h('span', { class: 'gold-dot', 'aria-hidden': 'true' }));
  }
  msBtn.appendChild(createUiIcon('trophy', 15));
  msBtn.appendChild(h('span', { class: 'hud-milestone-count' }, `${colProg.unlockedCount}/${colProg.totalCount}`));
  actions.append(msBtn);
  row2.append(scrutinyBtn, actions);

  hudEl.append(row1, row2);
}

export function updateTimeBarOnly(timeSnap) {
  // Called every frame: write only when the value changed, so idle frames never dirty layout
  const fill = document.getElementById('time-progress-fill');
  const width = `${Math.round(timeSnap.progress * 100)}%`;
  if (fill && fill.style.width !== width) fill.style.width = width;
  const tag = document.getElementById('time-tag-text');
  if (tag) {
    const todShort = timeSnap.autoPaused
      ? 'พัก'
      : (timeSnap.speed === 0 ? 'หยุด' : `${TOD_LABELS[timeSnap.timeOfDay]}`);
    const text = `· ${todShort}`;
    if (tag.textContent !== text) tag.textContent = text;
  }
}

export function renderDock(dockEl, state, timeSnap, uiState) {
  clear(dockEl);
  dockEl.classList.add('dock-floating');
  const vacantCount = Object.values(state.rooms || {}).filter((r) => !r.householdId).length;
  const appCount = (state.applicants || []).length;
  const localChildCount = (state.applicants || []).filter((a) => a.isLocalChild).length;
  const activePop = Object.values(state.persons || {}).filter((p) => p.status === 'active').length;
  const chatList = Array.isArray(state.chats) ? state.chats : (state.chatNotices || []);
  const unreadChat = chatList.filter((m) => !m.read).length;

  const mkBtn = (act, iconName, label, ariaDetail, extraCls = '', badgeCount = 0) => {
    const b = h('button', {
      type: 'button',
      class: `dock-icon-btn${extraCls ? ` ${extraCls}` : ''}`,
      'data-act': act,
      'aria-label': `${label} ${ariaDetail}`,
      title: `${label} (${ariaDetail})`,
    });
    b.append(
      createUiIcon(iconName, 24, 'dock-svg-icon'),
      h('span', { class: 'dock-label' }, label)
    );
    if (badgeCount > 0) {
      b.appendChild(h('span', {
        class: 'dock-unread-badge',
        'aria-label': `${badgeCount} รายการ`,
      }, badgeCount > 9 ? '9+' : String(badgeCount)));
    }
    return b;
  };

  const appBadge = (vacantCount > 0 || localChildCount > 0) ? appCount : 0;

  dockEl.append(
    mkBtn('openBuilding', 'building', 'ตึก', `${state.floors.length} ชั้น · ${getBuildingWidth(state)} ช่อง`),
    mkBtn(
      'openApplicants',
      'quest',
      'สมัคร',
      vacantCount > 0 ? `${appCount} คน · ว่าง ${vacantCount} ห้อง` : `ว่าง 0 ห้อง`,
      uiState.tutorialStep === 'accept_tenant' ? 'tutorial-spotlight' : '',
      appBadge
    ),
    mkBtn(
      'openChat',
      'chat',
      'แชท',
      unreadChat > 0 ? `ยังไม่อ่าน ${unreadChat} รายการ` : 'ปกติ',
      unreadChat > 0 ? 'btn-sage' : '',
      unreadChat
    ),
    mkBtn('openSoi9', 'alley_market', 'ซอย 9', 'ร้านค้าและงานของซอย'),
    mkBtn('openAlumni', 'alumni', 'ลูกบ้าน', `${activePop} อยู่ · ${state.alumni.length} ออก`)
  );
}

/** `chip` = a story that waits for the landlord: { icon, label }. */
export function renderStageBubbles(containerEl, activeBubble, chip = null) {
  clear(containerEl);
  if (chip) containerEl.appendChild(hIcon('button', { type: 'button', class: 'room-bubble-btn secret-chip', 'data-act': 'openSecrets' }, chip.icon, chip.label, 15));
  if (!activeBubble) return;
  const btn = hIcon('button', {
    type: 'button',
    class: 'room-bubble-btn',
    'data-act': 'openActiveBubble',
  }, 'chat', activeBubble.label, 15);
  containerEl.appendChild(btn);
}

export function spawnFloatBadge(containerEl, label, kind = 'clean', { x = null, y = null, delayMs = 0 } = {}) {
  if (!containerEl || !label) return;
  while (containerEl.childElementCount >= 8 && containerEl.firstElementChild) {
    containerEl.firstElementChild.remove();
  }
  const b = h('div', { class: `float-badge ${kind}` }, label);
  if (Number.isFinite(x)) b.style.left = `${Math.round(x)}px`;
  if (Number.isFinite(y)) b.style.top = `${Math.round(y)}px`;
  if (delayMs > 0) b.style.animationDelay = `${Math.round(delayMs)}ms`;
  containerEl.appendChild(b);
  let done = false;
  const rm = () => { if (!done) { done = true; b.remove(); } };
  b.addEventListener('animationend', rm, { once: true });
  setTimeout(rm, Math.max(1500, Math.round(delayMs) + 1500));
}

const SVG_NS = 'http://www.w3.org/2000/svg';
function svgNode(tag, attrs = {}, text = null) {
  const n = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v !== null && v !== undefined) n.setAttribute(k, String(v));
  }
  if (text !== null && text !== undefined) n.textContent = String(text);
  return n;
}

/**
 * Spawns a crisp floating SVG pill + icon directly inside #fx-juice-layer (within #layer-live-fx).
 * Never wipes <g id="world"> or touches Baked Canvas @2x, and pauses automatically via #stage.is-paused!
 */
export function spawnSceneJuiceFx(worldEl, { x, y, text, icon = 'coin', kind = 'money', delayMs = 0 } = {}) {
  if (!worldEl || !text || typeof worldEl.querySelector !== 'function') return null;
  const layer = worldEl.querySelector('#fx-juice-layer');
  if (!layer) return null;
  while (layer.childElementCount >= 10 && layer.firstElementChild) {
    layer.firstElementChild.remove();
  }

  const palette = {
    money: { fill: '#FFFDF7', stroke: '#2A727E', text: '#1D545E' },
    bribe: { fill: '#F8EFFB', stroke: '#6E3B7B', text: '#52295D' },
    moodUp: { fill: '#FFFDF7', stroke: '#D95C66', text: '#9B2E38' },
    moodDown: { fill: '#FFF3F1', stroke: '#C84444', text: '#962222' },
    warn: { fill: '#FFF5E8', stroke: '#C27416', text: '#8C4D06' },
    build: { fill: '#EEF7F8', stroke: '#2A727E', text: '#1D3C52' },
  };
  const pal = palette[kind] || palette.money;
  const labelStr = String(text);
  const pillW = Math.max(66, Math.min(164, 30 + labelStr.length * 7.2));
  const pillH = 24;

  const wrap = svgNode('g', {
    class: `svg-juice-float juice-${kind}`,
    transform: `translate(${Math.round(x)} ${Math.round(y)})`,
    'pointer-events': 'none',
  });
  const anim = svgNode('g', {
    class: 'svg-juice-anim',
    style: delayMs > 0 ? `animation-delay:${Math.round(delayMs)}ms` : '',
  });
  // Cut-paper drop shadow (solid offset rect, zero <filter>/blur)
  anim.appendChild(svgNode('rect', {
    x: -pillW / 2 + 1.5,
    y: -pillH / 2 + 2.5,
    width: pillW,
    height: pillH,
    rx: 7,
    fill: '#14233C',
    opacity: 0.24,
  }));
  anim.appendChild(svgNode('rect', {
    x: -pillW / 2,
    y: -pillH / 2,
    width: pillW,
    height: pillH,
    rx: 7,
    fill: pal.fill,
    stroke: pal.stroke,
    'stroke-width': 2,
  }));
  const iconSvg = createUiIcon(icon, 14);
  iconSvg.setAttribute('x', String(-pillW / 2 + 6));
  iconSvg.setAttribute('y', String(-7));
  anim.appendChild(iconSvg);
  anim.appendChild(svgNode('text', {
    x: -pillW / 2 + 24,
    y: 4.5,
    fill: pal.text,
    'font-size': 12.5,
    'font-weight': 800,
    'text-anchor': 'start',
  }, labelStr));
  wrap.appendChild(anim);
  layer.appendChild(wrap);

  let removed = false;
  const cleanup = () => { if (!removed) { removed = true; wrap.remove(); } };
  anim.addEventListener('animationend', cleanup, { once: true });
  return wrap;
}

/**
 * Highlights a specific room in #fx-juice-layer without touching <g id="world"> or Baked Canvas @2x.
 */
export function highlightRoomInWorld(worldEl, state, roomId, durationMs = 2600) {
  if (!worldEl || !roomId || typeof worldEl.querySelector !== 'function') return null;
  const layer = worldEl.querySelector('#fx-juice-layer');
  const rectInfo = getRoomWorldRect(state, roomId);
  if (!layer || !rectInfo) return null;

  const old = layer.querySelectorAll('.svg-room-highlight');
  for (const n of old) n.remove();

  const hl = svgNode('rect', {
    class: 'svg-room-highlight',
    x: rectInfo.x + 1.5,
    y: rectInfo.y + 1.5,
    width: rectInfo.w - 3,
    height: rectInfo.h - 3,
    rx: 6,
    fill: 'none',
    stroke: '#F2C14E',
    'stroke-width': 4,
    'stroke-dasharray': '10 5',
    'pointer-events': 'none',
    'data-highlight-room': roomId,
  });
  layer.appendChild(hl);
  if (durationMs > 0) {
    setTimeout(() => { hl.remove(); }, durationMs);
  }
  return hl;
}

export function renderTutorialCard(cardEl, uiState) {
  const step = TUTORIAL_STEPS.find((s) => s.id === uiState.tutorialStep);
  if (!step || uiState.modal || uiState.showTitle) {
    cardEl.hidden = true;
    if (typeof document !== 'undefined') document.documentElement.dataset.tutorialPos = '';
    return;
  }
  clear(cardEl);
  cardEl.className = `tutorial-guide-card ${step.pos === 'top' ? 'pos-top' : ''}`;
  if (typeof document !== 'undefined') document.documentElement.dataset.tutorialPos = step.pos || '';
  cardEl.append(
    h('h3', {}, step.title),
    h('p', { class: 'card-desc' }, step.body)
  );
  const actRow = h('div', { class: 'tutorial-actions' });
  actRow.appendChild(h('button', { type: 'button', class: 'btn-ghost', 'data-act': 'skipTutorial' }, 'ข้ามบทสอน'));
  if (step.hasNextBtn) {
    actRow.appendChild(h('button', { type: 'button', class: 'btn-primary', 'data-act': 'nextTutorial' }, 'เข้าใจแล้ว · ถัดไป'));
  } else if (step.hasFinishBtn) {
    actRow.appendChild(h('button', { type: 'button', class: 'btn-sage', 'data-act': 'skipTutorial' }, 'เริ่มเล่นเลย!'));
  }
  cardEl.appendChild(actRow);
  cardEl.hidden = false;
}

export function renderGuideCoachCard(cardEl, state, uiState) {
  if (!cardEl) return;
  if (
    !uiState.guideCoachEnabled
    || uiState.showTitle
    || uiState.modal
    || uiState.monthlyReport
    || uiState.lifeNotice
    || uiState.tutorialStep
    || state?.pendingEvent
    || state?.endingReached
  ) {
    cardEl.hidden = true;
    return;
  }
  const stepInfo = getGuideCoachStep(state, uiState.guidePrefs);
  if (!stepInfo) {
    cardEl.hidden = true;
    return;
  }
  clear(cardEl);
  cardEl.className = 'guide-coach-card guide-coach-slim';
  cardEl.dataset.coachStep = String(stepInfo.step);
  const slimRow = h('div', { class: 'guide-coach-slim-row' });
  const textCol = h('div', { class: 'guide-coach-slim-body' });
  const inlineLine = h('p', { class: 'guide-coach-text' });
  const cleanCoachText = String(stepInfo.text || '').replace(/^ขั้น\s*\d+\/\d+:\s*/, '');
  inlineLine.append(
    h('strong', { class: 'guide-coach-badge' }, `ก้าวแรก ${stepInfo.step}/${stepInfo.total}: `),
    document.createTextNode(cleanCoachText)
  );
  textCol.appendChild(inlineLine);
  if (stepInfo.isFinal) {
    textCol.appendChild(h('button', { type: 'button', class: 'btn-sage guide-coach-finish', 'data-act': 'finishGuideCoach' }, 'เล่นต่อ'));
  }
  slimRow.append(
    textCol,
    h('button', { type: 'button', class: 'btn-ghost guide-coach-skip', 'data-act': 'dismissGuideCoach' }, 'ข้าม')
  );
  cardEl.appendChild(slimRow);
  cardEl.hidden = false;
}

function findPersonRoom(state, personId) {
  const person = state.persons?.[personId];
  if (!person || !person.householdId) return null;
  return Object.values(state.rooms || {}).find((r) => r.householdId === person.householdId) || null;
}

function buildRelationSection(state, person, currentRoomId) {
  const entries = [];
  if (person.partnerId && state.persons?.[person.partnerId]) {
    entries.push({ role: 'คู่รัก', rel: state.persons[person.partnerId] });
  }
  for (const parentId of person.parentIds || []) {
    if (state.persons?.[parentId]) {
      entries.push({ role: 'พ่อแม่', rel: state.persons[parentId] });
    }
  }
  for (const other of Object.values(state.persons || {})) {
    if (other.id !== person.id && Array.isArray(other.parentIds) && other.parentIds.includes(person.id)) {
      entries.push({ role: 'ลูก', rel: other });
    }
  }
  if (entries.length === 0) return null;

  const box = h('div', { class: 'rel-list' });
  for (const { role, rel } of entries) {
    if (rel.status === 'active') {
      const relRoom = findPersonRoom(state, rel.id);
      if (relRoom && relRoom.id !== currentRoomId) {
        box.appendChild(h('button', {
          type: 'button',
          class: 'rel-jump-btn',
          'data-act': 'openRoom',
          'data-room-id': relRoom.id,
        }, `${role}: ${rel.name} (ชั้น ${relRoom.floor} ช่อง ${relRoom.slot + 1} →)`));
      } else if (relRoom && relRoom.id === currentRoomId) {
        box.appendChild(h('span', { class: 'tag rel-tag' }, `${role}: ${rel.name} (ห้องนี้)`));
      } else {
        box.appendChild(h('span', { class: 'tag rel-tag' }, `${role}: ${rel.name}`));
      }
    } else {
      const statusLabel = rel.status === 'passed' ? 'ล่วงลับ' : 'ย้ายออกแล้ว';
      box.appendChild(h('span', { class: 'tag rel-tag' }, `${role}: ${rel.name} (${statusLabel})`));
    }
  }
  return box;
}

function buildButtonWithNoWrap(attrs, parts) {
  const btn = h('button', attrs);
  for (const part of parts) {
    if (typeof part === 'string') {
      btn.appendChild(document.createTextNode(part));
    } else if (part && part.nowrap) {
      btn.appendChild(h('span', { class: 'nowrap' }, part.nowrap));
    }
  }
  return btn;
}

function resolveBulkItemId(bulkCat, modalItemId, data) {
  const furnCatalog = (data?.catalog?.FURNITURE || []).filter((f) => FURN_SLOTS.includes(f.slot));
  const upgCatalog = data?.catalog?.ROOM_UPGRADES || [];
  const activeCatalog = bulkCat === 'upgrade' ? upgCatalog : furnCatalog;
  if (modalItemId && activeCatalog.some((it) => it.id === modalItemId)) {
    return modalItemId;
  }
  const defaultItem = bulkCat === 'furniture'
    ? (activeCatalog.find((it) => it.slot === 'cooling') || activeCatalog[0])
    : activeCatalog[0];
  return defaultItem ? defaultItem.id : '';
}

const COMMUNAL_ZONES = ['B1', 'B2', 'B3', 'F1', 'R'];

function createGuestCard(guest, met, metWeek, resident, room) {
  const card = h('div', { class: met ? 'card-item legend-item-card' : 'card-item legend-card-locked', 'data-guest-id': guest.id });
  if (!met) {
    card.append(
      hIcon('span', { class: 'card-title legend-locked-title' }, 'lock', '??? (ยังไม่เคยมาอยู่)', 15),
      h('p', { class: 'card-desc' }, 'เว้นห้องว่างไว้สักห้อง แล้วรอดูใบสมัคร')
    );
    return card;
  }
  const row = h('div', { class: 'card-row' });
  const bust = h('div', { class: 'bust-frame' });
  bust.appendChild(createBustSvg(resident?.look || guest.look, 'main', false));
  const info = h('div', {});
  info.append(
    h('div', { class: 'card-title' }, guest.name),
    h('p', { class: 'card-desc' }, `เข้าอยู่ครั้งแรกสัปดาห์ที่ ${metWeek}`),
    h('p', { class: 'card-desc' }, room ? `ตอนนี้อยู่ห้อง ${formatRoomNumber(room)}` : 'ย้ายออกแล้ว อาจแวะกลับมาสมัครใหม่')
  );
  row.append(bust, info);
  card.appendChild(row);
  return card;
}

export function getSheetViewKey(activeKind, state, uiState) {
  if (!activeKind) return '';
  const modal = uiState?.modal || null;
  switch (activeKind) {
    case 'soi9Plot': return `soi9Plot:${modal?.plotIndex}:${getSoi9Plots(state)[modal?.plotIndex] ? 'open' : 'sale'}`;
    case 'soi9Book':
    case 'soi9Darts':
    case 'soi9Grill':
    case 'soi9Cards':
    case 'soi9News': return `${activeKind}:${modal?.plotIndex}`;
    case 'soi9Slot': return `soi9Slot:${modal?.plotIndex}:${modal?.slot}`;
    case 'pendingEvent': {
      const ev = state?.pendingEvent;
      return `pendingEvent:${ev?.type || ''}:${ev?.id || ev?.arcId || ev?.title || ''}:${ev?.epIndex ?? ''}${ev?.secret ? `:${ev.sceneId}` : ''}`;
    }
    case 'secretResult': return `secretResult:${modal?.result?.sceneId}.${modal?.result?.choiceId}`;
    case 'lifeNotice': {
      const ln = uiState?.lifeNotice;
      return `lifeNotice:${ln?.id || ln?.title || ''}`;
    }
    case 'monthly': {
      const mr = uiState?.monthlyReport;
      return `monthly:${mr?.month || mr?.week || ''}`;
    }
    case 'chat': {
      const activeChatTab = modal?.tab === 'records' ? 'records' : (modal?.tab === 'dm' ? 'dm' : 'feed');
      const dmKey = activeChatTab === 'dm' ? (modal?.selectedDmKey || '') : '';
      return `chat:${activeChatTab}:${dmKey}`;
    }
    case 'milestones': {
      const activeTab = modal?.tab === 'missions'
        ? 'missions'
        : (modal?.tab === 'book' ? 'book' : 'legend');
      const subTab = activeTab === 'legend'
        ? (['tenants', 'events', 'titles', 'relics', 'guests'].includes(modal?.subTab) ? modal.subTab : 'tenants')
        : '';
      return `milestones:${activeTab}:${subTab}`;
    }
    case 'moveSelect':
      return `moveSelect:${modal?.roomId || ''}`;
    case 'moveNegotiate':
      return `moveNegotiate:${modal?.fromRoomId || ''}:${modal?.toRoomId || ''}`;
    case 'buildStairs':
      return `buildStairs:${modal?.floor ?? ''}`;
    case 'buildRoom':
      return `buildRoom:${modal?.floor ?? ''}:${modal?.slot ?? ''}`;
    case 'f1Slot':
      return `f1Slot:${modal?.slot ?? ''}`;
    case 'room': {
      const activeRoomTab = ['occupants', 'structure', 'furniture'].includes(modal?.tab) ? modal.tab : 'occupants';
      return `room:${modal?.roomId || ''}:${activeRoomTab}`;
    }
    case 'replaceFurnConfirm':
      return `replaceFurnConfirm:${modal?.roomId || ''}:${modal?.furnId || ''}`;
    case 'demolishRoomConfirm':
      return `demolishRoomConfirm:${modal?.roomId || ''}`;
    case 'building': {
      const activeBuildTab = modal?.tab === 'communal'
        ? 'communal'
        : (modal?.tab === 'staff'
          ? 'staff'
          : (modal?.tab === 'themes'
            ? 'themes'
            : (modal?.tab === 'bulk' ? 'bulk' : 'structure')));
      if (activeBuildTab === 'bulk') {
        const bulkCat = modal?.bulkCategory === 'upgrade' ? 'upgrade' : 'furniture';
        const bulkItemId = resolveBulkItemId(bulkCat, modal?.bulkItemId || '', getGameData());
        return `building:bulk:${bulkCat}:${bulkItemId}`;
      }
      const selZone = activeBuildTab === 'communal'
        ? (COMMUNAL_ZONES.includes(modal?.zone) ? modal.zone : 'B1')
        : '';
      return `building:${activeBuildTab}:${selZone}`;
    }
    case 'applicants':
      return `applicants:${modal?.roomId || ''}`;
    case 'interview':
      return `interview:${modal?.appId || ''}:${modal?.roomId || ''}`;
    case 'alumni': {
      const activeAlumniTab = ['family', 'secrets'].includes(modal?.tab) ? modal.tab : 'registry';
      const selPerson = activeAlumniTab === 'family' ? (modal?.selectedPersonId || '') : '';
      return `alumni:${activeAlumniTab}:${selPerson}`;
    }
    case 'endingNewspaper':
      return `endingNewspaper:${state?.endingReached?.id || ''}`;
    case 'confirmNewGame':
      return `confirmNewGame:${modal?.mode || ''}:${modal?.mutatorId || ''}`;
    case 'support':
    case 'donate':
      return 'support';
    case 'guide': {
      const activeTab = GUIDE_TABS.some((t) => t.id === modal?.tab) ? modal.tab : 'start';
      return `guide:${activeTab}`;
    }
    case 'guideImages':
      return `guideImages:${modal?.page ?? 0}`;
    case 'curb_vehicle':
      return `curb_vehicle:${modal?.personId || ''}`;
    default:
      return String(activeKind);
  }
}

function cancelSheetScrollRestore(sheetEl) {
  if (sheetEl && sheetEl._scrollRestoreRaf && typeof cancelAnimationFrame === 'function') {
    cancelAnimationFrame(sheetEl._scrollRestoreRaf);
    sheetEl._scrollRestoreRaf = 0;
  }
}

/**
 * Build a reusable overdue-rent rooms summary card with SVG warning icon and quick jump buttons.
 * Returns null when no active room has rentArrears > 0.
 */
function buildOverdueRoomsCard(state) {
  const overdueRooms = getOverdueRentRooms(state);
  if (!overdueRooms || overdueRooms.length === 0) return null;
  const card = h('div', { class: 'card-item', 'data-role': 'overdue-rooms-card' });
  card.append(
    hIcon('span', { class: 'card-title' }, 'warn', `ห้องที่ค้างค่าเช่า (${overdueRooms.length} ห้อง)`, 16),
    h('p', { class: 'card-desc' }, 'ค้างครบ 2 เดือน ผู้เช่าจะย้ายออกก่อนกำหนด · กดไปดูห้องเพื่อจัดการได้ทันที')
  );
  for (const item of overdueRooms) {
    const rowEl = h('div', { class: 'overdue-room-row' });
    const info = h('div', { class: 'overdue-room-info' });
    const namesStr = item.memberNames.length > 0 ? item.memberNames.join(', ') : 'ผู้เช่า';
    info.append(
      h('div', { class: 'card-title' }, `ชั้น ${item.floor} ช่อง ${item.slot + 1} · ค้าง ${item.arrears} เดือน`),
      h('p', { class: 'card-desc' }, `${namesStr} · ค่าเช่า ${item.rent.toLocaleString()} บ./ด.${item.hasPendingDefer ? ' · ผัดจ่ายอยู่' : ''}`)
    );
    const btnGroup = h('div', { class: 'overdue-room-actions' });
    if (!item.hasPendingDefer) {
      btnGroup.appendChild(h('button', {
        type: 'button',
        class: 'btn-primary overdue-room-btn',
        'data-act': 'chaseRentDm',
        'data-room-id': item.roomId,
      }, 'ไปทวงในแชทส่วนตัว'));
    }
    btnGroup.appendChild(h('button', {
      type: 'button',
      class: 'btn-ghost overdue-room-btn',
      'data-act': 'openRoom',
      'data-room-id': item.roomId,
    }, 'ไปดูห้อง'));
    rowEl.append(info, btnGroup);
    card.appendChild(rowEl);
  }
  return card;
}

/**
 * Determine whether a Juristic Chat thread still requires player action/attention.
 * Pending rent deferrals, active/pending quests, and unresolved threads with remaining reply actions return true.
 */
export function isChatThreadUnresolved(state, threadMsgs) {
  const msgs = Array.isArray(threadMsgs) ? threadMsgs : [];
  if (msgs.length === 0) return false;
  for (const m of msgs) {
    if (m.kind === 'rent_defer' && m.actionState === 'pending') return true;
    if (m.kind === 'quest' && (m.actionState === 'pending' || m.actionState === 'accepted')) return true;
  }
  const primary = msgs[0];
  if (!primary || isSystemChatNotice(primary)) return false;
  if (primary.threadStatus === 'resolved') return false;
  return getChatActionSpecs(state, primary).length > 0;
}

/**
 * Partition grouped Juristic Chat threads into unresolved (top) and resolved (bottom),
 * keeping newest-first order deterministically within each group without touching RNG.
 */
export function partitionChatThreads(state, threads) {
  const pending = [];
  const resolved = [];
  const list = Array.isArray(threads) ? threads : [];
  list.forEach((th, idx) => {
    const msgs = Array.isArray(th?.msgs) ? th.msgs : [];
    const maxWeek = msgs.reduce((acc, m) => Math.max(acc, Number(m?.week || 0)), 0);
    const wrapped = { th, maxWeek, idx };
    if (isChatThreadUnresolved(state, msgs)) {
      pending.push(wrapped);
    } else {
      resolved.push(wrapped);
    }
  });
  const cmp = (a, b) => (b.maxWeek - a.maxWeek) || (a.idx - b.idx);
  pending.sort(cmp);
  resolved.sort(cmp);
  return {
    pendingThreads: pending.map((x) => x.th),
    resolvedThreads: resolved.map((x) => x.th),
  };
}

export function renderSheet(sheetEl, state, uiState) {
  const data = getGameData();
  const modal = uiState.modal;

  // Priority: endingNewspaper > pendingEvent > lifeNotice > monthlyReport > explicit uiState.modal
  let activeKind = modal?.kind || null;
  let isCenter = false;
  if (!activeKind && state.endingReached) {
    activeKind = 'endingNewspaper';
    isCenter = true;
  } else if (!activeKind && state.pendingEvent) {
    activeKind = 'pendingEvent';
    isCenter = true;
  } else if (!activeKind && uiState.lifeNotice) {
    activeKind = 'lifeNotice';
    isCenter = true;
  } else if (!activeKind && uiState.monthlyReport) {
    activeKind = 'monthly';
    isCenter = true;
  } else if (activeKind === 'donate' || activeKind === 'support' || activeKind === 'whatsNew' || activeKind === 'secretResult' || activeKind === 'ngPlus' || activeKind === 'endingNewspaper' || activeKind === 'confirmNewGame' || activeKind === 'guide' || activeKind === 'guideImages') {
    isCenter = true;
  }

  if (!activeKind) {
    cancelSheetScrollRestore(sheetEl);
    delete sheetEl.dataset.sheetViewKey;
    if (sheetEl.open) sheetEl.close();
    return;
  }

  const wasOpen = Boolean(sheetEl.open);
  const prevViewKey = sheetEl.dataset.sheetViewKey || '';
  const nextViewKey = getSheetViewKey(activeKind, state, uiState);
  let headEl = sheetEl.querySelector(':scope > .sheet-head');
  let bodyEl = sheetEl.querySelector(':scope > .sheet-body');
  const shouldPreserveScroll = Boolean(wasOpen && bodyEl && prevViewKey && prevViewKey === nextViewKey);
  const savedScrollTop = shouldPreserveScroll ? Number(bodyEl.scrollTop || 0) : 0;
  const prevLineScrollEl = shouldPreserveScroll ? bodyEl.querySelector('.line-chat-scroll') : null;
  const savedLineScrollTop = prevLineScrollEl ? Number(prevLineScrollEl.scrollTop || 0) : 0;

  sheetEl.className = activeKind === 'chat'
    ? 'modal-card chat-line-sheet'
    : ((activeKind === 'guide' || activeKind === 'guideImages') ? 'modal-card center guide-sheet' : (isCenter ? 'modal-card center' : 'modal-card'));
  sheetEl.dataset.sheetViewKey = nextViewKey;

  const titleEl = h('h2', { id: 'sheet-title', class: 'modal-title' }, '');
  const closeBtn = h('button', { type: 'button', class: 'btn-ghost modal-close-btn', 'data-act': 'closeModal', 'aria-label': 'ปิด' }, 'ปิด');
  const body = document.createDocumentFragment();
  let headerLeftEl = null;
  let headerRightEl = null;
  let stickyFooter = null;
  let stickyFooterRow = false;

  if (activeKind === 'pendingEvent') {
    sheetEl.classList.add('is-mandatory');
    closeBtn.hidden = true;
    const ev = state.pendingEvent;
    const isArc = ev.type === 'arc';
    const isRaid = ev.type === 'police_raid';
    const isExpose = ev.type === 'page_expose';
    const isDeposit = ev.type === 'deposit_drama';
    const isBuildingEv = ev.type === 'building_event';
    const isCurbDrama = ev.type === 'curb_drama';
    const isAward = ev.type === 'annual_award';
    titleEl.textContent = ev.secret ? ev.arcTitle : isArc ? (ev.soi ? `${ev.arcTitle} · ตอนที่ ${ev.epIndex + 1}` : `${ev.arcTitle} (${ev.epIndex + 1}/3)`) : ev.title;

    // Header category badge replacing Close button on mandatory events
    const badgeLabel = ev.secret ? 'เรื่องลับ' : isArc
      ? `เรื่องยาว ${ev.epIndex + 1}/${ev.totalEpisodes || 3}`
      : (isAward ? 'รางวัลประจำปี' : (isDeposit ? 'มัดจำห้อง' : 'เหตุฉุกเฉิน'));
    const badgeTone = isArc ? 'is-warn' : (isAward ? 'is-good' : (isDeposit ? 'is-warn' : 'is-cost'));
    headerRightEl = h('span', { class: `impact-chip ${badgeTone} event-header-badge` }, badgeLabel);

    // Event illustration stage (.event-stage)
    if (ev.secret) {
      body.appendChild(getSecretEventStage(state, ev, uiState.sceneAnimEnabled === false));
    } else {
      const stageEl = h('div', { class: 'event-stage' });
      stageEl.appendChild(createEventStageSvg(ev.type, ev));
      body.appendChild(stageEl);
    }

    const text = isArc ? ev.episode.text : ev.text;
    const subTitle = isArc && !ev.secret ? ev.episode.title : null;
    if (subTitle) body.appendChild(h('h3', { class: 'event-subtitle' }, subTitle));
    if (isDeposit) {
      const infoCard = h('div', { class: 'surface-flat event-deposit-card' });
      infoCard.append(
        h('span', { class: 'card-title' }, `สภาพห้องหลัง ${ev.tenantName} ย้ายออก`),
        h('p', { class: 'event-story-body' }, `ระดับความโทรม: ${ev.wearScore} · ค่าซ่อมล้างจริง: ${(ev.repairBill || 0).toLocaleString()} บาท · เงินมัดจำที่ถือไว้: ${(ev.depositHeld || 0).toLocaleString()} บาท`),
        ev.hasEvidence
          ? h('p', { class: 'card-desc note-line' }, 'มีหลักฐานหรือคำให้การมัดตัว หักตามจริงได้ปลอดภัย')
          : h('p', { class: 'card-desc' }, ev.isStubborn ? 'ผู้เช่าสายหัวแข็ง ไม่มีหลักฐานมัดตัว เสี่ยงโวยลงเพจแฉ' : 'เลือกวิธีจัดการมัดจำตามเหมาะสม')
      );
      body.appendChild(infoCard);
    } else {
      body.appendChild(h('p', { class: 'event-story-body' }, text));
    }

    const choices = isArc ? ev.episode.choices : ev.choices;
    const anyAffordable = choices.some((c) => getChoiceAvailability(state, c));
    const actName = isArc
      ? 'pickArcChoice'
      : (isRaid
        ? 'pickRaidChoice'
        : (isExpose
          ? 'pickExposeChoice'
          : (isDeposit
            ? 'pickDepositChoice'
            : (isBuildingEv
              ? 'pickBuildingEventChoice'
              : (isCurbDrama
                ? 'pickCurbDramaChoice'
                : (isAward ? 'ackAnnualAward' : 'pickBubbleChoice'))))));

    const classifyImpactChip = (txt) => {
      const s = String(txt || '');
      if (ev.secret) return classifySecretEffect(s);
      if (s.includes('-') || s.includes('จ่าย') || s.includes('ปรับ') || s.includes('ลด') || s.includes('เพ่งเล็ง+') || s.includes('เพจ+') || s.includes('เสี่ยง') || s.includes('โวย')) {
        return 'is-cost';
      }
      if (s.includes('รอ') || s.includes('ลุ้น') || s.includes('เตือน')) return 'is-warn';
      if (s.includes('+') || s.includes('ฟรี') || s.includes('หยุด') || s.includes('ปลอดภัย') || s.includes('ช่วย') || s.includes('คืน')) return 'is-good';
      return 'is-info';
    };

    const choiceList = h('div', { class: 'event-choice-list' });
    choices.forEach((ch, idx) => {
      const canPick = (isDeposit || isAward || isBuildingEv || isCurbDrama) ? true : (anyAffordable ? getChoiceAvailability(state, ch) : idx === 0);
      let choiceTitle = typeof ch.title === 'string' && ch.title.trim() ? ch.title.trim() : '';
      let choiceSub = typeof ch.subLabel === 'string' && ch.subLabel.trim() ? ch.subLabel.trim() : '';
      const rawLabel = String(ch.label || '').trim();
      if (!choiceTitle && rawLabel) {
        const m = rawLabel.match(/^(.+?)\s*\(([^)]+)\)\s*$/);
        if (m) {
          choiceTitle = m[1].trim();
          if (!choiceSub) choiceSub = m[2].trim();
        } else {
          choiceTitle = rawLabel;
        }
      }
      const choiceCost = ch.cost > 0
        ? Math.round(ch.cost)
        : (ch.cash < 0
          ? Math.round(Math.abs(ch.cash))
          : (ch.cleanCash < 0 ? Math.round(Math.abs(ch.cleanCash)) : 0));
      const choiceGain = ch.cash > 0 ? Math.round(ch.cash) : (ch.cleanCash > 0 ? Math.round(ch.cleanCash) : 0);
      const remainAfter = Math.round((state.cash || 0) - choiceCost);
      const lowCashWarn = choiceCost > 0 && remainAfter < 500
        ? `เหลือ ${Math.max(0, remainAfter).toLocaleString()} บ.`
        : '';

      const fullStr = `${choiceTitle} ${choiceSub}`;
      const isRisky = (ch.heat > 0) || (ch.pageRisk > 0) || (ch.mood < 0) || (ch.moodAll < 0)
        || /เสี่ยง|รอเช้า|เมิน|ปล่อย|ปัด|ไม่จ่าย|ซอง|ยึด|หักเต็ม|อารมณ์ลด|เพจแฉ/.test(fullStr);
      const toneCls = choiceCost > 0 ? 'tone-pay' : (isRisky ? 'tone-danger' : 'tone-safe');

      const btn = h('button', {
        type: 'button',
        class: `event-choice-card ${toneCls}`,
        'data-act': actName,
        'data-idx': idx,
        disabled: !canPick,
      });

      const head = h('div', { class: 'event-choice-head' });
      head.append(
        h('span', { class: 'event-choice-title' }, choiceTitle || rawLabel),
        h('span', { class: 'event-choice-chevron', 'aria-hidden': 'true' }, '›')
      );
      btn.appendChild(head);

      const chipRow = h('div', { class: 'impact-chip-row' });
      const cleanSub = choiceSub.replace(/^\((.*)\)$/, '$1').trim();
      const subParts = cleanSub ? cleanSub.split(/(?:\s*[·/]\s*|,\s*(?!\d{3}\b))/).map((p) => p.trim()).filter(Boolean) : [];
      const hasAmountInSub = choiceCost <= 0 || subParts.some((p) => p.includes(choiceCost.toLocaleString()) || p.includes(String(choiceCost)));
      if (choiceCost > 0 && !hasAmountInSub) {
        chipRow.appendChild(h('span', { class: 'impact-chip is-cost' }, `-${choiceCost.toLocaleString()} บ.`));
      } else if (choiceCost === 0 && choiceGain > 0 && !subParts.some((p) => p.includes(choiceGain.toLocaleString()))) {
        chipRow.appendChild(h('span', { class: 'impact-chip is-good' }, `+${choiceGain.toLocaleString()} บ.`));
      } else if (choiceCost === 0 && subParts.length === 0 && !isAward) {
        chipRow.appendChild(h('span', { class: 'impact-chip is-good' }, 'ฟรี'));
      }
      for (const part of subParts) {
        chipRow.appendChild(h('span', { class: `impact-chip ${classifyImpactChip(part)}` }, part));
      }
      if (lowCashWarn) {
        chipRow.appendChild(h('span', { class: 'impact-chip is-warn' }, `เตือน: ${lowCashWarn}`));
      }
      if (chipRow.childNodes.length > 0) {
        btn.appendChild(chipRow);
      }
      choiceList.appendChild(btn);
    });
    body.appendChild(choiceList);
  } else if (activeKind === 'lifeNotice') {
    const ln = uiState.lifeNotice;
    const titles = {
      marriage: 'ข่าวดีในตึก: แต่งงานรวมห้อง!',
      birth: 'สมาชิกใหม่ในหอพัก!',
      age20: 'ลูกบ้านโตครบ 20 ปี',
      passed: 'ไว้อาลัยลูกบ้านวัย 70 ปี',
      reveal: 'กล้องจับภาพผิดปกติ!',
    };
    titleEl.textContent = titles[ln.kind] || 'ข่าวความเคลื่อนไหวในหอ';
    const card = h('div', { class: 'card-item' });
    card.appendChild(h('p', { class: 'card-desc' }, ln.text));
    body.append(card, h('button', { type: 'button', class: 'btn-primary', 'data-act': 'closeLifeNotice' }, 'รับทราบ'));
  } else if (activeKind === 'monthly') {
    const r = uiState.monthlyReport;
    const reportYear = Math.max(1, Math.floor((Math.max(1, Math.floor(r.week || state.week || 1)) - 1) / WEEKS_PER_YEAR) + 1);
    titleEl.textContent = `สรุปบัญชีเดือนที่ ${r.month} (ปีที่ ${reportYear})`;
    const trend = getMarketTrendInfo(state);
    const ub = r.upkeepBreakdown || computeMonthlyUpkeep(state);
    const card = h('div', { class: 'card-item' });
    const mRow = (lbl, val, cls = '') => {
      const rEl = h('div', { class: 'acct-row' });
      rEl.append(h('span', { class: 'card-desc' }, lbl), h('span', { class: `acct-val ${cls}` }, val));
      return rEl;
    };
    card.append(
      h('span', { class: `trend-chip trend-${trend.kind}` }, `ข่าวซอย 9: ${trend.name} (${trend.effect})`),
      mRow('ค่าเช่าที่เก็บได้', `+${(r.rentTotal || 0).toLocaleString()} บาท`, 'pos'),
      mRow('ส่วนกลางชั้น 1', `+${(r.f1Monthly || 0).toLocaleString()} บาท`, 'pos'),
      mRow('สินบนที่รับรอบนี้', `+${(r.bribeMonthly || 0).toLocaleString()} บาท`, 'shady'),
      mRow('ค่าปรับตามสัญญา', `+${(r.fineMonthly || 0).toLocaleString()} บาท`, 'pos')
    );
    if ((r.soi9Monthly || 0) > 0) card.appendChild(mRow('ร้านในซอย 9', `+${r.soi9Monthly.toLocaleString()} บาท`, 'pos'));
    const breakdown = h('div', { class: 'deduction-breakdown' });
    breakdown.appendChild(h('div', { class: 'deduction-breakdown-head' }, `รายละเอียดรายจ่ายรวม: -${(r.upkeep || 0).toLocaleString()} บาท`));
    const floorLbl = (ub.floorProgressiveUpkeep || 0) > 0
      ? `ค่าดูแลตึก (รวมชั้น F3+ ${(ub.floorProgressiveUpkeep || 0).toLocaleString()})`
      : 'ค่าดูแลโครงสร้างตึก';
    breakdown.append(
      mRow(floorLbl, `-${(ub.floorUpkeep || 0).toLocaleString()} บาท`, 'neg'),
      mRow('ค่าดูแลห้องพัก', `-${(ub.roomBaseUpkeep ?? ub.roomUpkeep ?? 0).toLocaleString()} บาท`, 'neg')
    );
    if ((ub.basementUpkeep || 0) > 0) {
      breakdown.appendChild(mRow('ค่าดูแลชั้นใต้ดิน B2-B3', `-${ub.basementUpkeep.toLocaleString()} บาท`, 'neg'));
    }
    if ((ub.furnUpkeep || 0) > 0) {
      breakdown.appendChild(mRow('ค่าดูแลเฟอร์นิเจอร์', `-${ub.furnUpkeep.toLocaleString()} บาท`, 'neg'));
    }
    if ((ub.hiddenRoommateUpkeep || 0) > 0) {
      breakdown.appendChild(mRow('ค่าน้ำไฟคนแอบหารห้อง', `-${ub.hiddenRoommateUpkeep.toLocaleString()} บาท`, 'neg'));
    }
    if ((ub.soi9Upkeep || 0) > 0) {
      breakdown.appendChild(mRow('ค่าดูแลร้านในซอย 9', `-${ub.soi9Upkeep.toLocaleString()} บาท`, 'neg'));
    }
    breakdown.appendChild(mRow('ค่าซ่อมบำรุงพื้นฐาน', `-${(ub.repairCost || 0).toLocaleString()} บาท`, 'neg'));
    if ((ub.seasonSurcharge || 0) > 0) {
      breakdown.appendChild(mRow('ค่าไฟหน้าร้อน (+12%)', `-${ub.seasonSurcharge.toLocaleString()} บาท`, 'neg'));
    }
    if ((ub.mutatorSurcharge || 0) > 0) {
      breakdown.appendChild(mRow('ค่าบำรุงโหมดท้าทาย', `-${ub.mutatorSurcharge.toLocaleString()} บาท`, 'neg'));
    }
    if ((r.staffMonthly || 0) > 0) {
      breakdown.appendChild(mRow('ค่าจ้างพนักงาน (หักรายสัปดาห์แล้ว)', `-${r.staffMonthly.toLocaleString()} บาท`, 'neg'));
    }
    if ((r.eventExpenseMonthly || 0) > 0) {
      breakdown.appendChild(mRow('ค่าซ่อม/ค่าปรับเหตุการณ์รอบเดือน', `-${r.eventExpenseMonthly.toLocaleString()} บาท`, 'neg'));
    }
    card.append(
      breakdown,
      h('p', { class: 'card-title' }, `สุทธิรอบเดือนนี้: ${(r.netTotal || 0) >= 0 ? '+' : ''}${(r.netTotal || 0).toLocaleString()} บาท`),
      h('p', { class: 'card-desc' }, `ห้องมีผู้เช่า ${r.occupiedRooms}/${r.totalRooms} ห้อง · ค้างจ่าย ${r.unpaidCount} ห้อง`)
    );
    body.append(card);
    const overdueMonthlyCard = buildOverdueRoomsCard(state);
    if (overdueMonthlyCard) body.appendChild(overdueMonthlyCard);
    body.appendChild(h('button', { type: 'button', class: 'btn-primary', 'data-act': 'closeMonthly' }, 'รับทราบ'));
  } else if (activeKind === 'account') {
    const pv = computeMonthlyPreview(state);
    const trend = getMarketTrendInfo(state);
    const season = getSeasonInfo(state.week);
    titleEl.textContent = 'บัญชีรายเดือน';
    if (pv.willShortfall) {
      const warn = h('div', { class: 'alert-banner' });
      warn.appendChild(h('span', {}, `เตือนเงินหอไม่พอจ่ายสิ้นเดือน! (คาดว่าจะขาด ${Math.abs(Math.round(state.cash + pv.netNormal)).toLocaleString()} บาท)`));
      body.appendChild(warn);
    }
    const trendBanner = h('div', { class: 'surface-flat acct-trend-bar' });
    trendBanner.append(
      h('div', { class: 'acct-trend-title' }, `ข่าวซอย 9: ${trend.name}`),
      hIcon('p', { class: 'acct-trend-sub' }, season.icon, `${trend.effect} · ${season.name} (เหลือ ${trend.remainWeeks} ส.)`, 14)
    );
    body.appendChild(trendBanner);

    const cashHero = h('div', { class: 'surface-flat acct-cash-hero' });
    cashHero.append(
      h('span', { class: 'acct-cash-label' }, 'เงินหอปัจจุบัน'),
      h('strong', { class: 'acct-cash-val' }, `${Math.round(state.cash || 0).toLocaleString()} บาท`)
    );
    body.appendChild(cashHero);

    const card = h('div', { class: 'card-item acct-ledger-card' });
    const kvMoney = (lbl, rawAmount, kind = 'pos') => {
      const n = Math.round(Number(rawAmount) || 0);
      const rEl = h('div', { class: 'kv-row' });
      let text = '0 บาท';
      let valCls = 'kv-val is-zero';
      if (n !== 0) {
        if (kind === 'neg') {
          text = `-${Math.abs(n).toLocaleString()} บาท`;
          valCls = 'kv-val is-neg';
        } else if (kind === 'shady') {
          text = `+${Math.abs(n).toLocaleString()} บาท`;
          valCls = 'kv-val shady';
        } else if (kind === 'signed') {
          text = `${n > 0 ? '+' : '-'}${Math.abs(n).toLocaleString()} บาท`;
          valCls = n > 0 ? 'kv-val is-pos' : 'kv-val is-neg';
        } else {
          text = `+${Math.abs(n).toLocaleString()} บาท`;
          valCls = 'kv-val is-pos';
        }
      }
      rEl.append(h('span', { class: 'kv-label' }, lbl), h('span', { class: valCls }, text));
      return rEl;
    };

    const incomeTotal = Math.round((pv.rentTotal || 0) + (pv.f1Monthly || 0) + (pv.soi9Monthly || 0));
    const incomeSection = h('div', { class: 'acct-section' });
    incomeSection.append(
      h('div', { class: 'acct-section-head is-income' }, `หมวดรายรับประจำเดือน: ${incomeTotal > 0 ? `+${incomeTotal.toLocaleString()}` : '0'} บาท`),
      kvMoney('ค่าเช่าฐาน + เฟอร์นิเจอร์', pv.rentTotal, 'pos'),
      kvMoney('รายได้ส่วนกลางชั้น 1 (4 สัปดาห์)', pv.f1Monthly, 'pos'),
      ...((pv.soi9Monthly || 0) > 0 ? [kvMoney('ร้านในซอย 9 (4 สัปดาห์)', pv.soi9Monthly, 'pos')] : []),
      kvMoney(`สินบนรายเดือน (${pv.activeBribeRooms} ห้อง)`, pv.bribeProjected, 'shady')
    );

    const ub = pv.upkeep || {};
    const expenseTotal = Math.round(Number(ub.total || 0) + Number(pv.staffMonthly || 0));
    const breakdown = h('div', { class: 'acct-section deduction-breakdown' });
    breakdown.appendChild(h('div', { class: 'acct-section-head is-expense' }, `หมวดรายจ่ายประจำเดือน: ${expenseTotal > 0 ? `-${expenseTotal.toLocaleString()}` : '0'} บาท`));
    const floorLbl = (ub.floorProgressiveUpkeep || 0) > 0
      ? `ค่าดูแลตึก (รวมชั้น F3+ ${(ub.floorProgressiveUpkeep || 0).toLocaleString()})`
      : 'ค่าดูแลโครงสร้างตึก';
    breakdown.append(
      kvMoney(floorLbl, ub.floorUpkeep || 0, 'neg'),
      kvMoney('ค่าดูแลห้องพัก', ub.roomBaseUpkeep ?? ub.roomUpkeep ?? 0, 'neg')
    );
    if ((ub.basementUpkeep || 0) > 0) {
      breakdown.appendChild(kvMoney('ค่าดูแลชั้นใต้ดิน B2-B3', ub.basementUpkeep, 'neg'));
    }
    if ((ub.furnUpkeep || 0) > 0) {
      breakdown.appendChild(kvMoney('ค่าดูแลเฟอร์นิเจอร์', ub.furnUpkeep, 'neg'));
    }
    if ((ub.hiddenRoommateUpkeep || 0) > 0) {
      breakdown.appendChild(kvMoney('ค่าน้ำไฟคนแอบหารห้อง', ub.hiddenRoommateUpkeep, 'neg'));
    }
    if ((ub.soi9Upkeep || 0) > 0) {
      breakdown.appendChild(kvMoney('ค่าดูแลร้านในซอย 9', ub.soi9Upkeep, 'neg'));
    }
    breakdown.appendChild(kvMoney('ค่าซ่อมบำรุงพื้นฐาน', ub.repairCost || 0, 'neg'));
    if ((ub.seasonSurcharge || 0) > 0) {
      breakdown.appendChild(kvMoney('ค่าไฟหน้าร้อน (+12%)', ub.seasonSurcharge, 'neg'));
    }
    if ((ub.mutatorSurcharge || 0) > 0) {
      breakdown.appendChild(kvMoney('ค่าบำรุงโหมดท้าทาย', ub.mutatorSurcharge, 'neg'));
    }
    if ((pv.staffMonthly || 0) > 0) {
      breakdown.appendChild(kvMoney('ค่าจ้างพนักงาน (4 สัปดาห์)', pv.staffMonthly, 'neg'));
    }

    const netBox = h('div', { class: 'acct-net-box' });
    netBox.append(
      kvMoney('คงเหลือสุทธิ (ไม่รวมสินบน)', pv.netNormal, 'signed'),
      kvMoney('คงเหลือสุทธิ (รวมสินบน)', pv.netWithBribe, 'signed')
    );

    card.append(incomeSection, breakdown);
    body.appendChild(card);
    stickyFooter = netBox;

    const riskCard = h('div', { class: 'surface-flat acct-scrutiny-card' });
    riskCard.append(
      h('span', { class: 'card-title' }, 'ยอดสินบนสะสม & แนวโน้มเพ่งเล็ง'),
      kvMoney('ยอดสินบนค้างตรวจ (เสี่ยงโดนยึด 50–80%)', state.bribePool || 0, 'shady')
    );
    const heatRow = h('div', { class: 'kv-row' });
    const heatProj = Number(pv.heatPerWeekProjected || 0);
    heatRow.append(
      h('span', { class: 'kv-label' }, 'เพ่งเล็งคาดการณ์จากสินบน'),
      h('span', { class: heatProj > 0 ? 'kv-val is-neg' : 'kv-val is-zero' }, heatProj > 0 ? `+${heatProj}% / สัปดาห์` : '0% / สัปดาห์')
    );
    riskCard.appendChild(heatRow);
    body.appendChild(riskCard);
    const overdueAcctCard = buildOverdueRoomsCard(state);
    if (overdueAcctCard) body.appendChild(overdueAcctCard);
  } else if (activeKind === 'scrutiny') {
    titleEl.textContent = 'โดนเพ่งเล็ง';
    const pv = computeMonthlyPreview(state);
    const activePop = Object.values(state.persons || {}).filter((p) => p.status === 'active').length;
    const trendInfo = getMarketTrendInfo(state);

    const buildScrutinyMeter = (pct, thresholdText) => {
      const clamped = Math.max(0, Math.min(100, Math.round(pct || 0)));
      const fillState = clamped >= 75 ? 'is-danger' : (clamped >= 50 ? 'is-warn' : '');
      const row = h('div', { class: 'scrutiny-meter-row' });
      const track = h('div', { class: 'meter-track' });
      const fill = h('div', { class: `meter-fill${fillState ? ` ${fillState}` : ''}` });
      fill.style.width = `${clamped}%`;
      track.append(fill, h('span', { class: 'meter-threshold', 'aria-hidden': 'true' }));
      row.append(track, h('span', { class: 'meter-threshold-label' }, thresholdText));
      return row;
    };

    const kvRow = (lbl, val, stateCls = 'is-zero') => {
      const rEl = h('div', { class: 'kv-row' });
      rEl.append(h('span', { class: 'kv-label' }, lbl), h('span', { class: `kv-val ${stateCls}` }, val));
      return rEl;
    };

    // 1. Police (สายตรวจ) metrics
    const policePct = Math.round(state.heat || 0);
    const policeLvl = policePct >= 75 ? 'warn' : (policePct >= 50 ? 'caution' : 'ok');
    const policeStatus = policePct >= 75 ? 'อันตราย! เสี่ยงสายตรวจบุก' : (policePct >= 50 ? 'เริ่มถูกจับตามอง' : 'สงบเรียบร้อย');
    const heatDecay = 1.35 + Math.min(0.6, activePop * 0.02);
    const policeNetTrend = Number((pv.heatPerWeekProjected - heatDecay).toFixed(1));
    const bribeRooms = Object.values(state.rooms || {}).filter((r) => {
      if (!r.householdId) return false;
      return Boolean(state.households?.[r.householdId]?.shadyDealActive);
    }).sort(compareRoomsByFloorSlot);

    const policeCard = h('div', { class: `card-item scrutiny-card ${policeLvl === 'ok' ? '' : policeLvl}` });
    const pTop = h('div', { class: 'card-top' });
    pTop.append(
      hIcon('span', { class: 'card-title' }, 'police', 'ฝั่งตำรวจ (สายตรวจ)', 18),
      h('span', { class: `scrutiny-pct ${policeLvl}` }, `${policePct}%`)
    );

    const policeTrendLabel = `${policeNetTrend >= 0 ? '+' : ''}${policeNetTrend}% / สัปดาห์${trendInfo.id === 'crackdown_week' ? ' (กวดขัน ×2)' : ''}`;
    const bribePoolAmt = Math.round(state.bribePool || 0);
    policeCard.append(
      pTop,
      buildScrutinyMeter(policePct, '75% บุกตรวจ'),
      h('p', { class: 'card-desc scrutiny-status-line' }, `สถานะ: ${policeStatus}`),
      kvRow('แนวโน้ม/สัปดาห์', policeTrendLabel, policeNetTrend > 0 ? 'is-neg' : (policeNetTrend < 0 ? 'is-pos' : 'is-zero')),
      kvRow('ยอดสินบนค้างตรวจ', `${bribePoolAmt.toLocaleString()} บาท`, bribePoolAmt > 0 ? 'shady' : 'is-zero'),
      kvRow('ห้องที่กำลังรับสินบน', `${bribeRooms.length} ห้อง`, bribeRooms.length > 0 ? 'shady' : 'is-zero')
    );

    if (bribeRooms.length > 0) {
      const scList = h('div', { class: 'scrutiny-shortcut-list' });
      for (const r of bribeRooms) {
        const hh = state.households?.[r.householdId];
        const head = hh ? state.persons?.[hh.memberIds[0]] : null;
        scList.appendChild(h('button', {
          type: 'button',
          class: 'btn-shady',
          'data-act': 'openRoom',
          'data-room-id': r.id,
          'data-tab': 'occupants',
        }, `เข้าห้อง F${r.floor}-ช่อง ${r.slot + 1} (${head?.name || 'ผู้เช่า'}) →`));
      }
      policeCard.appendChild(scList);
    } else {
      policeCard.appendChild(h('p', { class: 'card-desc scrutiny-empty-note' }, 'ไม่มีห้องที่เปิดดีลรับสินบนในตอนนี้'));
    }
    body.appendChild(policeCard);

    // 2. Press (เพจแฉ) metrics
    const pressPct = Math.round(state.pageRisk || 0);
    const pressLvl = pressPct >= 75 ? 'warn' : (pressPct >= 50 ? 'caution' : 'ok');
    const pressStatus = pressPct >= 75 ? 'อันตราย! เสี่ยงโดนเพจแฉ' : (pressPct >= 50 ? 'เริ่มมีเสียงบ่นในตึก' : 'ชื่อเสียงหอปกติ');

    const chem = evaluateBuildingChemistry(state);
    let rawChemDelta = 0;
    let frictionRooms = 0;
    for (const mod of Object.values(chem.roomModifiers || {})) {
      if (mod.pageRiskDelta) rawChemDelta += mod.pageRiskDelta;
      if (mod.pageRiskDelta > 0) frictionRooms += 1;
    }
    const clampedChem = Math.max(-1.5, Math.min(1.8, rawChemDelta));

    let bribePressGain = 0;
    for (const r of bribeRooms) {
      const hh = state.households?.[r.householdId];
      for (const pid of hh?.memberIds || []) {
        const p = state.persons?.[pid];
        if (p && p.status === 'active' && hasActiveSecretTrait(p)) {
          const sm = getSecretTraitMeta(p.secretTrait);
          if (sm?.kind === 'shady') bribePressGain += (Number(sm.pageRiskPerWeek) || 1.5) * 0.6;
        }
      }
    }

    const f1 = state.floors?.[0];
    let f1PressReduce = 0;
    if (f1 && Array.isArray(f1.amenities)) {
      f1.amenities.forEach((aId, idx) => {
        if (!aId) return;
        const tier = getF1AmenityTier(aId, Number(f1.amenityLevels?.[idx]) || 1);
        if (tier?.pageRiskReduce) f1PressReduce += Number(tier.pageRiskReduce) || 0;
      });
    }
    const pageDecay = 0.85 + Math.min(0.45, activePop * 0.018);
    const pressNetTrend = Number((clampedChem + bribePressGain - f1PressReduce - pageDecay).toFixed(1));

    const chats = Array.isArray(state.chats) ? state.chats : [];
    const pendingComplaints = chats.filter((m) => m.kind === 'complaint' && (!m.read || m.escalated)).length;
    const escalatedCount = chats.filter((m) => m.kind === 'complaint' && m.escalated).length;
    const roomsByOrder = Object.values(state.rooms || {}).sort(compareRoomsByFloorSlot);
    const wornRooms = roomsByOrder.filter((r) => (r.wearScore || 0) >= 3);
    const hauntedRooms = roomsByOrder.filter((r) => r.legacy === 'haunted');
    const listRooms = (rooms) => (rooms.length === 0
      ? 'ไม่มี'
      : `${rooms.slice(0, 6).map((r) => formatRoomNumber(r)).join(', ')}${rooms.length > 6 ? ` และอีก ${rooms.length - 6} ห้อง` : ''}`);

    const pressCard = h('div', { class: `card-item scrutiny-card ${pressLvl === 'ok' ? '' : pressLvl}` });
    const nTop = h('div', { class: 'card-top' });
    nTop.append(
      hIcon('span', { class: 'card-title' }, 'press', 'ฝั่งนักข่าว (เพจแฉ)', 18),
      h('span', { class: `scrutiny-pct ${pressLvl}` }, `${pressPct}%`)
    );

    const pressTrendLabel = `${pressNetTrend >= 0 ? '+' : ''}${pressNetTrend}% / สัปดาห์`;
    const complaintSummary = escalatedCount > 0
      ? `${pendingComplaints} เรื่อง (เหวี่ยงรอบสอง ${escalatedCount})`
      : `${pendingComplaints} เรื่อง`;
    pressCard.append(
      nTop,
      buildScrutinyMeter(pressPct, '75% เพจแฉ'),
      h('p', { class: 'card-desc scrutiny-status-line' }, `สถานะ: ${pressStatus}`),
      kvRow('แนวโน้ม/สัปดาห์', pressTrendLabel, pressNetTrend > 0 ? 'is-neg' : (pressNetTrend < 0 ? 'is-pos' : 'is-zero')),
      kvRow('แชทฟ้องค้างในตึก', complaintSummary, pendingComplaints > 0 ? 'is-neg' : 'is-zero'),
      kvRow('ห้องเคมีตีกัน', `${frictionRooms} ห้อง`, frictionRooms > 0 ? 'is-neg' : 'is-zero'),
      kvRow('ห้องโทรม', listRooms(wornRooms), wornRooms.length > 0 ? 'is-neg' : 'is-zero'),
      kvRow('ห้องประวัติเสีย', listRooms(hauntedRooms), hauntedRooms.length > 0 ? 'is-neg' : 'is-zero'),
      ...(wornRooms.length + hauntedRooms.length > 0 ? [
        h('p', { class: 'card-desc' }, [
          wornRooms.length > 0 ? 'ห้องโทรมแก้ด้วย "รีโนเวททาสีตึกใหญ่"' : '',
          hauntedRooms.length > 0 ? 'ห้องประวัติเสียแก้ด้วย "ทำบุญตึก" หรือติดยันต์ในห้องนั้น' : '',
        ].filter(Boolean).join(' · ')),
        h('button', { type: 'button', class: 'btn btn-ghost', 'data-act': 'openBuilding', 'data-tab': 'structure' }, 'ไปหน้าซ่อมตึก'),
      ] : []),
      h('button', {
        type: 'button',
        class: 'btn btn-sage btn-primary-teal',
        'data-act': 'openChat',
      }, 'ไปดูแชทนิติ')
    );
    body.appendChild(pressCard);
  } else if (activeKind === 'pokdeng') {
    const quota = getPokDengQuota(state);
    const session = modal.session || null;
    const selectedBet = POKDENG_BETS.includes(Number(modal.bet)) ? Number(modal.bet) : POKDENG_BETS[0];
    const minReserve = selectedBet * POKDENG_RESERVE_MULT;
    const canAfford = (state.cash || 0) >= minReserve;
    titleEl.textContent = 'วงป็อกเด้งหลังห้อง';

    const renderCardEl = (card, hidden = false) => {
      if (hidden) {
        return h('div', { class: 'pd-card is-back', 'aria-label': 'ไพ่คว่ำ' });
      }
      const isRed = card.color === 'red';
      const cardEl = h('div', { class: `pd-card is-face${isRed ? ' is-red' : ''}`, 'data-card-id': card.id });
      const mkCorner = (pos) => {
        const c = h('span', { class: `pd-card-corner ${pos}` });
        c.append(document.createTextNode(card.rank), createSuitIcon(card.suit, 14, 'pd-corner-suit'));
        return c;
      };
      cardEl.append(
        mkCorner('top-left'),
        createSuitIcon(card.suit, 26, 'pd-center-suit'),
        mkCorner('bottom-right')
      );
      return cardEl;
    };

    const table = h('div', { class: `pd-table pokdeng-table${session?.raided ? ' is-raided' : ''}` });
    const topBar = h('div', { class: 'card-top pokdeng-topbar' });
    topBar.append(
      h('span', { class: 'pd-score-pill' }, `โควตา ${quota.used}/${quota.max} ตา`),
      h('span', { class: 'pd-score-pill' }, `เงินหอ ${(state.cash || 0).toLocaleString()} บ.`)
    );
    table.appendChild(topBar);

    if (session?.raided) {
      const raidBanner = h('div', { class: 'pokdeng-raid-banner', 'data-pokdeng-raid': 'true' });
      raidBanner.append(
        h('strong', {}, 'วงแตก! สายตรวจเคาะประตู!'),
        h('p', { class: 'card-desc' }, session.dealerLine || 'เก็บไพ่ซ่อนใต้เตียงด่วน!')
      );
      table.appendChild(raidBanner);
    }

    const dealerZone = h('div', { class: 'pokdeng-zone pokdeng-dealer-zone' });
    const dealerHead = h('div', { class: 'pokdeng-zone-head' });
    dealerHead.append(
      h('span', { class: 'pd-zone-title' }, session?.dealer ? `เจ้ามือ: ${session.dealer.name}` : 'เจ้ามือ: ลูกบ้านสายสุ่ม'),
      session?.phase === 'settled' && session.dealerEval
        ? h('span', { class: `pd-score-pill${session.dealerEval.isPok ? ' is-pok' : ''}` }, session.dealerEval.label)
        : h('span', { class: 'pd-score-pill' }, session ? 'รอเปิดไพ่' : 'พร้อมแจกไพ่')
    );
    dealerZone.appendChild(dealerHead);
    const dealerCardsRow = h('div', { class: 'pd-hand' });
    if (session) {
      const hideDealer = session.phase === 'playing';
      for (const c of session.dealerCards) dealerCardsRow.appendChild(renderCardEl(c, hideDealer));
    } else {
      dealerCardsRow.append(renderCardEl(null, true), renderCardEl(null, true));
    }
    dealerZone.appendChild(dealerCardsRow);
    if (session?.dealerLine && !session.raided) {
      dealerZone.appendChild(h('p', { class: 'pokdeng-speech' }, `"${session.dealerLine}"`));
    }
    table.appendChild(dealerZone);

    const playerZone = h('div', { class: 'pokdeng-zone pokdeng-player-zone' });
    const playerHead = h('div', { class: 'pokdeng-zone-head' });
    playerHead.append(
      h('span', { class: 'pd-zone-title' }, 'ไพ่นิติ (ฝั่งเรา)'),
      session?.playerEval
        ? h('span', { class: `pd-score-pill${session.playerEval.isPok ? ' is-pok' : ''}`, 'data-pokdeng-label': session.playerEval.label }, session.playerEval.label)
        : h('span', { class: 'pd-score-pill' }, 'เลือกเดิมพันแล้วแจกไพ่')
    );
    playerZone.appendChild(playerHead);
    const playerCardsRow = h('div', { class: 'pd-hand' });
    if (session) {
      for (const c of session.playerCards) playerCardsRow.appendChild(renderCardEl(c, false));
    } else {
      playerCardsRow.append(renderCardEl(null, true), renderCardEl(null, true));
    }
    playerZone.appendChild(playerCardsRow);
    if (session?.phase === 'settled') {
      const resLabel = session.outcome === 'win'
        ? `นิติชนะ! +${(session.netDelta || 0).toLocaleString()} บ.`
        : (session.outcome === 'push'
          ? 'ชนเสมอ (คืนทุน)'
          : `เจ้ามือกิน ${Math.abs(session.netDelta || 0).toLocaleString()} บ.`);
      playerZone.appendChild(h('p', { class: 'pd-outcome-line', 'data-pokdeng-outcome': session.outcome }, resLabel));
    }
    table.appendChild(playerZone);

    // Bet selector (when idle or settled)
    if (!session || session.phase === 'settled') {
      table.appendChild(h('div', { class: 'pd-bet-label' }, 'เดิมพันต่อตา:'));
      const betBar = h('div', { class: 'pd-bet-row' });
      for (const b of POKDENG_BETS) {
        const isSel = selectedBet === b;
        betBar.appendChild(h('button', {
          type: 'button',
          class: `pd-bet-btn${isSel ? ' is-selected' : ''}`,
          'data-act': 'pokDengBetSelect',
          'data-bet': String(b),
          'aria-pressed': String(isSel),
        }, `${b} บ.`));
      }
      table.appendChild(betBar);
      if (!canAfford) {
        table.appendChild(h('p', { class: 'pd-reserve-warn' }, `ต้องมีเงินสำรองอย่างน้อย ${minReserve.toLocaleString()} บ. เผื่อโดนเด้ง`));
      }
    }
    body.appendChild(table);

    const footerFrag = document.createDocumentFragment();
    if (session && session.phase === 'playing') {
      footerFrag.append(
        h('button', { type: 'button', class: 'btn btn-sage pd-act-main', 'data-act': 'pokDengDraw' }, 'จั่วเพิ่ม'),
        h('button', { type: 'button', class: 'btn btn-neutral pd-act-sub', 'data-act': 'pokDengStand' }, 'อยู่แค่นี้')
      );
    } else {
      footerFrag.append(
        h('button', {
          type: 'button',
          class: 'btn btn-action pd-act-main',
          'data-act': 'pokDengDeal',
          'data-bet': String(selectedBet),
          disabled: quota.remaining <= 0 || !canAfford || Boolean(session?.raided),
        }, quota.remaining <= 0 ? 'ครบโควตาสัปดาห์นี้แล้ว' : (session ? `เล่นตาใหม่ (${selectedBet} บ.)` : `แจกไพ่ (${selectedBet} บ.)`)),
        h('button', { type: 'button', class: 'btn btn-neutral pd-act-sub', 'data-act': 'pokDengClose' }, 'เลิกวง')
      );
    }
    stickyFooter = footerFrag;
    stickyFooterRow = true;
  } else if (activeKind === 'mamaCup') {
    const quota = getMamaCupQuota(state);
    const session = modal.session || null;
    const selectedRecipe = MAMA_CUP_RECIPES.find((r) => r.id === modal.recipeId) || MAMA_CUP_RECIPES[0];
    const selectedRecipeId = selectedRecipe.id;
    titleEl.textContent = 'ศึกต้มมาม่าชิงค่าน้ำฟรี';

    const potRecipeMap = { egg_lava: 'egg', cheese_bomb: 'cheese', secret_broth: 'tomyum' };
    const potRecipe = potRecipeMap[session?.recipeId || selectedRecipeId] || 'egg';
    const potStage = session?.outcome || 'idle';
    const recipeMetaMap = {
      egg_lava: {
        tagline: 'สายชัวร์ ชนะง่าย หอมไข่เยิ้ม',
        risk: { label: 'เสี่ยงต่ำ', cls: 'is-good' },
        reward: { label: 'คูปอง +100 บ.', cls: 'is-info' },
      },
      cheese_bomb: {
        tagline: 'สายจัดหนัก ชีสยืดเต็มหม้อ',
        risk: { label: 'เสี่ยงกลาง', cls: 'is-warn' },
        reward: { label: 'ลุ้น +180 บ.', cls: 'is-info' },
      },
      secret_broth: {
        tagline: 'สายแซ่บ รสเด็ด เสี่ยงเส้นอืด',
        risk: { label: 'เสี่ยงสูง', cls: 'is-cost' },
        reward: { label: 'ลุ้นใหญ่ +280 บ.', cls: 'is-warn' },
      },
    };

    const wrap = h('div', { class: 'mama-shell mama-cup-table', 'data-mama-cup': 'true' });
    const topBar = h('div', { class: 'card-top mama-cup-topbar' });
    topBar.append(
      hIcon('span', { class: 'card-title' }, 'mama_cup', 'เลือกสูตรลับลงหม้อ!', 18),
      h('span', { class: 'impact-chip is-good' }, `โควตา ${quota.used}/${quota.max}`)
    );
    wrap.appendChild(topBar);

    const stageBox = h('div', { class: 'mama-stage' });
    stageBox.appendChild(h('span', { class: 'mama-stage-badge' }, `สูตร: ${selectedRecipe.name}`));
    const potWrap = h('div', { class: 'mama-pot-wrap' });
    potWrap.appendChild(createMamaPotSvg(potRecipe, potStage));
    stageBox.appendChild(potWrap);
    if (session) {
      stageBox.appendChild(h('span', { class: 'mama-stamp', 'data-mama-outcome': session.outcome }, session.stamp));
    }
    wrap.appendChild(stageBox);

    if (session) {
      const resBox = h('div', { class: 'surface-flat mama-cup-result', 'data-mama-outcome': session.outcome });
      const rTop = h('div', { class: 'card-top' });
      rTop.append(
        h('span', { class: 'card-title' }, `${session.dishName} (${session.score}/100 แต้ม)`),
        h('span', { class: `impact-chip ${session.outcome === 'win_chef' ? 'is-warn' : 'is-good'}` }, session.stamp)
      );
      const rewardBits = [`อารมณ์ +${session.moodDelta} ทั้งตึก`];
      if (session.pageRiskDelta < 0) rewardBits.push(`เพจแฉ ${session.pageRiskDelta}%`);
      if (session.heatDelta < 0) rewardBits.push(`เพ่งเล็ง ${session.heatDelta}%`);
      if (session.waterBonus > 0) rewardBits.push(`คูปองค่าน้ำ +${session.waterBonus} บ.`);
      resBox.append(
        rTop,
        h('p', { class: 'card-desc' }, session.cookingLine),
        h('p', { class: 'card-desc' }, session.desc),
        h('p', { class: 'card-desc note-line' }, `ผลตอบแทนสายขาว: ${rewardBits.join(' · ')}`)
      );
      wrap.appendChild(resBox);
    }

    const recipeList = h('div', { class: 'mama-recipe-list' });
    for (const r of MAMA_CUP_RECIPES) {
      const isSel = selectedRecipeId === r.id;
      const meta = recipeMetaMap[r.id] || recipeMetaMap.egg_lava;
      const btn = h('button', {
        type: 'button',
        class: `mama-recipe-card${isSel ? ' is-selected' : ''}`,
        'data-act': 'mamaCupSelect',
        'data-recipe-id': r.id,
        'aria-pressed': String(isSel),
      });
      const iconBox = h('span', { class: 'mama-recipe-icon', 'aria-hidden': 'true' });
      iconBox.appendChild(createMamaRecipeIcon(r.id, 32));

      const bodyCol = h('div', { class: 'mama-recipe-body' });
      const chipRow = h('div', { class: 'impact-chip-row' });
      chipRow.append(
        h('span', { class: `impact-chip ${meta.risk.cls}` }, meta.risk.label),
        h('span', { class: `impact-chip ${meta.reward.cls}` }, meta.reward.label)
      );
      bodyCol.append(
        h('strong', { class: 'mama-recipe-name' }, r.name),
        h('span', { class: 'mama-recipe-sub' }, meta.tagline),
        chipRow
      );

      btn.append(iconBox, bodyCol);
      if (isSel) {
        const chk = h('span', { class: 'mama-selected-check', 'aria-hidden': 'true' });
        chk.appendChild(createUiIcon('check', 14));
        btn.appendChild(chk);
      }
      recipeList.appendChild(btn);
    }
    wrap.appendChild(recipeList);
    body.appendChild(wrap);

    stickyFooter = h('button', {
      type: 'button',
      class: 'btn btn-action mama-cook-btn',
      'data-act': 'mamaCupCook',
      'data-recipe-id': selectedRecipeId,
      disabled: quota.remaining <= 0,
    }, quota.remaining <= 0 ? 'ครบโควตาสัปดาห์นี้แล้ว' : 'เปิดเตาต้มเลย!');
    stickyFooterRow = true;
  } else if (activeKind === 'chat') {
    const activeChatTab = modal.tab === 'records' ? 'records' : (modal.tab === 'dm' ? 'dm' : 'group');
    const list = Array.isArray(state.chats) ? state.chats : (state.chatNotices || []);
    const recordMsgs = list.filter((m) => isChatRecordNotice(m));
    const dmMsgs = list.filter((m) => !isChatRecordNotice(m) && resolveChatChannel(m) === 'dm');
    const groupMsgs = list.filter((m) => !isChatRecordNotice(m) && resolveChatChannel(m) !== 'dm');
    const dmPendingCount = dmMsgs.filter((m) => isChatThreadUnresolved(state, [m])).length;
    const overdueRooms = getOverdueRentRooms(state).filter((item) => {
      if (item.hasPendingDefer) return false;
      return !dmMsgs.some((m) => m.kind === 'rent_defer' && m.actionState === 'pending' && m.roomId === item.roomId);
    });
    const activeResidentsCount = Object.values(state.persons || {}).filter((p) => p && p.status === 'active').length;
    const groupMemberCount = Math.max(1, activeResidentsCount + 1);
    const groupReadCount = Math.max(1, Math.min(activeResidentsCount, 99));
    titleEl.textContent = `กรุ๊ป${getDormDisplayName(state)} (${groupMemberCount})`;

    const formatLineTime = (seedKey, offsetMin = 0) => {
      let hash = 0;
      const k = String(seedKey || 'msg');
      for (let i = 0; i < k.length; i += 1) hash = ((hash * 31) + k.charCodeAt(i)) % 360;
      const totalMin = (18 * 60 + 5 + hash + offsetMin) % (24 * 60);
      const hh = String(Math.floor(totalMin / 60)).padStart(2, '0');
      const mm = String(totalMin % 60).padStart(2, '0');
      return `${hh}:${mm}`;
    };

    const createDormStickerEl = (stickerKey) => {
      if (typeof window !== 'undefined' && window.__nlfhChatStickers && typeof window.__nlfhChatStickers[stickerKey] === 'function') {
        const customNode = window.__nlfhChatStickers[stickerKey]();
        if (customNode) return customNode;
      }
      const isOk = stickerKey === 'ok';
      const meta = isOk
        ? { label: 'โอเคเลย!', fill: '#FFF2C6', ribbon: '#E89B3C', badge: '#2A727E' }
        : { label: 'ขอบคุณมาก!', fill: '#E4F6D8', ribbon: '#4E9448', badge: '#D95C66' };
      const wrap = h('div', { class: 'line-sticker-badge chat-sticker-wrap', 'data-sticker': stickerKey });
      const svgNS = 'http://www.w3.org/2000/svg';
      const mk = (tag, attrs) => {
        const el = document.createElementNS(svgNS, tag);
        for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, String(v));
        return el;
      };
      // Die-cut paper sticker (96x96, thick white paper backing, zero rectangular button frame)
      const svg = mk('svg', { viewBox: '0 0 96 96', width: 96, height: 96, 'aria-label': meta.label });
      // White die-cut backing silhouette
      svg.append(
        mk('circle', { cx: 48, cy: 40, r: 28, fill: '#FFFDF7', stroke: '#FFFDF7', 'stroke-width': 8 }),
        mk('rect', { x: 8, y: 56, width: 80, height: 26, rx: 13, fill: '#FFFDF7', stroke: '#FFFDF7', 'stroke-width': 6 }),
        // Main sticker circle & cute paper-cut face/emblem
        mk('circle', { cx: 48, cy: 40, r: 26, fill: meta.fill, stroke: '#22303D', 'stroke-width': 2.2 }),
        // Rosy cheeks
        mk('circle', { cx: 36, cy: 44, r: 4, fill: '#F4A2A8', opacity: 0.7 }),
        mk('circle', { cx: 60, cy: 44, r: 4, fill: '#F4A2A8', opacity: 0.7 }),
        // Happy eyes
        mk('path', { d: 'M36 37 Q40 32 44 37', fill: 'none', stroke: '#22303D', 'stroke-width': 2.4, 'stroke-linecap': 'round' }),
        mk('path', { d: 'M52 37 Q56 32 60 37', fill: 'none', stroke: '#22303D', 'stroke-width': 2.4, 'stroke-linecap': 'round' }),
        // Smile
        mk('path', { d: 'M42 45 Q48 51 54 45', fill: 'none', stroke: '#22303D', 'stroke-width': 2.4, 'stroke-linecap': 'round' }),
        // Top-right paper sparkle/heart accent
        isOk
          ? mk('path', { d: 'M72 16 L74.5 22 L80.5 24.5 L74.5 27 L72 33 L69.5 27 L63.5 24.5 L69.5 22 Z', fill: '#F2C14E', stroke: '#FFFDF7', 'stroke-width': 2 })
          : mk('path', { d: 'M74 28 L68 22 C65.8 19.8 66.2 16.5 68.8 15.4 C70.8 14.5 72.8 15.4 74 17.2 C75.2 15.4 77.2 14.5 79.2 15.4 C81.8 16.5 82.2 19.8 80 22 Z', fill: '#D95C66', stroke: '#FFFDF7', 'stroke-width': 2 }),
        // Ribbon banner for caption
        mk('rect', { x: 10, y: 58, width: 76, height: 22, rx: 11, fill: meta.ribbon, stroke: '#22303D', 'stroke-width': 2 })
      );
      const txt = mk('text', {
        x: 48,
        y: 73.5,
        'text-anchor': 'middle',
        fill: '#FFFDF7',
        'font-size': 13.5,
        'font-weight': 700,
      });
      txt.textContent = meta.label;
      svg.appendChild(txt);
      wrap.appendChild(svg);
      return wrap;
    };

    const shell = h('div', { class: 'line-chat-shell', 'data-chat-tab': activeChatTab });

    // Layer 2: Thin underline LINE-style 3-tab bar
    const chatTabs = h('div', { class: 'line-chat-tabs', role: 'tablist', 'aria-label': 'แท็บแชทนิติ' });
    const dmBadgeTotal = dmPendingCount + overdueRooms.length;
    const mkTabBtn = (tabId, label, showDot = false) => {
      const btn = h('button', {
        type: 'button',
        role: 'tab',
        'aria-selected': String(activeChatTab === tabId),
        class: `line-tab-btn${activeChatTab === tabId ? ' is-active' : ''}`,
        'data-act': 'openChat',
        'data-tab': tabId,
      });
      btn.appendChild(h('span', { class: 'line-tab-label' }, label));
      if (showDot) btn.appendChild(h('span', { class: 'line-dot', 'aria-hidden': 'true' }));
      return btn;
    };
    chatTabs.append(
      mkTabBtn('group', `กลุ่ม (${groupMsgs.length})`, groupMsgs.some((m) => isChatThreadUnresolved(state, [m]))),
      mkTabBtn('dm', `ส่วนตัว (${dmBadgeTotal > 0 ? dmBadgeTotal : dmMsgs.length})`, dmBadgeTotal > 0),
      mkTabBtn('records', `โน้ต (${recordMsgs.length})`, false)
    );
    shell.appendChild(chatTabs);

    // Layer 3: Collapsible Pinned Announcement Bar (Major Event)
    if (state.majorEvent && state.majorEvent.id) {
      const mev = state.majorEvent;
      const isLottery = mev.id === 'lottery_frenzy';
      const isShareCircle = mev.id === 'share_circle';
      const isWhiteEvent = mev.id === 'pha_pa_unity' || mev.id === 'alley_market';
      const whiteIcon = mev.id === 'pha_pa_unity' ? 'pha_pa' : 'alley_market';
      const isPinnedOpen = modal.pinnedOpen !== undefined ? Boolean(modal.pinnedOpen) : Boolean(mev.pendingChoice);

      const pinWrap = h('div', {
        class: `line-pin-wrap${isPinnedOpen ? ' is-open' : ''}`,
        'data-major-event-id': mev.id,
        ...(isLottery && mev.outcome ? { 'data-lottery-outcome': mev.outcome } : {}),
        ...(isShareCircle && mev.outcome ? { 'data-share-outcome': mev.outcome } : {}),
        ...(isWhiteEvent && mev.outcome ? { 'data-white-outcome': mev.outcome } : {}),
      });
      const pinBar = h('button', {
        type: 'button',
        class: 'line-pin-bar',
        'data-act': 'toggleChatPinned',
        'aria-expanded': String(isPinnedOpen),
      });
      const pinLeft = h('span', { class: 'line-pin-left' });
      pinLeft.appendChild(createUiIcon(isWhiteEvent ? whiteIcon : 'warn', 16));
      pinLeft.appendChild(h('span', { class: 'line-pin-title' }, `ประกาศ: ${mev.title} (ส.${mev.stage || 1}/${mev.maxStages || 2})`));
      if (mev.pendingChoice) pinLeft.appendChild(h('span', { class: 'line-dot', 'aria-hidden': 'true' }));
      pinBar.append(pinLeft, h('span', { class: 'line-pin-caret', 'aria-hidden': 'true' }, isPinnedOpen ? '▲' : '▼'));
      pinWrap.appendChild(pinBar);

      if (isPinnedOpen) {
        const pinDrop = h('div', {
          class: `line-pin-dropdown major-event-card${isLottery ? ' is-lottery-ticket' : ''}${isShareCircle ? ' is-share-circle' : ''}${isWhiteEvent ? ' is-white-event is-white-edition' : ''}`,
        });
        if (isLottery && (mev.luckyNumber || mev.drawNumber)) {
          const ticketStrip = h('div', { class: 'lottery-ticket-strip' });
          if (mev.luckyNumber) {
            ticketStrip.appendChild(h('span', { class: 'tag gold', 'data-lottery-lucky': mev.luckyNumber }, `เลขเด็ดงวดนี้: ${mev.luckyNumber}`));
          }
          if (mev.drawNumber) {
            ticketStrip.appendChild(h('span', { class: 'tag shady', 'data-lottery-draw': mev.drawNumber }, `เลขที่ออก: ${mev.drawNumber}`));
          }
          pinDrop.appendChild(ticketStrip);
        } else if (isShareCircle && mev.hostRoomId) {
          const shareStrip = h('div', { class: 'lottery-ticket-strip share-circle-strip' });
          shareStrip.appendChild(h('span', { class: 'tag gold', 'data-share-host': mev.hostRoomId }, `ท้าวแชร์: ห้อง ${mev.hostRoomId}`));
          if (mev.shareForfeited) {
            shareStrip.appendChild(h('span', { class: 'tag shady' }, 'นิติหลุดวง (เงินไม่พองวด 2)'));
          } else if ((mev.sharePaid || 0) > 0) {
            shareStrip.appendChild(h('span', { class: 'tag' }, `นิติส่งแล้ว ${(mev.sharePaid || 0).toLocaleString()} บ.`));
          }
          pinDrop.appendChild(shareStrip);
        } else if (isWhiteEvent && (mev.hostRoomId || (mev.marketIncome || 0) > 0)) {
          const whiteStrip = h('div', { class: 'lottery-ticket-strip white-event-strip' });
          if (mev.hostRoomId) {
            const roomLabel = mev.hostRoomNo || formatRoomNumber(state, mev.hostRoomId);
            whiteStrip.appendChild(h('span', { class: 'tag gold', 'data-white-host': mev.hostRoomId }, `เจ้าภาพ: ห้อง ${roomLabel}`));
          }
          if ((mev.marketIncome || 0) > 0) {
            whiteStrip.appendChild(h('span', { class: 'tag sage' }, `ค่าแผงถูกกฎหมาย +${(mev.marketIncome || 0).toLocaleString()} บ.`));
          }
          pinDrop.appendChild(whiteStrip);
        }
        pinDrop.append(h('p', { class: 'card-desc' }, mev.desc || ''));
        if (mev.pendingChoice) {
          const choices = getMajorEventChoices(state, mev.id);
          const mBtns = h('div', { class: 'major-event-actions' });
          for (const ch of choices) {
            mBtns.appendChild(h('button', {
              type: 'button',
              class: ch.cls || 'btn-ghost',
              'data-act': 'resolveMajorEvent',
              'data-choice-id': ch.id,
              disabled: ch.cost > 0 && state.cash < ch.cost,
            }, ch.label));
          }
          pinDrop.appendChild(mBtns);
        } else if (mev.summary) {
          pinDrop.appendChild(hIcon('p', { class: 'card-desc note-line' }, 'check', `ผลดำเนินการ: ${mev.summary}`, 14));
        }
        if (isLottery) {
          const betBox = h('div', { class: 'lottery-bet-box' });
          if (mev.playerBet && mev.playerBet.tierId) {
            const b = mev.playerBet;
            const modeLabel = b.mode === 'underground' ? 'ฝากโพยเจ้ามือ' : 'สลากหน้าซอย';
            const statusLabel = b.result === 'won'
              ? `ถูกเต็มๆ! +${(b.wonAmount || 0).toLocaleString()} บ.`
              : (b.result === 'scammed'
                ? 'โดนเจ้ามือชิ่ง!'
                : (b.result === 'lost' ? 'โดนกินเรียบ' : 'รอออกบ่ายสามครึ่ง'));
            betBox.appendChild(h('p', { class: 'card-desc note-line', 'data-lottery-bet-result': b.result },
              `โพยนิติ: เลข ${b.number} · ${modeLabel} (${(b.cost || 0).toLocaleString()} บ.) → ${statusLabel}`));
          } else if ((mev.stage || 1) === 1) {
            betBox.appendChild(h('p', { class: 'card-desc note-line' }, 'นิติจะลงขันลุ้นด้วยไหม? (จำกัด 1 โพยต่องวด):'));
            const betBtns = h('div', { class: 'major-event-actions lottery-bet-actions' });
            for (const opt of getLotteryBetOptions(state)) {
              betBtns.appendChild(h('button', {
                type: 'button',
                class: opt.mode === 'underground' ? 'btn-ghost' : 'btn-primary',
                'data-act': 'placeLotteryBet',
                'data-bet-tier': opt.id,
                disabled: opt.disabled,
              }, opt.label));
            }
            betBox.appendChild(betBtns);
          }
          if (betBox.childNodes.length > 0) pinDrop.appendChild(betBox);
        }
        pinWrap.appendChild(pinDrop);
      }
      shell.appendChild(pinWrap);
    }

    const occupiedCount = Object.values(state.rooms || {}).filter((r) => r && r.householdId).length;
    const pdQuota = occupiedCount > 0 ? getPokDengQuota(state) : { used: 0, max: 0, remaining: 0 };
    const mcQuota = occupiedCount > 0 ? getMamaCupQuota(state) : { used: 0, max: 0, remaining: 0 };

    const resolveSenderInfo = (m) => {
      if (m.meta?.personId && state.persons?.[m.meta.personId]) {
        const p = state.persons[m.meta.personId];
        return { look: p.look || null, mood: p.mood >= 70 ? 'happy' : 'main', isChild: p.age < 15, name: p.name };
      }
      if (m.roomId && state.rooms?.[m.roomId]?.householdId) {
        const hh = state.households?.[state.rooms[m.roomId].householdId];
        const head = hh ? state.persons?.[hh.memberIds[0]] : null;
        if (head) return { look: head.look || null, mood: head.mood >= 70 ? 'happy' : (m.escalated ? 'angry' : 'main'), isChild: head.age < 15, name: head.name };
      }
      const cleanName = String(m.senderName || '').replace(/\s*\([^)]*\)\s*/g, '').trim();
      if (cleanName) {
        const matched = Object.values(state.persons || {}).find((p) => p && p.name === cleanName);
        if (matched) return { look: matched.look || null, mood: matched.mood >= 70 ? 'happy' : 'main', isChild: matched.age < 15, name: matched.name };
      }
      return { look: null, mood: m.escalated ? 'angry' : 'main', isChild: false, name: cleanName || 'ลูกบ้าน' };
    };

    const formatSenderTitle = (m) => {
      const base = String(m.senderName || 'ลูกบ้าน').trim();
      if (m.roomId && state.rooms?.[m.roomId]) {
        const rNo = formatRoomNumber(state, m.roomId);
        if (rNo && !base.includes(rNo)) return `${base} · ห้อง ${rNo}`;
      }
      return base;
    };

    const NEIGHBOR_EXCUSES = [
      'ขอโทษทีจ้า เดี๋ยวเบาให้เลย นึกว่าห้องไม่ทะลุกัน',
      'ไม่ได้ตั้งใจให้ดังขนาดนั้นนะ เดี๋ยวเก็บของให้เรียบร้อย',
      'โห แค่เปิดคลอเบา ๆ เองนะ เดี๋ยวลดลงให้อีกนิดก็ได้',
      'เข้าใจแล้วจ้า เดี๋ยวคืนนี้จะระวังให้มากกว่าเดิม',
    ];

    const kindBadgeMeta = {
      complaint: { label: 'แจ้งปัญหา', icon: 'warn' },
      gossip: { label: 'สายข่าวกระซิบ', icon: 'gossip' },
      praise: { label: 'ลูกบ้านชม', icon: 'sparkle' },
      rent_defer: { label: 'ขอผัดค่าเช่า', icon: 'chat' },
      move_threat: { label: 'โวยย้ายห้อง', icon: 'warn' },
      reveal: { label: 'จับโป๊ะ', icon: 'gossip' },
      fine: { label: 'ค่าปรับ', icon: 'check' },
      note: { label: 'บันทึกคำให้การ', icon: 'quest' },
      interview: { label: 'สัมภาษณ์', icon: 'quest' },
      notice: { label: 'แจ้งเตือนระบบ', icon: 'building' },
      info: { label: 'แจ้งเตือน', icon: 'chat' },
      crisis: { label: 'ด่วน', icon: 'warn' },
      quest: { label: 'คำขอพิเศษ', icon: 'quest' },
      alumni_visit: { label: 'ศิษย์เก่าแวะเยี่ยม', icon: 'alumni' },
      zone_drama: { label: 'เหตุเฉพาะโซน', icon: 'warn' },
      legacy_drama: { label: 'ประวัติห้อง', icon: 'quest' },
    };

    const resolveChatBadgeMeta = (m) => {
      if (m.escalated) return { label: 'เหวี่ยงรอบสอง!', icon: 'warn' };
      const mText = String(m.text || '');
      const mMeta = m.meta && typeof m.meta === 'object' ? m.meta : {};
      const zEvId = String(mMeta.zoneEventId || '');
      if (
        m.kind === 'zone_drama'
        && (zEvId === 'zone_furn_aquarium_condo' || mMeta.tone === 'positive' || mText.includes('ตู้ปลาคริสตัล') || mText.includes('บรรยากาศหออบอุ่น'))
      ) {
        return { label: 'เรื่องดีในหอ', icon: 'sparkle' };
      }
      if (
        m.kind === 'legacy_drama'
        && mMeta.legacyType !== 'cross_gen'
        && (mMeta.tone === 'positive' || mText.includes('อบอุ่นใจ') || mText.includes('(+2)'))
      ) {
        return { label: 'มงคลประจำห้อง', icon: 'sparkle' };
      }
      if (
        (m.kind === 'complaint' && m.chemId === 'laundry_vibe')
        || (m.kind === 'info' && (mMeta.subKind === 'rain_leak' || mText.includes('ฝนตกหนัก') || mText.includes('ซึม')))
        || (m.kind === 'zone_drama' && (['zone_f1_malfunction', 'zone_r_solar_birds', 'zone_b1_workshop_tools'].includes(zEvId)
          || mText.includes('ตู้ส่วนกลางชั้น 1 รวน')
          || mText.includes('แผงโซลาร์เซลล์')
          || mText.includes('คลังช่าง B1')))
      ) {
        return { label: 'งานดูแลอาคาร', icon: 'building' };
      }
      if (m.kind === 'info' && (mMeta.subKind === 'rent_default' || mText.includes('ค้างไว้ก่อน') || mText.includes('เบี้ยว'))) {
        return { label: 'ค้างชำระ', icon: 'warn' };
      }
      if (m.kind === 'zone_drama' && m.zoneId) {
        return { label: `โซน ${m.zoneId}`, icon: 'warn' };
      }
      return kindBadgeMeta[m.kind] || { label: 'แจ้งเตือน', icon: 'chat' };
    };

    const mkQuestShortcutSpec = (m) => {
      const qType = m.meta?.questType || '';
      if (qType === 'quest_keycard') {
        const qFloor = Math.max(2, Math.floor(Number(m.meta?.floor) || 2));
        return { label: `ไปติดคีย์การ์ด F${qFloor}`, attrs: { 'data-act': 'openBuilding', 'data-tab': 'structure' }, cls: 'btn-sage line-shortcut-btn' };
      }
      if (qType === 'quest_noodle') {
        return { label: 'ไปตั้งตู้บะหมี่ F1', attrs: { 'data-act': 'openBuilding', 'data-tab': 'communal', 'data-zone': 'F1' }, cls: 'btn-sage line-shortcut-btn' };
      }
      if (qType === 'quest_ac' && m.roomId && state.rooms?.[m.roomId]) {
        return { label: 'ไปติดแอร์ห้องนี้', attrs: { 'data-act': 'openRoom', 'data-room-id': m.roomId, 'data-tab': 'furniture' }, cls: 'btn-sage line-shortcut-btn' };
      }
      return null;
    };

    // Quick Reply bar state (populated for active/selected thread)
    let quickReplyContext = null;

    if (activeChatTab === 'group' || activeChatTab === 'dm') {
      const isDm = activeChatTab === 'dm';
      let visibleMsgs = isDm ? dmMsgs : groupMsgs;
      let selectedOverdueItem = null;

      // DM Avatar Strip (horizontal 1-on-1 switcher)
      if (isDm) {
        const contactsMap = new Map();
        const getDmContactKey = (m) => (m.roomId ? `room:${m.roomId}` : (m.meta?.personId ? `p:${m.meta.personId}` : `name:${m.senderName || m.id}`));
        for (const m of dmMsgs) {
          const key = getDmContactKey(m);
          const pending = isChatThreadUnresolved(state, [m]);
          if (!contactsMap.has(key)) {
            const info = resolveSenderInfo(m);
            const roomLabel = m.roomId && state.rooms?.[m.roomId] ? formatRoomNumber(state, m.roomId) : '';
            contactsMap.set(key, {
              key,
              name: info.name || m.senderName || 'ลูกบ้าน',
              roomLabel,
              look: info.look,
              mood: info.mood,
              isChild: info.isChild,
              hasPending: pending,
              msgs: [m],
              overdue: null,
            });
          } else {
            const entry = contactsMap.get(key);
            entry.msgs.push(m);
            if (pending) entry.hasPending = true;
          }
        }
        for (const item of overdueRooms) {
          const key = `room:${item.roomId}`;
          if (!contactsMap.has(key)) {
            const room = state.rooms?.[item.roomId];
            const hh = room?.householdId ? state.households?.[room.householdId] : null;
            const head = hh ? state.persons?.[hh.memberIds[0]] : null;
            const roomLabel = formatRoomNumber(state, item.roomId) || `F${item.floor}-${item.slot + 1}`;
            contactsMap.set(key, {
              key,
              name: head?.name || item.memberNames[0] || 'ผู้เช่า',
              roomLabel,
              look: head?.look || null,
              mood: 'angry',
              isChild: head ? head.age < 15 : false,
              hasPending: true,
              msgs: [],
              overdue: item,
            });
          } else {
            const entry = contactsMap.get(key);
            entry.overdue = item;
            entry.hasPending = true;
          }
        }

        const contacts = Array.from(contactsMap.values()).sort((a, b) => Number(b.hasPending) - Number(a.hasPending));
        if (contacts.length > 0) {
          const activeDmKey = (modal.selectedDmKey && contactsMap.has(modal.selectedDmKey))
            ? modal.selectedDmKey
            : contacts[0].key;
          const activeContact = contactsMap.get(activeDmKey);
          visibleMsgs = activeContact ? activeContact.msgs : [];
          selectedOverdueItem = activeContact?.overdue || null;

          const strip = h('div', { class: 'line-dm-strip', role: 'tablist', 'aria-label': 'รายชื่อแชทส่วนตัว' });
          for (const c of contacts) {
            const chip = h('button', {
              type: 'button',
              role: 'tab',
              'aria-selected': String(c.key === activeDmKey),
              class: `line-dm-chip${c.key === activeDmKey ? ' is-selected' : ''}`,
              'data-act': 'selectDmThread',
              'data-dm-key': c.key,
            });
            const avWrap = h('span', { class: 'line-dm-avatar' });
            avWrap.appendChild(createBustSvg(c.look, c.mood, c.isChild));
            if (c.hasPending) avWrap.appendChild(h('span', { class: 'line-dot line-dm-dot', 'aria-hidden': 'true' }));
            const shortName = String(c.name || '').split(/\s+/)[0] || 'ลูกบ้าน';
            chip.append(
              avWrap,
              h('span', { class: 'line-dm-name' }, c.roomLabel ? `${shortName}·${c.roomLabel}` : shortName)
            );
            strip.appendChild(chip);
          }
          shell.appendChild(strip);
        }
      }

      // Layer 4: Scrollable Retro LINE Chat Viewport (#849EB8)
      const chatScroll = h('div', { class: 'line-chat-scroll chat-scroll-area' });

      const buildQuickReplySpec = (th) => {
        const primary = th.msgs[0];
        const items = [];
        for (const m of th.msgs) {
          if (m.kind === 'rent_defer' && m.actionState === 'pending') {
            items.push(
              { label: 'ให้ผัด 1 ส.', sub: 'อารมณ์ +5', cls: 'btn-sage', attrs: { 'data-act': 'replyRentDefer', 'data-chat-id': m.id, 'data-rent-act': 'defer' } },
              { label: 'ปรับ +250', sub: 'อารมณ์ -8', cls: 'btn-primary', attrs: { 'data-act': 'replyRentDefer', 'data-chat-id': m.id, 'data-rent-act': 'fine' } },
              { label: 'เก็บทันที', sub: 'เพจแฉ +4%', cls: 'btn-ghost', attrs: { 'data-act': 'replyRentDefer', 'data-chat-id': m.id, 'data-rent-act': 'ultimatum' } }
            );
          } else if (m.kind === 'quest') {
            if (m.actionState === 'pending') {
              items.push(
                { label: 'รับคำขอ', icon: 'check', cls: 'btn-sage', attrs: { 'data-act': 'acceptQuest', 'data-chat-id': m.id } },
                { label: 'ปฏิเสธ', cls: 'btn-ghost', attrs: { 'data-act': 'declineQuest', 'data-chat-id': m.id } }
              );
            } else if (m.actionState === 'accepted') {
              const sc = mkQuestShortcutSpec(m);
              if (sc) items.push(sc);
            }
          }
        }
        const actionSpecs = getChatActionSpecs(state, primary);
        const toneClassMap = { positive: 'btn-sage', warm: 'btn-warm', danger: 'btn-primary', neutral: 'btn-ghost' };
        for (const spec of actionSpecs) {
          items.push({
            label: spec.label,
            sub: spec.effectText || '',
            cls: toneClassMap[spec.tone] || 'btn-ghost',
            disabled: Boolean(spec.disabled),
            title: spec.disabledReason || '',
            attrs: { 'data-act': 'replyJuristicChat', 'data-chat-id': primary.id, 'data-reply-act': spec.id },
          });
        }
        const firstSource = th.msgs.find((x) => x.sourceRoomId && state.rooms?.[x.sourceRoomId])?.sourceRoomId || null;
        const firstCaller = th.msgs.find((x) => x.roomId && state.rooms?.[x.roomId] && x.roomId !== firstSource)?.roomId || null;
        if (firstSource) {
          items.push({ label: 'ดูห้องต้นเรื่อง', icon: 'building', cls: 'btn-ghost', attrs: { 'data-act': 'openRoom', 'data-room-id': firstSource } });
        }
        if (firstCaller) {
          items.push({ label: primary.kind === 'gossip' ? 'ดูห้องสายข่าว' : 'ดูห้อง', icon: 'building', cls: 'btn-ghost', attrs: { 'data-act': 'openRoom', 'data-room-id': firstCaller } });
        }
        return {
          threadId: primary.id,
          senderLabel: formatSenderTitle(primary),
          items,
        };
      };

      if (visibleMsgs.length === 0 && !selectedOverdueItem) {
        const emptyPill = h('div', { class: 'line-empty-state' });
        emptyPill.appendChild(h('p', { class: 'line-date-capsule' }, isDm
          ? 'ยังไม่มีแชทส่วนตัวค้างอยู่'
          : 'กรุ๊ปหอยังเงียบสงบ ยังไม่มีใครทักมา'));
        chatScroll.appendChild(emptyPill);
      } else {
        if (selectedOverdueItem && visibleMsgs.length === 0) {
          const rNo = formatRoomNumber(state, selectedOverdueItem.roomId) || `F${selectedOverdueItem.floor}-${selectedOverdueItem.slot + 1}`;
          chatScroll.appendChild(h('div', { class: 'line-date-capsule' }, `ห้อง ${rNo} · ค้างค่าเช่า ${selectedOverdueItem.arrears} เดือน`));
          const noticeRow = h('div', { class: 'line-sys-note', 'data-role': 'dm-overdue-quick-chase' });
          noticeRow.appendChild(h('p', { class: 'line-sys-text' },
            `ค้างยอด ${selectedOverdueItem.rent.toLocaleString()} บ./เดือน กดปุ่มด้านล่างเพื่อทักทวงค่าเช่าแบบ 1 ต่อ 1`));
          chatScroll.appendChild(noticeRow);
          quickReplyContext = {
            threadId: `overdue:${selectedOverdueItem.roomId}`,
            senderLabel: `ห้อง ${rNo}`,
            items: [
              { label: 'ทักทวงค่าเช่า', icon: 'warn', cls: 'btn-primary', attrs: { 'data-act': 'chaseRentDm', 'data-room-id': selectedOverdueItem.roomId } },
              { label: 'ดูห้อง', icon: 'building', cls: 'btn-ghost', attrs: { 'data-act': 'openRoom', 'data-room-id': selectedOverdueItem.roomId } },
            ],
          };
        }

        const threads = [];
        const threadMap = new Map();
        for (const m of visibleMsgs) {
          const forceSingle = ['quest', 'rent_defer', 'alumni_visit'].includes(m.kind);
          const anchorRoom = m.sourceRoomId || m.roomId || null;
          const prof = getChatActionProfile(m);
          const tKey = !forceSingle && anchorRoom ? `${m.week}:${anchorRoom}:${prof}` : null;
          if (tKey && threadMap.has(tKey)) {
            threadMap.get(tKey).msgs.push(m);
          } else {
            const entry = { key: tKey || m.id, msgs: [m] };
            threads.push(entry);
            if (tKey) threadMap.set(tKey, entry);
          }
        }

        const { pendingThreads, resolvedThreads } = partitionChatThreads(state, threads);
        const orderedThreads = [...pendingThreads, ...resolvedThreads];

        // Choose which thread owns the bottom Quick Reply bar
        const actionableThreads = orderedThreads.filter((th) => buildQuickReplySpec(th).items.length > 0);
        const activeThread = actionableThreads.find((th) => th.msgs[0]?.id === modal.selectedThreadId)
          || pendingThreads[0]
          || actionableThreads[0]
          || null;
        if (activeThread) {
          quickReplyContext = buildQuickReplySpec(activeThread);
        }

        let lastRenderedWeek = null;

        const renderLineThread = (th, isPending) => {
          const primary = th.msgs[0];
          const isSelected = Boolean(quickReplyContext && quickReplyContext.threadId === primary.id);
          const isSysNotice = isSystemChatNotice(primary);
          const threadStatus = isSysNotice
            ? null
            : (primary.threadStatus || (['complaint', 'gossip', 'move_threat', 'reveal', 'crisis', 'zone_drama', 'legacy_drama'].includes(primary.kind) ? 'pending' : null));

          if (primary.week && primary.week !== lastRenderedWeek) {
            lastRenderedWeek = primary.week;
            chatScroll.appendChild(h('div', { class: 'line-date-capsule' }, `สัปดาห์ที่ ${primary.week}`));
          }

          const threadAttrs = {
            class: `line-thread chat-thread${isPending ? ' is-pending' : ' is-resolved'}${isSelected ? ' is-focused' : ''}`,
            'data-thread-id': primary.id,
            'data-thread-status': threadStatus || '',
          };
          if (!isDm && actionableThreads.length > 1) {
            threadAttrs['data-act'] = 'selectGroupThread';
          }
          const threadBox = h('div', threadAttrs);

          for (const m of th.msgs) {
            const senderInfo = resolveSenderInfo(m);
            const bMeta = resolveChatBadgeMeta(m);
            const baseTime = formatLineTime(m.id || m.text, 0);

            const row = h('div', { class: 'line-msg line-msg-left' });
            const av = h('div', { class: 'line-avatar bust-chat' });
            av.appendChild(createBustSvg(senderInfo.look, senderInfo.mood, senderInfo.isChild));

            const col = h('div', { class: 'line-msg-col' });
            col.appendChild(h('div', { class: 'line-sender-name' }, formatSenderTitle(m)));

            const bubWrap = h('div', { class: 'line-bubble-row' });
            const bubble = h('div', { class: `line-bubble line-bubble-tenant${m.escalated ? ' is-escalated' : ''}` });

            const tagRow = h('div', { class: 'line-bubble-tags' });
            tagRow.appendChild(hIcon('span', { class: `line-mini-tag${m.escalated ? ' is-warn' : ''}` }, bMeta.icon, bMeta.label, 12));
            if (m.kind === 'quest' && Number(m.meta?.rewardCash || 0) > 0) {
              tagRow.appendChild(h('span', { class: 'line-mini-tag is-bonus' }, `+${Math.round(Number(m.meta.rewardCash || 1000)).toLocaleString()} บ.`));
            }
            bubble.append(tagRow, h('p', { class: 'line-bubble-text' }, m.text));

            const metaCol = h('div', { class: 'line-meta-col' });
            metaCol.appendChild(h('span', { class: 'line-time' }, baseTime));

            bubWrap.append(bubble, metaCol);
            col.appendChild(bubWrap);

            const hasInteractiveReplies = Array.isArray(m.replies) && m.replies.length > 0;
            const buildQuestDeadlinePill = () => {
              const dl = m.meta?.deadlineWeek || (m.week + 4);
              const remain = Math.max(0, dl - state.week);
              const dlText = m.actionState === 'completed'
                ? 'ทำคำขอสำเร็จแล้ว รับโบนัสเรียบร้อย'
                : (m.actionState === 'expired'
                  ? 'คำขอหมดเวลาแล้ว'
                  : (m.actionState === 'declined'
                    ? 'ปฏิเสธคำขอนี้แล้ว'
                    : (m.actionState === 'pending' && remain <= 0
                      ? 'รับคำขอแล้วมีเวลาทำ 4 สัปดาห์'
                      : `เดดไลน์ ส.${dl} · เหลือ ${remain} สัปดาห์`)));
              return hIcon('div', { class: 'line-deadline-pill' }, m.actionState === 'completed' ? 'check' : 'warn', dlText, 12);
            };
            const showDeadlineAfterReplies = m.kind === 'quest' && hasInteractiveReplies && m.actionState === 'accepted';
            if (m.kind === 'quest' && !showDeadlineAfterReplies) {
              col.appendChild(buildQuestDeadlinePill());
            }

            row.append(av, col);
            threadBox.appendChild(row);

            // Short neighbor reply bubble for complaint threads before interactive replies
            if (!hasInteractiveReplies && m.kind === 'complaint' && m.sourceRoomId && state.rooms?.[m.sourceRoomId]?.householdId) {
              const srcRoom = state.rooms[m.sourceRoomId];
              const srcHh = state.households?.[srcRoom.householdId];
              const srcHead = srcHh ? state.persons?.[srcHh.memberIds[0]] : null;
              if (srcHead) {
                const rRow = h('div', { class: 'line-msg line-msg-left line-msg-sub' });
                const rAv = h('div', { class: 'line-avatar' });
                rAv.appendChild(createBustSvg(srcHead.look || null, srcHh.shadyDealActive ? 'main' : 'sleepy', srcHead.age < 15));
                const rCol = h('div', { class: 'line-msg-col' });
                const rNo = formatRoomNumber(state, srcRoom.id) || `F${srcRoom.floor}-${srcRoom.slot + 1}`;
                rCol.appendChild(h('div', { class: 'line-sender-name' }, `${srcHead.name} · ห้อง ${rNo}`));
                let hashSum = 0;
                const hashKey = `${m.id || ''}:${srcRoom.id}`;
                for (let i = 0; i < hashKey.length; i += 1) hashSum = (hashSum + hashKey.charCodeAt(i)) % 97;
                const excuse = srcHh.shadyDealActive
                  ? 'เรื่องเล็กน้อยน่าเจ้าของหอ โอนค่าดูแลรอบนี้ให้เรียบร้อยแล้วนะ เงียบ ๆ ไว้'
                  : NEIGHBOR_EXCUSES[hashSum % NEIGHBOR_EXCUSES.length];
                const rBubWrap = h('div', { class: 'line-bubble-row' });
                const rBub = h('div', { class: 'line-bubble line-bubble-tenant' });
                rBub.appendChild(h('p', { class: 'line-bubble-text' }, excuse));
                if (srcHh.shadyDealActive) {
                  rBub.appendChild(hIcon('span', { class: 'gc-slip-pill' }, 'shades', 'สลิปสินบนเข้าบัญชีนิติแล้ว', 13));
                }
                const rMeta = h('div', { class: 'line-meta-col' });
                rMeta.appendChild(h('span', { class: 'line-time' }, formatLineTime(hashKey, 2)));
                rBubWrap.append(rBub, rMeta);
                rCol.appendChild(rBubWrap);
                rRow.append(rAv, rCol);
                threadBox.appendChild(rRow);
              }
            }

            // Interactive Juristic (right green bubble + อ่านแล้ว) <-> Tenant / Witness replies
            if (hasInteractiveReplies) {
              m.replies.forEach((rep, rIdx) => {
                const repWeek = Number(rep.week || 0);
                if (repWeek > 0 && repWeek !== lastRenderedWeek) {
                  lastRenderedWeek = repWeek;
                  threadBox.appendChild(h('div', { class: 'line-date-capsule' }, `สัปดาห์ที่ ${repWeek}`));
                }
                const repTime = formatLineTime(`${m.id || ''}:rep:${rIdx}`, (rIdx + 1) * 3);
                if (rep.senderRole === 'juristic') {
                  const jRow = h('div', { class: 'line-msg line-msg-right' });
                  const jMeta = h('div', { class: 'line-meta-col is-right' });
                  jMeta.append(
                    h('span', { class: 'line-read-label' }, isDm ? 'อ่านแล้ว' : `อ่านแล้ว ${groupReadCount}`),
                    h('span', { class: 'line-time' }, repTime)
                  );
                  const jBub = h('div', { class: 'line-bubble line-bubble-juristic' });
                  jBub.appendChild(h('p', { class: 'line-bubble-text' }, rep.text));
                  jRow.append(jMeta, jBub);
                  threadBox.appendChild(jRow);
                } else {
                  const repPerson = rep.personId && state.persons?.[rep.personId] ? state.persons[rep.personId] : null;
                  const isWitness = rep.senderRole === 'witness';
                  const repMood = isWitness
                    ? (rep.tone === 'stir' ? 'angry' : 'happy')
                    : (rep.tone === 'defiant' || rep.tone === 'scrutiny' ? 'angry' : (rep.tone === 'accept' ? 'happy' : 'main'));
                  const tRow = h('div', { class: 'line-msg line-msg-left line-msg-sub' });
                  const tAv = h('div', { class: 'line-avatar' });
                  tAv.appendChild(createBustSvg(repPerson?.look || senderInfo.look, repMood, repPerson ? repPerson.age < 15 : senderInfo.isChild));
                  const tCol = h('div', { class: 'line-msg-col' });
                  tCol.appendChild(h('div', { class: 'line-sender-name' },
                    isWitness ? `${rep.senderName || 'พยานข้างห้อง'} · พยาน` : (rep.senderName || senderInfo.name || 'ลูกบ้าน')));
                  const tBubWrap = h('div', { class: 'line-bubble-row' });
                  const tBub = h('div', { class: 'line-bubble line-bubble-tenant' });
                  tBub.appendChild(h('p', { class: 'line-bubble-text' }, rep.text));
                  if (rep.effectNote) {
                    tBub.appendChild(h('span', { class: 'line-effect-note' }, rep.effectNote));
                  }
                  const tMeta = h('div', { class: 'line-meta-col' });
                  tMeta.appendChild(h('span', { class: 'line-time' }, repTime));
                  tBubWrap.append(tBub, tMeta);
                  tCol.appendChild(tBubWrap);
                  if (rep.sticker) {
                    tCol.appendChild(createDormStickerEl(rep.sticker));
                  }
                  tRow.append(tAv, tCol);
                  threadBox.appendChild(tRow);
                }
              });
              if (showDeadlineAfterReplies) {
                threadBox.appendChild(buildQuestDeadlinePill());
              }
            }
          }

          chatScroll.appendChild(threadBox);
        };

        for (const th of pendingThreads) renderLineThread(th, true);
        if (resolvedThreads.length > 0 && pendingThreads.length > 0) {
          chatScroll.appendChild(h('div', { class: 'line-section-pill is-resolved', 'data-chat-group': 'resolved' }, `คุยจบแล้ว (${resolvedThreads.length})`));
        }
        for (const th of resolvedThreads) renderLineThread(th, false);
      }

      // Natural in-chat minigame invite bubble in Group Chat (when quota remains)
      if (!isDm && occupiedCount > 0 && (pdQuota.remaining > 0 || mcQuota.remaining > 0)) {
        const activePersons = Object.values(state.persons || {}).filter((p) => p && p.status === 'active');
        const hostPerson = activePersons[0] || null;
        if (pdQuota.remaining > 0) {
          const invRow = h('div', { class: 'line-msg line-msg-left line-invite-msg' });
          const av = h('div', { class: 'line-avatar' });
          av.appendChild(createBustSvg(hostPerson?.look || null, 'happy', false));
          const col = h('div', { class: 'line-msg-col' });
          col.appendChild(h('div', { class: 'line-sender-name' }, hostPerson ? `${hostPerson.name} · ชวนกิจกรรมหอ` : 'สายบันเทิงหลังห้อง'));
          const bubWrap = h('div', { class: 'line-bubble-row' });
          const bub = h('div', { class: 'line-bubble line-bubble-tenant line-invite-card' });
          bub.append(
            h('p', { class: 'line-bubble-text' }, 'คืนนี้ตั้งวงหลังห้องนะ ใครมือขึ้นแวะมาแจมได้'),
            h('button', { type: 'button', class: 'btn-ghost line-invite-btn', 'data-act': 'openPokDeng' }, `แอบเข้าวงป๊อกเด้ง (${pdQuota.used}/${pdQuota.max})`)
          );
          const metaCol = h('div', { class: 'line-meta-col' });
          metaCol.appendChild(h('span', { class: 'line-time' }, formatLineTime(`pd:${state.week}`, 10)));
          bubWrap.append(bub, metaCol);
          col.appendChild(bubWrap);
          invRow.append(av, col);
          chatScroll.appendChild(invRow);
        }
        if (mcQuota.remaining > 0) {
          const host2 = activePersons[1] || hostPerson;
          const invRow = h('div', { class: 'line-msg line-msg-left line-invite-msg' });
          const av = h('div', { class: 'line-avatar' });
          av.appendChild(createBustSvg(host2?.look || null, 'happy', false));
          const col = h('div', { class: 'line-msg-col' });
          col.appendChild(h('div', { class: 'line-sender-name' }, host2 ? `${host2.name} · ชวนกิจกรรมหอ` : 'สายหิวดึกชั้นล่าง'));
          const bubWrap = h('div', { class: 'line-bubble-row' });
          const bub = h('div', { class: 'line-bubble line-bubble-tenant line-invite-card is-white-edition' });
          bub.append(
            h('p', { class: 'line-bubble-text' }, 'ดึกนี้เปิดหม้อต้มมาม่าชิงค่าน้ำฟรี ใครหิวลงมาเจอกัน!'),
            hIcon('button', { type: 'button', class: 'btn-sage line-invite-btn', 'data-act': 'openMamaCup' }, 'mama_cup', `ไปชิมมาม่า (${mcQuota.used}/${mcQuota.max})`, 16)
          );
          const metaCol = h('div', { class: 'line-meta-col' });
          metaCol.appendChild(h('span', { class: 'line-time' }, formatLineTime(`mc:${state.week}`, 15)));
          bubWrap.append(bub, metaCol);
          col.appendChild(bubWrap);
          invRow.append(av, col);
          chatScroll.appendChild(invRow);
        }
      }

      shell.appendChild(chatScroll);

      const isRichOpen = Boolean(modal.richMenuOpen && occupiedCount > 0);

      // Layer 4b: Quick Reply Bar (hidden temporarily while Rich Menu is expanded)
      if (!isRichOpen && quickReplyContext && quickReplyContext.items.length > 0) {
        const qrWrap = h('div', { class: 'line-quick-reply-bar', 'data-reply-thread': quickReplyContext.threadId });
        qrWrap.appendChild(h('div', { class: 'line-qr-context' }, `ตอบกลับ: ${quickReplyContext.senderLabel}`));
        const qrStrip = h('div', { class: 'line-qr-strip' });
        for (const item of quickReplyContext.items) {
          const btnAttrs = {
            type: 'button',
            class: `line-qr-pill ${item.cls || 'btn-ghost'}`,
            ...item.attrs,
          };
          if (item.disabled) btnAttrs.disabled = true;
          if (item.title) btnAttrs.title = item.title;
          const btn = h('button', btnAttrs);
          if (item.icon) btn.appendChild(createUiIcon(item.icon, 15));
          const lblSpan = h('span', { class: 'line-qr-label' }, item.label);
          btn.appendChild(lblSpan);
          if (item.sub) btn.appendChild(h('span', { class: 'line-qr-sub' }, item.sub));
          qrStrip.appendChild(btn);
        }
        qrWrap.appendChild(qrStrip);
        shell.appendChild(qrWrap);
      }

      // Layer 5: Collapsible Rich Menu (LINE OA style)
      if (occupiedCount > 0) {
        const hasQuotaLeft = pdQuota.remaining > 0 || mcQuota.remaining > 0;
        const richWrap = h('div', { class: `line-rich-wrap chat-rich-footer${isRichOpen ? ' is-open' : ''}` });
        const richToggle = h('button', {
          type: 'button',
          class: 'line-rich-toggle',
          'data-act': 'toggleChatRichMenu',
          'aria-expanded': String(isRichOpen),
        });
        const richLeft = h('span', { class: 'line-rich-left' });
        richLeft.appendChild(createUiIcon('chat', 16));
        richLeft.appendChild(h('span', {}, 'เมนูนิติ · กิจกรรมหอ'));
        if (hasQuotaLeft) richLeft.appendChild(h('span', { class: 'line-dot', 'aria-hidden': 'true' }));
        richToggle.append(richLeft, h('span', { class: 'line-pin-caret', 'aria-hidden': 'true' }, isRichOpen ? '▼' : '▲'));
        richWrap.appendChild(richToggle);

        if (isRichOpen) {
          const richGrid = h('div', { class: 'line-rich-grid' });
          const pdTile = h('button', {
            type: 'button',
            class: 'line-rich-tile is-pokdeng',
            'data-act': 'openPokDeng',
            disabled: pdQuota.remaining <= 0,
          });
          const pdIconWrap = h('span', { class: 'line-rich-tile-icon', 'aria-hidden': 'true' });
          pdIconWrap.appendChild(createUiIcon('pokdeng', 26));
          pdTile.append(
            pdIconWrap,
            h('span', { class: 'line-rich-tile-title' }, 'วงป๊อกเด้งหลังห้อง'),
            h('span', { class: 'line-rich-tile-sub' }, pdQuota.remaining > 0 ? `โควตา ${pdQuota.used}/${pdQuota.max} ตา` : 'ครบโควตาสัปดาห์นี้')
          );

          const mcTile = h('button', {
            type: 'button',
            class: 'line-rich-tile is-mama',
            'data-act': 'openMamaCup',
            disabled: mcQuota.remaining <= 0,
          });
          const mcIconWrap = h('span', { class: 'line-rich-tile-icon', 'aria-hidden': 'true' });
          mcIconWrap.appendChild(createUiIcon('mama_cup', 26));
          mcTile.append(
            mcIconWrap,
            h('span', { class: 'line-rich-tile-title' }, 'ศึกต้มมาม่า'),
            h('span', { class: 'line-rich-tile-sub' }, mcQuota.remaining > 0 ? `โควตา ${mcQuota.used}/${mcQuota.max} รอบ` : 'ครบโควตาสัปดาห์นี้')
          );

          richGrid.append(pdTile, mcTile);
          richWrap.appendChild(richGrid);
        }
        shell.appendChild(richWrap);
      }
    } else if (activeChatTab === 'records') {
      // Tab 3: โน้ต (LINE Notes style)
      const notesScroll = h('div', { class: 'line-chat-scroll is-notes' });
      if (recordMsgs.length > 0) {
        const recCard = h('div', { class: 'card-item' });
        recCard.appendChild(hIcon('span', { class: 'card-title' }, 'quest', 'บันทึกคำให้การ ค่าปรับ และแจ้งเตือน', 16));
        for (const m of recordMsgs) {
          const rTop = h('div', { class: 'card-top' });
          const bMeta = kindBadgeMeta[m.kind] || { label: 'บันทึก', icon: 'quest' };
          rTop.append(
            h('span', { class: 'card-title' }, m.senderName ? `${m.senderName} · ส.${m.week}` : `สัปดาห์ที่ ${m.week}`),
            hIcon('span', { class: 'tag' }, bMeta.icon, bMeta.label, 12)
          );
          recCard.append(rTop, h('p', { class: 'card-desc' }, m.text));
        }
        notesScroll.appendChild(recCard);
      }

      const activeNotes = Object.values(state.persons || [])
        .filter((p) => p && p.status === 'active' && Array.isArray(p.interviewNotes) && p.interviewNotes.length > 0);
      if (activeNotes.length > 0) {
        const noteCard = h('div', { class: 'card-item' });
        noteCard.appendChild(hIcon('span', { class: 'card-title' }, 'check', 'คำให้การตอนสัมภาษณ์ (ผู้เช่าปัจจุบัน)', 16));
        for (const p of activeNotes) {
          noteCard.appendChild(h('p', { class: 'card-desc note-line' }, `${p.name}: ${p.interviewNotes.join(' · ')}`));
        }
        notesScroll.appendChild(noteCard);
      }

      const sysCard = h('div', { class: 'card-item' });
      sysCard.appendChild(hIcon('span', { class: 'card-title' }, 'building', 'แจ้งเตือนระบบหอพักล่าสุด', 16));
      const recentLogs = (state.logs || []).slice(0, 12);
      if (recentLogs.length === 0) {
        sysCard.appendChild(h('p', { class: 'card-desc' }, 'ยังไม่มีบันทึกแจ้งเตือนระบบ'));
      } else {
        for (const lg of recentLogs) {
          sysCard.appendChild(h('p', { class: 'card-desc' }, `[ส.${lg.week}] ${lg.text}`));
        }
      }
      notesScroll.appendChild(sysCard);
      shell.appendChild(notesScroll);
    }

    body.appendChild(shell);
  } else if (activeKind === 'milestones') {
    const activeTab = modal.tab === 'missions'
      ? 'missions'
      : (modal.tab === 'book' ? 'book' : 'legend');
    const msStatus = getMilestonesStatus(state);
    const colProg = getCollectionProgress(state);
    const chemMeta = data.chats?.chemistryMeta || [];
    const discovered = new Set(Array.isArray(state.discoveredChemistries) ? state.discoveredChemistries : []);
    titleEl.textContent = activeTab === 'legend'
      ? `สมุดตำนานซอย 9 (${colProg.unlockedCount}/${colProg.totalCount})`
      : (activeTab === 'book'
        ? `สมุดเรื่องในหอ (${discovered.size}/${chemMeta.length || 10})`
        : `ภารกิจเจ้าของหอ (${msStatus.claimedCount}/${msStatus.totalCount})`);

    const tabBar = h('div', { class: 'bldg-tabs legend-top-tabs', role: 'tablist', 'aria-label': 'หมวดสมุดตำนานและภารกิจ' });
    tabBar.append(
      h('button', {
        type: 'button',
        role: 'tab',
        'aria-selected': String(activeTab === 'legend'),
        class: `bldg-tab${activeTab === 'legend' ? ' is-active' : ''}`,
        'data-act': 'openMilestones',
        'data-tab': 'legend',
      }, `สมุดตำนาน (${colProg.unlockedCount}/${colProg.totalCount})`),
      h('button', {
        type: 'button',
        role: 'tab',
        'aria-selected': String(activeTab === 'missions'),
        class: `bldg-tab${activeTab === 'missions' ? ' is-active' : ''}`,
        'data-act': 'openMilestones',
        'data-tab': 'missions',
      }, `ภารกิจ (${msStatus.claimedCount}/${msStatus.totalCount})`),
      h('button', {
        type: 'button',
        role: 'tab',
        'aria-selected': String(activeTab === 'book'),
        class: `bldg-tab${activeTab === 'book' ? ' is-active' : ''}`,
        'data-act': 'openMilestones',
        'data-tab': 'book',
      }, `เรื่องในหอ (${discovered.size}/${chemMeta.length || 10})`)
    );
    body.appendChild(tabBar);

    if (activeTab === 'legend') {
      const catalog = getLegendCatalog();
      const col = state.collection || { tenants: {}, events: {}, titles: {}, relics: {} };
      const equippedRelics = Array.isArray(state.equippedRelics) ? state.equippedRelics : [];
      const guestCol = getGuestCollection(state);
      const subTab = ['tenants', 'events', 'titles', 'relics', 'guests'].includes(modal.subTab) ? modal.subTab : 'tenants';

      // 1. Compact progress + 4-column single-row Milestone Grid
      const progCard = h('div', { class: 'surface-flat legend-progress-card' });
      const pTop = h('div', { class: 'card-top' });
      pTop.append(
        hIcon('span', { class: 'card-title' }, 'trophy', `ปลดแล้ว ${colProg.unlockedCount}/${colProg.totalCount} (${colProg.pct}%)`, 16),
        h('span', { class: colProg.bonuses.legendGoldSign ? 'tag vip-tag' : 'tag' }, colProg.bonuses.legendGoldSign ? 'ป้ายทองตำนานซอย 9' : `ตู้โชว์ ${colProg.maxRelicSlots} ช่อง`)
      );
      const pTrack = h('div', { class: 'meter-track legend-progress-track' });
      const pFill = h('div', { class: 'meter-fill legend-progress-fill' });
      pFill.style.width = `${colProg.pct}%`;
      pTrack.appendChild(pFill);

      const bonusGrid = h('div', { class: 'legend-milestone-grid' });
      const tiers = [
        { pct: '25%', label: '-15% จ้าง', active: colProg.pct >= 25 },
        { pct: '50%', label: 'ตู้ 3 ช่อง', active: colProg.pct >= 50 },
        { pct: '75%', label: 'เช่า +5%', active: colProg.pct >= 75 },
        { pct: '100%', label: 'ป้ายทอง', active: colProg.pct >= 100 },
      ];
      for (const t of tiers) {
        const cell = h('div', { class: t.active ? 'legend-ms-cell is-unlocked' : 'legend-ms-cell' });
        cell.append(
          h('strong', { class: 'legend-ms-pct' }, t.pct),
          h('span', { class: 'legend-ms-label' }, t.label)
        );
        bonusGrid.appendChild(cell);
      }
      progCard.append(pTop, pTrack, bonusGrid);
      body.appendChild(progCard);

      // 2. ตู้โชว์นิติ (2-column or 3-column compact grid; tapping empty jumps to relics)
      const caseCard = h('div', { class: 'card-item relic-case-card' });
      const cTop = h('div', { class: 'card-top' });
      cTop.append(
        hIcon('span', { class: 'card-title' }, 'sparkle', `ตู้โชว์นิติ (ติดตั้งแล้ว ${equippedRelics.length}/${colProg.maxRelicSlots} ช่อง)`, 15)
      );
      caseCard.appendChild(cTop);
      const slotsWrap = h('div', {
        class: 'relic-slots-grid',
        'data-cols': String(colProg.maxRelicSlots),
      });
      for (let i = 0; i < colProg.maxRelicSlots; i += 1) {
        const rid = equippedRelics[i] || null;
        const rMeta = rid ? (catalog.relics || []).find((r) => r && r.id === rid) : null;
        if (rMeta) {
          const sCard = h('div', { class: 'relic-slot-card is-filled' });
          sCard.append(
            h('div', { class: 'relic-slot-name' }, rMeta.name),
            h('p', { class: 'relic-slot-effect' }, rMeta.effectText),
            h('button', {
              type: 'button',
              class: 'btn btn-ghost relic-slot-btn',
              'data-act': 'unequipRelic',
              'data-relic-id': rMeta.id,
            }, 'ถอดออก')
          );
          slotsWrap.appendChild(sCard);
        } else {
          const emptyBtn = h('button', {
            type: 'button',
            class: 'surface-flat relic-slot-card is-empty',
            'data-act': 'openLegendSubTab',
            'data-sub-tab': 'relics',
          });
          emptyBtn.append(
            h('span', { class: 'relic-slot-empty-title' }, `ช่อง ${i + 1}: ว่าง`),
            h('span', { class: 'relic-slot-empty-sub' }, 'แตะเลือกของตกค้าง')
          );
          slotsWrap.appendChild(emptyBtn);
        }
      }
      caseCard.appendChild(slotsWrap);
      body.appendChild(caseCard);

      // 3. 2x2 Category Grid + Highlighted Full-Width Guest CTA
      const subTabsDef = [
        { id: 'tenants', label: 'ลูกบ้าน' },
        { id: 'events', label: 'เหตุการณ์' },
        { id: 'titles', label: 'ฉายา' },
        { id: 'relics', label: 'ของตกค้าง' },
      ];
      const subBar = h('div', { class: 'legend-subtab-bar legend-cat-grid' });
      for (const st of subTabsDef) {
        const list = catalog[st.id] || [];
        const bag = col[st.id] || {};
        const count = list.filter((it) => it && bag[it.id]).length;
        subBar.appendChild(h('button', {
          type: 'button',
          class: subTab === st.id ? 'btn btn-sage is-active' : 'btn btn-ghost',
          'data-act': 'openLegendSubTab',
          'data-sub-tab': st.id,
        }, `${st.label} ${count}/${list.length}`));
      }
      body.appendChild(subBar);
      if (guestCol.totalCount > 0) {
        const guestBtn = h('button', {
          type: 'button',
          class: `btn legend-guest-cta${subTab === 'guests' ? ' is-active' : ''}`,
          'data-act': 'openLegendSubTab',
          'data-sub-tab': 'guests',
        });
        const gLeft = h('span', { class: 'legend-guest-cta-left' });
        gLeft.append(
          createUiIcon('star', 16),
          h('span', {}, `แขกรับเชิญจากภาคแรก (${guestCol.metCount}/${guestCol.totalCount})`)
        );
        guestBtn.append(gLeft, h('span', { class: 'legend-guest-cta-arrow', 'aria-hidden': 'true' }, '›'));
        body.appendChild(guestBtn);
      }
      if (subTab === 'guests') {
        body.appendChild(h('p', { class: 'card-desc' }, 'ลูกบ้านจากเกมภาคแรก แวะมาสมัครทีละคนตอนมีห้องว่าง รับเข้าอยู่แล้วจะถูกบันทึกไว้ที่นี่'));
        for (const { guest, met, metWeek, resident, room } of guestCol.items) body.appendChild(createGuestCard(guest, met, metWeek, resident, room));
      }

      // 4. Items in active sub-tab
      const items = catalog[subTab] || [];
      const bag = col[subTab] || {};
      for (const it of items) {
        const rec = bag[it.id] || null;
        const isUnlocked = Boolean(rec) || (subTab === 'titles' && it.id === 'title_soi9_legend' && colProg.bonuses.legendGoldSign);
        const card = h('div', { class: isUnlocked ? 'card-item legend-item-card' : 'card-item legend-card-locked' });
        const iTop = h('div', { class: 'card-top' });
        if (isUnlocked) {
          iTop.append(
            hIcon('span', { class: 'card-title' }, subTab === 'titles' ? 'trophy' : (subTab === 'relics' ? 'sparkle' : 'check'), it.name, 15),
            h('span', { class: 'tag' }, rec?.unlockedWeek ? `สัปดาห์ที่ ${rec.unlockedWeek}` : 'ปลดแล้ว')
          );
          card.appendChild(iTop);
          if (subTab === 'relics') {
            card.appendChild(h('p', { class: 'card-desc' }, `ผลพิเศษ: ${it.effectText}`));
            const isEq = equippedRelics.includes(it.id);
            const canEq = !isEq && equippedRelics.length < colProg.maxRelicSlots;
            card.appendChild(h('button', {
              type: 'button',
              class: isEq ? 'btn-ghost staff-action-btn' : (canEq ? 'btn-sage staff-action-btn' : 'btn-ghost staff-action-btn'),
              'data-act': isEq ? 'unequipRelic' : 'equipRelic',
              'data-relic-id': it.id,
              disabled: !isEq && !canEq,
            }, isEq ? 'ถอดออกจากตู้โชว์' : (canEq ? 'ใส่ตู้โชว์นิติ' : 'ตู้โชว์เต็มแล้ว')));
          } else if (subTab === 'titles') {
            card.appendChild(h('p', { class: 'card-desc' }, it.hint));
            const isEquippedTitle = state.equippedTitleId === it.id;
            card.appendChild(h('button', {
              type: 'button',
              class: isEquippedTitle ? 'btn-ghost staff-action-btn' : 'btn-primary staff-action-btn',
              'data-act': 'equipTitle',
              'data-title-id': isEquippedTitle ? '' : it.id,
            }, isEquippedTitle ? 'ถอดป้ายฉายาหน้าตึก' : 'ติดป้ายฉายาหน้าตึก'));
          } else {
            card.appendChild(h('p', { class: 'card-desc' }, it.hint));
          }
        } else {
          iTop.append(
            hIcon('span', { class: 'card-title legend-locked-title' }, 'lock', '??? (ยังไม่ปลดล็อก)', 15),
            h('span', { class: 'tag unknown-trait' }, 'เงาปริศนา')
          );
          card.append(
            iTop,
            h('p', { class: 'card-desc' }, `คำใบ้: ${it.hint}`)
          );
        }
        body.appendChild(card);
      }
    } else if (activeTab === 'missions') {
      if (msStatus.hasTycoonBadge) {
        body.appendChild(hIcon('div', { class: 'tycoon-banner' }, 'trophy', 'ตราเจ้าสัวหอพัก · ปลดล็อกเกียรติยศครบ 3 ปีใสสะอาด', 16));
      }
      // Claimable first, then in progress, finished ones last (stable inside each group)
      const missionRank = (m) => (m.claimable ? 0 : (m.claimed ? 2 : 1));
      for (const item of [...msStatus.items].sort((a, b) => missionRank(a) - missionRank(b))) {
        const pct = Math.max(0, Math.min(100, Math.round((Number(item.progress || 0) / Math.max(1, Number(item.target || 1))) * 100)));
        if (item.claimable) {
          const c = h('div', { class: 'card-item mission-card is-claimable' });
          const top = h('div', { class: 'card-top' });
          top.append(
            h('span', { class: 'card-title' }, item.title),
            h('span', { class: 'tag tag-juristic' }, `${item.progress}/${item.target}`)
          );
          c.append(
            top,
            h('p', { class: 'mission-reward' }, `รางวัล: ${item.rewardText}`),
            h('button', {
              type: 'button',
              class: 'btn btn-action milestone-claim-btn',
              'data-act': 'claimMilestone',
              'data-milestone-id': item.id,
            }, `รับรางวัล ${item.rewardText}`)
          );
          body.appendChild(c);
        } else if (item.claimed) {
          const c = h('div', { class: 'surface-flat mission-card is-claimed' });
          const top = h('div', { class: 'card-top' });
          top.append(
            h('span', { class: 'card-title' }, item.title),
            hIcon('span', { class: 'tag' }, 'check', 'รับแล้ว', 13)
          );
          c.append(top, h('p', { class: 'card-desc' }, `รางวัล: ${item.rewardText}`));
          body.appendChild(c);
        } else {
          // In-progress: compact card with progress meter (no giant disabled button)
          const c = h('div', { class: 'card-item mission-card' });
          const top = h('div', { class: 'card-top' });
          top.append(
            h('span', { class: 'card-title' }, item.title),
            h('span', { class: 'mission-progress-num' }, `${item.progress}/${item.target}`)
          );
          const mTrack = h('div', { class: 'meter-track mission-meter' });
          const mFill = h('div', { class: 'meter-fill' });
          mFill.style.width = `${pct}%`;
          mTrack.appendChild(mFill);
          c.append(
            top,
            h('p', { class: 'mission-reward' }, `รางวัล: ${item.rewardText}`),
            mTrack
          );
          body.appendChild(c);
        }
      }
    } else {
      for (const cm of chemMeta) {
        const found = discovered.has(cm.id);
        const c = h('div', { class: 'card-item' });
        const top = h('div', { class: 'card-top' });
        top.append(
          h('span', { class: 'card-title' }, found ? cm.name : '???'),
          h('span', { class: `tag${found ? '' : ' unknown-trait'}` }, found ? cm.direction : 'ยังไม่พบ')
        );
        c.append(
          top,
          h('p', { class: 'card-desc' }, found ? cm.effect : 'ยังไม่เคยเกิดเหตุการณ์นี้ในหอพัก ลองจัดห้องและอ่านแชทนิติเพื่อค้นพบ')
        );
        body.appendChild(c);
      }
    }
  } else if (activeKind === 'moveSelect') {
    const fromRoom = state.rooms?.[modal.roomId];
    const fromHh = fromRoom?.householdId ? state.households?.[fromRoom.householdId] : null;
    titleEl.textContent = fromRoom
      ? `ย้าย/สลับห้อง จาก F${fromRoom.floor}-ช่อง ${fromRoom.slot + 1}`
      : 'ย้าย / สลับห้อง';
    if (!fromRoom || !fromHh) {
      body.appendChild(h('p', { class: 'card-desc' }, 'ไม่พบผู้เช่าในห้องต้นทาง'));
    } else {
      const otherRooms = Object.values(state.rooms || {})
        .filter((r) => r.id !== fromRoom.id)
        .sort(compareRoomsByFloorSlot);
      if (otherRooms.length === 0) {
        body.appendChild(h('p', { class: 'card-desc' }, 'ยังไม่มีห้องอื่นในตึกให้ย้ายไป สร้างห้องเพิ่มก่อนนะ'));
      } else {
        body.appendChild(h('p', { class: 'card-desc' }, 'เลือกห้องปลายทางที่ต้องการย้ายไปหรือสลับห้องด้วย'));
        for (const r of otherRooms) {
          const evalRes = evaluateMoveRequest(state, fromRoom.id, r.id);
          const toHh = r.householdId ? state.households?.[r.householdId] : null;
          const toHead = toHh ? state.persons?.[toHh.memberIds[0]] : null;
          const c = h('div', { class: 'card-item' });
          const top = h('div', { class: 'card-top' });
          top.append(
            h('span', { class: 'card-title' }, `ชั้น ${r.floor} ช่อง ${r.slot + 1} (Lv.${r.level})`),
            h('span', { class: 'tag' }, toHead ? `สลับกับ ${toHead.name}` : 'ห้องว่าง')
          );
          const disabled = !evalRes.ok;
          const reasonLabel = evalRes.ok
            ? (toHead ? 'ขอสลับห้องนี้' : 'ขอย้ายไปห้องนี้')
            : (evalRes.error === 'TARGET_TOO_SMALL' || evalRes.error === 'ORIGIN_TOO_SMALL'
              ? 'ความจุห้องไม่พอ'
              : 'ติดระยะพักย้ายห้อง');
          c.append(
            top,
            h('button', {
              type: 'button',
              class: disabled ? 'btn-ghost' : 'btn-primary',
              'data-act': 'openMoveNegotiate',
              'data-from-room': fromRoom.id,
              'data-to-room': r.id,
              disabled,
            }, reasonLabel)
          );
          body.appendChild(c);
        }
      }
      body.appendChild(h('button', { type: 'button', class: 'btn-ghost', 'data-act': 'openRoom', 'data-room-id': fromRoom.id }, 'กลับหน้าห้อง'));
    }
  } else if (activeKind === 'moveNegotiate') {
    const fromRoom = state.rooms?.[modal.fromRoomId];
    const toRoom = state.rooms?.[modal.toRoomId];
    const evalRes = evaluateMoveRequest(state, modal.fromRoomId, modal.toRoomId);
    titleEl.textContent = 'เจรจาขอย้าย / สลับห้อง';
    if (!fromRoom || !toRoom || !evalRes.ok) {
      body.append(
        h('p', { class: 'card-desc' }, 'ไม่สามารถดำเนินการย้ายห้องนี้ได้ในตอนนี้'),
        h('button', { type: 'button', class: 'btn-ghost', 'data-act': 'closeModal' }, 'ปิด')
      );
    } else {
      const fromHh = state.households?.[fromRoom.householdId];
      const head = fromHh ? state.persons?.[fromHh.memberIds[0]] : null;
      const topCard = h('div', { class: 'card-item' });
      const row = h('div', { class: 'card-row' });
      const bust = h('div', { class: 'bust-frame bust-lg' });
      bust.appendChild(createBustSvg(head?.look || null, evalRes.willing ? 'happy' : 'angry', false));
      const info = h('div', {});
      info.append(
        h('div', { class: 'card-title' }, `${evalRes.tenantName} (F${fromRoom.floor}-ช่อง ${fromRoom.slot + 1} → F${toRoom.floor}-ช่อง ${toRoom.slot + 1})`),
        h('p', { class: 'interview-quote' }, `“${evalRes.dialogue}”`)
      );
      row.append(bust, info);
      topCard.appendChild(row);
      body.appendChild(topCard);

      if (evalRes.willing) {
        body.append(
          h('button', {
            type: 'button',
            class: 'btn-sage',
            'data-act': 'confirmMove',
            'data-from-room': fromRoom.id,
            'data-to-room': toRoom.id,
            'data-move-mode': 'willing',
          }, evalRes.cost > 0 ? `ตกลงย้ายห้อง (ช่วยขน ${evalRes.cost} · อารมณ์ +${evalRes.moodDelta}%)` : `ตกลงย้ายฟรีทันที (อารมณ์ +${evalRes.moodDelta}%)`),
          h('button', { type: 'button', class: 'btn-ghost', 'data-act': 'openRoom', 'data-room-id': fromRoom.id }, 'ยกเลิก')
        );
      } else {
        body.append(
          h('button', {
            type: 'button',
            class: 'btn-sage',
            'data-act': 'confirmMove',
            'data-from-room': fromRoom.id,
            'data-to-room': toRoom.id,
            'data-move-mode': 'pay_help',
          }, 'จ่ายค่าช่วยขน/ทำขวัญ (600 บาท · อารมณ์ไม่ตก)'),
          buildButtonWithNoWrap({
            type: 'button',
            class: 'btn-primary',
            'data-act': 'confirmMove',
            'data-from-room': fromRoom.id,
            'data-to-room': toRoom.id,
            'data-move-mode': 'force',
          }, ['บังคับย้ายตามระเบียบหอ (อารมณ์ -18%, ', { nowrap: `เพจแฉ +${evalRes.forcePageRisk}%` }, ')']),
          h('button', {
            type: 'button',
            class: 'btn-ghost',
            'data-act': 'openRoom',
            'data-room-id': fromRoom.id,
          }, 'ถอยก่อน')
        );
      }
    }
  } else if (activeKind === 'buildStairs') {
    const floorNum = modal.floor;
    const cost = getStairCost(floorNum);
    titleEl.textContent = `สร้างบันไดเชื่อมชั้น ${floorNum}`;
    const card = h('div', { class: 'card-item' });
    const top = h('div', { class: 'card-top' });
    top.append(
      h('span', { class: 'card-title' }, `บันไดปูนชั้น ${floorNum}`),
      h('span', { class: 'card-cost' }, `${cost.toLocaleString()} บาท`)
    );
    card.append(
      top,
      h('p', { class: 'card-desc' }, 'ต้องสร้างบันไดเชื่อมชั้นก่อนจึงจะวางห้องพักบนชั้นนี้ได้'),
      h('button', {
        type: 'button',
        class: 'btn-primary',
        'data-act': 'confirmBuildStairs',
        'data-floor': floorNum,
      }, 'สร้างบันได')
    );
    body.appendChild(card);
  } else if (activeKind === 'buildRoom') {
    const cfg = data.catalog.BUILDING;
    const addUpkeep = (cfg.upkeepPerRoom || 700) + (cfg.monthlyRepairPerRoom || 140);
    titleEl.textContent = `สร้างห้องพัก ชั้น ${modal.floor} ช่อง ${modal.slot + 1}`;
    for (const lvl of [1, 2, 3]) {
      const tier = data.catalog.ROOM_TIERS[String(lvl)];
      const ul = getUnlockStatus(state, `room_lv${lvl}`);
      const card = h('div', { class: ul.unlocked ? 'card-item' : 'card-item card-locked' });
      const top = h('div', { class: 'card-top' });
      top.append(
        h('span', { class: 'card-title' }, tier.label),
        ul.unlocked
          ? h('span', { class: 'card-cost' }, `${tier.buildCost.toLocaleString()} บาท`)
          : hIcon('span', { class: 'tag tag-locked' }, 'lock', 'ยังไม่ปลดล็อก', 13)
      );
      card.append(
        top,
        h('p', { class: 'card-desc' }, `ใช้ ${tier.width} ช่อง · จุ ${tier.maxOccupants} คน · ค่าเช่าฐาน ${tier.baseRent.toLocaleString()}/ด.`),
        h('p', { class: 'card-desc cost-hint' }, `ค่าดูแลเพิ่ม +${addUpkeep.toLocaleString()}/ด.`)
      );
      if (!ul.unlocked) {
        card.appendChild(hIcon('p', { class: 'lock-banner' }, 'lock', ul.reason, 14));
      }
      card.appendChild(h('button', {
        type: 'button',
        class: ul.unlocked ? 'btn-primary' : 'btn-ghost',
        'data-act': 'confirmBuildRoom',
        'data-floor': modal.floor,
        'data-slot': modal.slot,
        'data-level': lvl,
        disabled: !ul.unlocked,
      }, ul.unlocked ? `สร้าง ${tier.label}` : 'ล็อกอยู่'));
      body.appendChild(card);
    }
  } else if (activeKind === 'f1Slot') {
    const f1 = state.floors[0];
    const currentId = f1?.amenities?.[modal.slot];
    const currentLv = Math.max(1, Math.min(3, Number(f1?.amenityLevels?.[modal.slot]) || 1));
    titleEl.textContent = `ชั้น 1 ส่วนกลาง · ช่อง ${modal.slot + 1}`;
    if (currentId) {
      const curTier = getF1AmenityTier(currentId, currentLv);
      const nextTier = currentLv < 3 ? getF1AmenityTier(currentId, currentLv + 1) : null;
      const totalInv = (curTier?.baseCost || 0) + (currentLv >= 2 ? 3500 : 0) + (currentLv >= 3 ? 6500 : 0);
      const refund = Math.round(totalInv * 0.5);
      const card = h('div', { class: 'card-item' });
      const top = h('div', { class: 'card-top' });
      top.append(
        h('span', { class: 'card-title' }, `${curTier?.name || currentId}`),
        h('span', { class: 'tag' }, `Lv.${currentLv}/3`)
      );
      card.append(
        top,
        h('p', { class: 'card-desc' }, curTier?.desc || 'กำลังเปิดให้บริการรายสัปดาห์')
      );
      if (nextTier) {
        const upBox = h('div', { class: 'card-item' });
        const upTop = h('div', { class: 'card-top' });
        upTop.append(
          h('span', { class: 'card-title' }, `อัปเกรดเป็น Lv.${currentLv + 1}: ${nextTier.name}`),
          h('span', { class: 'card-cost' }, `${nextTier.upgradeCost.toLocaleString()} บาท`)
        );
        upBox.append(
          upTop,
          h('p', { class: 'card-desc' }, nextTier.desc),
          h('button', {
            type: 'button',
            class: 'btn-primary',
            'data-act': 'confirmUpgradeF1',
            'data-slot': modal.slot,
          }, `อัปเกรดเป็น Lv.${currentLv + 1} (${nextTier.upgradeCost.toLocaleString()})`)
        );
        body.appendChild(card);
        body.appendChild(upBox);
      } else {
        card.appendChild(hIcon('p', { class: 'card-desc note-line' }, 'star', 'อัปเกรดถึงระดับสูงสุด (Lv.3) แล้ว', 14));
        body.appendChild(card);
      }
      body.appendChild(h('button', {
        type: 'button',
        class: 'btn-ghost',
        'data-act': 'demolishF1',
        'data-slot': modal.slot,
      }, `รื้อเพื่อเปลี่ยนร้าน (คืน 50% · +${refund.toLocaleString()})`));
    } else {
      for (const item of data.catalog.F1_AMENITIES) {
        const ul = getUnlockStatus(state, item.id);
        const card = h('div', { class: ul.unlocked ? 'card-item' : 'card-item card-locked' });
        const top = h('div', { class: 'card-top' });
        top.append(
          h('span', { class: 'card-title' }, item.name),
          ul.unlocked
            ? h('span', { class: 'card-cost' }, `${item.cost.toLocaleString()} บาท`)
            : hIcon('span', { class: 'tag tag-locked' }, 'lock', 'ล็อกอยู่', 13)
        );
        card.append(top, h('p', { class: 'card-desc' }, item.desc));
        if (!ul.unlocked) {
          card.appendChild(hIcon('p', { class: 'lock-banner' }, 'lock', ul.reason, 14));
        }
        card.appendChild(h('button', {
          type: 'button',
          class: ul.unlocked ? 'btn-sage' : 'btn-ghost',
          'data-act': 'confirmBuildF1',
          'data-slot': modal.slot,
          'data-amenity': item.id,
          disabled: !ul.unlocked,
        }, ul.unlocked ? 'ติดตั้ง (1 ช่อง)' : 'ยังไม่ปลดล็อก'));
        body.appendChild(card);
      }
    }
  } else if (activeKind === 'room') {
    const room = state.rooms[modal.roomId];
    if (!room) {
      titleEl.textContent = 'ไม่พบห้อง';
    } else {
      const tier = data.catalog.ROOM_TIERS[String(room.level)];
      const hh = room.householdId ? state.households[room.householdId] : null;
      const activeRoomTab = ['occupants', 'structure', 'furniture'].includes(modal.tab) ? modal.tab : 'occupants';
      titleEl.textContent = `ชั้น ${room.floor} · ห้อง Lv.${room.level}`;

      const rentBar = h('div', { class: 'surface-flat room-summary-bar' });
      const rentText = h('span', { class: 'room-summary-text', 'data-role': 'room-rent' },
        `${tier.label} · ค่าเช่า ${getRoomRent(state, room.id).toLocaleString()} บ./ด.`);
      rentBar.appendChild(rentText);
      const roomArrears = hh ? Math.max(0, Math.floor(Number(hh.rentArrears) || 0)) : 0;
      if (roomArrears > 0) {
        rentBar.appendChild(hIcon('span', { class: 'tag overdue-tag', 'data-role': 'room-overdue-tag' }, 'warn', `ค้าง ${roomArrears} ด.`, 13));
      }
      if (room.legacy === 'blessed') {
        rentBar.appendChild(hIcon('span', { class: 'tag legacy-blessed' }, 'sparkle', 'มงคล +8%', 13));
      } else if (room.legacy === 'haunted') {
        rentBar.appendChild(hIcon('span', { class: 'tag legacy-haunted' }, 'candle', 'ประวัติเสีย', 13));
      }
      body.appendChild(rentBar);

      // 3 Underline Sub-Tabs: คนในห้อง / โครงสร้าง / เฟอร์นิเจอร์
      const roomTabs = h('div', { class: 'bldg-tabs room-tabs', role: 'tablist', 'aria-label': 'หมวดจัดการห้อง' });
      const mkRoomTab = (tabId, label) => h('button', {
        type: 'button',
        role: 'tab',
        'aria-selected': String(activeRoomTab === tabId),
        class: `bldg-tab${activeRoomTab === tabId ? ' is-active' : ''}`,
        'data-act': 'openRoom',
        'data-room-id': room.id,
        'data-tab': tabId,
      }, label);
      roomTabs.append(
        mkRoomTab('occupants', 'คนในห้อง'),
        mkRoomTab('structure', 'โครงสร้าง'),
        mkRoomTab('furniture', 'เฟอร์นิเจอร์')
      );
      body.appendChild(roomTabs);

      if (activeRoomTab === 'occupants') {
        if (hh) {
          if (roomArrears > 0) {
            const overdueBox = h('div', { class: 'overdue-alert-box', 'data-role': 'room-overdue-alert' });
            const overdueHead = hIcon('div', { class: 'overdue-alert-head' }, 'warn', `ค้างค่าเช่า ${roomArrears} เดือน`, 16);
            const overdueDesc = h('p', { class: 'overdue-alert-desc' }, roomArrears >= 2
              ? 'ค้างครบ 2 เดือนแล้ว เสี่ยงย้ายออกก่อนกำหนดในรอบเก็บค่าเช่าถัดไป'
              : 'หากค้างครบ 2 เดือน ผู้เช่าจะย้ายออกก่อนกำหนด');
            overdueBox.append(overdueHead, overdueDesc);
            if (!hh.pendingRentDefer) {
              overdueBox.appendChild(h('button', {
                type: 'button',
                class: 'btn-primary overdue-chase-btn',
                'data-act': 'chaseRentDm',
                'data-room-id': room.id,
              }, 'ทักทวงค่าเช่าในแชทส่วนตัว'));
            } else {
              overdueBox.appendChild(h('p', { class: 'card-desc note-line' }, 'ตกลงผัดจ่ายไว้สัปดาห์หน้าแล้ว'));
            }
            body.appendChild(overdueBox);
          }
          const occCard = h('div', { class: 'card-item' });
          occCard.appendChild(h('span', { class: 'card-title' }, `สมาชิกในห้อง (${hh.memberIds.length}/${tier.maxOccupants} คน)`));
          for (const pid of hh.memberIds) {
            const p = state.persons[pid];
            if (!p) continue;
            const row = h('div', { class: 'card-row' });
            const bust = h('div', { class: 'bust-frame' });
            bust.appendChild(createBustSvg(p.look, p.mood >= 70 ? 'happy' : 'main', p.age < 15));
            const info = h('div', {});
            const job = data.catalog.JOBS.find((j) => j.id === p.jobId);
            const moodVal = Math.round(p.mood || 0);
            const moodCls = moodVal >= 70 ? 'is-good' : (moodVal >= 40 ? 'is-warn' : 'is-bad');
            const moodPill = h('span', { class: `mood-pill ${moodCls}` });
            moodPill.append(
              h('span', { class: 'mood-dot', 'aria-hidden': 'true' }),
              document.createTextNode(`อารมณ์ ${moodVal}%`)
            );
            const occMeta = h('div', { class: 'occ-meta-row' });
            occMeta.append(
              h('span', { class: 'card-desc' }, job ? formatJobWithShift(job.name, job.shift) : 'วัยเรียน'),
              moodPill
            );
            info.append(
              h('div', { class: 'card-title' }, `${p.name} (${p.age} ปี)${p.vipTag ? ` · ${p.vipTag}` : ''}`),
              occMeta
            );
            const tags = h('div', { class: 'tag-row' });
            const revSet = new Set(Array.isArray(p.revealedTraits) ? p.revealedTraits : []);
            for (const tId of p.traits || []) {
              if (revSet.has(tId)) {
                const tm = data.traits.traits.find((t) => t.id === tId);
                if (tm) tags.appendChild(h('span', { class: 'tag' }, tm.name));
              } else {
                tags.appendChild(h('span', { class: 'tag unknown-trait surface-flat' }, '???'));
              }
            }
            if (hasActiveSecretTrait(p) && p.hiddenRevealed) {
              const sm = getSecretTraitMeta(p.secretTrait);
              tags.appendChild(h('span', { class: 'tag shady' }, `จับโป๊ะแล้ว: ${sm?.name || p.secretTrait}`));
            } else if (hasActiveSecretTrait(p) && room.lastClueWeek > 0) {
              tags.appendChild(h('span', { class: 'tag clue-alert' }, 'น่าสงสัย (พบเบาะแส)'));
            }
            const flirtTag = getFlirtTag(state, p);
            if (flirtTag) tags.appendChild(h('span', { class: 'tag flirt-tag' }, flirtTag));
            info.appendChild(tags);
            if (Array.isArray(p.interviewNotes) && p.interviewNotes.length > 0) {
              info.appendChild(h('p', { class: 'card-desc note-line' }, `คำให้การ: ${p.interviewNotes[0]}`));
            }
            const relBox = buildRelationSection(state, p, room.id);
            if (relBox) info.appendChild(relBox);
            row.append(bust, info);
            occCard.appendChild(row);
          }

          // Investigation & Shady / Rule-Breaker Decision Actions
          const revealedPerson = hh.memberIds
            .map((pid) => state.persons[pid])
            .find((p) => p && p.status === 'active' && hasActiveSecretTrait(p) && p.hiddenRevealed);
          const alreadyInspected = (room.lastInspectedWeek || 0) >= state.week;
          const secretMeta = revealedPerson ? getSecretTraitMeta(revealedPerson.secretTrait) : null;
          const isShady = secretMeta?.kind === 'shady';
          const isRuleBreaker = secretMeta?.kind === 'rule_breaker';
          const hasEvidence = hasBindingEvidence(state, room.id);

          if (revealedPerson && isShady && !hh.shadyDealActive) {
            const shadyBox = h('div', { class: 'card-item' });
            shadyBox.appendChild(h('span', { class: 'card-title' }, 'จับโป๊ะสายเทาได้แล้ว เลือกทางจัดการ'));
            const lockedWeeks = Math.max(0, (hh.shadyDealCooldownUntil || 0) - state.week);
            shadyBox.append(
              buildButtonWithNoWrap({
                type: 'button',
                class: 'btn-shady',
                'data-act': 'decideShady',
                'data-room-id': room.id,
                'data-shady-act': 'extort',
                disabled: lockedWeeks > 0,
              }, lockedWeeks > 0
                ? [`พักรับสินบนอีก ${lockedWeeks} สัปดาห์`]
                : ['รับสินบน (+1,200 · ', { nowrap: 'เพ่งเล็ง +6%' }, ')']),
              buildButtonWithNoWrap({
                type: 'button',
                class: 'btn-primary',
                'data-act': 'decideShady',
                'data-room-id': room.id,
                'data-shady-act': 'evict',
              }, ['เชิญออก (', { nowrap: 'เพ่งเล็ง -6%' }, ')']),
              buildButtonWithNoWrap({
                type: 'button',
                class: 'btn-sage',
                'data-act': 'decideShady',
                'data-room-id': room.id,
                'data-shady-act': 'report',
              }, ['แจ้งสายตรวจ (+1,000 · ', { nowrap: 'เพ่งเล็ง -14%' }, ')'])
            );
            if (hasEvidence) {
              const alreadyFined = Boolean(hh.shadyFined);
              shadyBox.append(
                h('button', {
                  type: 'button',
                  class: 'btn-ghost',
                  'data-act': 'decideShady',
                  'data-room-id': room.id,
                  'data-shady-act': 'fine',
                  disabled: alreadyFined,
                }, alreadyFined ? 'ปรับตามสัญญาแล้ว' : 'ปรับตามสัญญา (+800)'),
                buildButtonWithNoWrap({
                  type: 'button',
                  class: 'btn-ghost',
                  'data-act': 'decideShady',
                  'data-room-id': room.id,
                  'data-shady-act': 'evict_breach',
                }, ['เชิญออก (ผิดคำพูด · ', { nowrap: 'เพจแฉ +0%' }, ')'])
              );
            }
            occCard.appendChild(shadyBox);
          } else if (revealedPerson && isShady && hh.shadyDealActive) {
            const dealBox = h('div', { class: 'card-item' });
            dealBox.append(
              h('p', { class: 'card-desc' }, 'สถานะ: กำลังรับสินบนรายสัปดาห์จากห้องนี้'),
              buildButtonWithNoWrap({
                type: 'button',
                class: 'btn-primary',
                'data-act': 'cancelShadyDeal',
                'data-room-id': room.id,
              }, ['ยุติรับสินบน (อารมณ์ -12%, ', { nowrap: 'เพจแฉ +4%' }, ')'])
            );
            occCard.appendChild(dealBox);
          } else if (revealedPerson && isRuleBreaker) {
            const petAllowed = revealedPerson.secretTrait === 'secret_pet' && Boolean(state.dormRules?.allowPets);
            const ruleBox = h('div', { class: 'card-item' });
            if (petAllowed) {
              ruleBox.append(
                h('span', { class: 'card-title' }, 'ห้องนี้เลี้ยงสัตว์ (เปิดกฎอนุญาตสัตว์เลี้ยงแล้ว)'),
                h('p', { class: 'card-desc' }, 'รับค่าเช่าเพิ่ม +250 บาท/เดือน โดยไม่ผิดกฎหอพัก')
              );
            } else {
              ruleBox.appendChild(h('span', { class: 'card-title' }, `จับโป๊ะผิดกฎหอ: ${secretMeta?.name || ''}`));
              ruleBox.append(
                h('button', { type: 'button', class: 'btn-sage', 'data-act': 'decideShady', 'data-room-id': room.id, 'data-shady-act': 'fine' }, 'ปรับตามสัญญา (+800)'),
                hasEvidence
                  ? buildButtonWithNoWrap({
                    type: 'button',
                    class: 'btn-primary',
                    'data-act': 'decideShady',
                    'data-room-id': room.id,
                    'data-shady-act': 'evict_breach',
                  }, ['เชิญออก (ผิดคำพูด · ', { nowrap: 'เพจแฉ +0%' }, ')'])
                  : h('button', { type: 'button', class: 'btn-ghost', 'data-act': 'decideShady', 'data-room-id': room.id, 'data-shady-act': 'evict' }, 'เชิญออก')
              );
            }
            occCard.appendChild(ruleBox);
          }

          const actRow = h('div', { class: 'two-col-actions' });
          actRow.append(
            h('button', {
              type: 'button',
              class: 'btn btn-sage btn-primary-teal',
              'data-act': 'inspectRoom',
              'data-room-id': room.id,
              disabled: alreadyInspected,
            }, alreadyInspected ? 'ตรวจสัปดาห์นี้แล้ว' : 'เคาะตรวจ/สืบห้อง'),
            h('button', { type: 'button', class: 'btn btn-danger-outline', 'data-act': 'evictRoom', 'data-room-id': room.id }, 'เชิญย้ายออก')
          );
          const moveWait = Math.max(0, (hh.moveLockUntil || 0) - state.week);
          occCard.append(
            actRow,
            h('button', {
              type: 'button',
              class: 'btn btn-ghost btn-neutral',
              'data-act': 'openMoveSelect',
              'data-room-id': room.id,
              disabled: moveWait > 0,
            }, moveWait > 0 ? `ขอให้ย้าย / สลับห้อง (รออีก ${moveWait} สัปดาห์)` : 'ขอให้ย้าย / สลับห้อง')
          );
          body.appendChild(occCard);
        } else {
          const demCheck = canDemolishRoom(state, room.id);
          const refundVal = getRoomDemolishRefund(state, room.id);
          const vacCard = h('div', { class: 'card-item' });
          vacCard.append(
            h('span', { class: 'card-title' }, 'ห้องว่างพร้อมรับผู้เช่า'),
            h('p', { class: 'card-desc' }, `มีใบสมัครรอคัดเลือก ${state.applicants.length} คน`),
            h('button', { type: 'button', class: 'btn-primary', 'data-act': 'openApplicants', 'data-room-id': room.id }, 'เลือกผู้เช่าเข้าห้องนี้'),
            h('button', {
              type: 'button',
              class: 'btn-ghost room-demolish-btn',
              'data-act': 'openDemolishRoomConfirm',
              'data-room-id': room.id,
              disabled: !demCheck.ok,
            }, demCheck.ok ? `รื้อห้อง (คืน +${refundVal.toLocaleString()} บาท)` : (demCheck.reason || 'ยังไม่สามารถรื้อได้'))
          );
          body.appendChild(vacCard);
        }
      } else if (activeRoomTab === 'structure') {
        // Legacy & Room Size Summary Card
        const legacyCard = h('div', { class: 'card-item' });
        const legTop = h('div', { class: 'card-top' });
        legTop.append(
          h('span', { class: 'card-title' }, 'สถานะโครงสร้าง & ประวัติห้อง'),
          room.legacy === 'blessed'
            ? hIcon('span', { class: 'tag legacy-blessed' }, 'sparkle', 'ห้องมงคล (+8%)', 13)
            : (room.legacy === 'haunted'
              ? hIcon('span', { class: 'tag legacy-haunted' }, 'candle', 'ห้องประวัติเสีย', 13)
              : h('span', { class: 'tag' }, 'ประวัติปกติ'))
        );
        legacyCard.append(
          legTop,
          h('p', { class: 'card-desc' }, `ขนาดปัจจุบัน: ${tier.label} (${tier.width} ช่อง · จุได้สูงสุด ${tier.maxOccupants} คน)`),
          room.legacy === 'haunted'
            ? h('p', { class: 'card-desc cost-hint' }, 'ห้องประวัติเสีย: ติดยันต์ในแท็บเฟอร์นิเจอร์หรือจัดทำบุญตึกเพื่อล้างประวัติได้')
            : (room.legacy === 'blessed'
              ? h('p', { class: 'card-desc note-line' }, 'ห้องมงคล: รับโบนัสค่าเช่า +8% ถาวรและดึงดูดผู้เช่านิสัยดี')
              : h('p', { class: 'card-desc' }, `ความโทรมสะสม: ${room.wearScore || 0}`))
        );
        body.appendChild(legacyCard);

        // Upgrade Lv.1 -> Lv.2 -> Lv.3 (supports expanding right or left + progressive unlock + empty neighbor shortcut)
        const nextTier = data.catalog.ROOM_TIERS[String(room.level + 1)];
        if (nextTier) {
          const ul = getUnlockStatus(state, `room_lv${nextTier.level}`);
          const upPlan = ul.unlocked ? getUpgradeRoomPlan(state, room.id) : null;
          const blockedByEmpty = Boolean(ul.unlocked && upPlan && !upPlan.ok && upPlan.blockingEmptyRoom);
          const blockedOther = Boolean(ul.unlocked && upPlan && !upPlan.ok && !upPlan.blockingEmptyRoom);
          const canExpandNow = Boolean(ul.unlocked && upPlan && upPlan.ok);
          const upCard = h('div', { class: ul.unlocked ? 'card-item' : 'card-item card-locked' });
          const top = h('div', { class: 'card-top' });
          top.append(
            h('span', { class: 'card-title' }, `ขยายเป็น ${nextTier.label}`),
            ul.unlocked
              ? h('span', { class: 'card-cost' }, `${nextTier.upgradeCost.toLocaleString()} บาท`)
              : hIcon('span', { class: 'tag tag-locked' }, 'lock', 'ล็อกอยู่', 13)
          );
          upCard.append(
            top,
            h('p', { class: 'card-desc' }, `ใช้ ${nextTier.width} ช่อง (ขยายซ้ายหรือขวาได้) · จุ ${nextTier.maxOccupants} คน · ค่าเช่าฐาน ${nextTier.baseRent.toLocaleString()}/ด.`)
          );
          if (!ul.unlocked) {
            upCard.appendChild(hIcon('p', { class: 'lock-banner' }, 'lock', ul.reason, 14));
          } else if (blockedByEmpty) {
            const blk = upPlan.blockingEmptyRoom;
            const sideText = blk.direction === 'left' ? 'ซ้าย' : 'ขวา';
            upCard.appendChild(h('p', { class: 'card-desc room-expand-hint' }, `ช่องด้าน${sideText} (ช่อง ${blk.slot + 1}) เป็นห้อง Lv.${blk.level} ที่ว่างอยู่ รื้อออกก่อนแล้วค่อยขยายได้`));
            upCard.appendChild(h('button', {
              type: 'button',
              class: 'btn-ghost room-demolish-btn',
              'data-act': 'openDemolishRoomConfirm',
              'data-room-id': blk.id,
              'data-return-room-id': room.id,
            }, `รื้อห้องข้าง ๆ (Lv.${blk.level} · คืน +${blk.refund.toLocaleString()} บาท)`));
          } else if (blockedOther) {
            upCard.appendChild(h('p', { class: 'card-desc cost-hint' }, 'ช่องข้าง ๆ มีห้องที่มีผู้เช่าอยู่หรือสุดขอบตึก ต้องรอห้องข้าง ๆ ว่างหรือขยายตึกด้านข้างก่อน'));
          }
          upCard.appendChild(h('button', {
            type: 'button',
            class: canExpandNow ? 'btn-sage' : 'btn-ghost',
            'data-act': 'confirmUpgradeRoom',
            'data-room-id': room.id,
            disabled: !canExpandNow,
          }, !ul.unlocked ? 'ยังไม่ปลดล็อก' : (canExpandNow ? 'ขยายห้อง' : 'ช่องข้าง ๆ ไม่ว่าง')));
          body.appendChild(upCard);
        } else {
          const maxCard = h('div', { class: 'card-item' });
          maxCard.appendChild(hIcon('p', { class: 'card-desc note-line' }, 'star', 'ห้องนี้ขยายถึงขนาดสูงสุด (Lv.3) แล้ว', 14));
          body.appendChild(maxCard);
        }

        // Demolish Empty Room Card (returns 1/2/3 slots + 50% refund; disabled when occupied)
        const demCheck = canDemolishRoom(state, room.id);
        const demRefund = getRoomDemolishRefund(state, room.id);
        const demCard = h('div', { class: 'card-item' });
        const demTop = h('div', { class: 'card-top' });
        demTop.append(
          h('span', { class: 'card-title' }, 'รื้อห้องเพื่อคืนพื้นที่ว่าง'),
          h('span', { class: 'tag' }, demCheck.ok ? `คืน +${demRefund.toLocaleString()} บาท` : 'ต้องเป็นห้องว่าง')
        );
        demCard.append(
          demTop,
          h('p', { class: 'card-desc' }, demCheck.ok
            ? `รื้อห้อง Lv.${room.level} เพื่อคืนพื้นที่ว่าง ${tier.width} ช่อง สำหรับจัดผังใหม่หรือขยายห้องข้างเคียง (คืนเงิน 50%)`
            : (demCheck.reason || 'รื้อได้เฉพาะห้องว่าง')),
          h('button', {
            type: 'button',
            class: demCheck.ok ? 'btn-ghost room-demolish-btn' : 'btn-ghost',
            'data-act': 'openDemolishRoomConfirm',
            'data-room-id': room.id,
            disabled: !demCheck.ok,
          }, demCheck.ok ? `รื้อห้อง (คืน +${demRefund.toLocaleString()} บาท)` : 'รื้อได้เฉพาะห้องว่าง')
        );
        body.appendChild(demCard);

        // Structural Room Upgrades (thick_wall, seal_door, sound_floor — permanent)
        const roomUpgrades = data.catalog.ROOM_UPGRADES || [];
        if (roomUpgrades.length > 0) {
          const upgCard = h('div', { class: 'card-item' });
          upgCard.appendChild(h('span', { class: 'card-title' }, 'งานช่างโครงสร้างห้อง (ถาวร)'));
          for (const u of roomUpgrades) {
            const isDone = Boolean(room.upgrades?.[u.id]);
            const row = h('div', { class: 'card-top' });
            const uInfo = h('div', {});
            uInfo.append(h('div', { class: 'card-title' }, u.name), h('p', { class: 'card-desc' }, u.desc));
            row.append(
              uInfo,
              h('button', {
                type: 'button',
                class: isDone ? 'btn-ghost' : 'btn-sage',
                'data-act': 'confirmBuyUpgrade',
                'data-room-id': room.id,
                'data-upgrade-id': u.id,
                disabled: isDone,
              }, isDone ? 'ติดแล้ว' : `${u.cost.toLocaleString()}`)
            );
            upgCard.appendChild(row);
          }
          upgCard.appendChild(h('button', {
            type: 'button',
            class: 'btn-ghost bulk-shortcut-btn',
            'data-act': 'openBulkInstall',
            'data-category': 'upgrade',
          }, 'เหมาติดงานช่างหลายห้องพร้อมกัน'));
          body.appendChild(upgCard);
        }
      } else if (activeRoomTab === 'furniture') {
        const SLOT_ICONS = {
          bed: 'house',
          cooling: 'breeze',
          window: 'shades',
          decor: 'sparkle',
          security: 'shield',
          work: 'book',
          comfort: 'star',
          pet: 'heart',
        };
        // Visual-First 2-column Grid by FURN_SLOTS (Benchmark v3)
        for (const slot of FURN_SLOTS) {
          const installedId = room.furniture?.[slot];
          const items = data.catalog.FURNITURE.filter((f) => f.slot === slot);
          if (items.length === 0) continue;
          const sec = h('div', { class: 'furn-slot-section', 'data-furn-slot': slot });
          const headBar = h('div', { class: 'furn-slot-head' });
          headBar.append(
            hIcon('span', { class: 'furn-slot-title' }, SLOT_ICONS[slot] || 'star', SLOT_LABELS[slot] || slot, 16),
            h('span', { class: 'surface-flat furn-slot-limit' }, 'ติดได้ 1 ชิ้น')
          );
          sec.appendChild(headBar);
          const grid = h('div', { class: 'furn-visual-grid' });
          for (const it of items) {
            const isInstalled = installedId === it.id;
            const canAfford = (state.cash || 0) >= (it.cost || 0);
            const vCard = h('div', {
              class: `furn-visual-card${isInstalled ? ' is-installed' : ''}`,
              'data-furn-id': it.id,
              'data-slot': slot,
            });
            if (slot === 'window') {
              vCard.appendChild(h('span', { class: 'furn-coexist-badge' }, 'ติดคู่แอร์ได้'));
            }
            const stageBox = h('div', { class: 'furn-stage furn-icon-box' });
            stageBox.appendChild(createFurnitureIcon(it.id, 46, 'furn-svg-icon'));
            const bonusChips = h('div', { class: 'furn-bonus-chips' });
            if (Number(it.rentBonus || 0) > 0) {
              bonusChips.appendChild(h('span', { class: 'furn-chip is-rent' }, `+${Number(it.rentBonus).toLocaleString()}/ด.`));
            }
            if (Number(it.moodBonus || 0) > 0) {
              bonusChips.appendChild(h('span', { class: 'furn-chip is-mood' }, `อารมณ์ +${it.moodBonus}`));
            }
            if (bonusChips.childElementCount === 0 && it.desc) {
              bonusChips.appendChild(h('span', { class: 'furn-chip is-note' }, it.desc));
            }
            const actionNode = isInstalled
              ? h('div', { class: 'furn-installed-badge' }, 'ติดตั้งแล้ว')
              : h('button', {
                type: 'button',
                class: canAfford ? 'btn btn-action furn-price-btn' : 'btn furn-price-btn is-unaffordable',
                'data-act': 'confirmBuyFurn',
                'data-room-id': room.id,
                'data-furn-id': it.id,
                disabled: !canAfford,
              }, `${installedId ? 'แทน ' : ''}${it.cost.toLocaleString()} บ.`);
            vCard.append(
              stageBox,
              h('div', { class: 'furn-card-name' }, it.name),
              bonusChips,
              actionNode
            );
            grid.appendChild(vCard);
          }
          sec.appendChild(grid);
          body.appendChild(sec);
        }
        body.appendChild(h('button', {
          type: 'button',
          class: 'btn-sage bulk-shortcut-btn',
          'data-act': 'openBulkInstall',
          'data-category': 'furniture',
        }, 'เหมาติดแอร์ / เฟอร์นิเจอร์หลายห้องพร้อมกัน →'));
      }
    }
  } else if (activeKind === 'replaceFurnConfirm') {
    const room = state.rooms?.[modal.roomId] || null;
    const nextItem = data.catalog.FURNITURE.find((f) => f.id === modal.furnId) || null;
    const oldItem = data.catalog.FURNITURE.find((f) => f.id === room?.furniture?.[nextItem?.slot]) || null;
    titleEl.textContent = 'เปลี่ยนของในห้อง';
    if (!room || !nextItem || !oldItem) {
      body.appendChild(h('p', { class: 'card-desc' }, 'ไม่พบของที่ต้องการเปลี่ยน'));
    } else {
      const slotName = SLOT_LABELS[nextItem.slot] || nextItem.slot;
      const card = h('div', { class: 'card-item' });
      card.append(
        h('span', { class: 'card-title' }, `ห้อง ${formatRoomNumber(room)} · หมวด${slotName}`),
        h('p', { class: 'card-desc' }, `หมวดนี้ติดได้ชิ้นเดียว ถ้าติด ${nextItem.name} ของเดิมจะหายไป`),
        h('p', { class: 'card-desc cost-hint' }, `ของเดิมที่จะหาย: ${oldItem.name} (${oldItem.desc}) ไม่ได้เงินคืน`),
        h('p', { class: 'card-desc' }, `ของใหม่: ${nextItem.name} (${nextItem.desc})`)
      );
      body.appendChild(card);
    }
    const btns = h('div', { class: 'room-demolish-actions' });
    if (room && nextItem && oldItem) {
      btns.appendChild(h('button', {
        type: 'button',
        class: 'btn-primary',
        'data-act': 'confirmBuyFurn',
        'data-room-id': room.id,
        'data-furn-id': nextItem.id,
      }, `เปลี่ยนเลย (${nextItem.cost.toLocaleString()} บาท)`));
    }
    btns.appendChild(h('button', {
      type: 'button',
      class: 'btn-ghost',
      'data-act': 'openRoom',
      'data-room-id': modal.roomId || '',
      'data-tab': 'furniture',
    }, 'เก็บของเดิมไว้'));
    body.appendChild(btns);
  } else if (activeKind === 'demolishRoomConfirm') {
    const room = state.rooms[modal.roomId];
    const check = canDemolishRoom(state, modal.roomId);
    titleEl.textContent = 'ยืนยันรื้อห้องว่าง';
    if (!room || !check.ok) {
      const errCard = h('div', { class: 'card-item' });
      errCard.append(
        h('p', { class: 'card-desc cost-hint' }, check.reason || 'ไม่พบห้องที่ต้องการรื้อ'),
        h('button', {
          type: 'button',
          class: 'btn-ghost',
          'data-act': modal.returnRoomId ? 'openRoom' : 'closeModal',
          'data-room-id': modal.returnRoomId || '',
          'data-tab': modal.returnRoomId ? 'structure' : '',
        }, 'กลับ')
      );
      body.appendChild(errCard);
    } else {
      const slotStart = check.slot + 1;
      const slotEnd = check.slot + check.width;
      const slotLabel = check.width > 1 ? `ช่องที่ ${slotStart}–${slotEnd}` : `ช่องที่ ${slotStart}`;
      const hasExtras = Object.values(room.furniture || {}).some(Boolean)
        || Object.values(room.upgrades || {}).some(Boolean);
      const confirmCard = h('div', { class: 'card-item room-demolish-confirm-card' });
      confirmCard.append(
        h('span', { class: 'card-title' }, `ชั้น ${check.floor} · ${slotLabel} (ห้อง Lv.${check.level})`),
        h('p', { class: 'card-desc' }, `คืนพื้นที่เป็นช่องว่าง: ${check.width} ช่อง (พร้อมสร้างห้องใหม่หรือขยายห้องข้างเคียง)`),
        h('p', { class: 'card-desc room-demolish-refund-line' }, `เงินคืนเข้าหอ (50%): +${check.refund.toLocaleString()} บาท`),
        hasExtras
          ? h('p', { class: 'card-desc cost-hint' }, 'เฟอร์นิเจอร์และงานช่างในห้องนี้จะถูกรื้อออกพร้อมกัน (รวมอยู่ในเงินคืน 50% แล้ว)')
          : h('p', { class: 'card-desc' }, 'การรื้อห้องว่างไม่กระทบผู้เช่าห้องอื่นและไม่เปลี่ยนเลขสุ่มของเกม')
      );
      const btnRow = h('div', { class: 'room-demolish-actions' });
      btnRow.append(
        h('button', {
          type: 'button',
          class: 'btn-primary room-demolish-confirm-btn',
          'data-act': 'confirmDemolishRoom',
          'data-room-id': room.id,
          'data-return-room-id': modal.returnRoomId || '',
        }, `ยืนยันรื้อห้อง (+${check.refund.toLocaleString()} บาท)`),
        h('button', {
          type: 'button',
          class: 'btn-ghost',
          'data-act': 'openRoom',
          'data-room-id': modal.returnRoomId || room.id,
          'data-tab': modal.returnRoomId ? 'structure' : 'occupants',
        }, 'ยกเลิก')
      );
      confirmCard.appendChild(btnRow);
      body.appendChild(confirmCard);
    }
  } else if (activeKind === 'building') {
    const floorCost = getFloorUnlockCost(state);
    const sideCost = getSideExpandCost(state);
    const curW = getBuildingWidth(state);
    const cfg = data.catalog.BUILDING;
    const baseW = cfg.baseSlotsPerFloor || 5;
    const extraCols = Math.max(0, curW - baseW);
    const nextFloorNum = state.floors.length + 1;
    const floorUpkeepAdd = (cfg.upkeepPerFloor || 820) + extraCols * (cfg.upkeepPerFloorPerExtraSlot || 220) + Math.max(0, nextFloorNum - 2) * (cfg.progressiveFloorStep || 1150);
    let sideUpkeepAdd = state.floors.length * (cfg.upkeepPerFloorPerExtraSlot || 220) + 180;
    for (let d = 2; d <= getBasementDepth(state); d += 1) {
      sideUpkeepAdd += getBasementFloorUpkeep({ ...state, buildingWidth: curW + 1 }, d) - getBasementFloorUpkeep(state, d);
    }

    const activeBuildTab = modal.tab === 'communal'
      ? 'communal'
      : (modal.tab === 'staff'
        ? 'staff'
        : (modal.tab === 'themes'
          ? 'themes'
          : (modal.tab === 'bulk' ? 'bulk' : 'structure')));
    titleEl.textContent = `จัดการตึก (${state.floors.length}ช · ${curW}ช่อง)`;

    const bTabBar = h('div', { class: 'bldg-tabs', role: 'tablist', 'aria-label': 'หมวดจัดการตึก' });
    const bTabs = [
      { id: 'structure', label: 'โครงสร้าง' },
      { id: 'communal', label: 'ส่วนกลาง' },
      { id: 'staff', label: 'พนักงาน' },
      { id: 'bulk', label: 'เหมาติด' },
      { id: 'themes', label: 'ธีม' },
    ];
    for (const bt of bTabs) {
      bTabBar.appendChild(h('button', {
        type: 'button',
        role: 'tab',
        'aria-selected': String(activeBuildTab === bt.id),
        class: `bldg-tab${activeBuildTab === bt.id ? ' is-active' : ''}`,
        'data-act': 'switchBuildingTab',
        'data-tab': bt.id,
      }, bt.label));
    }
    body.appendChild(bTabBar);

    if (activeBuildTab === 'communal') {
      const selZone = COMMUNAL_ZONES.includes(modal.zone) ? modal.zone : 'B1';
      const zoneBar = h('div', { class: 'communal-zone-bar bldg-zone-segmented', role: 'tablist', 'aria-label': 'เลือกชั้นส่วนกลาง' });
      const zoneLabels = { B1: 'B1 ใต้ดิน', B2: 'B2 ใต้ดิน', B3: 'B3 ใต้ดิน', F1: 'F1 ชั้นล่าง', R: 'R ดาดฟ้า' };
      for (const z of COMMUNAL_ZONES) {
        const zs = getCommunalZoneSummary(state, z);
        const zBtn = h('button', {
          type: 'button',
          role: 'tab',
          'aria-selected': String(selZone === z),
          class: selZone === z ? 'btn-sage is-active communal-zone-btn' : 'btn-ghost communal-zone-btn',
          'data-act': 'selectCommunalZone',
          'data-zone': z,
          'aria-label': zoneLabels[z],
        });
        const topLine = h('span', { class: 'communal-zone-name' }, z);
        const subLine = h('span', { class: 'communal-zone-count' });
        if ((z === 'B2' || z === 'B3') && !zs.unlocked) {
          subLine.appendChild(createUiIcon('lock', 14));
        } else {
          subLine.textContent = `${zs.usedSlots}/${zs.maxSlots}`;
        }
        zBtn.append(topLine, subLine);
        zoneBar.appendChild(zBtn);
      }
      body.appendChild(zoneBar);

      const summary = getCommunalZoneSummary(state, selZone);
      const meterCard = h('div', { class: 'card-item' });
      const mTop = h('div', { class: 'card-top' });
      mTop.append(
        h('span', { class: 'card-title' }, `พื้นที่ส่วนกลางชั้น ${zoneLabels[selZone]}`),
        h('span', { class: 'slot-meter-pill', 'data-role': 'slot-meter' }, `${summary.usedSlots}/${summary.maxSlots} ช่อง`)
      );
      meterCard.appendChild(mTop);
      if (!summary.unlocked) {
        meterCard.appendChild(hIcon('p', { class: 'lock-banner' }, 'lock', summary.reason, 14));
      } else {
        meterCard.appendChild(h('p', { class: 'card-desc' }, `เหลือพื้นที่ว่าง ${summary.freeSlots} ช่อง · รื้อถอนคืนเงินหอ 50% เพื่อจัดผังใหม่ได้ตลอด`));
      }
      const digInfo = selZone === 'B2' || selZone === 'B3' ? getBasementDigInfo(state, Number(selZone.slice(1))) : null;
      if (digInfo && !digInfo.dug) {
        meterCard.append(
          h('p', { class: 'card-desc' }, `ขุดแล้วได้พื้นที่ใหม่ ${summary.maxSlots} ช่อง สร้างได้ทุกอย่างเหมือนชั้น B1 รวมถึงโรงจอดรถเพิ่ม`),
          h('p', { class: 'card-desc cost-hint' }, `ค่าขุด ${digInfo.cost.toLocaleString()} บาท · ค่าดูแลเพิ่ม +${digInfo.monthlyUpkeep.toLocaleString()}/ด.`),
        );
        const cashNow = Math.round(state.cash || 0);
        if (digInfo.canDig && modal.askDig && cashNow >= digInfo.cost) {
          const ask = h('div', { class: 'dig-ask', role: 'group', 'aria-label': `ยืนยันขุดชั้น ${selZone}` });
          const row = h('div', { class: 'dig-ask-row' });
          row.append(
            h('button', { type: 'button', class: 'btn-ghost', 'data-act': 'selectCommunalZone', 'data-zone': selZone }, 'ยังก่อน'),
            h('button', { type: 'button', class: 'btn-sage', 'data-act': 'confirmDigBasement', 'data-zone': selZone }, `จ่าย ${digInfo.cost.toLocaleString()} ขุดเลย`)
          );
          ask.append(
            h('p', { class: 'dig-ask-title' }, `ขุดชั้น ${selZone} เลยไหม`),
            h('p', { class: 'card-desc' }, `เงินหอ ${cashNow.toLocaleString()} เหลือ ${(cashNow - digInfo.cost).toLocaleString()} บาท ขุดแล้วถมคืนไม่ได้`),
            row
          );
          meterCard.appendChild(ask);
        } else {
          meterCard.appendChild(h('button', {
            type: 'button',
            class: digInfo.canDig ? 'btn-sage' : 'btn-ghost',
            style: 'width:100%;min-height:44px;',
            'data-act': 'askDigBasement',
            'data-zone': selZone,
            disabled: !digInfo.canDig,
          }, digInfo.canDig ? `ขุดชั้น ${selZone} (${digInfo.cost.toLocaleString()} บาท)` : 'ยังขุดไม่ได้'));
        }
      } else if (digInfo) {
        meterCard.appendChild(h('p', { class: 'card-desc cost-hint' }, `ค่าดูแลชั้นนี้ ${digInfo.monthlyUpkeep.toLocaleString()} บาท/เดือน`));
      }
      body.appendChild(meterCard);

      const formatCommunalStats = (meta, lv = 1) => {
        if (!meta) return '';
        const st = getCommunalLevelStats(meta, lv) || meta;
        const parts = [];
        if (st.weeklyIncome) parts.push(`รายได้ +${Number(st.weeklyIncome).toLocaleString()}/สัปดาห์`);
        if (st.moodBonus) parts.push(`อารมณ์ +${st.moodBonus}`);
        if (st.pageRiskReduce) parts.push(`เพจแฉ -${st.pageRiskReduce}`);
        if (st.heatReduce) parts.push(`เพ่งเล็ง -${st.heatReduce}`);
        if (st.upkeepDiscountPct) parts.push(`ลดค่าดูแล -${Math.round(st.upkeepDiscountPct * 100)}%`);
        if (st.repairDiscountPct) parts.push(`ลดค่าซ่อม -${Math.round(st.repairDiscountPct * 100)}%`);
        const upkeep = Number(meta.weeklyUpkeep) || 0;
        parts.push(upkeep > 0 ? `ค่าบำรุง -${upkeep.toLocaleString()}/สัปดาห์` : 'ค่าบำรุง 0/สัปดาห์');
        return parts.join(' · ');
      };

      // Installed zones on this communal floor
      if (summary.items.length > 0) {
        const instCard = h('div', { class: 'card-item' });
        instCard.appendChild(h('span', { class: 'card-title' }, `ติดตั้งแล้ว (${summary.items.length} รายการ)`));
        for (const it of summary.items) {
          const meta = getCommunalItemMeta(selZone, it.id);
          const curLv = Math.max(1, Math.min(3, Number(it.level) || 1));
          let invested = Number(meta?.cost) || 0;
          if (selZone !== 'F1') {
            if (curLv >= 2) invested += Number(getCommunalUpgradeCost(selZone, it.id, 1)) || 0;
            if (curLv >= 3) invested += Number(getCommunalUpgradeCost(selZone, it.id, 2)) || 0;
          }
          const refund = Math.max(0, Math.round(invested * 0.5));
          const upgCost = selZone !== 'F1' ? getCommunalUpgradeCost(selZone, it.id, curLv) : null;
          const iRow = h('div', { class: 'rule-row' });
          const iInfo = h('div', { class: 'communal-item-info' });
          iInfo.append(
            h('div', { class: 'card-title' }, `${meta?.name || it.id} · Lv.${curLv} (${it.slots} ช่อง)`),
            h('p', { class: 'card-desc' }, `ช่องที่ ${it.startSlot + 1}${it.slots > 1 ? `-${it.startSlot + it.slots}` : ''}`),
            h('p', { class: 'communal-stat-line' }, formatCommunalStats(meta, curLv))
          );
          const btnWrap = h('div', { style: 'display:flex;flex-direction:column;gap:6px;align-items:stretch;min-width:124px;' });
          if (selZone !== 'F1' && upgCost !== null) {
            btnWrap.appendChild(h('button', {
              type: 'button',
              class: 'btn-primary rule-toggle-btn',
              'data-act': 'upgradeCommunal',
              'data-zone': selZone,
              'data-start-slot': it.startSlot,
            }, `อัป Lv.${curLv + 1} (-${upgCost.toLocaleString()})`));
          } else if (selZone !== 'F1') {
            btnWrap.appendChild(h('span', { class: 'tag', style: 'text-align:center;' }, 'Lv.3 สูงสุด'));
          }
          btnWrap.appendChild(h('button', {
            type: 'button',
            class: 'btn-ghost rule-toggle-btn communal-demolish-btn',
            'data-act': 'demolishCommunal',
            'data-zone': selZone,
            'data-start-slot': it.startSlot,
          }, `รื้อ (+${refund.toLocaleString()})`));
          iRow.append(iInfo, btnWrap);
          instCard.appendChild(iRow);
        }
        body.appendChild(instCard);
      }

      // Phase 2: B1 Parking & Curb Policy Management Panel (keeps upgrade/demolish card above intact)
      if (selZone === 'B1' || summary.items.some((it) => it.id === 'parking')) {
        const parkZones = getParkingAmenities(state);
        const parkZone = parkZones[0] || null;
        const curbList = getCurbParkedList(state);
        if (parkZone) {
          const parkCard = h('div', { class: 'card-item' });
          const pCfg = state.parking || {};
          const curFee = Math.max(0, Math.round(Number(pCfg.monthlyFee) || 0));
          const curPolicy = pCfg.curbPolicy || 'warn';
          const parkLv = Math.max(1, Math.min(3, Math.floor(Number(parkZone.level) || 1)));
          const parkCap = getParkingCapacity(state);
          const assign = pCfg.assignments || {};
          const parkedEntries = Object.entries(assign)
            .filter(([, pid]) => typeof pid === 'string' && pid && state.persons?.[pid]?.status === 'active')
            .map(([slotId, pid]) => ({ slotId, person: state.persons[pid] }));
          const activeAssigned = parkedEntries.length;
          const projMonthly = activeAssigned * curFee;
          const freeCap = Math.max(0, parkCap - activeAssigned);
          const parkTitle = parkZones.length > 1
            ? `โรงจอดรถใต้หอ (${parkZones.length} แห่ง · ${activeAssigned}/${parkCap} คัน · คาดรับ +${projMonthly.toLocaleString()}/เดือน)`
            : `โรงจอดรถใต้หอ Lv.${parkLv} (${activeAssigned}/${parkCap} คัน · คาดรับ +${projMonthly.toLocaleString()}/เดือน)`;

          parkCard.append(
            h('span', { class: 'card-title' }, parkTitle),
            h('p', { class: 'card-desc' }, 'เก็บค่าจอดทุก 4 สัปดาห์ · สร้างเพิ่มหลายแห่งเพื่อรวมความจุได้ · จัดเข้าจอดอัตโนมัติตามงบ (Lv.1=10 · Lv.2=25 · Lv.3=50 คัน/แห่ง)')
          );

          // Monthly Fee Stepper (>= 44px touch targets)
          const feeRow = h('div', { class: 'rule-row', style: 'margin-top:6px;' });
          const feeInfo = h('div', {});
          feeInfo.append(
            h('div', { class: 'card-title' }, `ค่าจอดรายเดือน: ${curFee.toLocaleString()} บาท/คัน`),
            h('p', { class: 'card-desc' }, 'แนะนำ 350–650 บาท (อัป Lv.2/Lv.3 ลูกบ้านยอมจ่ายแพงขึ้น)')
          );
          const feeBtns = h('div', { style: 'display:flex;gap:6px;' });
          feeBtns.append(
            h('button', {
              type: 'button',
              class: 'btn-ghost',
              style: 'min-width:48px;min-height:44px;',
              'data-act': 'adjustParkingFee',
              'data-delta': '-50',
              disabled: curFee <= 0,
            }, '-50'),
            h('button', {
              type: 'button',
              class: 'btn-primary',
              style: 'min-width:48px;min-height:44px;',
              'data-act': 'adjustParkingFee',
              'data-delta': '50',
              disabled: curFee >= 2000,
            }, '+50')
          );
          feeRow.append(feeInfo, feeBtns);
          parkCard.appendChild(feeRow);

          // 3-Level Curb Policy Selector
          const polLabel = h('p', { class: 'card-desc', style: 'margin-top:8px;font-weight:700;' }, 'นโยบายรถจอดล้นหน้าหอ');
          const polRow = h('div', { style: 'display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;margin-top:4px;' });
          [
            { id: 'allow', label: 'ปล่อยจอดฟรี' },
            { id: 'warn', label: 'เตือนก่อน' },
            { id: 'fine', label: 'ห้ามจอด-ปรับจริง' },
          ].forEach((pol) => {
            polRow.appendChild(h('button', {
              type: 'button',
              class: curPolicy === pol.id ? 'btn-primary' : 'btn-ghost',
              style: 'min-height:44px;font-size:14px;padding:6px 4px;',
              'data-act': 'setCurbPolicy',
              'data-policy': pol.id,
            }, pol.label));
          });
          parkCard.append(polLabel, polRow);

          // Parked inside B1 Garage Portal list (expandable, zero 50-row clutter)
          const showAllB1 = Boolean(uiState.modal?.showAllB1Parking);
          const b1Visible = showAllB1 ? parkedEntries : parkedEntries.slice(0, 5);
          const bayTitle = h('p', { class: 'card-desc', style: 'margin-top:10px;font-weight:700;' },
            `รถในโรงจอดใต้หอ: ${activeAssigned}/${parkCap} คัน${freeCap > 0 ? ` (ว่างอีก ${freeCap} ที่)` : ' (เต็มความจุแล้ว)'}`
          );
          parkCard.appendChild(bayTitle);
          if (b1Visible.length === 0) {
            parkCard.appendChild(h('p', { class: 'card-desc' }, 'ยังไม่มีรถจอดในโรงจอด ระบบจะดึงลูกบ้านที่รับค่าจอดไหวเข้ามาให้อัตโนมัติ'));
          } else {
            for (const entry of b1Visible) {
              const bRow = h('div', { class: 'rule-row', style: 'padding:5px 0;border-top:1px solid rgba(20,35,60,0.1);' });
              const bInfo = h('div', {});
              const bTag = hIcon('span', { class: 'tag' }, entry.person.vehicleType, `${entry.person.name} · ${VEHICLE_LABELS[entry.person.vehicleType] || ''}`, 13);
              bInfo.append(
                bTag,
                h('p', { class: 'card-desc' }, `สิทธิ์จอด ${entry.slotId} · เก็บในโรงจอดชั้นใน`)
              );
              bRow.append(
                bInfo,
                h('button', {
                  type: 'button',
                  class: 'btn-ghost',
                  style: 'min-height:44px;',
                  'data-act': 'unassignParking',
                  'data-slot-id': entry.slotId,
                }, 'เอาออก')
              );
              parkCard.appendChild(bRow);
            }
            if (parkedEntries.length > 5) {
              parkCard.appendChild(h('button', {
                type: 'button',
                class: 'btn-ghost',
                style: 'width:100%;min-height:44px;margin-top:6px;',
                'data-act': 'toggleB1ParkingList',
              }, showAllB1 ? 'ย่อรายชื่อรถในโรงจอด' : `ดูรถในโรงจอดทั้งหมด (${parkedEntries.length} คัน)`));
            }
          }

          // Curb-Parked Overflow Summary (expandable so ALL 30+ vehicles on large dorms are reachable)
          const overflowNow = Math.max(0, curbList.length - CURB_GRACE_QUOTA);
          const showAllCurb = Boolean(uiState.modal?.showAllCurbParking);
          const curbVisible = showAllCurb ? curbList : curbList.slice(0, 6);
          parkCard.appendChild(h('p', { class: 'card-desc', style: 'margin-top:10px;font-weight:700;' },
            `รถจอดหน้าตึกตอนนี้: ${curbList.length} คัน${overflowNow > 0 ? ` (เกินโควต้าผ่อนผัน ${overflowNow} คัน)` : ' (ยังไม่เกินโควต้าผ่อนผัน)'}`
          ));
          for (const c of curbVisible) {
            const cRow = h('div', { class: 'rule-row', style: 'padding:4px 0;' });
            const cTag = hIcon('span', { class: 'tag' }, c.vehicleType, `${c.name} · ${VEHICLE_LABELS[c.vehicleType]}`, 13);
            const cLeft = h('div', {});
            cLeft.append(
              cTag,
              h('p', { class: 'card-desc' }, `ชั้น ${c.floor} · ${c.reason} (งบจอด ${c.budgetCap} บ.)${c.actedThisWeek ? ' · จัดการแล้วสัปดาห์นี้' : ''}`)
            );
            cRow.append(
              cLeft,
              h('button', {
                type: 'button',
                class: 'btn-ghost',
                style: 'min-height:44px;',
                'data-act': 'openCurbVehicle',
                'data-person-id': c.personId,
              }, 'จัดการคันนี้')
            );
            parkCard.appendChild(cRow);
          }
          if (curbList.length > 6) {
            parkCard.appendChild(h('button', {
              type: 'button',
              class: 'btn-ghost',
              style: 'width:100%;min-height:44px;margin-top:6px;',
              'data-act': 'toggleCurbParkingList',
            }, showAllCurb ? 'ย่อรายชื่อรถหน้าตึก' : `ดูรถจอดหน้าตึกทั้งหมด (${curbList.length} คัน)`));
          }
          body.appendChild(parkCard);
        }
      }

      // Catalog for selected communal zone
      const catalogItems = digInfo && !digInfo.dug ? [] : getCommunalCatalog(selZone);
      for (const item of catalogItems) {
        const ul = getUnlockStatus(state, item.id);
        const needSlots = item.slots || 1;
        const hasSpace = summary.freeSlots >= needSlots;
        const canBuild = ul.unlocked && hasSpace;
        const cCard = h('div', { class: ul.unlocked ? 'card-item' : 'card-item card-locked' });
        const cTop = h('div', { class: 'card-top' });
        cTop.append(
          h('span', { class: 'card-title' }, `${item.name} (${needSlots} ช่อง)`),
          ul.unlocked
            ? h('span', { class: 'card-cost' }, `${item.cost.toLocaleString()} บาท`)
            : hIcon('span', { class: 'tag tag-locked' }, 'lock', 'ล็อกอยู่', 13)
        );
        cCard.append(
          cTop,
          h('p', { class: 'card-desc' }, item.desc),
          h('p', { class: 'communal-stat-line' }, formatCommunalStats(item))
        );
        if (!ul.unlocked) {
          // Avoid repeating the exact same zone unlock condition banner already shown above
          if (!summary.unlocked && ul.reason === summary.reason) {
            // Condition already shown once under the zone bar
          } else {
            cCard.appendChild(hIcon('p', { class: 'lock-banner' }, 'lock', ul.reason, 14));
          }
        } else if (!hasSpace) {
          cCard.appendChild(h('p', { class: 'card-desc cost-hint' }, `พื้นที่ไม่พอ (ต้องการ ${needSlots} ช่อง · เหลือ ${summary.freeSlots}/${summary.maxSlots} ช่อง)`));
        }
        cCard.appendChild(h('button', {
          type: 'button',
          class: canBuild ? 'btn btn-action' : 'btn btn-ghost',
          'data-act': 'confirmBuildCommunal',
          'data-zone': selZone,
          'data-amenity': item.id,
          disabled: !canBuild,
        }, !ul.unlocked ? 'ยังไม่ปลดล็อก' : (hasSpace ? `ติดตั้ง (${needSlots} ช่อง · ${item.cost.toLocaleString()} บาท)` : 'ช่องเต็มแล้ว')));
        body.appendChild(cCard);
      }
    } else if (activeBuildTab === 'staff') {
      // v0.2.9: Map Rating Review Management Card
      const ratingVal = Number(state.mapRating ?? 4.2);
      const ratingCard = h('div', { class: 'card-item rating-card' });
      const rTop = h('div', { class: 'card-top' });
      rTop.appendChild(h('span', { class: 'card-title' }, 'รีวิวแอปแผนที่หอพัก'));
      const starsWrap = h('div', { class: 'rating-stars-wrap', 'aria-label': `เรตติ้ง ${ratingVal.toFixed(2)} จาก 5.0 ดาว` });
      const filledStars = Math.max(0, Math.min(5, Math.round(ratingVal)));
      const starsRow = h('span', { class: 'rating-stars-row', 'aria-hidden': 'true' });
      for (let si = 0; si < 5; si += 1) {
        starsRow.appendChild(createUiIcon(si < filledStars ? 'star' : 'star_empty', 18));
      }
      starsWrap.append(
        starsRow,
        h('span', { class: 'rating-score-big' }, `${ratingVal.toFixed(2)} / 5.0`)
      );
      const rHint = ratingVal >= 4.5
        ? 'เรตติ้งรีวิวดีเยี่ยม ช่วยดึงผู้สมัครเช่าใหม่เข้ามาเพิ่มขึ้น'
        : (ratingVal < 3.0
          ? 'เรตติ้งรีวิวต่ำ ผู้สมัครใหม่ลดลง ควรเร่งกู้ชื่อเสียงหอพัก'
          : 'เรตติ้งรีวิวระดับกลาง สามารถกู้ชื่อเสียงเพิ่มเพื่อดึงใบสมัครใหม่');
      ratingCard.append(rTop, starsWrap, h('p', { class: 'card-desc' }, rHint));
      if (ratingVal < 4.5) {
        const rActions = h('div', { class: 'major-event-actions' });
        rActions.append(
          h('button', {
            type: 'button',
            class: 'btn btn-danger',
            'data-act': 'manageMapReview',
            'data-mode': 'boost',
            disabled: state.cash < 1200,
          }, 'จ้างหน้าม้าปั่น 5 ดาว (1,200 · เรตติ้ง +0.4, เพจแฉ +4%)'),
          h('button', {
            type: 'button',
            class: 'btn btn-sage btn-primary-teal',
            'data-act': 'manageMapReview',
            'data-mode': 'apologize',
            disabled: state.cash < 2000,
          }, 'ทักขอโทษ+คืนมัดจำ (2,000 · เรตติ้ง +0.3, เพจแฉ -2%)')
        );
        ratingCard.appendChild(rActions);
      }
      body.appendChild(ratingCard);

      // v0.2.9: 3 Building Staff Positions (Money Sink)
      const staffList = getStaffCatalog();
      const totalWeeklyPay = staffList.reduce((sum, st) => sum + (state.staff?.[st.id] ? (st.weeklySalary || 0) : 0), 0);
      const paySummary = h('div', { class: 'surface-flat staff-pay-summary' });
      paySummary.append(
        h('span', { class: 'card-title' }, 'พนักงานประจำหอพัก (3 ตำแหน่ง)'),
        h('p', { class: 'card-desc' }, `ค่าจ้างรายสัปดาห์รวมตอนนี้: ${totalWeeklyPay.toLocaleString()} บาท/สัปดาห์ (หักอัตโนมัติทุกสัปดาห์)`)
      );
      body.appendChild(paySummary);

      const STAFF_LOOKS = {
        guard: { skin: '#D4A57A', hairStyle: 'short', hairColor: '#2B303A', shirtColor: '#1F3447', glasses: false },
        maid: { skin: '#E5BC96', hairStyle: 'bun', hairColor: '#3A2820', shirtColor: '#2A727E', glasses: false },
        tech: { skin: '#C9966B', hairStyle: 'spiky', hairColor: '#1E242B', shirtColor: '#D99B38', glasses: true },
      };

      for (const st of staffList) {
        const hired = Boolean(state.staff?.[st.id]);
        const sCard = h('div', { class: 'card-item staff-card' });
        const sHead = h('div', { class: 'staff-card-head' });
        const avFrame = h('div', { class: 'staff-avatar-frame', 'aria-hidden': 'true' });
        avFrame.appendChild(createBustSvg(STAFF_LOOKS[st.id] || STAFF_LOOKS.guard, hired ? 'happy' : 'main', false));
        const sHeadInfo = h('div', { class: 'staff-head-info' });
        const sTop = h('div', { class: 'card-top' });
        sTop.append(
          h('span', { class: 'card-title' }, st.name),
          h('span', { class: hired ? 'tag tag-juristic' : 'tag' }, hired ? 'ประจำการแล้ว' : `${st.weeklySalary.toLocaleString()}/ส.`)
        );
        sHeadInfo.append(
          sTop,
          h('p', { class: 'card-desc' }, st.desc)
        );
        sHead.append(avFrame, sHeadInfo);
        sCard.append(
          sHead,
          h('p', { class: 'communal-stat-line' }, `ค่าจ้างแรกเข้า ${st.hireCost.toLocaleString()} บาท · เงินเดือน ${st.weeklySalary.toLocaleString()} บาท/สัปดาห์`)
        );
        const staffDisc = getCollectionProgress(state).bonuses.staffHireDiscountPct || 0;
        const effectiveHireCost = Math.max(0, Math.round(st.hireCost * (1 - staffDisc)));
        if (hired) {
          sCard.appendChild(h('button', {
            type: 'button',
            class: 'btn btn-ghost staff-action-btn',
            'data-act': 'fireStaff',
            'data-role': st.id,
          }, `เลิกจ้าง ${st.name}`));
        } else {
          sCard.appendChild(h('button', {
            type: 'button',
            class: 'btn btn-action staff-action-btn',
            'data-act': 'hireStaff',
            'data-role': st.id,
            disabled: state.cash < effectiveHireCost,
          }, `จ้าง ${effectiveHireCost.toLocaleString()} บ. (${st.weeklySalary.toLocaleString()}/ส.${staffDisc > 0 ? ' · ลด 15%' : ''})`));
        }
        body.appendChild(sCard);
      }
    } else if (activeBuildTab === 'themes') {
      // Compact 1-row Dorm Name Bar (expands on tap so Prestige Props are immediately visible)
      const curDormName = getDormDisplayName(state);
      const isRenameOpen = Boolean(modal.renameOpen);
      const signWrap = h('div', { class: 'surface-flat dorm-name-bar' });
      const signRow = h('div', { class: 'dorm-name-summary-row' });
      const signLabelCol = h('div', { class: 'dorm-name-summary-text' });
      signLabelCol.append(
        h('span', { class: 'dorm-name-kicker' }, 'ป้ายชื่อหอพัก (ฟรี)'),
        h('strong', { class: 'dorm-name-current' }, curDormName)
      );
      signRow.append(
        signLabelCol,
        h('button', {
          type: 'button',
          class: 'btn btn-ghost dorm-name-toggle-btn',
          'data-act': 'toggleDormNameEditor',
          'aria-expanded': String(isRenameOpen),
        }, isRenameOpen ? 'พับเก็บ' : 'เปลี่ยนชื่อ')
      );
      signWrap.appendChild(signRow);
      if (isRenameOpen) {
        const editorBox = h('div', { class: 'dorm-name-editor' });
        const countRow = h('div', { class: 'card-top' });
        countRow.append(
          h('span', { class: 'card-desc' }, 'แสดงบนป้ายหลังคา แชทนิติ และหนังสือพิมพ์'),
          h('span', { class: 'tag', id: 'custom-dorm-name-count' }, `${countDormNameChars(curDormName)}/${DORM_NAME_MAX_LEN}`)
        );
        const inputEl = h('input', {
          type: 'text',
          id: 'custom-dorm-name-input',
          class: 'custom-sign-input',
          placeholder: 'เช่น หอสุขใจซอย 9',
          value: curDormName,
          'aria-label': 'ป้ายชื่อหอพัก',
        });
        const signActions = h('div', { class: 'dorm-name-actions' });
        signActions.append(
          hIcon('button', {
            type: 'button',
            class: 'btn btn-ghost dorm-name-rand-btn',
            'data-act': 'randomDormName',
            'data-target-input': 'custom-dorm-name-input',
            'data-target-count': 'custom-dorm-name-count',
          }, 'sparkle', 'สุ่มชื่อ', 15),
          h('button', {
            type: 'button',
            class: 'btn btn-sage btn-primary-teal staff-action-btn',
            'data-act': 'saveCustomDormName',
          }, 'บันทึกชื่อ')
        );
        editorBox.append(countRow, inputEl, signActions);
        signWrap.appendChild(editorBox);
      }
      body.appendChild(signWrap);

      // 3 Prestige Props (shown immediately below the 1-row rename bar)
      const propsHead = h('div', { class: 'surface-flat bldg-section-head' });
      propsHead.append(
        hIcon('span', { class: 'card-title' }, 'sparkle', 'ของแต่งหน้าตึก (3 ชิ้น)', 16),
        h('p', { class: 'card-desc' }, 'ติดตั้งของแต่งถาวรหน้าตึกและดาดฟ้า แสดงผลจริงบนฉากตึกพร้อมโบนัสพิเศษ')
      );
      body.appendChild(propsHead);

      const propsList = getPrestigePropsCatalog();
      const orderedProps = [
        ...propsList.filter((p) => p && p.id === 'customSign'),
        ...propsList.filter((p) => p && p.id !== 'customSign'),
      ];
      for (const pr of orderedProps) {
        const owned = Boolean(state.prestigeProps?.[pr.id]);
        const pCard = h('div', { class: owned ? 'card-item theme-card is-active' : 'card-item theme-card', 'data-prop-card': pr.id });
        const pTop = h('div', { class: 'card-top' });
        pTop.append(
          h('span', { class: 'card-title' }, pr.name),
          h('span', { class: owned ? 'tag tag-juristic' : 'tag' }, owned ? 'ติดตั้งแล้ว' : `${pr.cost.toLocaleString()} บาท`)
        );
        pCard.append(pTop, h('p', { class: 'card-desc' }, pr.desc));
        pCard.appendChild(h('button', {
          type: 'button',
          class: owned ? 'btn btn-ghost staff-action-btn' : 'btn btn-action staff-action-btn',
          'data-act': 'buyPrestigeProp',
          'data-prop-id': pr.id,
          disabled: owned || state.cash < pr.cost,
        }, owned ? 'ติดตั้งหน้าตึกแล้ว' : `ติดตั้ง (${pr.cost.toLocaleString()} บาท)`));
        body.appendChild(pCard);
      }

      const themes = getBuildingThemesCatalog();
      const unlockedThemes = new Set(Array.isArray(state.unlockedThemes) ? state.unlockedThemes : ['classic']);
      const curTheme = state.buildingTheme || 'classic';

      const themeHead = h('div', { class: 'card-item' });
      themeHead.append(
        hIcon('span', { class: 'card-title' }, 'building', 'รีโนเวตธีมตึก (7 ธีม)', 16),
        h('p', { class: 'card-desc' }, 'เปลี่ยนโฉมผนัง หลังคา และป้ายตึกพร้อมความสามารถพิเศษเฉพาะธีม ซื้อครั้งเดียวสลับใช้งานได้ตลอด')
      );
      body.appendChild(themeHead);

      for (const th of themes) {
        const isOwned = unlockedThemes.has(th.id);
        const isActive = curTheme === th.id;
        const tCard = h('div', { class: isActive ? 'card-item theme-card is-active' : 'card-item theme-card' });
        const tTop = h('div', { class: 'card-top' });
        const nameWrap = h('span', { class: 'theme-name-wrap' });
        const sw = h('span', { class: 'theme-swatch-row', 'aria-hidden': 'true' });
        for (const colHex of (th.swatch || ['#14233C', '#D95C66', '#FBF5E6'])) {
          const dot = h('span', { class: 'theme-swatch-dot' });
          dot.style.backgroundColor = colHex;
          sw.appendChild(dot);
        }
        nameWrap.append(sw, h('span', { class: 'card-title' }, th.name));
        tTop.append(
          nameWrap,
          h('span', { class: isActive ? 'tag tag-juristic' : 'tag' }, isActive ? 'กำลังใช้งาน' : (isOwned ? 'เป็นเจ้าของแล้ว' : `${th.cost.toLocaleString()} บาท`))
        );
        tCard.append(tTop, h('p', { class: 'card-desc' }, th.desc));
        tCard.appendChild(h('button', {
          type: 'button',
          class: isActive ? 'btn-ghost staff-action-btn' : (isOwned ? 'btn-primary staff-action-btn' : 'btn-sage staff-action-btn'),
          'data-act': 'buyOrSelectTheme',
          'data-theme-id': th.id,
          disabled: isActive || (!isOwned && state.cash < th.cost),
        }, isActive ? 'กำลังใช้งานธีมนี้' : (isOwned ? `สลับใช้ธีม ${th.name}` : `ซื้อและรีโนเวต (${th.cost.toLocaleString()} บาท)`)));
        body.appendChild(tCard);
      }
    } else if (activeBuildTab === 'bulk') {
      const bulkCat = modal.bulkCategory === 'upgrade' ? 'upgrade' : 'furniture';
      const furnCatalog = (data.catalog.FURNITURE || []).filter((f) => FURN_SLOTS.includes(f.slot));
      const upgCatalog = data.catalog.ROOM_UPGRADES || [];
      const furnById = new Map(furnCatalog.map((f) => [f.id, f]));

      const selItemId = resolveBulkItemId(bulkCat, modal.bulkItemId || '', data);
      modal.bulkItemId = selItemId;

      const catBar = h('div', { class: 'bulk-cat-bar bldg-subtabs', role: 'tablist', 'aria-label': 'หมวดเหมาติด' });
      catBar.append(
        h('button', {
          type: 'button',
          role: 'tab',
          'aria-selected': String(bulkCat === 'furniture'),
          class: bulkCat === 'furniture' ? 'btn-sage is-active' : 'btn-ghost',
          'data-act': 'selectBulkCategory',
          'data-category': 'furniture',
        }, 'เฟอร์นิเจอร์ในห้อง'),
        h('button', {
          type: 'button',
          role: 'tab',
          'aria-selected': String(bulkCat === 'upgrade'),
          class: bulkCat === 'upgrade' ? 'btn-sage is-active' : 'btn-ghost',
          'data-act': 'selectBulkCategory',
          'data-category': 'upgrade',
        }, 'งานช่างโครงสร้าง')
      );
      body.appendChild(catBar);

      const pickerCard = h('div', { class: 'card-item bulk-picker-card' });
      pickerCard.appendChild(h('span', { class: 'card-title' }, 'เลือกรายการที่จะเหมาติด'));
      const itemStrip = h('div', { class: 'bulk-item-strip', role: 'listbox', 'aria-label': 'รายการเหมาติด' });
      const pickerItems = bulkCat === 'furniture' ? furnCatalog : upgCatalog;
      for (const it of pickerItems) {
        const info = getBulkInstallEligibleRooms(state, bulkCat, it.id);
        const miss = info.eligibleRooms.length;
        const statusText = info.totalRooms === 0
          ? 'ยังไม่มีห้อง'
          : (miss === 0 ? 'ครบทุกห้อง' : `ขาด ${miss} ห้อง`);
        const isSel = it.id === selItemId;
        const itemBtn = h('button', {
          type: 'button',
          role: 'option',
          'aria-selected': String(isSel),
          class: `bulk-item-card${isSel ? ' is-selected' : ''}`,
          'data-act': 'selectBulkItemCard',
          'data-item-id': it.id,
        });
        itemBtn.append(
          h('span', { class: 'bulk-item-card-name' }, it.name),
          h('span', { class: 'bulk-item-card-price' }, `${it.cost.toLocaleString()} บ.`),
          h('span', { class: `bulk-item-card-status${miss === 0 && info.totalRooms > 0 ? ' is-done' : ''}` }, statusText)
        );
        itemStrip.appendChild(itemBtn);
      }
      pickerCard.appendChild(itemStrip);

      const bulkInfo = selItemId ? getBulkInstallEligibleRooms(state, bulkCat, selItemId) : null;
      if (bulkInfo && bulkInfo.ok && bulkInfo.item) {
        const it = bulkInfo.item;
        const metaRow = h('div', { class: 'card-top' });
        metaRow.append(
          h('span', { class: 'card-cost' }, `${it.cost.toLocaleString()} บาท / ห้อง`),
          h('span', { class: 'tag' }, `ติดแล้ว ${bulkInfo.installedCount}/${bulkInfo.totalRooms} ห้อง`)
        );
        pickerCard.append(metaRow, h('p', { class: 'card-desc' }, it.desc));
      }
      body.appendChild(pickerCard);

      if (!bulkInfo || !bulkInfo.ok) {
        const empty = h('div', { class: 'card-item' });
        empty.appendChild(h('p', { class: 'card-desc' }, 'ไม่พบรายการที่เลือก'));
        body.appendChild(empty);
      } else if (bulkInfo.totalRooms === 0) {
        const empty = h('div', { class: 'card-item' });
        empty.appendChild(h('p', { class: 'card-desc' }, 'ยังไม่มีห้องพักในหอ สร้างห้องบนชั้น 2 ขึ้นไปก่อนแล้วค่อยกลับมาเหมาติดได้เลย'));
        body.appendChild(empty);
      } else if (bulkInfo.eligibleRooms.length === 0) {
        const doneCard = h('div', { class: 'card-item' });
        doneCard.appendChild(hIcon('p', { class: 'card-desc note-line' }, 'check', `ทุกห้องในหอ (${bulkInfo.totalRooms} ห้อง) ติดตั้ง "${bulkInfo.item.name}" ครบหมดแล้ว!`, 15));
        body.appendChild(doneCard);
      } else {
        const eligibleSet = new Set(bulkInfo.eligibleRooms.map((r) => r.id));
        const selectedIds = (Array.isArray(modal.bulkSelectedIds) ? modal.bulkSelectedIds : []).filter((id) => eligibleSet.has(id));
        const selectedSet = new Set(selectedIds);
        const totalCost = bulkInfo.item.cost * selectedIds.length;
        const canAfford = state.cash >= totalCost;

        const ctrlCard = h('div', { class: 'card-item' });
        const ctrlHead = h('div', { class: 'card-top' });
        ctrlHead.append(
          h('span', { class: 'card-title' }, `ห้องที่ยังไม่ได้ติด (${bulkInfo.eligibleRooms.length} ห้อง)`),
          h('span', { class: 'tag' }, `เลือก ${selectedIds.length} ห้อง`)
        );
        const ctrlBar = h('div', { class: 'bulk-ctrl-bar' });
        ctrlBar.append(
          h('button', {
            type: 'button',
            class: 'btn-sage',
            'data-act': 'bulkSelectAll',
            disabled: selectedIds.length === bulkInfo.eligibleRooms.length,
          }, `เลือกทุกห้องที่ยังขาด (${bulkInfo.eligibleRooms.length})`),
          h('button', {
            type: 'button',
            class: 'btn-ghost',
            'data-act': 'bulkClearSelection',
            disabled: selectedIds.length === 0,
          }, 'ล้างที่เลือก')
        );
        ctrlCard.append(ctrlHead, ctrlBar);

        const roomList = h('div', { class: 'bulk-room-list' });
        for (const r of bulkInfo.eligibleRooms) {
          const isSel = selectedSet.has(r.id);
          const rowBtn = h('button', {
            type: 'button',
            class: isSel ? 'bulk-room-row is-selected' : 'bulk-room-row',
            'data-act': 'bulkToggleRoom',
            'data-room-id': r.id,
            'aria-pressed': String(isSel),
          });
          const checkBox = h('span', { class: isSel ? 'bulk-check is-selected' : 'bulk-check', 'aria-hidden': 'true' });
          if (isSel) checkBox.appendChild(createUiIcon('check', 14));
          const roomInfo = h('span', { class: 'bulk-room-info' });
          const mainLabel = h('span', { class: 'bulk-room-name' }, `ชั้น ${r.floor} · ช่อง ${r.slot + 1} (Lv.${r.level})`);
          const subParts = [r.occupied ? 'มีผู้เช่า' : 'ห้องว่าง'];
          if (r.replacesId) {
            const oldItem = furnById.get(r.replacesId);
            subParts.push(`แทน: ${oldItem ? oldItem.name : r.replacesId}`);
          }
          roomInfo.append(mainLabel, h('span', { class: 'bulk-room-sub' }, subParts.join(' · ')));
          rowBtn.append(checkBox, roomInfo, h('span', { class: 'bulk-room-price' }, `${bulkInfo.item.cost.toLocaleString()}`));
          roomList.appendChild(rowBtn);
        }
        ctrlCard.appendChild(roomList);
        body.appendChild(ctrlCard);

        const sumCard = h('div', { class: 'card-item bulk-summary-card' });
        const sumTop = h('div', { class: 'card-top' });
        sumTop.append(
          h('span', { class: 'card-title' }, `สรุปเหมาติด: ${selectedIds.length} ห้อง`),
          h('span', { class: 'card-cost' }, `รวม ${totalCost.toLocaleString()} บาท`)
        );
        const cashHint = selectedIds.length > 0 && !canAfford
          ? `เงินหอที่มี ${state.cash.toLocaleString()} บาท (ขาดอีก ${(totalCost - state.cash).toLocaleString()} บาท)`
          : `เงินหอที่มี ${state.cash.toLocaleString()} บาท`;
        sumCard.append(
          sumTop,
          h('p', { class: selectedIds.length > 0 && !canAfford ? 'card-desc cost-hint' : 'card-desc' }, cashHint),
          h('button', {
            type: 'button',
            class: 'btn btn-action bulk-confirm-btn',
            'data-act': 'confirmBulkInstall',
            disabled: selectedIds.length === 0 || !canAfford,
          }, selectedIds.length === 0
            ? 'เลือกห้องที่ต้องการติดตั้งก่อน'
            : (!canAfford
              ? `เงินหอไม่พอ (ต้องการ ${totalCost.toLocaleString()} บาท)`
              : `ยืนยันเหมาติด ${selectedIds.length} ห้อง (${totalCost.toLocaleString()} บาท)`))
        );
        body.appendChild(sumCard);
      }
    } else {
    // Dorm Identity + Compact 2-line Soi 9 Market Trend & Season Strip
    const identity = computeDormIdentity(state);
    const trend = getMarketTrendInfo(state);
    const season = getSeasonInfo(state.week);
    const idCard = h('div', { class: 'surface-flat identity-banner' });
    const newsStrip = h('div', { class: 'bldg-news-compact' });
    newsStrip.append(
      h('span', { class: `trend-chip trend-${trend.kind}` }, `ข่าวซอย 9: ${trend.name}`),
      hIcon('span', { class: 'card-desc bldg-season-line' }, season.icon, `ฤดู${season.name} · ${trend.effect}`, 14)
    );
    idCard.append(
      hIcon('span', { class: 'card-title' }, identity.icon, `ฉายาหอ: ${identity.name}`, 17),
      h('p', { class: 'card-desc' }, identity.desc),
      newsStrip
    );

    // Big Building-Wide Events (1x per 48 weeks)
    const bigCard = h('div', { class: 'card-item' });
    bigCard.appendChild(h('span', { class: 'card-title' }, 'กิจกรรมใหญ่ประจำตึก (จัดได้ปีละครั้ง)'));
    for (const bev of BIG_EVENTS) {
      const lastW = Number(state.bigEventLastWeek?.[bev.id] || 0);
      const remain = lastW > 0 ? Math.max(0, 48 - (state.week - lastW)) : 0;
      const bRow = h('div', { class: 'rule-row bldg-event-row' });
      const bInfo = h('div', { class: 'bldg-event-info' });
      bInfo.appendChild(h('div', { class: 'card-title' }, `${bev.name}`));
      const chipsWrap = h('div', { class: 'effect-chips' });
      for (const part of String(bev.desc || '').split(' · ').filter(Boolean)) {
        chipsWrap.appendChild(h('span', { class: 'effect-chip' }, part));
      }
      bInfo.appendChild(chipsWrap);
      bRow.append(
        bInfo,
        h('button', {
          type: 'button',
          class: remain > 0 ? 'btn btn-ghost rule-toggle-btn bldg-event-btn' : 'btn btn-action rule-toggle-btn bldg-event-btn',
          'data-act': 'hostBigEvent',
          'data-big-event': bev.id,
          disabled: remain > 0,
        }, remain > 0 ? `รออีก ${remain} ส.` : `จัด ${bev.cost.toLocaleString()}`)
      );
      bigCard.appendChild(bRow);
    }

    const floorCard = h('div', { class: 'card-item' });
    const floorTop = h('div', { class: 'card-top' });
    floorTop.append(
      h('span', { class: 'card-title' }, `ต่อเติมชั้น ${nextFloorNum}`),
      h('span', { class: 'card-cost' }, `${floorCost.toLocaleString()} บาท`)
    );
    floorCard.append(
      floorTop,
      h('p', { class: 'card-desc' }, `เพิ่มพื้นที่ ${curW} ช่องใหม่ ต่อสูงขึ้นได้ไม่จำกัดชั้น`),
      h('p', { class: 'card-desc cost-hint' }, `ค่าดูแลเพิ่ม +${floorUpkeepAdd.toLocaleString()}/ด.`),
      h('button', { type: 'button', class: 'btn-primary', 'data-act': 'confirmBuildFloor' }, 'สร้างชั้นใหม่')
    );

    const sideCard = h('div', { class: 'card-item' });
    const sideTop = h('div', { class: 'card-top' });
    const canWiden = canExpandBuildingWidth(state);
    sideTop.append(
      h('span', { class: 'card-title' }, canWiden ? `ขยายด้านข้างเป็น ${curW + 1} ช่อง/ชั้น` : `ตึกกว้าง ${curW} ช่อง/ชั้น`),
      h('span', { class: 'card-cost' }, canWiden ? `${sideCost.toLocaleString()} บาท` : 'กว้างสุดแล้ว')
    );
    if (!canWiden) {
      sideCard.append(sideTop, h('p', { class: 'card-desc' }, 'ขยายด้านข้างเต็มที่แล้ว ต่อเติมชั้นใหม่เพื่อเพิ่มห้องได้'));
    } else sideCard.append(
      sideTop,
      h('p', { class: 'card-desc' }, 'เพิ่ม +1 ช่องให้ครบทุกชั้นพร้อมกัน (รวมชั้น 1 ส่วนกลาง)'),
      h('p', { class: 'card-desc cost-hint' }, `ค่าดูแลเพิ่ม +${sideUpkeepAdd.toLocaleString()}/ด.`),
      h('button', { type: 'button', class: 'btn-sage', 'data-act': 'confirmExpandWidth' }, 'ขยายความกว้าง +1 ช่อง')
    );

    // Dorm Rules (3 switches)
    const rules = state.dormRules || {};
    const rulesCard = h('div', { class: 'card-item' });
    rulesCard.appendChild(h('span', { class: 'card-title' }, 'กฎระเบียบหอพัก'));
    const ruleDefs = [
      { key: 'allowPets', label: 'อนุญาตสัตว์เลี้ยง', desc: 'ใบสมัครเพิ่ม +15%, ค่าเช่าห้องมีสัตว์ +250, ห้องโทรมไวขึ้น' },
      { key: 'quietHours', label: 'งดเสียงหลัง 4 ทุ่ม', desc: 'ดึงคนรักสงบมากขึ้น ปรับเงินสายเสียงดังได้' },
      { key: 'strictScreen', label: 'ตรวจประวัติเข้ม', desc: 'ลดโอกาสเจอสายเทาลง 45% แต่ใบสมัครลดลง 1 คน' },
    ];
    for (const rd of ruleDefs) {
      const on = Boolean(rules[rd.key]);
      const rRow = h('div', { class: 'rule-row' });
      const info = h('div', {});
      info.append(h('div', { class: 'card-title' }, rd.label), h('p', { class: 'card-desc' }, rd.desc));
      rRow.append(
        info,
        h('button', {
          type: 'button',
          class: on ? 'btn-sage rule-toggle-btn' : 'btn-ghost rule-toggle-btn',
          'data-act': 'toggleDormRule',
          'data-rule': rd.key,
          'aria-pressed': String(on),
        }, on ? 'เปิดอยู่' : 'ปิดอยู่')
      );
      rulesCard.appendChild(rRow);
    }

    // Floor Keycard Security Upgrades (F2..Fn)
    const keycardCard = h('div', { class: 'card-item' });
    const kcMeta = (data.catalog.FLOOR_UPGRADES || [])[0] || { cost: 3200, desc: 'กันเหตุของหายทั้งชั้น 100% · ค่าเช่าทั้งชั้น +5% · โอกาสเจอเบาะแสดึก +20%' };
    keycardCard.append(
      h('span', { class: 'card-title' }, 'คีย์การ์ดประจำชั้น (3,200 บาท/ชั้น)'),
      h('p', { class: 'card-desc' }, kcMeta.desc)
    );
    for (const fl of (state.floors || []).filter((f) => f.kind === 'residential')) {
      const kRow = h('div', { class: 'rule-row' });
      kRow.append(
        h('span', { class: 'card-title' }, `ชั้น F${fl.floor}`),
        fl.hasKeycard
          ? hIcon('button', {
            type: 'button',
            class: 'btn-ghost rule-toggle-btn',
            'data-act': 'confirmBuyKeycard',
            'data-floor': fl.floor,
            disabled: true,
          }, 'check', 'ติดแล้ว', 14)
          : h('button', {
            type: 'button',
            class: 'btn-sage rule-toggle-btn',
            'data-act': 'confirmBuyKeycard',
            'data-floor': fl.floor,
            disabled: false,
          }, 'ติด 3,200')
      );
      keycardCard.appendChild(kRow);
    }

    // Floor Elevator Network (F2..Fn)
    const elevCard = h('div', { class: 'card-item' });
    const elevMeta = (data.catalog.FLOOR_UPGRADES || []).find((u) => u.id === 'floor_elevator')
      || { cost: 6500, desc: 'เดินข้ามชั้นไวขึ้น · ลดเสียงตีนหนักบางส่วน · เพิ่มอารมณ์ชั้นสูงและผู้สูงอายุ · บรรเทาเหตุไฟดับ/น้ำไม่ไหล' };
    elevCard.append(
      hIcon('span', { class: 'card-title' }, 'elevator', `ลิฟต์เชื่อมชั้น (${elevMeta.cost.toLocaleString()} บาท/ชั้น)`, 17),
      h('p', { class: 'card-desc' }, elevMeta.desc)
    );
    for (const fl of (state.floors || []).filter((f) => f.kind === 'residential')) {
      const eRow = h('div', { class: 'rule-row' });
      eRow.append(
        h('span', { class: 'card-title' }, `ชั้น F${fl.floor}`),
        fl.hasElevator
          ? hIcon('button', {
            type: 'button',
            class: 'btn-ghost rule-toggle-btn',
            'data-act': 'confirmBuyElevator',
            'data-floor': fl.floor,
            disabled: true,
          }, 'check', 'ติดแล้ว', 14)
          : h('button', {
            type: 'button',
            class: 'btn-primary rule-toggle-btn',
            'data-act': 'confirmBuyElevator',
            'data-floor': fl.floor,
            disabled: false,
          }, `ติด ${elevMeta.cost.toLocaleString()}`)
      );
      elevCard.appendChild(eRow);
    }

    body.append(idCard, bigCard, floorCard, sideCard, elevCard, keycardCard, rulesCard);
    }
  } else if (activeKind === 'applicants') {
    const vacantRooms = Object.values(state.rooms)
      .filter((r) => !r.householdId)
      .sort(compareRoomsByFloorSlot);
    const targetRoomId = (modal.roomId && state.rooms[modal.roomId] && !state.rooms[modal.roomId].householdId)
      ? modal.roomId
      : (vacantRooms[0]?.id || null);
    const localChildCount = (state.applicants || []).filter((a) => a.isLocalChild).length;
    titleEl.textContent = localChildCount > 0
      ? `ใบสมัคร (${state.applicants.length} · ลูก ${localChildCount})`
      : `ใบสมัคร (${state.applicants.length})`;

    if (vacantRooms.length === 0 && state.applicants.length === 0) {
      body.appendChild(h('p', { class: 'card-desc' }, 'ตอนนี้ยังไม่มีห้องว่าง สร้างห้องพักก่อนเพื่อรับผู้เช่า'));
    } else if (state.applicants.length === 0) {
      body.appendChild(h('button', { type: 'button', class: 'btn-primary', 'data-act': 'refreshApplicants' }, 'เรียกใบสมัครชุดใหม่'));
    } else {
      if (vacantRooms.length === 0) {
        body.appendChild(h('p', { class: 'card-desc' }, 'ยังไม่มีห้องว่าง แต่มีลูกหลานในหอรอห้องแยกอยู่ ต่อหรือสร้างห้องเพิ่มเพื่อรับเข้าอยู่ได้เลย'));
      } else if (vacantRooms.length > 1) {
        const pickCard = h('div', { class: 'card-item' });
        pickCard.appendChild(h('span', { class: 'card-title' }, 'เลือกห้องเป้าหมายที่จะรับเข้าอยู่'));
        const row = h('div', { class: 'tag-row' });
        for (const vr of vacantRooms) {
          row.appendChild(h('button', {
            type: 'button',
            class: vr.id === targetRoomId ? 'btn-primary' : 'btn-ghost',
            'data-act': 'selectApplicantRoom',
            'data-room-id': vr.id,
          }, `ชั้น ${vr.floor} ช่อง ${vr.slot + 1} (Lv.${vr.level})`));
        }
        pickCard.appendChild(row);
        body.appendChild(pickCard);
      }
      for (const app of state.applicants) {
        const card = h('div', { class: 'card-item' });
        const row = h('div', { class: 'card-row' });
        const bust = h('div', { class: 'bust-frame' });
        bust.appendChild(createBustSvg(app.look, 'main', false, app.lastTell || null));
        const info = h('div', {});
        const job = data.catalog.JOBS.find((j) => j.id === app.jobId);
        const weeksLeft = Math.max(0, (app.expiresWeek || state.week) - state.week);
        const metaLine = h('p', { class: 'card-desc' });
        const jobShiftStr = formatJobWithShift(job?.name, app.shift);
        metaLine.append(
          document.createTextNode(`${jobShiftStr ? `${jobShiftStr} · ` : ''}`),
          h('span', { class: 'nowrap', 'data-role': 'deposit' }, `มัดจำ\u00A0+${(app.depositOffer || 0).toLocaleString()}`)
        );
        info.append(
          h('div', { class: 'card-title' }, `${app.name} (${app.age} ปี)`),
          metaLine
        );
        const appImpression = getApplicantFirstImpression(state, app);
        if (appImpression) {
          info.appendChild(h('p', { class: 'card-desc impression-line' }, `สังเกต: ${appImpression}`));
        }
        const guestQuote = getGuestById(app.vipId)?.text?.apply;
        if (guestQuote) {
          const quoteBox = h('div', { class: 'surface-flat applicant-quote-box' });
          quoteBox.appendChild(h('p', { class: 'interview-quote' }, `“${guestQuote}”`));
          info.appendChild(quoteBox);
        }
        if (app.isLocalChild) {
          info.appendChild(h('p', { class: 'card-desc' }, `รอห้องว่างอีก ${weeksLeft} สัปดาห์`));
        }
        const tags = h('div', { class: 'tag-row' });
        if (app.vipTag) {
          tags.appendChild(hIcon('span', { class: 'tag vip-tag' }, 'star', app.vipTag, 13));
        }
        if (VALID_VEHICLE_TYPES.includes(app.vehicleType)) {
          tags.appendChild(hIcon('span', { class: 'tag' }, app.vehicleType, VEHICLE_LABELS[app.vehicleType], 13));
        }
        if (app.isLocalChild) {
          tags.appendChild(h('span', { class: 'tag local-child' }, 'ลูกหลานในหอ'));
        }
        if (app.referredBy?.name) {
          tags.appendChild(h('span', { class: 'tag local-child' }, `แนะนำโดย ${app.referredBy.name}`));
        }
        const revSet = new Set(Array.isArray(app.revealedTraits) ? app.revealedTraits : []);
        for (const tId of app.traits || []) {
          if (revSet.has(tId)) {
            const tm = data.traits.traits.find((t) => t.id === tId);
            if (tm) tags.appendChild(h('span', { class: 'tag' }, tm.name));
          } else {
            tags.appendChild(h('span', { class: 'tag unknown-trait' }, '???'));
          }
        }
        info.appendChild(tags);
        row.append(bust, info);
        const btnRow = h('div', { class: 'applicant-actions' });
        btnRow.append(
          h('button', {
            type: 'button',
            class: 'btn btn-action',
            'data-act': 'openInterview',
            'data-app-id': app.id,
            'data-room-id': targetRoomId || '',
          }, 'สัมภาษณ์'),
          h('button', {
            type: 'button',
            class: 'btn btn-sage btn-primary-teal',
            'data-act': 'acceptApplicant',
            'data-app-id': app.id,
            'data-room-id': targetRoomId || '',
            disabled: !targetRoomId,
          }, targetRoomId ? 'รับเข้าเลย' : 'สร้างห้องก่อน'),
          h('button', {
            type: 'button',
            class: 'btn btn-danger-outline',
            'data-act': 'rejectApplicant',
            'data-app-id': app.id,
          }, 'ปฏิเสธ')
        );
        card.append(row, btnRow);
        body.appendChild(card);
      }
      if (vacantRooms.length > 0) {
        stickyFooter = hIcon('button', { type: 'button', class: 'btn btn-ghost btn-neutral applicant-refresh-btn', 'data-act': 'refreshApplicants' }, 'refresh', 'สุ่มใบสมัครชุดใหม่', 16);
      }
    }
  } else if (activeKind === 'interview') {
    const app = (state.applicants || []).find((a) => a.id === modal.appId);
    const vacantRooms = Object.values(state.rooms)
      .filter((r) => !r.householdId)
      .sort(compareRoomsByFloorSlot);
    const targetRoomId = (modal.roomId && state.rooms[modal.roomId] && !state.rooms[modal.roomId].householdId)
      ? modal.roomId
      : (vacantRooms[0]?.id || null);

    if (!app) {
      titleEl.textContent = 'ผู้สมัครถอนตัวแล้ว';
      body.append(
        h('p', { class: 'card-desc' }, 'ผู้สมัครคนนี้ออกจากคิวไปแล้ว'),
        h('button', { type: 'button', class: 'btn-primary', 'data-act': 'openApplicants', 'data-room-id': targetRoomId || '' }, 'กลับหน้าใบสมัคร')
      );
    } else {
      titleEl.textContent = `สัมภาษณ์: ${app.name}`;
      const job = data.catalog.JOBS.find((j) => j.id === app.jobId);
      const topCard = h('div', { class: 'card-item' });
      const row = h('div', { class: 'card-row' });
      const bust = h('div', { class: 'bust-frame bust-lg' });
      bust.appendChild(createBustSvg(app.look, 'main', false, app.lastTell || null));
      const info = h('div', {});
      const intJobShift = formatJobWithShift(job?.name, app.shift);
      info.append(
        h('div', { class: 'card-title' }, `${app.name} (${app.age} ปี)`),
        h('p', { class: 'card-desc' }, `${intJobShift ? `${intJobShift} · ` : ''}มัดจำ +${(app.depositOffer || 0).toLocaleString()}`),
        h('p', { class: 'card-desc impression-line' }, getApplicantFirstImpression(state, app))
      );
      const tags = h('div', { class: 'tag-row' });
      if (app.vipTag) {
        tags.appendChild(hIcon('span', { class: 'tag vip-tag' }, 'star', app.vipTag, 13));
      }
      if (VALID_VEHICLE_TYPES.includes(app.vehicleType)) {
        tags.appendChild(hIcon('span', { class: 'tag' }, app.vehicleType, VEHICLE_LABELS[app.vehicleType], 13));
      }
      const flirtTag = getFlirtTag(state, app);
      if (flirtTag) tags.appendChild(h('span', { class: 'tag flirt-tag' }, flirtTag));
      const revSet = new Set(Array.isArray(app.revealedTraits) ? app.revealedTraits : []);
      for (const tId of app.traits || []) {
        if (revSet.has(tId)) {
          const tm = data.traits.traits.find((t) => t.id === tId);
          if (tm) tags.appendChild(h('span', { class: 'tag' }, tm.name));
        } else {
          tags.appendChild(h('span', { class: 'tag unknown-trait surface-flat' }, '???'));
        }
      }
      info.appendChild(tags);
      row.append(bust, info);
      const askedCount = (app.askedTopics || []).length;
      const maxPatience = Math.max(1, app.patience || 3);
      const remainPatience = Math.max(0, maxPatience - askedCount);
      const patienceBox = h('div', { class: 'patience-box' });
      patienceBox.appendChild(h('p', { class: 'card-desc patience-label' },
        `ความอดทน (ถามไปแล้ว ${askedCount}/${maxPatience} ข้อ)${askedCount >= maxPatience ? ' · ถามต่ออาจถอนตัว' : ''}`));
      const patienceBar = h('div', { class: 'patience-meter', 'aria-hidden': 'true' });
      const segTone = remainPatience <= 1 ? 'is-warn' : 'is-ok';
      for (let pi = 0; pi < maxPatience; pi += 1) {
        patienceBar.appendChild(h('span', {
          class: pi < remainPatience ? `patience-seg is-filled ${segTone}` : 'patience-seg is-empty',
        }));
      }
      patienceBox.appendChild(patienceBar);
      topCard.append(row, patienceBox);
      body.appendChild(topCard);

      // Latest interview answer (<= 2 lines)
      const latest = (app.interviewLog || [])[(app.interviewLog || []).length - 1];
      if (latest) {
        const ansCard = h('div', { class: `card-item interview-reply${latest.highlighted ? ' sense-highlight' : ''}` });
        if (latest.highlighted) {
          ansCard.appendChild(hIcon('p', { class: 'sense-header' }, 'sparkle', 'เซนส์นิติจับพิรุธได้', 14));
        }
        ansCard.appendChild(h('p', { class: 'interview-quote' }, `“${latest.text}”`));
        if (latest.note) {
          ansCard.appendChild(h('p', { class: 'card-desc note-line' }, `บันทึกคำให้การ: ${latest.note}`));
        }
        body.appendChild(ansCard);
      }

      // 4 Interview Topics (cream neutral cards; muted + check when asked)
      const qCard = h('div', { class: 'card-item' });
      qCard.appendChild(h('span', { class: 'card-title' }, 'เลือกหัวข้อซักถาม'));
      const qGrid = h('div', { class: 'topic-grid' });
      const convTopics = (data.interviews?.topics || []).filter((t) => t.id !== 'deposit_negotiate');
      for (const t of convTopics) {
        const asked = (app.askedTopics || []).includes(t.id);
        qGrid.appendChild(
          asked
            ? hIcon('button', {
              type: 'button',
              class: 'btn interview-q-btn is-asked',
              'data-act': 'askInterview',
              'data-app-id': app.id,
              'data-topic': t.id,
              'data-room-id': targetRoomId || '',
              disabled: true,
            }, 'check', t.label, 14)
            : h('button', {
              type: 'button',
              class: 'btn btn-ghost btn-neutral interview-q-btn',
              'data-act': 'askInterview',
              'data-app-id': app.id,
              'data-topic': t.id,
              'data-room-id': targetRoomId || '',
              disabled: false,
            }, t.label)
        );
      }
      qCard.appendChild(qGrid);

      // Separated Deposit Negotiation Section (+500 / -300)
      const depSection = h('div', { class: 'interview-deposit-section' });
      depSection.appendChild(h('div', { class: 'interview-subhead' }, 'ต่อรองค่ามัดจำ'));
      const depRow = h('div', { class: 'two-col-actions' });
      depRow.append(
        h('button', {
          type: 'button',
          class: 'btn btn-ghost btn-neutral interview-dep-btn is-raise',
          'data-act': 'negotiateDeposit',
          'data-app-id': app.id,
          'data-mode': 'raise',
          'data-room-id': targetRoomId || '',
          disabled: Boolean(app.negotiatedDeposit),
        }, '+ เพิ่มมัดจำ 500'),
        h('button', {
          type: 'button',
          class: 'btn btn-ghost btn-neutral interview-dep-btn is-lower',
          'data-act': 'negotiateDeposit',
          'data-app-id': app.id,
          'data-mode': 'lower',
          'data-room-id': targetRoomId || '',
          disabled: Boolean(app.negotiatedDeposit),
        }, '- ลดมัดจำ 300')
      );
      depSection.appendChild(depRow);
      qCard.appendChild(depSection);
      body.appendChild(qCard);

      // Bottom Decision Row
      const decRow = h('div', { class: 'two-col-actions' });
      decRow.append(
        h('button', {
          type: 'button',
          class: 'btn btn-sage btn-primary-teal',
          'data-act': 'acceptApplicant',
          'data-app-id': app.id,
          'data-room-id': targetRoomId || '',
          disabled: !targetRoomId,
        }, targetRoomId ? 'รับเข้าเลย' : 'สร้างห้องก่อน'),
        h('button', {
          type: 'button',
          class: 'btn btn-danger-outline',
          'data-act': 'rejectApplicant',
          'data-app-id': app.id,
        }, 'ปฏิเสธ')
      );
      stickyFooter = decRow;
    }
  } else if (activeKind === 'alumni') {
    const activeAlumniTab = ['family', 'secrets'].includes(modal.tab) ? modal.tab : 'registry';
    titleEl.textContent = 'ทะเบียนลูกบ้าน';

    // Single-row underline tabs (.bldg-tabs): ทำเนียบ & ถ้วยรางวัล | ผังตระกูล
    const subTabs = h('div', { class: 'bldg-tabs alumni-tabs', role: 'tablist', 'aria-label': 'หมวดทะเบียนลูกบ้าน' });
    const mkAlumniTab = (tabId, label) => h('button', {
      type: 'button',
      role: 'tab',
      class: `bldg-tab${activeAlumniTab === tabId ? ' is-active' : ''}`,
      'aria-selected': String(activeAlumniTab === tabId),
      'data-act': 'switchAlumniTab',
      'data-tab': tabId,
    }, label);
    subTabs.append(
      mkAlumniTab('registry', 'ทำเนียบ & ถ้วยรางวัล'),
      mkAlumniTab('family', 'ผังตระกูล'),
      mkAlumniTab('secrets', 'เรื่องลับ')
    );
    body.appendChild(subTabs);

    if (activeAlumniTab === 'secrets') {
      renderSecretBook(body, { h, hIcon, state });
    } else if (activeAlumniTab === 'family') {
      const { trees, totalLinked } = buildFamilyTrees(state);

      // Selected member detail card (when player taps a person node in the tree)
      if (modal.selectedPersonId && state.persons?.[modal.selectedPersonId]) {
        const sp = state.persons[modal.selectedPersonId];
        const spRoom = findPersonRoom(state, sp.id);
        const spAl = (state.alumni || []).find((a) => a.personId === sp.id) || null;
        const detCard = h('div', { class: 'card-item family-detail-card' });
        const dRow = h('div', { class: 'card-row' });
        const dBust = h('div', { class: 'bust-frame bust-sm' });
        dBust.appendChild(createBustSvg(sp.look || null, sp.status === 'passed' ? 'sleepy' : 'main', sp.age < 15));
        const dInfo = h('div', {});
        const statusStr = sp.status === 'active' && spRoom
          ? `พักอยู่ห้อง F${spRoom.floor} ช่อง ${spRoom.slot + 1}`
          : (sp.status === 'waiting_room' ? 'รอห้องว่างแยกครอบครัว'
            : (sp.status === 'passed' ? 'ล่วงลับไปแล้ว' : 'ย้ายออกจากหอแล้ว'));
        dInfo.append(
          h('div', { class: 'card-title' }, `${sp.name} (${sp.age} ปี)`),
          h('p', { class: 'card-desc' }, `สถานะ: ${statusStr}`)
        );
        if (sp.partnerId && state.persons?.[sp.partnerId]) {
          dInfo.appendChild(h('p', { class: 'card-desc' }, `คู่สมรส: ${state.persons[sp.partnerId].name}`));
        }
        const parNames = (sp.parentIds || []).map((id) => state.persons?.[id]?.name).filter(Boolean);
        if (parNames.length > 0) {
          dInfo.appendChild(h('p', { class: 'card-desc' }, `พ่อแม่: ${parNames.join(' · ')}`));
        }
        if (spAl?.summary) {
          dInfo.appendChild(h('p', { class: 'card-desc' }, `บันทึก: ${spAl.summary}`));
        }
        dRow.append(dBust, dInfo);
        detCard.appendChild(dRow);
        if (spRoom) {
          detCard.appendChild(h('button', {
            type: 'button',
            class: 'btn btn-sage',
            'data-act': 'jumpToRoom',
            'data-room-id': spRoom.id,
          }, `ไปดูห้อง F${spRoom.floor} ช่อง ${spRoom.slot + 1}`));
        }
        body.appendChild(detCard);
      }

      const introHead = h('div', { class: 'card-top family-summary-bar' });
      introHead.append(
        hIcon('span', { class: 'card-title' }, 'tree', 'ผังตระกูลหอพัก', 17),
        h('span', { class: 'impact-chip is-info' }, `${trees.length} ตระกูล · ${totalLinked} คน`)
      );
      body.appendChild(introHead);

      if (trees.length === 0) {
        const emptyCard = h('div', { class: 'tree-empty-card' });
        emptyCard.append(
          createFamilyTreeEmptySvg(),
          h('strong', { class: 'card-title' }, 'ยังไม่มีสายสัมพันธ์คู่สมรสหรือลูกหลานในหอ'),
          h('p', { class: 'card-desc' }, 'เมื่อลูกบ้านจีบกัน แต่งงาน หรือมีลูก ผังตระกูลจะถูกบันทึกที่นี่อัตโนมัติ')
        );
        body.appendChild(emptyCard);
      } else {
        for (const tree of trees) {
          const tCard = h('div', { class: 'card-item family-tree-card' });
          const tTop = h('div', { class: 'card-top' });
          const tTitle = h('span', { class: 'card-title family-tree-heading', title: `ตระกูล ${tree.surname}` });
          tTitle.append(
            createUiIcon('house', 16),
            h('span', { class: 'family-tree-title-text' }, `ตระกูล ${tree.surname}`)
          );
          tTop.append(
            tTitle,
            h('span', { class: 'impact-chip is-info' }, `${tree.generationCount} รุ่น · ${tree.size} คน`)
          );
          tCard.appendChild(tTop);

          const genLabels = ['รุ่นบุกเบิก', 'รุ่นลูก', 'รุ่นหลาน', 'รุ่นเหลน'];
          tree.generations.forEach((genRow, genIdx) => {
            if (genIdx > 0) {
              const connSvg = svgNode('svg', {
                class: 'family-branch-svg',
                viewBox: '0 0 240 24',
                width: '100%',
                height: '24',
                'aria-hidden': 'true',
              });
              connSvg.appendChild(svgNode('path', {
                d: genRow.length > 1
                  ? 'M120 0 V12 M56 12 H184 M56 12 V24 M184 12 V24 M120 12 V24'
                  : 'M120 0 V24',
                fill: 'none',
                stroke: '#2A727E',
                'stroke-width': 2.2,
                'stroke-linecap': 'round',
                'stroke-linejoin': 'round',
              }));
              connSvg.appendChild(svgNode('circle', { cx: 120, cy: 12, r: 3, fill: '#D95C66' }));
              tCard.appendChild(connSvg);
            }

            const genWrap = h('div', { class: 'family-gen-wrap' });
            genWrap.appendChild(h('span', { class: 'family-gen-label' }, genLabels[genIdx] || `รุ่นที่ ${genIdx + 1}`));
            const rowEl = h('div', { class: 'family-gen-row' });
            for (const m of genRow) {
              const isSel = modal.selectedPersonId === m.id;
              const statusCls = m.status === 'active' ? 'status-active'
                : (m.status === 'passed' ? 'status-passed'
                  : (m.status === 'waiting_room' ? 'status-waiting' : 'status-out'));
              const nodeLabel = `${m.name} (${m.age} ปี · ${m.statusLabel})`;
              const nodeBtn = h('button', {
                type: 'button',
                class: `tree-node-btn family-node-btn ${statusCls}${isSel ? ' selected' : ''}`,
                'data-act': 'inspectFamilyMember',
                'data-person-id': m.id,
                title: nodeLabel,
                'aria-label': nodeLabel,
              });
              const bust = h('div', { class: 'bust-frame bust-xs' });
              bust.appendChild(createBustSvg(m.look, m.status === 'passed' ? 'sleepy' : 'main', m.age < 15));
              const meta = h('div', { class: 'family-node-meta' });
              meta.append(
                h('span', { class: 'family-node-name' }, m.name),
                h('span', { class: 'family-node-sub' }, `${m.age} ปี · ${m.statusLabel}`)
              );
              nodeBtn.append(bust, meta);
              rowEl.appendChild(nodeBtn);
            }
            genWrap.appendChild(rowEl);
            tCard.appendChild(genWrap);
          });
          body.appendChild(tCard);
        }
      }
    } else {
      const activePop = Object.values(state.persons || {}).filter((p) => p.status === 'active').length;
      const normalOut = (state.alumni || []).filter((a) => a.reason === 'move_out').length;
      const identity = computeDormIdentity(state);
      const statCard = h('div', { class: 'surface-flat reg-stat-card' });
      statCard.append(
        hIcon('span', { class: 'card-title' }, identity.icon, identity.name, 18),
        h('p', { class: 'card-desc reg-identity-desc' }, identity.desc)
      );

      const mkKpiCell = (num, label) => {
        const cell = h('div', { class: 'reg-kpi-cell' });
        cell.append(
          h('span', { class: 'reg-kpi-num' }, String(num)),
          h('span', { class: 'reg-kpi-label' }, label)
        );
        return cell;
      };
      const kpiTop = h('div', { class: 'reg-kpi-grid' });
      kpiTop.append(
        mkKpiCell(activePop, 'อยู่ปัจจุบัน'),
        mkKpiCell(normalOut, 'ย้ายปกติ'),
        mkKpiCell(state.stats.earlyMoveOuts || 0, 'ออกก่อน')
      );
      const kpiSub = h('div', { class: 'reg-kpi-subrow' });
      kpiSub.append(
        mkKpiCell(state.stats.age20RentedLocal || 0, 'แยกห้อง'),
        mkKpiCell(state.stats.marriages || 0, 'แต่งงาน'),
        mkKpiCell(state.stats.births || 0, 'เกิดใหม่'),
        mkKpiCell(state.stats.passedAway || 0, 'ล่วงลับ')
      );
      statCard.append(kpiTop, kpiSub);
      body.appendChild(statCard);

      const overdueRosterCard = buildOverdueRoomsCard(state);
      if (overdueRosterCard) body.appendChild(overdueRosterCard);

      // v0.3.11: Commemorative Badges (shown only when unlocked, zero impact on 54 Legend Book count)
      const commBadges = getCommemorativeBadges(state);
      if (commBadges.length > 0) {
        const badgeCard = h('div', { class: 'card-item commemorative-card' });
        badgeCard.appendChild(hIcon('span', { class: 'card-title' }, 'sparkle', `ตราที่ระลึกเฉพาะกิจ (${commBadges.length})`, 16));
        const badgeList = h('div', { class: 'gift-badge-list' });
        for (const b of commBadges) {
          const item = h('div', { class: 'gift-badge-item' });
          item.append(
            hIcon('span', { class: 'tag vip-tag gift-badge-pill' }, 'trophy', b.name, 14),
            b.desc ? h('p', { class: 'card-desc' }, b.desc) : h('span', {})
          );
          badgeList.appendChild(item);
        }
        badgeCard.appendChild(badgeList);
        body.appendChild(badgeCard);
      }

      // Annual Awards Trophy Shelf (earned + locked preview slots)
      const awards = Array.isArray(state.annualAwards) ? state.annualAwards : [];
      const trophyCard = h('div', { class: 'card-item reg-trophy-card' });
      trophyCard.appendChild(hIcon('span', { class: 'card-title' }, 'trophy', `ตู้ถ้วยรางวัลประจำปี (${awards.length} ถ้วย)`, 17));
      const shelf = h('div', { class: 'trophy-shelf' });
      const slotCount = Math.max(3, awards.length);
      for (let i = 0; i < slotCount; i += 1) {
        const aw = awards[i];
        if (aw) {
          const iconKey = ['star', 'flame', 'trophy', 'shield'].includes(aw.icon) ? aw.icon : 'trophy';
          const slot = h('div', { class: 'trophy-slot is-earned', title: aw.summary || aw.title });
          slot.append(
            createUiIcon(iconKey, 20),
            h('span', { class: 'trophy-slot-label' }, `ปี ${aw.year}`),
            h('span', { class: 'trophy-slot-sub' }, aw.title)
          );
          shelf.appendChild(slot);
        } else {
          const slot = h('div', { class: 'trophy-slot' });
          slot.append(
            createUiIcon('lock', 16),
            h('span', { class: 'trophy-slot-label' }, `ปี ${i + 1}`)
          );
          shelf.appendChild(slot);
        }
      }
      trophyCard.appendChild(shelf);
      if (awards.length === 0) {
        trophyCard.appendChild(h('p', { class: 'card-desc reg-trophy-hint' }, 'บริหารหอครบทุก 48 สัปดาห์ เพื่อรับถ้วยรางวัลประจำปี'));
      }
      body.appendChild(trophyCard);

      if (state.alumni.length > 0) {
        const aCard = h('div', { class: 'card-item' });
        aCard.appendChild(h('span', { class: 'card-title' }, `ทำเนียบศิษย์เก่า (${Math.min(50, state.alumni.length)}/${state.alumni.length})`));
        for (const al of state.alumni.slice(0, 50)) {
          const pRef = state.persons?.[al.personId];
          const aRow = h('div', { class: 'card-row alumni-row' });
          const bust = h('div', { class: 'bust-frame bust-sm' });
          bust.appendChild(createBustSvg(pRef?.look || null, al.reason === 'passed' ? 'sleepy' : 'main', false));
          const info = h('div', {});
          info.append(
            h('div', { class: 'card-title' }, `${al.name} (${al.ageAtExit} ปี · ชั้น ${al.lastFloor})`),
            h('p', { class: 'card-desc' }, al.summary)
          );
          aRow.append(bust, info);
          aCard.appendChild(aRow);
        }
        body.appendChild(aCard);
      }

      const logCard = h('div', { class: 'card-item reg-log-card' });
      logCard.appendChild(h('span', { class: 'card-title' }, 'บันทึกล่าสุด'));
      const logList = h('div', { class: 'reg-log-list' });
      const classifyLogTone = (lg) => {
        const t = String(lg?.type || '');
        const txt = String(lg?.text || '');
        if (t === 'drama' || t === 'warn' || txt.includes('ค้าง') || txt.includes('บุก') || txt.includes('เพจ')) return 'is-drama';
        if (t === 'movein' || txt.includes('ย้ายเข้า') || txt.includes('แต่งงาน') || txt.includes('เกิด')) return 'is-movein';
        if (t === 'news' || txt.includes('ข่าว') || txt.includes('ผ้าป่า') || txt.includes('ตลาดนัด')) return 'is-news';
        return '';
      };
      for (const lg of (state.logs || []).slice(0, 15)) {
        const tone = classifyLogTone(lg);
        const item = h('div', { class: `reg-log-item${tone ? ` ${tone}` : ''}` });
        item.append(
          h('span', { class: 'reg-log-week' }, `ส.${lg.week}`),
          document.createTextNode(String(lg.text || ''))
        );
        logList.appendChild(item);
      }
      logCard.appendChild(logList);
      body.appendChild(logCard);
    }
  } else if (activeKind === 'endingNewspaper') {
    sheetEl.classList.add('is-mandatory');
    closeBtn.hidden = true;
    const ending = state.endingReached || {};
    const stats = ending.stats || {};
    const endWeek = Math.max(1, Math.floor(ending.week || state.week || ENDING_TARGET_WEEK));
    const endYear = Math.max(1, Math.floor(stats.year || (Math.floor((endWeek - 1) / WEEKS_PER_YEAR) + 1)));
    const isBadEnding = ending.id === 'shutdown_bad';
    const isEarlyBad = isBadEnding && endWeek < ENDING_TARGET_WEEK;
    const durationHeading = isEarlyBad
      ? `สรุปผลงานตลอด ${endYear} ปี (สัปดาห์ที่ ${endWeek})`
      : `สรุปผลงานตลอด ${ENDING_TARGET_YEAR} ปี`;

    titleEl.textContent = 'หนังสือพิมพ์ซอย 9';
    headerRightEl = h(
      'span',
      { class: `impact-chip ${isBadEnding ? 'is-cost' : 'is-warn'} event-header-badge` },
      isEarlyBad ? 'ฉบับด่วน' : `ฉบับพิเศษ ${ENDING_TARGET_YEAR} ปี`
    );

    const paper = h('div', { class: isBadEnding ? 'newspaper-sheet is-bad' : 'newspaper-sheet' });
    const masthead = h('div', { class: 'newspaper-masthead' });
    const metaBar = h('div', { class: 'newspaper-meta-bar' });
    metaBar.append(
      h('span', {}, `ฉบับที่ ${endWeek}`),
      h('span', { class: 'newspaper-meta-dorm' }, getDormDisplayName(state)),
      h('span', {}, `ครบ ${endYear} ปี`)
    );
    masthead.append(
      h('div', { class: 'newspaper-kicker' }, 'หนังสือพิมพ์ประจำชุมชน · ฉบับประวัติศาสตร์'),
      h('div', { class: 'newspaper-brand' }, 'เดลินิวส์ซอย 9'),
      metaBar
    );

    const badgeRow = h('div', { class: 'newspaper-badge-row' });
    badgeRow.append(
      h('span', { class: isBadEnding ? 'newspaper-badge is-bad' : 'newspaper-badge' }, ending.badge || 'ฉบับพิเศษ'),
      h('span', { class: 'newspaper-ending-name' }, ending.title || 'หอในฝันแห่งซอย 9')
    );
    const headline = h('h3', { class: 'newspaper-headline' }, ending.headline || '');

    const leadRow = h('div', { class: 'newspaper-lead-row' });
    const sealWrap = h('div', { class: 'newspaper-seal-wrap' });
    sealWrap.appendChild(createNewspaperSealSvg(isBadEnding));
    leadRow.append(
      h('p', { class: 'newspaper-summary' }, ending.summary || ''),
      sealWrap
    );

    const statsTitle = h('div', { class: 'newspaper-section-title' }, durationHeading);
    const statsGrid = h('div', { class: 'newspaper-stats-grid' });
    const statItems = [
      { label: 'เงินหอสะสม', value: `${Math.round(stats.cash ?? state.cash ?? 0).toLocaleString()} บ.` },
      { label: 'เรตติ้งแผนที่', value: `${Number(stats.mapRating ?? state.mapRating ?? 4.2).toFixed(2)} / 5.00` },
      { label: 'สมุดตำนานซอย 9', value: `${stats.collectionUnlocked ?? 0}/${stats.collectionTotal ?? 54} (${stats.collectionPct ?? 0}%)` },
      { label: 'ตระกูล / รุ่นสูงสุด', value: `${stats.familyTrees ?? 0} ตระกูล · รุ่นที่ ${stats.maxGen ?? 1}` },
    ];
    for (const item of statItems) {
      const cell = h('div', { class: 'newspaper-stat-cell' });
      cell.append(
        h('span', { class: 'newspaper-stat-label' }, item.label),
        h('strong', { class: 'newspaper-stat-val' }, item.value)
      );
      statsGrid.appendChild(cell);
    }

    paper.append(masthead, badgeRow, headline, leadRow, statsTitle, statsGrid);
    const activeMut = getMutatorMeta(state.mutator);
    if (activeMut) {
      const mutNote = h('div', { class: 'newspaper-mutator-note' });
      mutNote.append(createUiIcon(activeMut.icon || 'warn', 15), document.createTextNode(` โหมดท้าทาย: ${activeMut.name}`));
      paper.appendChild(mutNote);
    }
    const endingBadges = getCommemorativeBadges(state);
    if (endingBadges.length > 0) {
      const bNote = h('div', { class: 'newspaper-commemorative-note' });
      const bText = h('span', { class: 'newspaper-commemorative-text' }, `ตราที่ระลึก: ${endingBadges.map((b) => b.name).join(' · ')}`);
      bNote.append(createUiIcon('trophy', 15), bText);
      paper.appendChild(bNote);
    }
    paper.appendChild(h('div', { class: 'newspaper-colophon' }, 'หอนี้มีเรื่อง: Full House · ซอย 9'));

    const subActions = h('div', { class: 'newspaper-actions' });
    if (!isBadEnding) {
      subActions.appendChild(
        hIcon('button', {
          type: 'button',
          class: 'btn btn-action newspaper-btn',
          'data-act': 'openNgPlus',
        }, 'trophy', 'เริ่มใหม่ (โหมดท้าทาย New Game+)', 16)
      );
    }
    subActions.appendChild(
      hIcon('button', {
        type: 'button',
        class: 'btn btn-neutral newspaper-btn',
        'data-act': 'openSupport',
      }, 'coffee', 'เลี้ยงกาแฟผู้สร้าง', 16)
    );
    body.append(paper, subActions);

    const footerFrag = document.createDocumentFragment();
    footerFrag.append(
      hIcon('button', {
        type: 'button',
        class: 'btn btn-neutral newspaper-save-btn',
        'data-act': 'saveEndingNewspaper',
      }, 'download', 'บันทึกภาพแชร์', 16),
      !isBadEnding
        ? hIcon('button', {
          type: 'button',
          class: 'btn btn-sage newspaper-main-btn',
          'data-act': 'continueEndless',
        }, 'play', 'เล่นต่อ Endless', 16)
        : hIcon('button', {
          type: 'button',
          class: 'btn btn-action newspaper-main-btn',
          'data-act': 'openNgPlus',
        }, 'trophy', 'เริ่มโหมดท้าทาย NG+', 16)
    );
    stickyFooter = footerFrag;
    stickyFooterRow = true;
  } else if (activeKind === 'ngPlus') {
    titleEl.textContent = 'โหมดท้าทาย (NG+)';
    const intro = h('p', { class: 'card-desc' }, 'เลือกกฎท้าทายพิเศษสำหรับรอบใหม่ หรือเลือกโหมดปกติเพื่อเริ่มต้นใหม่อีกครั้ง');
    body.appendChild(intro);
    const mutators = getMutatorsCatalog();
    for (const mut of mutators) {
      const isCurrent = state.mutator === mut.id;
      const card = h('div', { class: isCurrent ? 'card-item ngplus-card is-active' : 'card-item ngplus-card' });
      const headRow = h('div', { class: 'card-top' });
      const titleWrap = hIcon('span', { class: 'card-title' }, mut.icon || 'warn', mut.name, 17);
      headRow.appendChild(titleWrap);
      if (isCurrent) {
        headRow.appendChild(h('span', { class: 'tag' }, 'กำลังเล่น'));
      }
      card.append(
        headRow,
        h('p', { class: 'card-desc' }, mut.desc),
        h('button', {
          type: 'button',
          class: 'btn-primary ngplus-start-btn',
          'data-act': 'startMutatorGame',
          'data-mutator-id': mut.id,
        }, `เริ่มโหมด "${mut.shortName || mut.name}"`)
      );
      body.appendChild(card);
    }
    const normalCard = h('div', { class: !state.mutator ? 'card-item ngplus-card is-active' : 'card-item ngplus-card' });
    const normalHead = h('div', { class: 'card-top' });
    normalHead.appendChild(hIcon('span', { class: 'card-title' }, 'building', 'โหมดปกติ (มาตรฐานซอย 9)', 17));
    if (!state.mutator) normalHead.appendChild(h('span', { class: 'tag' }, 'กำลังเล่น'));
    normalCard.append(
      normalHead,
      h('p', { class: 'card-desc' }, 'บริหารหอพักซอย 9 ตามจังหวะปกติ ไม่มีเงื่อนไขท้าทายเพิ่มเติม'),
      h('button', {
        type: 'button',
        class: 'btn-sage ngplus-start-btn',
        'data-act': 'startMutatorGame',
        'data-mutator-id': '',
      }, 'เริ่มโหมดปกติ')
    );
    body.appendChild(normalCard);
  } else if (activeKind === 'settings') {
    titleEl.textContent = 'ตั้งค่า & เสียง';
    const activeMut = getMutatorMeta(state.mutator);
    const decList = Array.isArray(state.decadeReports) ? state.decadeReports : [];

    const mkPaperSwitch = ({ id = null, act, checked, label }) => {
      const btn = h('button', {
        type: 'button',
        id,
        role: 'switch',
        class: 'paper-switch',
        'data-act': act,
        'aria-checked': String(Boolean(checked)),
        'aria-label': label,
      });
      const track = h('span', { class: 'paper-switch-track', 'aria-hidden': 'true' });
      track.appendChild(h('span', { class: 'paper-switch-knob' }));
      btn.appendChild(track);
      return btn;
    };

    const mkPaperSeg = (actName, currentLevel, disabledFlag, ariaLabel) => {
      const row = h('div', { class: 'paper-seg', role: 'group', 'aria-label': ariaLabel });
      const opts = [
        { id: 'low', label: 'เบา' },
        { id: 'medium', label: 'กลาง' },
        { id: 'high', label: 'ดัง' },
      ];
      for (const opt of opts) {
        const isActive = (currentLevel || 'medium') === opt.id;
        row.appendChild(h('button', {
          type: 'button',
          class: isActive ? 'paper-seg-btn is-active' : 'paper-seg-btn',
          'data-act': actName,
          'data-vol': opt.id,
          'aria-pressed': String(isActive),
          disabled: Boolean(disabledFlag),
        }, opt.label));
      }
      return row;
    };

    // 1. หมวดการเล่น & ประวัติ
    const playGroup = h('div', { class: 'settings-group' });
    playGroup.appendChild(h('div', { class: 'settings-group-title' }, 'การเล่น & ประวัติ'));
    const modeRow = h('div', { class: 'settings-row' });
    const modeInfo = h('div', { class: 'settings-row-info' });
    modeInfo.append(
      hIcon('div', { class: 'settings-row-title' }, activeMut ? (activeMut.icon || 'warn') : 'building', 'โหมดปัจจุบัน', 16),
      h('p', { class: 'settings-row-desc' }, activeMut
        ? activeMut.desc
        : (state.endlessMode
          ? `กำลังเล่นต่อแบบ Endless ไม่จำกัดเวลาหลังจบปีที่ ${ENDING_TARGET_YEAR}`
          : 'โหมดมาตรฐานซอย 9 (ปลดล็อกโหมดท้าทาย New Game+ ได้ด้านล่าง)'))
    );
    modeRow.append(
      modeInfo,
      h('span', { class: activeMut ? 'impact-chip is-warn' : 'impact-chip is-good' }, activeMut ? activeMut.shortName : 'โหมดปกติ')
    );
    playGroup.appendChild(modeRow);
    if (decList.length > 0) {
      const latestDec = decList[decList.length - 1];
      playGroup.appendChild(h('p', { class: 'settings-row-desc' }, `หมุดครบรอบล่าสุด: ปีที่ ${latestDec.year} · รุ่นที่ ${Math.max(1, latestDec.maxGen || 1)} (${decList.length}/5 หมุด)`));
    }
    playGroup.appendChild(
      hIcon('button', {
        type: 'button',
        class: 'btn btn-neutral decade-history-btn',
        'data-act': 'openDecadeHistory',
      }, 'trophy', `ดูประวัติหมุดครบรอบ (${decList.length}/5)`, 16)
    );

    // 2. หมวดเสียง (Web Audio)
    const audioGroup = h('div', { class: 'settings-group' });
    audioGroup.appendChild(h('div', { class: 'settings-group-title' }, 'เสียง (Web Audio)'));

    const sfxRow = h('div', { class: 'settings-row' });
    const sfxInfo = h('div', { class: 'settings-row-info' });
    sfxInfo.append(
      hIcon('div', { class: 'settings-row-title' }, 'sound', 'เสียงเอฟเฟกต์ (SFX)', 16),
      h('p', { class: 'settings-row-desc' }, uiState.soundMuted ? 'ปิดเสียงอยู่ (กดเปิดเพื่อฟังเสียงแตะปุ่ม รับเงิน และงานช่าง)' : 'เปิดเสียงแตะปุ่ม รับเงิน แชท ลิฟต์ และเตือนเพ่งเล็ง')
    );
    sfxRow.append(
      sfxInfo,
      mkPaperSwitch({ act: 'toggleSound', checked: !uiState.soundMuted, label: 'เปิดหรือปิดเสียงเอฟเฟกต์' })
    );
    audioGroup.append(
      sfxRow,
      hIcon('button', {
        type: 'button',
        class: 'btn btn-neutral settings-test-sound-btn',
        'data-act': 'testSound',
        disabled: Boolean(uiState.soundMuted),
      }, 'sound', 'ทดสอบเสียงหอพัก', 16)
    );

    const bgmOn = uiState.bgmEnabled !== false;
    const bgmRow = h('div', { class: 'settings-row settings-row-divided' });
    const bgmInfo = h('div', { class: 'settings-row-info' });
    bgmInfo.append(
      hIcon('div', { class: 'settings-row-title' }, 'music', 'เพลงพื้นหลัง (BGM)', 16),
      h('p', { class: 'settings-row-desc' }, bgmOn ? `Lo-fi ซอย 9 · ${uiState.bgmMoodLabel || 'ซอย 9 ชิล ๆ'}` : 'ปิดเพลงพื้นหลังอยู่')
    );
    bgmRow.append(
      bgmInfo,
      mkPaperSwitch({ act: 'toggleBgm', checked: bgmOn, label: 'เปิดหรือปิดเพลงพื้นหลัง' })
    );
    audioGroup.append(bgmRow, mkPaperSeg('setBgmVolume', uiState.bgmVolume, !bgmOn, 'ระดับเสียงเพลงพื้นหลัง'));

    const ambOn = uiState.ambientEnabled !== false;
    const ambRow = h('div', { class: 'settings-row settings-row-divided' });
    const ambInfo = h('div', { class: 'settings-row-info' });
    ambInfo.append(
      hIcon('div', { class: 'settings-row-title' }, 'breeze', 'เสียงบรรยากาศซอย 9', 16),
      h('p', { class: 'settings-row-desc' }, ambOn ? `${uiState.ambientLabel || 'ลมซอย 9 เบา ๆ และเสียงนก'}` : 'ปิดเสียงบรรยากาศอยู่')
    );
    ambRow.append(
      ambInfo,
      mkPaperSwitch({ act: 'toggleAmbient', checked: ambOn, label: 'เปิดหรือปิดเสียงบรรยากาศซอย 9' })
    );
    audioGroup.append(ambRow, mkPaperSeg('setAmbientVolume', uiState.ambientVolume, !ambOn, 'ระดับเสียงบรรยากาศซอย 9'));

    const animOn = uiState.sceneAnimEnabled !== false;
    const animRow = h('div', { class: 'settings-row settings-row-divided' });
    const animInfo = h('div', { class: 'settings-row-info' });
    animInfo.append(
      hIcon('div', { class: 'settings-row-title' }, 'sparkle', 'อนิเมชั่นฉาก', 16),
      h('p', { class: 'settings-row-desc' }, animOn ? 'เปิดท่าขยับกระดาษตัดและของตกแต่งมีชีวิต' : 'ปิดอนิเมชั่นฉาก (ประหยัดแบต)')
    );
    animRow.append(
      animInfo,
      mkPaperSwitch({ id: 'scene-anim-toggle-btn', act: 'toggleSceneAnim', checked: animOn, label: 'เปิดหรือปิดอนิเมชั่นฉาก' })
    );
    audioGroup.appendChild(animRow);

    const quietOn = uiState.autoHideControls === true;
    const quietRow = h('div', { class: 'settings-row settings-row-divided' });
    const quietInfo = h('div', { class: 'settings-row-info' });
    quietInfo.append(
      hIcon('div', { class: 'settings-row-title' }, 'eye', 'ซ่อนไอคอนเมื่ออยู่เฉย', 16),
      h('p', { class: 'settings-row-desc' }, quietOn ? 'ไม่แตะจอ 10 วินาที ไอคอนจะหลบให้ดูหอ แตะจอหนึ่งครั้งเพื่อเรียกคืน' : 'ปิดอยู่ ซ่อนเองได้ด้วยปุ่มรูปตาข้างปุ่มซูม')
    );
    quietRow.append(
      quietInfo,
      mkPaperSwitch({ id: 'auto-hide-toggle-btn', act: 'toggleAutoHide', checked: quietOn, label: 'เปิดหรือปิดการซ่อนไอคอนเมื่ออยู่เฉย' })
    );
    audioGroup.appendChild(quietRow);

    // 3. หมวดเซฟ & สนับสนุน
    const cloud = uiState.cloud || {};
    const pwaInfo = uiState.pwa || {};
    const formatCloudDate = (iso) => {
      if (!iso) return '';
      try {
        const d = new Date(iso);
        if (Number.isNaN(d.getTime())) return '';
        return d.toLocaleString('th-TH', {
          day: '2-digit',
          month: 'short',
          hour: '2-digit',
          minute: '2-digit',
        });
      } catch {
        return '';
      }
    };

    const saveSupportGroup = h('div', { class: 'settings-group' });
    saveSupportGroup.appendChild(h('div', { class: 'settings-group-title' }, 'เซฟ & สนับสนุน'));

    const cloudShortStatus = !cloud.configured
      ? 'ยังไม่เปิดเชื่อมต่อเซิร์ฟเวอร์'
      : (!cloud.session
        ? 'ยังไม่เชื่อมบัญชี'
        : (cloud.conflict
          ? 'พบเซฟ 2 ฝั่ง · รอเลือกเทียบเซฟ'
          : `${cloud.session.email || 'เชื่อมต่อแล้ว'}${cloud.lastSyncedAt ? ` · ซิงก์ ${formatCloudDate(cloud.lastSyncedAt)}` : ''}`));

    const cloudRow = h('div', { class: 'settings-row' });
    const cloudInfo = h('div', { class: 'settings-row-info' });
    cloudInfo.append(
      hIcon('div', { class: 'settings-row-title' }, 'cloud', 'เซฟออนไลน์ (Cloud Save)', 16),
      h('p', { class: 'settings-row-desc' }, cloudShortStatus)
    );
    cloudRow.append(
      cloudInfo,
      h('button', {
        type: 'button',
        class: 'btn btn-sage settings-row-cta',
        'data-act': 'openCloudSave',
      }, 'จัดการ')
    );
    saveSupportGroup.appendChild(cloudRow);

    if (pwaInfo.inAppBrowser) {
      const inAppNote = h('div', { class: 'cloud-inapp-banner' });
      inAppNote.append(
        createUiIcon('warn', 16),
        h('span', {}, `กำลังเปิดผ่าน ${pwaInfo.inAppBrowser}: ${IN_APP_CLOUD_BANNER_MSG}`)
      );
      saveSupportGroup.appendChild(inAppNote);
    }

    const keptRow = h('div', { class: 'settings-row settings-row-divided' });
    const keptInfo = h('div', { class: 'settings-row-info' });
    keptInfo.append(
      hIcon('div', { class: 'settings-row-title' }, 'building', 'หอที่เก็บไว้', 16),
      h('p', { class: 'settings-row-desc' }, 'เปิดหอเก่าที่เคยเล่นในเครื่องนี้')
    );
    keptRow.append(
      keptInfo,
      h('button', { type: 'button', class: 'btn btn-sage settings-row-cta', 'data-act': 'openKeptDorms' }, 'ดูหอ')
    );
    saveSupportGroup.appendChild(keptRow);

    const donateRow = h('div', { class: 'settings-row settings-row-divided' });
    const donateInfo = h('div', { class: 'settings-row-info' });
    donateInfo.append(
      hIcon('div', { class: 'settings-row-title' }, 'coffee', 'เลี้ยงกาแฟผู้สร้าง', 16),
      h('p', { class: 'settings-row-desc' }, 'เกมเล่นฟรี ไม่มีโฆษณา')
    );
    donateRow.append(
      donateInfo,
      h('button', {
        type: 'button',
        class: 'btn btn-action settings-row-cta',
        'data-act': 'openSupport',
      }, 'สนับสนุน')
    );
    saveSupportGroup.appendChild(donateRow);

    // 4. รหัสย้ายเครื่อง & โค้ดของขวัญ
    const transferGroup = h('div', { class: 'settings-group' });
    transferGroup.appendChild(h('div', { class: 'settings-group-title' }, 'รหัสย้ายเครื่อง & ของขวัญ'));
    const importRow = h('div', { class: 'dorm-name-row' });
    importRow.append(
      h('input', {
        type: 'text',
        id: 'import-code-input',
        class: 'paper-input',
        placeholder: 'วางรหัส NLFH1.... ที่นี่',
        'aria-label': 'วางรหัสย้ายเซฟ NLFH1',
      }),
      h('button', { type: 'button', class: 'btn btn-sage settings-inline-btn', 'data-act': 'importSaveCode' }, 'นำเข้า')
    );
    transferGroup.append(
      h('button', { type: 'button', class: 'btn btn-neutral', 'data-act': 'copySaveCode' }, 'คัดลอกรหัสย้ายเซฟ (NLFH1.)'),
      importRow
    );

    const unlockedBadges = getCommemorativeBadges(state);
    const giftRow = h('div', { class: 'dorm-name-row' });
    giftRow.append(
      h('input', {
        type: 'text',
        id: 'gift-code-input',
        class: 'paper-input gift-code-input',
        maxlength: '32',
        autocomplete: 'off',
        autocapitalize: 'characters',
        spellcheck: 'false',
        placeholder: 'กรอกรหัสของขวัญซอย 9',
        'aria-label': 'กรอกรหัสของขวัญซอย 9',
      }),
      h('button', { type: 'button', class: 'btn btn-sage settings-inline-btn gift-code-btn', 'data-act': 'redeemGiftCode' }, 'รับสิทธิ์')
    );
    transferGroup.append(
      hIcon('div', { class: 'settings-row-title settings-row-divided' }, 'sparkle', 'โค้ดของขวัญซอย 9', 16),
      giftRow
    );
    if (unlockedBadges.length > 0) {
      const bWrap = h('div', { class: 'gift-badge-list', 'data-commemorative-badges': String(unlockedBadges.length) });
      for (const b of unlockedBadges) {
        const bItem = h('div', { class: 'gift-badge-item' });
        bItem.append(hIcon('span', { class: 'impact-chip is-warn gift-badge-pill' }, 'trophy', b.name, 14));
        if (b.desc) bItem.appendChild(h('p', { class: 'settings-row-desc' }, b.desc));
        bWrap.appendChild(bItem);
      }
      transferGroup.appendChild(bWrap);
    }

    // 5. คู่มือ, แอปมือถือ และจัดการรอบเล่น
    const pwa = uiState.pwa || {};
    const utilGroup = h('div', { class: 'settings-group' });
    utilGroup.appendChild(h('div', { class: 'settings-group-title' }, 'คู่มือ & การจัดการหอ'));
    if (!pwa.inIframe) {
      if (pwa.isStandalone || pwa.installed) {
        const pwaRow = h('div', { class: 'settings-row' });
        pwaRow.append(
          hIcon('span', { class: 'settings-row-title' }, 'phone', 'ติดตั้งลงมือถือ', 16),
          hIcon('span', { class: 'impact-chip is-good' }, 'check', 'ติดตั้งแล้ว', 14)
        );
        utilGroup.appendChild(pwaRow);
      } else if (!pwa.inAppBrowser) {
        utilGroup.appendChild(
          hIcon('button', { type: 'button', class: 'btn btn-neutral pwa-install-btn', 'data-act': 'installPwa' }, 'phone', 'ติดตั้งลงหน้าจอโฮม (PWA)', 16)
        );
      }
    }
    const utilGrid = h('div', { class: 'settings-util-grid' });
    utilGrid.append(
      hIcon('button', { type: 'button', class: 'btn btn-neutral', 'data-act': 'openGuide' }, 'book', 'คู่มือช่วยเล่น', 16),
      h('button', { type: 'button', class: 'btn btn-neutral', 'data-act': 'restartTutorial' }, 'บทสอน 6 ขั้น'),
      hIcon('button', { type: 'button', class: 'btn btn-neutral', 'data-act': 'openNgPlus' }, 'trophy', 'โหมดท้าทาย NG+', 16),
      h('button', { type: 'button', class: 'btn btn-neutral', 'data-act': 'openWhatsNew' }, 'มีอะไรใหม่')
    );
    utilGroup.appendChild(utilGrid);
    if (!uiState.showTitle) {
      utilGroup.appendChild(hIcon('button', { type: 'button', class: 'btn btn-neutral', 'data-act': 'returnToTitle' }, 'building', 'กลับหน้าปกเกม', 16));
    }
    utilGroup.appendChild(h('button', { type: 'button', class: 'btn btn-danger-outline', 'data-act': 'resetGame' }, 'เริ่มเกมใหม่ทั้งหมด'));

    body.append(playGroup, audioGroup, saveSupportGroup, transferGroup, utilGroup);
    body.appendChild(h('p', {
      class: 'settings-version-footer',
    }, `หอนี้มีเรื่อง v${GAME_VERSION} · สงวนลิขสิทธิ์ (c) 2026 Bothklon`));
  } else if (activeKind === 'keptDorms') {
    const toSettings = modal?.returnTo === 'settings';
    headerLeftEl = h('button', {
      type: 'button',
      class: 'modal-back-btn',
      'data-act': toSettings ? 'openSettings' : 'closeModal',
      'aria-label': toSettings ? 'กลับหน้าตั้งค่า' : 'กลับหน้าปก',
    }, toSettings ? '← ตั้งค่า' : '← หน้าปก');
    titleEl.textContent = 'หอที่เก็บไว้';
    const kept = uiState.keptDorms || [];
    const listCard = h('div', { class: 'settings-group cloud-card' });
    listCard.appendChild(h('p', { class: 'settings-row-desc' }, kept.length > 0
      ? 'เลือกหอที่อยากกลับไปเล่น หอที่เปิดอยู่ตอนนี้จะถูกเก็บไว้ในหน้านี้แทน'
      : 'ยังไม่มีหอเก่าเก็บไว้ในเบราว์เซอร์นี้'));
    for (const rec of kept) {
      const recYear = Math.floor((rec.week - 1) / 4) + 1;
      const row = h('div', { class: 'cloud-side-card' });
      row.append(
        h('div', { class: 'cloud-side-name' }, rec.name || DEFAULT_DORM_NAME),
        h('div', { class: 'cloud-side-meta' }, `ปี ${recYear} ส.${((rec.week - 1) % 4) + 1}/4 · ${rec.rooms} ห้อง · เงิน ${Number(rec.cash || 0).toLocaleString()} บ.`),
        h('button', { type: 'button', class: 'btn btn-sage', 'data-act': 'restoreKeptDorm', 'data-key': rec.key }, 'เปิดหอนี้')
      );
      listCard.appendChild(row);
    }
    body.appendChild(listCard);

    const helpCard = h('div', { class: 'settings-group cloud-card' });
    helpCard.append(
      hIcon('div', { class: 'settings-row-title' }, 'warn', 'หอเดิมไม่อยู่ในนี้', 16),
      h('p', { class: 'settings-row-desc' }, 'เซฟอยู่แยกกันในแต่ละที่ที่เปิดเกม เช่น แอป Facebook, Chrome, Safari หรือไอคอนหน้าจอโฮม ลองเปิดเกมจากทางเดิมที่เคยเล่นก่อน และอย่าเพิ่งล้างข้อมูลเบราว์เซอร์')
    );
    if (uiState.pwa?.inIframe) {
      helpCard.appendChild(h('button', { type: 'button', class: 'btn btn-neutral', 'data-act': 'openFullPage' }, 'เปิดเกมแบบเต็มแท็บเพื่อหาหอเดิม'));
    }
    helpCard.appendChild(hIcon('button', { type: 'button', class: 'btn btn-neutral', 'data-act': toSettings ? 'openCloudSave' : 'openCloudSaveFromTitle' }, 'cloud', 'หาในเซฟออนไลน์', 16));
    body.appendChild(helpCard);
  } else if (activeKind === 'cloudSave') {
    const backToTitle = modal?.returnTo === 'title';
    headerLeftEl = h('button', {
      type: 'button',
      class: 'modal-back-btn',
      'data-act': backToTitle ? 'closeModal' : 'openSettings',
      'aria-label': backToTitle ? 'กลับหน้าปก' : 'กลับหน้าตั้งค่า',
    }, backToTitle ? '← หน้าปก' : '← ตั้งค่า');
    titleEl.textContent = 'เซฟออนไลน์';
    const cloud = uiState.cloud || {};
    const pwaInfo = uiState.pwa || {};
    const fmtDate = (iso) => {
      if (!iso) return 'ไม่ระบุเวลา';
      try {
        const d = new Date(iso);
        if (Number.isNaN(d.getTime())) return 'ไม่ระบุเวลา';
        return d.toLocaleString('th-TH', {
          day: '2-digit',
          month: 'short',
          year: '2-digit',
          hour: '2-digit',
          minute: '2-digit',
        });
      } catch {
        return 'ไม่ระบุเวลา';
      }
    };

    const mkPasswordField = (id, label, placeholder, autoCompleteVal) => {
      const wrap = h('div', { class: 'cloud-field' });
      wrap.appendChild(h('label', { class: 'cloud-field-label', for: id }, label));
      const inputRow = h('div', { class: 'paper-pass-wrap' });
      const passToggleBtn = h('button', {
        type: 'button',
        class: 'paper-pass-toggle',
        'data-act': 'toggleCloudPass',
        'data-target-input': id,
        'aria-label': 'แสดงหรือซ่อนรหัสผ่าน',
        'aria-pressed': 'false',
      });
      passToggleBtn.appendChild(createUiIcon('eye', 18));
      inputRow.append(
        h('input', {
          type: 'password',
          id,
          class: 'paper-input paper-pass-input cloud-input',
          placeholder,
          autocomplete: autoCompleteVal,
          autocapitalize: 'none',
          autocorrect: 'off',
          spellcheck: 'false',
          minlength: '6',
        }),
        passToggleBtn
      );
      wrap.appendChild(inputRow);
      return wrap;
    };

    if (pwaInfo.inAppBrowser) {
      const inAppBanner = h('div', { class: 'cloud-inapp-banner' });
      inAppBanner.append(
        createUiIcon('warn', 16),
        h('span', {}, `กำลังเปิดผ่าน ${pwaInfo.inAppBrowser}: ${IN_APP_CLOUD_BANNER_MSG}`)
      );
      body.appendChild(inAppBanner);
    }

    if (cloud.errorMsg) {
      body.appendChild(h('div', { class: 'cloud-feedback is-error', role: 'alert' }, cloud.errorMsg));
    } else if (cloud.statusMsg) {
      body.appendChild(h('div', { class: 'cloud-feedback is-ok', role: 'status' }, cloud.statusMsg));
    }

    if (!cloud.configured) {
      const offCard = h('div', { class: 'surface-flat cloud-card' });
      offCard.append(
        hIcon('div', { class: 'settings-row-title' }, 'cloud', 'ยังไม่เปิดเชื่อมต่อเซิร์ฟเวอร์', 16),
        h('p', { class: 'settings-row-desc' }, 'เวอร์ชันนี้ยังไม่ได้ตั้งค่าปลายทางเซฟออนไลน์ คุณสามารถเล่นต่อได้เต็มระบบ เกมจะบันทึกในเครื่องพร้อมสำรองหมุนเวียน (nlfh_save_bak_v1) และใช้รหัสย้ายเครื่อง NLFH1. ได้ตามปกติ')
      );
      body.appendChild(offCard);
    } else if (cloud.recovery) {
      const recoveryActions = h('div', { class: 'cloud-actions-stack' });
      recoveryActions.append(
        h('button', {
          type: 'button',
          class: 'btn btn-sage cloud-main-btn',
          'data-act': 'cloudSetNewPassword',
          disabled: cloud.busy ? 'true' : null,
        }, cloud.busy ? 'กำลังบันทึกรหัสใหม่...' : 'บันทึกรหัสผ่านใหม่'),
        h('button', {
          type: 'button',
          class: 'btn btn-neutral',
          'data-act': 'cloudCancelRecovery',
          disabled: cloud.busy ? 'true' : null,
        }, 'ยังไม่เปลี่ยนรหัส')
      );
      const recoveryCard = h('div', { class: 'settings-group cloud-card' });
      recoveryCard.append(
        hIcon('div', { class: 'settings-row-title' }, 'cloud', 'ตั้งรหัสผ่านใหม่', 16),
        mkPasswordField('cloud-new-password-input', 'รหัสผ่านใหม่ (อย่างน้อย 6 ตัวอักษร)', 'กรอกรหัสผ่านใหม่', 'new-password'),
        mkPasswordField('cloud-confirm-password-input', 'ยืนยันรหัสผ่านใหม่', 'กรอกรหัสผ่านใหม่อีกครั้ง', 'new-password'),
        h('p', { class: 'settings-row-desc' }, 'บันทึกแล้วเกมจะเข้าสู่ระบบให้ และเทียบเซฟให้เลือกก่อนทับทุกครั้ง'),
        recoveryActions
      );
      body.appendChild(recoveryCard);
    } else if (!cloud.session) {
      const authTab = cloud.authTab === 'signup' ? 'signup' : 'login';
      const tabsRow = h('div', { class: 'bldg-tabs cloud-tabs', role: 'tablist' });
      tabsRow.append(
        h('button', {
          type: 'button',
          role: 'tab',
          class: authTab === 'login' ? 'bldg-tab is-active' : 'bldg-tab',
          'data-act': 'setCloudAuthTab',
          'data-tab': 'login',
          'aria-selected': String(authTab === 'login'),
        }, 'เข้าสู่ระบบ'),
        h('button', {
          type: 'button',
          role: 'tab',
          class: authTab === 'signup' ? 'bldg-tab is-active' : 'bldg-tab',
          'data-act': 'setCloudAuthTab',
          'data-tab': 'signup',
          'aria-selected': String(authTab === 'signup'),
        }, 'สมัครใหม่')
      );

      const authCard = h('div', { class: 'settings-group cloud-card' });
      const emailField = h('div', { class: 'cloud-field' });
      emailField.append(
        h('label', { class: 'cloud-field-label', for: 'cloud-email-input' }, 'อีเมล'),
        h('input', {
          type: 'email',
          id: 'cloud-email-input',
          class: 'paper-input cloud-input',
          value: cloud.draftEmail || '',
          placeholder: 'you@example.com',
          autocomplete: 'email',
          autocapitalize: 'none',
          autocorrect: 'off',
          spellcheck: 'false',
          inputmode: 'email',
        })
      );

      const passField = mkPasswordField(
        'cloud-password-input',
        'รหัสผ่าน (อย่างน้อย 6 ตัวอักษร)',
        'กรอกรหัสผ่านอย่างน้อย 6 ตัว',
        authTab === 'signup' ? 'new-password' : 'current-password'
      );

      const actions = h('div', { class: 'cloud-actions-stack' });
      if (authTab === 'login') {
        actions.append(
          h('button', {
            type: 'button',
            class: 'btn btn-sage cloud-main-btn',
            'data-act': 'cloudSignIn',
            disabled: cloud.busy ? 'true' : null,
          }, cloud.busy ? 'กำลังเข้าสู่ระบบ...' : 'เข้าสู่ระบบ'),
          h('button', {
            type: 'button',
            class: 'btn-link-text',
            'data-act': 'cloudResetPassword',
            disabled: cloud.busy ? 'true' : null,
          }, 'ลืมรหัสผ่าน?')
        );
      } else {
        actions.append(
          h('button', {
            type: 'button',
            class: 'btn btn-sage cloud-main-btn',
            'data-act': 'cloudSignUp',
            disabled: cloud.busy ? 'true' : null,
          }, cloud.busy ? 'กำลังสมัครบัญชี...' : 'สมัครสมาชิก')
        );
      }

      authCard.append(
        emailField,
        passField,
        h('p', { class: 'settings-row-desc' }, 'ใช้อีเมลที่จำได้จริงกันลืมรหัส หลังเข้าสู่ระบบเกมจะเทียบเซฟให้เลือกก่อนทับทุกครั้ง'),
        actions
      );
      body.append(tabsRow, authCard);
    } else if (cloud.conflict && cloud.conflict.status === 'conflict') {
      const { localMeta, cloudMeta, recommended } = cloud.conflict;
      const preferCloud = recommended === 'use_cloud';
      const conflictCard = h('div', { class: 'settings-group cloud-card' });
      conflictCard.append(
        hIcon('div', { class: 'settings-row-title' }, 'warn', 'พบเซฟทั้งในเครื่องและบนคลาวด์', 16),
        h('p', { class: 'settings-row-desc' }, 'กรุณาเลือกเซฟที่ต้องการใช้ก่อน ระบบจะยังไม่ทับข้อมูลอัตโนมัติจนกว่าคุณจะยืนยัน')
      );

      const grid = h('div', { class: 'cloud-conflict-grid' });
      const localBox = h('div', { class: 'cloud-side-card' });
      const localHead = h('div', { class: 'cloud-side-head' });
      localHead.append(
        h('span', { class: 'impact-chip is-info' }, 'ในเครื่อง'),
        h('span', { class: 'cloud-side-meta' }, `v${localMeta.version || GAME_VERSION}`)
      );
      localBox.append(
        localHead,
        h('div', { class: 'cloud-side-name' }, localMeta.dormName),
        h('div', { class: 'cloud-side-meta' }, `ปี ${localMeta.year} ส.${localMeta.week} · เงิน ${Number(localMeta.cash || 0).toLocaleString()} บาท`)
      );

      const cloudBox = h('div', { class: preferCloud ? 'cloud-side-card is-cloud is-recommended' : 'cloud-side-card is-cloud' });
      const cloudHead = h('div', { class: 'cloud-side-head' });
      cloudHead.appendChild(h('span', { class: 'impact-chip is-info' }, 'บนคลาวด์'));
      if (preferCloud) {
        cloudHead.appendChild(h('span', { class: 'impact-chip is-good' }, 'แนะนำ'));
      }
      cloudBox.append(
        cloudHead,
        h('div', { class: 'cloud-side-name' }, cloudMeta.dormName),
        h('div', { class: 'cloud-side-meta' }, `ปี ${cloudMeta.year} ส.${cloudMeta.week} · เงิน ${Number(cloudMeta.cash || 0).toLocaleString()} บาท`),
        h('div', { class: 'cloud-side-meta' }, `อัปเดตเมื่อ ${fmtDate(cloudMeta.updatedAt)}`)
      );

      grid.append(localBox, cloudBox);

      const pickActions = h('div', { class: 'cloud-actions-stack' });
      pickActions.append(
        h('button', {
          type: 'button',
          class: preferCloud ? 'btn btn-sage cloud-main-btn' : 'btn btn-neutral',
          'data-act': 'cloudUseCloudSave',
          disabled: cloud.busy ? 'true' : null,
        }, cloud.busy ? 'กำลังโหลดเซฟ...' : 'โหลดเซฟจากคลาวด์'),
        h('button', {
          type: 'button',
          class: preferCloud ? 'btn btn-neutral' : 'btn btn-sage cloud-main-btn',
          'data-act': 'cloudKeepLocalAndUpload',
          disabled: cloud.busy ? 'true' : null,
        }, cloud.busy ? 'กำลังอัปโหลด...' : 'เก็บเซฟในเครื่อง & อัปขึ้นคลาวด์')
      );

      conflictCard.append(
        grid,
        h('p', { class: 'settings-row-desc' }, 'หากเลือกโหลดเซฟจากคลาวด์ ระบบจะสำรองเซฟในเครื่องปัจจุบันลงช่องสำรอง (nlfh_save_bak_v1) ให้ก่อนโดยอัตโนมัติ'),
        pickActions
      );
      body.appendChild(conflictCard);
    } else {
      const acctCard = h('div', { class: 'surface-flat cloud-account-card' });
      const topRow = h('div', { class: 'settings-row' });
      topRow.append(
        hIcon('span', { class: 'settings-row-title' }, 'cloud', 'บัญชีเซฟออนไลน์', 16),
        h('span', { class: 'impact-chip is-good' }, 'เชื่อมต่อแล้ว')
      );
      const isCloudEmpty = cloud.conflict && cloud.conflict.status === 'cloud_empty';
      acctCard.append(
        topRow,
        h('div', { class: 'cloud-email-text' }, cloud.session.email || 'เข้าสู่ระบบแล้ว'),
        h('p', { class: 'settings-row-desc' }, isCloudEmpty
          ? 'ยังไม่มีข้อมูลเซฟบนคลาวด์สำหรับบัญชีนี้ กดปุ่มด้านล่างเพื่ออัปโหลดเซฟในเครื่องขึ้นไปเก็บไว้ได้เลย'
          : (cloud.lastSyncedAt
            ? `ซิงก์ล่าสุดเมื่อ ${fmtDate(cloud.lastSyncedAt)} · ซิงก์อัตโนมัติทุกสิ้นเดือนและเมื่อสลับหน้าจอ`
            : 'เชื่อมต่อแล้ว ระบบจะซิงก์อัตโนมัติทุกสิ้นเดือนและเมื่อสลับหน้าจอ'))
      );

      const actStack = h('div', { class: 'cloud-actions-stack' });
      if (isCloudEmpty) {
        actStack.appendChild(h('button', {
          type: 'button',
          class: 'btn btn-sage cloud-main-btn',
          'data-act': 'cloudKeepLocalAndUpload',
          disabled: cloud.busy ? 'true' : null,
        }, cloud.busy ? 'กำลังอัปโหลด...' : 'อัปโหลดเซฟในเครื่องขึ้นคลาวด์'));
      } else {
        actStack.appendChild(h('button', {
          type: 'button',
          class: 'btn btn-sage cloud-main-btn',
          'data-act': 'cloudSyncNow',
          disabled: cloud.busy ? 'true' : null,
        }, cloud.busy ? 'กำลังซิงก์...' : 'ซิงค์เซฟตอนนี้'));
      }
      actStack.append(
        h('button', {
          type: 'button',
          class: 'btn btn-neutral',
          'data-act': 'cloudCheckRemote',
          disabled: cloud.busy ? 'true' : null,
        }, 'ดึงเซฟจากคลาวด์'),
        h('button', {
          type: 'button',
          class: 'btn btn-danger-outline',
          'data-act': 'cloudSignOut',
          disabled: cloud.busy ? 'true' : null,
        }, 'ออกจากระบบ'),
        h('button', {
          type: 'button',
          class: 'btn-link-text is-danger',
          'data-act': 'cloudConfirmDelete',
          disabled: cloud.busy ? 'true' : null,
        }, 'ลบเซฟบนคลาวด์')
      );
      body.append(acctCard, actStack);
    }
  } else if (activeKind === 'confirmDeleteCloudSave') {
    titleEl.textContent = 'ยืนยันลบเซฟบนคลาวด์';
    const warnCard = h('div', { class: 'card-item confirm-reset-card' });
    warnCard.append(
      hIcon('div', { class: 'card-title' }, 'warn', 'ต้องการลบเซฟบนคลาวด์ใช่หรือไม่?', 16),
      h('p', { class: 'card-desc' }, 'การลบนี้จะลบเฉพาะข้อมูลเซฟที่เก็บไว้บนเซิร์ฟเวอร์ออนไลน์ ส่วนเซฟที่อยู่ในเครื่องนี้จะยังคงอยู่ครบตามปกติ')
    );
    const actStack = h('div', { class: 'cloud-actions-stack' });
    actStack.append(
      h('button', { type: 'button', class: 'btn-primary', 'data-act': 'cloudDeleteConfirmed' }, 'ยืนยันลบเซฟบนคลาวด์'),
      h('button', { type: 'button', class: 'btn-ghost', 'data-act': 'openCloudSave' }, 'ยกเลิก')
    );
    warnCard.appendChild(actStack);
    body.appendChild(warnCard);
  } else if (activeKind === 'decadeHistory') {
    titleEl.textContent = `ประวัติหมุดครบรอบ · ${getDormDisplayName(state)}`;
    const decList = Array.isArray(state.decadeReports) ? state.decadeReports : [];
    const totalCol = getCollectionProgress(state).totalCount || 54;
    if (decList.length === 0) {
      const emptyCard = h('div', { class: 'card-item' });
      emptyCard.append(
        h('div', { class: 'card-title' }, 'ยังไม่มีหมุดครบรอบ'),
        h('p', { class: 'card-desc' }, 'เมื่อบริหารหอครบปีที่ 10 / 20 / 30 / 40 / 50 ระบบจะบันทึกสรุปผลงานและรุ่นลูกหลานไว้ที่นี่อัตโนมัติ')
      );
      body.appendChild(emptyCard);
    } else {
      body.appendChild(h('p', { class: 'card-desc' }, `บันทึกหมุดครบรอบทั้งหมด ${decList.length}/5 หมุด (เก็บถาวรแม้แชทนิติเกิน 30 เธรด)`));
      for (const rep of decList) {
        const card = h('div', { class: 'card-item decade-report-card' });
        const top = h('div', { class: 'card-top' });
        top.append(
          hIcon('span', { class: 'card-title' }, 'trophy', `ครบรอบปีที่ ${rep.year}`, 16),
          h('span', { class: 'tag' }, `สัปดาห์ที่ ${rep.week}`)
        );
        const grid = h('div', { class: 'decade-stats-grid' });
        const cells = [
          { label: 'เงินหอ', val: `${Math.round(rep.cash || 0).toLocaleString()} บ.` },
          { label: 'เรตติ้ง', val: `${Number(rep.mapRating ?? 4.2).toFixed(2)} / 5.00` },
          { label: 'สมุดตำนาน', val: `${rep.collectionCount ?? 0}/${totalCol}` },
          { label: 'ลูกบ้าน', val: `${rep.activeTenants ?? 0} คน` },
          { label: 'ตระกูล', val: `${rep.familyTrees ?? 0} ตระกูล` },
          { label: 'รุ่นสูงสุด', val: `รุ่นที่ ${Math.max(1, rep.maxGen || 1)}` },
        ];
        for (const c of cells) {
          const cell = h('div', { class: 'decade-stat-cell' });
          cell.append(
            h('span', { class: 'decade-stat-label' }, c.label),
            h('strong', { class: 'decade-stat-val' }, c.val)
          );
          grid.appendChild(cell);
        }
        card.append(top, grid);
        body.appendChild(card);
      }
    }
    body.appendChild(h('button', { type: 'button', class: 'btn-ghost confirm-btn', 'data-act': 'openSettings' }, 'กลับหน้าตั้งค่า'));
  } else if (activeKind === 'confirmNewGame') {
    const isFirstStart = modal?.mode === 'firstStart';
    titleEl.textContent = isFirstStart ? 'ตั้งชื่อหอพักใหม่' : 'ยืนยันเริ่มเกมใหม่';
    const curYear = Math.max(1, Math.floor((Math.max(1, Math.floor(state.week || 1)) - 1) / WEEKS_PER_YEAR) + 1);
    const activeTenants = Object.values(state.persons || {}).filter((p) => p && p.status === 'active').length;
    const colProg = getCollectionProgress(state);
    const nextMut = modal?.mutatorId ? getMutatorMeta(modal.mutatorId) : null;
    const nextModeLabel = nextMut ? `โหมดท้าทาย: ${nextMut.name}` : 'โหมดปกติ (มาตรฐานซอย 9)';

    if (!isFirstStart) {
      const warnBox = h('div', { class: 'reset-warn-box', role: 'alert' });
      warnBox.append(
        createUiIcon('warn', 18, 'reset-warn-icon'),
        h('span', {}, 'หอปัจจุบันจะปิดเพื่อเริ่มรอบใหม่ เกมจะพยายามเก็บสำเนาไว้ในหน้า "หอที่เก็บไว้" ของเครื่องนี้')
      );
      body.appendChild(warnBox);

      const summaryCard = h('div', { class: 'surface-flat reset-summary-card' });
      for (const [label, value] of [
        ['ความคืบหน้า', `ปี ${curYear} ส.${state.week || 1}`],
        ['เงินหอ', `${Math.round(state.cash || 0).toLocaleString()} บ.`],
        ['ลูกบ้าน', `${activeTenants} คน`],
        ['สมุดตำนาน', `${colProg.unlockedCount}/${colProg.totalCount}`],
        ['โหมดที่จะเริ่ม', nextModeLabel],
      ]) {
        const row = h('div', { class: 'kv-row' });
        row.append(
          h('span', { class: 'kv-label' }, label),
          h('strong', { class: 'kv-val' }, value)
        );
        summaryCard.appendChild(row);
      }
      body.appendChild(summaryCard);
    } else {
      const introCard = h('div', { class: 'surface-flat reset-intro-card' });
      introCard.appendChild(
        h('p', { class: 'card-desc' }, 'ตั้งชื่อป้ายหน้าหอพักของคุณก่อนเปิดรับลูกบ้าน (เปลี่ยนภายหลังได้ตลอดในหน้าจัดการตึก)')
      );
      body.appendChild(introCard);
    }

    const curDormName = modal?.dormName || getDormDisplayName(state);
    const nameGroup = h('div', { class: 'settings-group reset-name-group' });
    const cHead = h('div', { class: 'dorm-name-head' });
    cHead.append(
      h('label', { class: 'dorm-name-label', for: 'confirm-dorm-name-input' }, 'ชื่อหอพัก (ไม่บังคับ)'),
      h('span', { class: 'dorm-name-count', id: 'confirm-dorm-name-count' }, `${countDormNameChars(curDormName)}/${DORM_NAME_MAX_LEN}`)
    );
    const cRow = h('div', { class: 'dorm-name-row' });
    cRow.append(
      h('input', {
        type: 'text',
        id: 'confirm-dorm-name-input',
        class: 'paper-input dorm-name-input',
        placeholder: 'หอนี้มีเรื่อง',
        value: curDormName,
        'aria-label': 'ชื่อหอพักรอบใหม่',
      }),
      hIcon('button', {
        type: 'button',
        class: 'btn btn-neutral dorm-name-rand-btn',
        'data-act': 'randomDormName',
        'data-target-input': 'confirm-dorm-name-input',
        'data-target-count': 'confirm-dorm-name-count',
      }, 'sparkle', 'สุ่มชื่อ', 15)
    );
    nameGroup.append(cHead, cRow);
    body.appendChild(nameGroup);

    const footerFrag = document.createDocumentFragment();
    footerFrag.append(
      h('button', {
        type: 'button',
        class: 'btn btn-neutral reset-cancel-btn',
        'data-act': 'cancelConfirmNewGame',
      }, isFirstStart ? 'ย้อนกลับ' : 'ยกเลิก'),
      h('button', {
        type: 'button',
        class: isFirstStart ? 'btn btn-sage reset-confirm-btn' : 'btn btn-danger reset-confirm-btn',
        'data-act': isFirstStart ? 'confirmStartFirstDorm' : 'confirmExecuteNewGame',
      }, isFirstStart ? 'เริ่มเปิดหอเลย' : 'ยืนยันล้างเซฟ')
    );
    stickyFooter = footerFrag;
    stickyFooterRow = true;
  } else if (activeKind === 'installGuide') {
    titleEl.textContent = 'ติดตั้งลงมือถือ';
    const previewCard = h('div', { class: 'card-item install-guide-card' });
    const previewRow = h('div', { class: 'install-guide-preview' });
    const iconImg = h('img', {
      class: 'install-guide-icon',
      src: './assets/icons/icon-192.png',
      alt: 'ไอคอนแอป หอนี้มีเรื่อง',
      width: '72',
      height: '72',
      loading: 'eager',
    });
    const previewMeta = h('div', { class: 'install-guide-meta' });
    previewMeta.append(
      h('div', { class: 'card-title' }, 'หอนี้มีเรื่อง · FULL HOUSE'),
      h('p', { class: 'card-desc' }, 'เพิ่มไอคอนไว้ที่หน้าจอโฮมเพื่อเปิดเล่นเต็มจอเหมือนแอป')
    );
    previewRow.append(iconImg, previewMeta);
    previewCard.appendChild(previewRow);

    const stepsList = h('ol', { class: 'install-guide-steps' });
    const stepItems = [
      { title: 'แตะปุ่มแชร์ด้านล่าง', sub: 'บน iOS Safari แตะไอคอนแชร์ที่แถบล่าง (บน Chrome แตะเมนูจุดสามจุดมุมขวาบน)' },
      { title: 'เลือก "เพิ่มไปยังหน้าจอโฮม"', sub: 'เลื่อนหาคำสั่งเพิ่มไปยังหน้าจอโฮม หรือติดตั้งแอป' },
      { title: 'แตะ "เพิ่ม" เพื่อได้ไอคอนเต็มจอ', sub: 'ไอคอนหอนี้มีเรื่องจะปรากฏบนหน้าจอโฮมพร้อมเปิดเล่นทันที' },
    ];
    stepItems.forEach((item, idx) => {
      const li = h('li', { class: 'install-guide-step' });
      const num = h('span', { class: 'install-guide-step-num' }, String(idx + 1));
      const txt = h('div', { class: 'install-guide-step-body' });
      txt.append(
        h('strong', { class: 'install-guide-step-title' }, item.title),
        h('p', { class: 'card-desc' }, item.sub)
      );
      li.append(num, txt);
      stepsList.appendChild(li);
    });
    previewCard.appendChild(stepsList);

    const warnBox = h('div', { class: 'install-guide-warning' });
    warnBox.append(
      hIcon('div', { class: 'card-title' }, 'warn', 'คำเตือนเรื่องข้อมูลเซฟ', 16),
      h('p', { class: 'card-desc' }, 'หากเคยเล่นในเบราว์เซอร์มาก่อน แนะนำคัดลอกรหัสย้ายเซฟ (NLFH1.) เก็บไว้ก่อนเปิดเล่นผ่านไอคอนหน้าโฮม เพราะบางเครื่อง (โดยเฉพาะ iOS) แยกข้อมูลเซฟออกจากแท็บเบราว์เซอร์')
    );

    const actionsRow = h('div', { class: 'install-guide-actions' });
    actionsRow.append(
      h('button', { type: 'button', class: 'btn-sage', 'data-act': 'copySaveCode' }, 'คัดลอกรหัสย้ายเซฟ'),
      h('button', { type: 'button', class: 'btn-ghost', 'data-act': 'openSettings' }, 'กลับหน้าตั้งค่า')
    );
    body.append(previewCard, warnBox, actionsRow);
  } else if (activeKind === 'support' || activeKind === 'donate') {
    titleEl.textContent = 'เลี้ยงกาแฟผู้สร้าง';
    const intro = h('p', { class: 'donate-intro' }, 'เกมนี้เปิดให้เล่นฟรีครบทุกโหมด ไม่มีโฆษณา หากถูกใจหอนี้มีเรื่อง สามารถเลี้ยงกาแฟสนับสนุนผู้สร้างได้ตามสะดวก');
    const qrFrame = h('div', { class: 'donate-qr-frame' });
    qrFrame.appendChild(h('div', { class: 'donate-qr-banner' }, 'PromptPay · สแกนสนับสนุนผู้สร้าง'));
    const imgWrap = h('div', { class: 'donate-qr-img-wrap' });
    imgWrap.appendChild(h('img', {
      class: 'donate-img',
      src: './assets/donate-qr.jpg',
      alt: 'QR PromptPay เลี้ยงกาแฟผู้สร้าง Bothklon',
      width: '212',
      height: '212',
      loading: 'eager',
    }));
    qrFrame.appendChild(imgWrap);
    const hint = h('p', { class: 'donate-mobile-hint' }, 'หากเล่นบนมือถือ กดปุ่มด้านล่างหรือกดค้างที่รูปเพื่อบันทึก แล้วเปิดแอปธนาคารสแกนจากอัลบั้ม');
    body.append(intro, qrFrame, hint);

    const footerFrag = document.createDocumentFragment();
    const saveLink = h('a', {
      class: 'btn btn-sage donate-save-btn',
      href: './assets/donate-qr.jpg',
      download: 'nosy-landlord-promptpay-qr.jpg',
    });
    saveLink.append(createUiIcon('download', 18), document.createTextNode(' บันทึกรูป QR'));
    footerFrag.appendChild(saveLink);
    stickyFooter = footerFrag;
    stickyFooterRow = true;
  } else if (activeKind === 'curb_vehicle') {
    const pid = modal.personId || '';
    const curbItem = getCurbParkedList(state).find((c) => c.personId === pid) || null;
    const person = state.persons?.[pid] || null;
    titleEl.textContent = person ? `รถหน้าหอ: ${person.name}` : 'จัดการรถจอดหน้าหอ';
    if (!curbItem || !person) {
      body.append(
        h('p', { class: 'card-desc' }, 'รถคันนี้ไม่ได้จอดล้นอยู่หน้าหอแล้ว'),
        h('button', { type: 'button', class: 'btn-primary', style: 'min-height:44px;', 'data-act': 'openBuildingCommunal', 'data-zone': 'B1' }, 'กลับไปหน้าลานจอด B1')
      );
    } else {
      const card = h('div', { class: 'card-item' });
      const vTag = hIcon('span', { class: 'tag' }, curbItem.vehicleType, VEHICLE_LABELS[curbItem.vehicleType], 14);
      const vTagRow = h('div', { class: 'tag-row', style: 'margin:6px 0;' });
      vTagRow.appendChild(vTag);
      card.append(
        h('div', { class: 'card-title' }, `${curbItem.name} (ชั้น ${curbItem.floor} ช่อง ${curbItem.slot + 1})`),
        vTagRow,
        h('p', { class: 'card-desc' }, `สาเหตุที่จอดหน้าหอ: ${curbItem.reason}`),
        h('p', { class: 'card-desc' }, `งบค่าจอดที่ยอมจ่ายได้: ${curbItem.budgetCap.toLocaleString()} บาท/เดือน (ค่าจอดปัจจุบัน ${(state.parking?.monthlyFee || 0).toLocaleString()} บาท)`)
      );
      const actWrap = h('div', { style: 'display:flex;flex-direction:column;gap:8px;margin-top:10px;' });
      if (curbItem.actedThisWeek) {
        actWrap.append(h('p', { class: 'card-desc', style: 'font-weight:700;color:#2A727E;' }, 'จัดการรถคันนี้แล้วในสัปดาห์นี้ (กดเตือน/ปรับใหม่ได้สัปดาห์ถัดไป)'));
      }
      const moveLabel = curbItem.canMoveToB1
        ? 'ย้ายเข้าลานจอดใต้หอทันที'
        : (curbItem.overBudgetForMove
          ? `ค่าจอดเกินงบผู้เช่า (รับได้สูงสุด ${curbItem.maxAcceptableFee.toLocaleString()} บ.)`
          : 'ย้ายเข้าใต้หอไม่ได้ (ช่องจอดเต็มหรือยังไม่มีลานจอด)');
      actWrap.append(
        h('button', {
          type: 'button',
          class: 'btn-sage',
          style: 'min-height:44px;',
          'data-act': 'curbVehicleAction',
          'data-person-id': curbItem.personId,
          'data-curb-act': 'move_b1',
          disabled: !curbItem.canMoveToB1,
        }, moveLabel),
        h('button', {
          type: 'button',
          class: 'btn-primary',
          style: 'min-height:44px;',
          'data-act': 'curbVehicleAction',
          'data-person-id': curbItem.personId,
          'data-curb-act': 'warn',
          disabled: curbItem.actedThisWeek,
        }, curbItem.actedThisWeek ? 'จัดการแล้วสัปดาห์นี้' : 'เตือนให้จอดเรียบร้อย (อารมณ์ -3 · ลดโอกาสบานปลาย)'),
        h('button', {
          type: 'button',
          class: 'btn-ghost',
          style: 'min-height:44px;',
          'data-act': 'curbVehicleAction',
          'data-person-id': curbItem.personId,
          'data-curb-act': 'fine',
          disabled: curbItem.actedThisWeek,
        }, curbItem.actedThisWeek ? 'จัดการแล้วสัปดาห์นี้' : 'ปรับเงินจอดหน้าหอ (+250 · อารมณ์ -8 · เพจแฉ +2%)')
      );
      card.appendChild(actWrap);
      body.appendChild(card);
    }
  } else if (activeKind === 'guide') {
    const activeTab = GUIDE_TABS.some((t) => t.id === modal?.tab) ? modal.tab : 'start';
    titleEl.textContent = 'คู่มือช่วยเล่น';
    if (modal?.returnTo === 'settings') {
      headerLeftEl = h('button', {
        type: 'button',
        class: 'modal-back-btn',
        'data-act': 'openSettings',
        'aria-label': 'กลับหน้าตั้งค่า',
      }, '← ตั้งค่า');
    }

    const tabBar = h('div', { class: 'bldg-tabs guide-tabs-4', role: 'tablist', 'aria-label': 'หมวดคู่มือช่วยเล่น' });
    for (const t of GUIDE_TABS) {
      const isCur = t.id === activeTab;
      tabBar.appendChild(h('button', {
        type: 'button',
        role: 'tab',
        class: `bldg-tab${isCur ? ' is-active' : ''}`,
        'data-act': 'switchGuideTab',
        'data-tab': t.id,
        'aria-selected': String(isCur),
      }, t.label));
    }

    const sections = buildGuideSections(state, data.catalog || {}, {
      weeksPerYear: WEEKS_PER_YEAR,
      endingTargetYear: ENDING_TARGET_YEAR,
      endingTargetWeek: ENDING_TARGET_WEEK,
      getUnlockStatus,
      prestigeProps: getPrestigePropsCatalog(),
    });
    const curSec = sections[activeTab] || sections.start;
    const list = h('div', { class: 'guide-section-list' });
    (curSec.items || []).forEach((item, idx) => {
      const stepCard = h('div', { class: 'guide-step-card' });
      const cleanHeading = String(item.heading || '').replace(/^\d+\.\s*/, '');
      const textWrap = h('div', { class: 'guide-step-body' });
      textWrap.append(
        h('h3', { class: 'guide-step-title' }, cleanHeading),
        h('p', { class: 'guide-step-desc' }, item.body)
      );
      stepCard.append(
        h('span', { class: 'guide-step-num', 'aria-hidden': 'true' }, String(idx + 1)),
        textWrap
      );
      list.appendChild(stepCard);
    });

    body.append(tabBar, list);
    if (activeTab === 'drama') {
      body.appendChild(h('button', {
        type: 'button',
        class: 'btn btn-neutral confirm-btn',
        'data-act': 'restartGuideCoach',
      }, 'ดูคำแนะนำก้าวแรกอีกครั้ง'));
    }

    stickyFooter = hIcon('button', {
      type: 'button',
      class: 'btn btn-sage guide-visual-btn',
      'data-act': 'openGuideImages',
    }, 'photo', 'ดูภาพคู่มือ 6 หน้า (แบบการ์ดภาพ)', 18);
    stickyFooterRow = true;
  } else if (activeKind === 'guideImages') {
    const total = GUIDE_PAGES.length;
    const pageIdx = Math.max(0, Math.min(total - 1, Math.floor(Number(modal?.page) || 0)));
    const page = GUIDE_PAGES[pageIdx];
    const isZoomed = Boolean(modal?.zoomed);
    titleEl.textContent = `ภาพคู่มือ (${pageIdx + 1}/${total})`;
    headerLeftEl = h('button', {
      type: 'button',
      class: 'modal-back-btn',
      'data-act': 'openGuide',
      'aria-label': 'กลับหน้าคู่มือ',
    }, '← คู่มือ');

    const tabBar = h('div', { class: 'guide-page-bar', role: 'tablist', 'aria-label': 'เลือกหน้าภาพคู่มือ' });
    GUIDE_PAGES.forEach((p, idx) => {
      const isCur = idx === pageIdx;
      tabBar.appendChild(h('button', {
        type: 'button',
        role: 'tab',
        class: isCur ? 'guide-page-pill is-active' : 'guide-page-pill',
        'data-act': 'guideGoPage',
        'data-page': String(idx),
        'aria-selected': String(isCur),
        'aria-label': `หน้า ${idx + 1}: ${p.title}`,
      }, String(idx + 1)));
    });

    const slideCard = h('div', { class: 'guide-slide-card' });
    const stage = h('div', {
      class: isZoomed ? 'guide-stage is-zoomed' : 'guide-stage',
      'data-guide-swipe': '1',
    });
    stage.append(
      h('img', {
        class: 'guide-img',
        src: page.src,
        alt: page.alt,
        loading: 'eager',
        draggable: 'false',
      }),
      h('button', {
        type: 'button',
        class: isZoomed ? 'btn btn-sage guide-zoom-btn' : 'btn btn-neutral guide-zoom-btn',
        'data-act': 'toggleGuideZoom',
        'aria-pressed': String(isZoomed),
      }, isZoomed ? 'ย่อกลับ' : 'ขยายเต็มจอ')
    );

    const captionBox = h('div', { class: 'surface-flat guide-caption-box' });
    captionBox.append(
      h('h3', { class: 'guide-caption-title' }, page.title),
      h('p', { class: 'guide-caption-desc' }, page.summary || page.alt)
    );
    slideCard.append(stage, captionBox);
    body.append(tabBar, slideCard);

    const navFrag = document.createDocumentFragment();
    navFrag.append(
      h('button', {
        type: 'button',
        class: 'btn btn-neutral guide-nav-btn',
        'data-act': 'guidePrev',
        disabled: pageIdx <= 0,
      }, '← ก่อนหน้า'),
      h('span', { class: 'guide-nav-counter' }, `${pageIdx + 1} / ${total}`),
      h('button', {
        type: 'button',
        class: 'btn btn-sage guide-nav-btn',
        'data-act': pageIdx < total - 1 ? 'guideNext' : 'closeModal',
      }, pageIdx < total - 1 ? 'ถัดไป →' : 'เข้าใจแล้ว')
    );
    stickyFooter = navFrag;
    stickyFooterRow = true;
  } else if (['soi9Plot', 'soi9Slot', 'soi9Projects', 'soi9Book', 'soi9Darts', 'soi9Grill', 'soi9Cards', 'soi9News'].includes(activeKind)) {
    titleEl.textContent = renderSoi9Sheet(body, { h, hIcon, state, modal, darts: uiState.darts, grill: uiState.grill, season: getSeasonInfo(state.week, state.mutator) });
  } else if (activeKind === 'secretCase' || activeKind === 'secretResult') {
    titleEl.textContent = renderSecretSheet(body, { h, hIcon, state, modal, isCalm: uiState.sceneAnimEnabled === false });
    // The result has its own button that also says what comes next
    closeBtn.hidden = activeKind === 'secretResult';
  } else if (activeKind === 'whatsNew') {
    const wn = data.whatsNew || {};
    const verStr = wn.version || state.gameVersion || GAME_VERSION;
    titleEl.textContent = `อัปเดต v${verStr}`;
    const rawTitle = String(wn.title || '');
    const dashParts = rawTitle.split(/\s*[—–-]\s*/);
    const patchSubtitle = dashParts.length > 1 ? dashParts.slice(1).join(' — ').trim() : rawTitle;
    if (patchSubtitle) {
      const banner = h('div', { class: 'surface-flat wn-patch-banner' });
      banner.appendChild(h('p', { class: 'wn-patch-title' }, patchSubtitle));
      body.appendChild(banner);
    }
    const listWrap = h('div', { class: 'wn-list' });
    const classifyLine = (line) => {
      const s = String(line || '');
      if (s.includes('เฟรม') || s.includes('เบาลง') || s.includes('ลื่น') || s.includes('30')) {
        return { cls: 'is-perf', label: 'ลื่นขึ้น' };
      }
      if (s.includes('ยืนยัน') || s.includes('เตือน') || s.includes('ตึกสูง') || s.includes('แก้') || s.includes('บอกก่อน')) {
        return { cls: 'is-improve', label: 'ปรับปรุง' };
      }
      return { cls: 'is-new', label: 'ใหม่' };
    };
    for (const line of wn.highlights || []) {
      const cat = classifyLine(line);
      const row = h('div', { class: 'wn-item' });
      row.append(
        h('span', { class: `wn-badge ${cat.cls}` }, cat.label),
        h('p', { class: 'wn-item-text' }, line)
      );
      listWrap.appendChild(row);
    }
    body.append(
      listWrap,
      h('button', { type: 'button', class: 'btn btn-sage wn-cta-btn', 'data-act': 'closeModal' }, 'ลุยเลย')
    );
  }

  if (!headEl || !bodyEl) {
    if (headEl) headEl.remove();
    if (bodyEl) bodyEl.remove();
    headEl = h('div', { class: 'sheet-head modal-header' });
    bodyEl = h('div', { class: 'sheet-body' });
    sheetEl.prepend(headEl, bodyEl);
  } else {
    headEl.className = 'sheet-head modal-header';
  }
  const headKids = [];
  if (headerLeftEl) headKids.push(headerLeftEl);
  headKids.push(titleEl);
  if (headerRightEl) headKids.push(headerRightEl);
  if (!closeBtn.hidden) headKids.push(closeBtn);
  headEl.replaceChildren(...headKids);
  bodyEl.replaceChildren(body);
  let footerEl = sheetEl.querySelector(':scope > .modal-sticky-footer');
  if (stickyFooter) {
    if (!footerEl) {
      footerEl = h('div', { class: stickyFooterRow ? 'sheet-footer modal-sticky-footer is-row' : 'sheet-footer modal-sticky-footer' });
      sheetEl.appendChild(footerEl);
    } else {
      footerEl.className = stickyFooterRow ? 'sheet-footer modal-sticky-footer is-row' : 'sheet-footer modal-sticky-footer';
    }
    footerEl.replaceChildren(stickyFooter);
  } else if (footerEl) {
    footerEl.remove();
  }

  if (!sheetEl.open) sheetEl.showModal();

  cancelSheetScrollRestore(sheetEl);
  const curLineScroll = bodyEl.querySelector('.line-chat-scroll');
  if (curLineScroll && uiState.modal?.scrollToBottom) {
    uiState.modal.scrollToBottom = false;
    curLineScroll.scrollTop = curLineScroll.scrollHeight;
    if (typeof requestAnimationFrame === 'function') {
      sheetEl._scrollRestoreRaf = requestAnimationFrame(() => {
        sheetEl._scrollRestoreRaf = 0;
        const sc = sheetEl.querySelector('.line-chat-scroll');
        if (sc) sc.scrollTop = sc.scrollHeight;
      });
    }
  } else if (shouldPreserveScroll && curLineScroll && savedLineScrollTop > 0) {
    const maxLine = Math.max(0, curLineScroll.scrollHeight - curLineScroll.clientHeight);
    curLineScroll.scrollTop = Math.max(0, Math.min(savedLineScrollTop, maxLine));
  }
  if (shouldPreserveScroll && savedScrollTop > 0) {
    const restoreScroll = () => {
      const maxScroll = Math.max(0, bodyEl.scrollHeight - bodyEl.clientHeight);
      const targetTop = Math.max(0, Math.min(savedScrollTop, maxScroll));
      bodyEl.scrollTop = targetTop;
      return targetTop;
    };
    restoreScroll();
    if (typeof requestAnimationFrame === 'function') {
      sheetEl._scrollRestoreRaf = requestAnimationFrame(() => {
        sheetEl._scrollRestoreRaf = 0;
        if (!sheetEl.open || sheetEl.dataset.sheetViewKey !== nextViewKey) return;
        const curBody = sheetEl.querySelector(':scope > .sheet-body');
        if (!curBody) return;
        const maxScroll = Math.max(0, curBody.scrollHeight - curBody.clientHeight);
        const targetTop = Math.max(0, Math.min(savedScrollTop, maxScroll));
        if (Math.abs(curBody.scrollTop - targetTop) > 1) {
          curBody.scrollTop = targetTop;
        }
      });
    }
  } else {
    bodyEl.scrollTop = 0;
  }
}
