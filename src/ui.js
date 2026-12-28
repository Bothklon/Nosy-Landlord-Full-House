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
import { createUiIcon, createFurnitureIcon, createTitleDioramaSvg, createMamaPotSvg } from './ui-icons.js';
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

  // 3. Bottom Floating Action Dock (Anchored cleanly over Deep-Navy Strata)
  const bottomDock = h('div', { class: 'title-bottom-dock' });

  if (hasRealProgress) {
    const saveBox = h('div', { class: 'title-save-box' });
    saveBox.append(
      h('span', { class: 'title-save-label' }, getDormDisplayName(state)),
      h('span', { class: 'title-save-meta' }, `ปี ${year} · ส.${weekInMonth}/4 · ${Math.round(state.cash || 0).toLocaleString()} บ. · ${roomCount} ห้อง`)
    );
    bottomDock.appendChild(saveBox);
  }

  const curDormName = getDormDisplayName(state);
  const nameStrip = h('div', { class: 'title-name-strip' });
  nameStrip.append(
    h('label', { class: 'title-name-tag', for: 'title-dorm-name-input' }, 'ป้ายหอ'),
    h('input', {
      type: 'text',
      id: 'title-dorm-name-input',
      class: 'custom-sign-input title-name-input',
      placeholder: 'หอนี้มีเรื่อง',
      value: curDormName,
      'aria-label': 'ชื่อหอพักของคุณ',
    }),
    h('span', { class: 'title-name-count', id: 'title-dorm-name-count' }, `${countDormNameChars(curDormName)}/${DORM_NAME_MAX_LEN}`),
    hIcon('button', {
      type: 'button',
      class: 'title-name-rand-btn',
      'data-act': 'randomDormName',
      'data-target-input': 'title-dorm-name-input',
      'data-target-count': 'title-dorm-name-count',
      'aria-label': 'สุ่มชื่อหอพัก',
      title: 'สุ่มชื่อหอพัก',
    }, 'sparkle', 'สุ่ม', 15)
  );
  bottomDock.appendChild(nameStrip);

  const actions = h('div', { class: 'title-actions' });
  if (hasRealProgress) {
    actions.append(
      hIcon('button', { type: 'button', class: 'btn-primary title-btn-hero', 'data-act': 'continueGame' }, 'play', 'เข้าหอต่อเลย', 20),
      hIcon('button', { type: 'button', class: 'title-btn-new', 'data-act': 'newGameFromTitle' }, 'building', 'เริ่มเปิดหอใหม่', 15)
    );
  } else {
    actions.append(
      hIcon('button', { type: 'button', class: 'btn-primary title-btn-hero', 'data-act': 'continueGame' }, 'play', 'เริ่มเปิดหอเลย', 20)
    );
  }
  bottomDock.appendChild(actions);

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

  const cashBtn = h('button', {
    type: 'button',
    class: `stat-pill stat-pill-btn cash-btn hud-capsule${preview.willShortfall ? ' shortfall' : ''}${uiState.tutorialStep === 'explain_hud' ? ' tutorial-spotlight' : ''}`,
    'data-act': 'openAccount',
    'aria-label': `เปิดบัญชีรายเดือน เงินหอ ${Math.round(state.cash || 0).toLocaleString()} บาท`,
  });
  cashBtn.append(
    createUiIcon('coin', 16),
    h('span', { class: 'val' }, `${Math.round(state.cash || 0).toLocaleString()} บ.`)
  );

  const center = h('div', { class: 'hud-center hud-capsule' });
  const seasonPill = hIcon('span', { class: `hud-season season-${season.id}`, title: season.desc }, season.icon, '', 14);
  center.append(
    h('span', { class: 'hud-date' }, `ปี ${year} · ส.${weekInMonth}/4`),
    seasonPill
  );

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
  msBtn.appendChild(createUiIcon('trophy', 14));
  msBtn.appendChild(h('span', { class: 'hud-milestone-count' }, `${colProg.unlockedCount}/${colProg.totalCount}`));
  const donateBtn = h('button', { type: 'button', class: 'hud-icon-btn', 'data-act': 'openDonate', 'aria-label': 'สนับสนุน' });
  donateBtn.appendChild(createUiIcon('heart', 16));
  actions.append(msBtn, donateBtn);
  row2.append(scrutinyBtn, actions);

  const barWrap = h('div', { class: 'time-bar-wrap' });
  const track = h('div', { class: 'time-track' });
  const fill = h('div', { class: 'time-fill', id: 'time-progress-fill' });
  fill.style.width = `${Math.round(timeSnap.progress * 100)}%`;
  track.appendChild(fill);
  const tagText = timeSnap.autoPaused
    ? `พักอัตโนมัติ · ${TOD_LABELS[timeSnap.timeOfDay]}`
    : (timeSnap.speed === 0 ? 'หยุดเวลา' : `วัน ${timeSnap.dayOfWeek}/7 · ${TOD_LABELS[timeSnap.timeOfDay]}`);
  barWrap.append(track, h('span', { class: 'time-tag', id: 'time-tag-text' }, tagText));

  hudEl.append(row1, row2, barWrap);
}

export function updateTimeBarOnly(timeSnap) {
  // Called every frame: write only when the value changed, so idle frames never dirty layout
  const fill = document.getElementById('time-progress-fill');
  const width = `${Math.round(timeSnap.progress * 100)}%`;
  if (fill && fill.style.width !== width) fill.style.width = width;
  const tag = document.getElementById('time-tag-text');
  if (tag) {
    const text = timeSnap.autoPaused
      ? `พักอัตโนมัติ · ${TOD_LABELS[timeSnap.timeOfDay]}`
      : (timeSnap.speed === 0 ? 'หยุดเวลา' : `วัน ${timeSnap.dayOfWeek}/7 · ${TOD_LABELS[timeSnap.timeOfDay]}`);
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
      createUiIcon(iconName, 22, 'dock-svg-icon'),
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
    mkBtn('openAlumni', 'alumni', 'ลูกบ้าน', `${activePop} อยู่ · ${state.alumni.length} ออก`)
  );
}

export function renderStageBubbles(containerEl, activeBubble) {
  clear(containerEl);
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
  cardEl.dataset.coachStep = String(stepInfo.step);
  const top = h('div', { class: 'guide-coach-top' });
  top.append(
    hIcon('span', { class: 'guide-coach-badge' }, 'book', `ก้าวแรก ${stepInfo.step}/${stepInfo.total}`, 14),
    h('button', { type: 'button', class: 'btn-ghost guide-coach-skip', 'data-act': 'dismissGuideCoach' }, 'ข้าม')
  );
  const body = h('p', { class: 'guide-coach-text' }, stepInfo.text);
  const actions = h('div', { class: 'guide-coach-actions' });
  actions.appendChild(hIcon('button', { type: 'button', class: 'btn-sage guide-coach-btn', 'data-act': 'openGuideFromCoach' }, 'book', 'ดูคู่มือ', 15));
  if (stepInfo.isFinal) {
    actions.appendChild(h('button', { type: 'button', class: 'btn-primary guide-coach-btn', 'data-act': 'finishGuideCoach' }, 'เริ่มเล่นต่อ'));
  }
  cardEl.append(top, body, actions);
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

export function getSheetViewKey(activeKind, state, uiState) {
  if (!activeKind) return '';
  const modal = uiState?.modal || null;
  switch (activeKind) {
    case 'pendingEvent': {
      const ev = state?.pendingEvent;
      return `pendingEvent:${ev?.type || ''}:${ev?.id || ev?.arcId || ev?.title || ''}:${ev?.epIndex ?? ''}`;
    }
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
      return `chat:${activeChatTab}`;
    }
    case 'milestones': {
      const activeTab = modal?.tab === 'missions'
        ? 'missions'
        : (modal?.tab === 'book' ? 'book' : 'legend');
      const subTab = activeTab === 'legend'
        ? (['tenants', 'events', 'titles', 'relics'].includes(modal?.subTab) ? modal.subTab : 'tenants')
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
      const activeAlumniTab = modal?.tab === 'family' ? 'family' : 'registry';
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
  } else if (activeKind === 'donate' || activeKind === 'support' || activeKind === 'whatsNew' || activeKind === 'ngPlus' || activeKind === 'endingNewspaper' || activeKind === 'confirmNewGame' || activeKind === 'guide' || activeKind === 'guideImages') {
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

  sheetEl.className = (activeKind === 'guide' || activeKind === 'guideImages') ? 'center guide-sheet' : (isCenter ? 'center' : '');
  sheetEl.dataset.sheetViewKey = nextViewKey;

  const titleEl = h('h2', { id: 'sheet-title' }, '');
  const closeBtn = h('button', { type: 'button', class: 'btn-ghost', 'data-act': 'closeModal', 'aria-label': 'ปิด' }, 'ปิด');
  const body = document.createDocumentFragment();

  if (activeKind === 'pendingEvent') {
    closeBtn.hidden = true;
    const ev = state.pendingEvent;
    const isArc = ev.type === 'arc';
    const isRaid = ev.type === 'police_raid';
    const isExpose = ev.type === 'page_expose';
    const isDeposit = ev.type === 'deposit_drama';
    const isBuildingEv = ev.type === 'building_event';
    const isCurbDrama = ev.type === 'curb_drama';
    const isAward = ev.type === 'annual_award';
    titleEl.textContent = isArc ? `${ev.arcTitle} (${ev.epIndex + 1}/3)` : ev.title;
    const text = isArc ? ev.episode.text : ev.text;
    const subTitle = isArc ? ev.episode.title : null;
    if (subTitle) body.appendChild(h('h3', {}, subTitle));
    if (isDeposit) {
      const infoCard = h('div', { class: 'card-item' });
      infoCard.append(
        h('span', { class: 'card-title' }, `สภาพห้องหลัง ${ev.tenantName} ย้ายออก`),
        h('p', { class: 'card-desc' }, `ระดับความโทรม: ${ev.wearScore} · ค่าซ่อมล้างจริง: ${(ev.repairBill || 0).toLocaleString()} บาท`),
        h('p', { class: 'card-desc' }, `เงินมัดจำที่ถือไว้: ${(ev.depositHeld || 0).toLocaleString()} บาท`),
        ev.hasEvidence
          ? h('p', { class: 'card-desc note-line' }, 'มีหลักฐานหรือคำให้การมัดตัว หักตามจริงได้ปลอดภัย')
          : h('p', { class: 'card-desc' }, ev.isStubborn ? 'ผู้เช่าสายหัวแข็ง ไม่มีหลักฐานมัดตัว เสี่ยงโวยลงเพจแฉ' : 'เลือกวิธีจัดการมัดจำตามเหมาะสม')
      );
      body.appendChild(infoCard);
    } else {
      body.appendChild(h('p', { class: 'card-desc' }, text));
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
    choices.forEach((ch, idx) => {
      const canPick = (isDeposit || isAward || isBuildingEv || isCurbDrama) ? true : (anyAffordable ? getChoiceAvailability(state, ch) : idx === 0);
      let choiceTitle = typeof ch.title === 'string' && ch.title.trim() ? ch.title.trim() : '';
      let choiceSub = typeof ch.subLabel === 'string' && ch.subLabel.trim() ? ch.subLabel.trim() : '';
      if (!choiceTitle && !choiceSub && isBuildingEv && typeof ch.label === 'string') {
        const m = ch.label.match(/^(.+?)\s+(\([^)]+\))$/);
        if (m) {
          choiceTitle = m[1].trim();
          choiceSub = m[2].trim();
        }
      }
      const baseClass = idx === 0 ? 'btn-primary' : (idx === 1 && isDeposit ? 'btn-sage' : 'btn-ghost');
      const choiceCost = ch.cost > 0
        ? Math.round(ch.cost)
        : (ch.cash < 0
          ? Math.round(Math.abs(ch.cash))
          : (ch.cleanCash < 0 ? Math.round(Math.abs(ch.cleanCash)) : 0));
      const remainAfter = Math.round((state.cash || 0) - choiceCost);
      const lowCashWarn = choiceCost > 0 && remainAfter < 500
        ? `เตือน: หลังจ่ายจะเหลือ ${Math.max(0, remainAfter).toLocaleString()} บาท`
        : '';
      const hasAmountInLabel = choiceCost <= 0 || String(ch.label || choiceSub || '').includes(choiceCost.toLocaleString()) || String(ch.label || choiceSub || '').includes(String(choiceCost));
      const btn = h('button', {
        type: 'button',
        class: (choiceTitle && choiceSub) || lowCashWarn ? `${baseClass} event-choice-btn` : baseClass,
        'data-act': actName,
        'data-idx': idx,
        disabled: !canPick,
      });
      if (choiceTitle && choiceSub) {
        btn.append(
          h('span', { class: 'event-choice-title' }, choiceTitle),
          h('span', { class: 'event-choice-sub' }, hasAmountInLabel ? choiceSub : `${choiceSub} (-${choiceCost.toLocaleString()} บาท)`)
        );
      } else {
        const baseLabel = hasAmountInLabel ? ch.label : `${ch.label} (-${choiceCost.toLocaleString()} บาท)`;
        if (lowCashWarn) {
          btn.append(h('span', { class: 'event-choice-title' }, baseLabel));
        } else {
          btn.textContent = baseLabel;
        }
      }
      if (lowCashWarn) {
        btn.append(h('span', { class: 'event-choice-warn' }, lowCashWarn));
      }
      body.appendChild(btn);
    });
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
    const trendBanner = h('div', { class: 'card-item' });
    trendBanner.append(
      h('span', { class: `trend-chip trend-${trend.kind}` }, `ข่าวซอย 9: ${trend.name}`),
      hIcon('p', { class: 'card-desc' }, season.icon, `${trend.effect} (เหลืออีก ${trend.remainWeeks} สัปดาห์) · ฤดูปัจจุบัน: ${season.name}`, 14)
    );
    body.appendChild(trendBanner);
    const card = h('div', { class: 'card-item' });
    const row = (lbl, val, cls = '') => {
      const rEl = h('div', { class: 'acct-row' });
      rEl.append(h('span', { class: 'card-desc' }, lbl), h('span', { class: `acct-val ${cls}` }, val));
      return rEl;
    };
    card.append(
      h('span', { class: 'card-title' }, `เงินหอปัจจุบัน: ${Math.round(state.cash || 0).toLocaleString()} บาท`),
      row('ค่าเช่าฐาน + เฟอร์นิเจอร์', `+${pv.rentTotal.toLocaleString()} บาท`, 'pos'),
      row('รายได้ส่วนกลางชั้น 1 (4 สัปดาห์)', `+${pv.f1Monthly.toLocaleString()} บาท`, 'pos'),
      row(`สินบนรายเดือน (${pv.activeBribeRooms} ห้อง)`, `+${pv.bribeProjected.toLocaleString()} บาท`, 'shady')
    );
    const ub = pv.upkeep || {};
    const breakdown = h('div', { class: 'deduction-breakdown' });
    breakdown.appendChild(h('div', { class: 'deduction-breakdown-head' }, `หมวดรายจ่ายประจำเดือน: -${(ub.total || 0).toLocaleString()} บาท`));
    const floorLbl = (ub.floorProgressiveUpkeep || 0) > 0
      ? `ค่าดูแลตึก (รวมชั้น F3+ ${(ub.floorProgressiveUpkeep || 0).toLocaleString()})`
      : 'ค่าดูแลโครงสร้างตึก';
    breakdown.append(
      row(floorLbl, `-${(ub.floorUpkeep || 0).toLocaleString()} บาท`, 'neg'),
      row('ค่าดูแลห้องพัก', `-${(ub.roomBaseUpkeep ?? ub.roomUpkeep ?? 0).toLocaleString()} บาท`, 'neg')
    );
    if ((ub.basementUpkeep || 0) > 0) {
      breakdown.appendChild(row('ค่าดูแลชั้นใต้ดิน B2-B3', `-${ub.basementUpkeep.toLocaleString()} บาท`, 'neg'));
    }
    if ((ub.furnUpkeep || 0) > 0) {
      breakdown.appendChild(row('ค่าดูแลเฟอร์นิเจอร์', `-${ub.furnUpkeep.toLocaleString()} บาท`, 'neg'));
    }
    if ((ub.hiddenRoommateUpkeep || 0) > 0) {
      breakdown.appendChild(row('ค่าน้ำไฟคนแอบหารห้อง', `-${ub.hiddenRoommateUpkeep.toLocaleString()} บาท`, 'neg'));
    }
    breakdown.appendChild(row('ค่าซ่อมบำรุงพื้นฐาน', `-${(ub.repairCost || 0).toLocaleString()} บาท`, 'neg'));
    if ((ub.seasonSurcharge || 0) > 0) {
      breakdown.appendChild(row('ค่าไฟหน้าร้อน (+12%)', `-${ub.seasonSurcharge.toLocaleString()} บาท`, 'neg'));
    }
    if ((ub.mutatorSurcharge || 0) > 0) {
      breakdown.appendChild(row('ค่าบำรุงโหมดท้าทาย', `-${ub.mutatorSurcharge.toLocaleString()} บาท`, 'neg'));
    }
    if ((pv.staffMonthly || 0) > 0) {
      breakdown.appendChild(row('ค่าจ้างพนักงาน (4 สัปดาห์)', `-${pv.staffMonthly.toLocaleString()} บาท`, 'neg'));
    }
    card.append(
      breakdown,
      row('คงเหลือสุทธิ (ไม่รวมสินบน)', `${pv.netNormal >= 0 ? '+' : ''}${pv.netNormal.toLocaleString()} บาท`, pv.netNormal >= 0 ? 'pos' : 'neg'),
      row('คงเหลือสุทธิ (รวมสินบน)', `${pv.netWithBribe >= 0 ? '+' : ''}${pv.netWithBribe.toLocaleString()} บาท`, pv.netWithBribe >= 0 ? 'pos' : 'neg')
    );
    body.appendChild(card);

    const riskCard = h('div', { class: 'card-item' });
    riskCard.append(
      h('span', { class: 'card-title' }, 'ยอดสินบนสะสม & แนวโน้มเพ่งเล็ง'),
      h('p', { class: 'card-desc' }, `ยอดสินบนค้างตรวจ: ${Math.round(state.bribePool || 0).toLocaleString()} บาท (ถูกยึด 50%–80% หากสายตรวจบุก)`),
      h('p', { class: 'card-desc' }, `เพ่งเล็งคาดการณ์จากสินบน: +${pv.heatPerWeekProjected}% / สัปดาห์`)
    );
    body.appendChild(riskCard);
    const overdueAcctCard = buildOverdueRoomsCard(state);
    if (overdueAcctCard) body.appendChild(overdueAcctCard);
  } else if (activeKind === 'scrutiny') {
    titleEl.textContent = 'โดนเพ่งเล็ง';
    const pv = computeMonthlyPreview(state);
    const activePop = Object.values(state.persons || {}).filter((p) => p.status === 'active').length;
    const trendInfo = getMarketTrendInfo(state);

    // 1. Police (สายตรวจ) metrics
    const policePct = Math.round(state.heat || 0);
    const policeLvl = policePct >= 60 ? 'warn' : (policePct >= 35 ? 'caution' : 'ok');
    const policeStatus = policePct >= 75 ? 'อันตราย! เสี่ยงสายตรวจบุก' : (policePct >= 35 ? 'เริ่มถูกจับตามอง' : 'สงบเรียบร้อย');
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
    const pTrack = h('div', { class: 'meter-track' });
    const pFill = h('div', { class: `meter-fill ${policeLvl}` });
    pFill.style.width = `${Math.max(0, Math.min(100, policePct))}%`;
    pTrack.appendChild(pFill);

    const pRow = (lbl, val, cls = '') => {
      const rEl = h('div', { class: 'acct-row' });
      rEl.append(h('span', { class: 'card-desc' }, lbl), h('span', { class: `acct-val ${cls}` }, val));
      return rEl;
    };

    const policeTrendLabel = `${policeNetTrend >= 0 ? '+' : ''}${policeNetTrend}% / สัปดาห์${trendInfo.id === 'crackdown_week' ? ' (กวดขัน ×2)' : ''}`;
    policeCard.append(
      pTop,
      pTrack,
      h('p', { class: 'card-desc' }, `สถานะ: ${policeStatus} (แตะ 75% เสี่ยงสายตรวจบุกตรวจหอ)`),
      pRow('แนวโน้ม/สัปดาห์', policeTrendLabel, policeNetTrend > 0 ? 'neg' : 'pos'),
      pRow('ยอดสินบนค้างตรวจ', `${Math.round(state.bribePool || 0).toLocaleString()} บาท`, state.bribePool > 0 ? 'shady' : ''),
      pRow('ห้องที่กำลังรับสินบน', `${bribeRooms.length} ห้อง`, bribeRooms.length > 0 ? 'shady' : 'pos')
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
      policeCard.appendChild(h('p', { class: 'card-desc note-line' }, 'ไม่มีห้องที่เปิดดีลรับสินบนอยู่ในตอนนี้'));
    }
    body.appendChild(policeCard);

    // 2. Press (เพจแฉ) metrics
    const pressPct = Math.round(state.pageRisk || 0);
    const pressLvl = pressPct >= 60 ? 'warn' : (pressPct >= 35 ? 'caution' : 'ok');
    const pressStatus = pressPct >= 75 ? 'อันตราย! เสี่ยงโดนเพจแฉ' : (pressPct >= 35 ? 'เริ่มมีเสียงบ่นในตึก' : 'ชื่อเสียงหอปกติ');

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
    const wornRooms = Object.values(state.rooms || {}).filter((r) => (r.wearScore || 0) >= 3 || r.legacy === 'haunted').length;

    const pressCard = h('div', { class: `card-item scrutiny-card ${pressLvl === 'ok' ? '' : pressLvl}` });
    const nTop = h('div', { class: 'card-top' });
    nTop.append(
      hIcon('span', { class: 'card-title' }, 'press', 'ฝั่งนักข่าว (เพจแฉ)', 18),
      h('span', { class: `scrutiny-pct ${pressLvl}` }, `${pressPct}%`)
    );
    const nTrack = h('div', { class: 'meter-track' });
    const nFill = h('div', { class: `meter-fill ${pressLvl}` });
    nFill.style.width = `${Math.max(0, Math.min(100, pressPct))}%`;
    nTrack.appendChild(nFill);

    const pressTrendLabel = `${pressNetTrend >= 0 ? '+' : ''}${pressNetTrend}% / สัปดาห์`;
    const complaintSummary = escalatedCount > 0
      ? `${pendingComplaints} เรื่อง (เหวี่ยงรอบสอง ${escalatedCount})`
      : `${pendingComplaints} เรื่อง`;
    pressCard.append(
      nTop,
      nTrack,
      h('p', { class: 'card-desc' }, `สถานะ: ${pressStatus} (แตะ 75% เสี่ยงโดนเพจแฉชื่อเสีย)`),
      pRow('แนวโน้ม/สัปดาห์', pressTrendLabel, pressNetTrend > 0 ? 'neg' : 'pos'),
      pRow('แชทฟ้องค้างในตึก', complaintSummary, pendingComplaints > 0 ? 'neg' : 'pos'),
      pRow('ห้องเคมีตีกัน', `${frictionRooms} ห้อง`, frictionRooms > 0 ? 'neg' : 'pos'),
      pRow('ห้องโทรม / ประวัติเสีย', `${wornRooms} ห้อง`, wornRooms > 0 ? 'neg' : 'pos'),
      h('button', {
        type: 'button',
        class: 'btn-primary',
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
        const backEl = h('div', { class: 'pokdeng-card is-back', 'aria-label': 'ไพ่คว่ำ' });
        backEl.appendChild(h('span', { class: 'pokdeng-card-pattern' }, '9'));
        return backEl;
      }
      const cardEl = h('div', { class: `pokdeng-card ${card.color === 'red' ? 'is-red' : 'is-dark'}`, 'data-card-id': card.id });
      cardEl.append(
        h('span', { class: 'pokdeng-card-rank' }, card.rank),
        h('span', { class: 'pokdeng-card-suit' }, card.symbol)
      );
      return cardEl;
    };

    const table = h('div', { class: `pokdeng-table${session?.raided ? ' is-raided' : ''}` });
    const topBar = h('div', { class: 'card-top pokdeng-topbar' });
    topBar.append(
      h('span', { class: 'tag gold' }, `โควตาสัปดาห์นี้ ${quota.used}/${quota.max} ตา`),
      h('span', { class: 'tag' }, `เงินหอ ${(state.cash || 0).toLocaleString()} บ.`)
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
      h('span', { class: 'card-title' }, session?.dealer ? `เจ้ามือ: ${session.dealer.name} (ห้อง ${session.dealer.roomId})` : 'เจ้ามือ: ลูกบ้านสายลุ้นประจำหอ'),
      session?.phase === 'settled' && session.dealerEval
        ? h('span', { class: 'tag shady pokdeng-stamp' }, session.dealerEval.label)
        : h('span', { class: 'tag' }, session ? 'รอเปิดไพ่' : 'พร้อมแจกไพ่')
    );
    dealerZone.appendChild(dealerHead);
    const dealerCardsRow = h('div', { class: 'pokdeng-cards-row' });
    if (session) {
      const hideDealer = session.phase === 'playing';
      for (const c of session.dealerCards) dealerCardsRow.appendChild(renderCardEl(c, hideDealer));
    } else {
      dealerCardsRow.append(renderCardEl(null, true), renderCardEl(null, true));
    }
    dealerZone.appendChild(dealerCardsRow);
    if (session?.dealerLine && !session.raided) {
      dealerZone.appendChild(h('p', { class: 'card-desc pokdeng-speech' }, `"${session.dealerLine}"`));
    }
    table.appendChild(dealerZone);

    const playerZone = h('div', { class: 'pokdeng-zone pokdeng-player-zone' });
    const playerHead = h('div', { class: 'pokdeng-zone-head' });
    playerHead.append(
      h('span', { class: 'card-title' }, 'ไพ่นิติ (ฝั่งเรา)'),
      session?.playerEval
        ? h('span', { class: 'tag gold pokdeng-stamp', 'data-pokdeng-label': session.playerEval.label }, session.playerEval.label)
        : h('span', { class: 'tag' }, 'เลือกไม้แล้วแจกไพ่')
    );
    playerZone.appendChild(playerHead);
    const playerCardsRow = h('div', { class: 'pokdeng-cards-row' });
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
      playerZone.appendChild(h('p', { class: 'card-desc note-line', 'data-pokdeng-outcome': session.outcome }, resLabel));
    }
    table.appendChild(playerZone);

    // Bet selector (when idle or settled)
    if (!session || session.phase === 'settled') {
      const betBar = h('div', { class: 'tab-bar tab-bar-3 pokdeng-bet-bar' });
      for (const b of POKDENG_BETS) {
        betBar.appendChild(h('button', {
          type: 'button',
          class: selectedBet === b ? 'btn-primary' : 'btn-ghost',
          'data-act': 'pokDengBetSelect',
          'data-bet': String(b),
        }, `${b} บ.`));
      }
      table.appendChild(betBar);
      if (!canAfford) {
        table.appendChild(h('p', { class: 'card-desc note-line' }, `ต้องมีเงินสำรองอย่างน้อย ${minReserve.toLocaleString()} บ. เผื่อโดนเด้ง`));
      }
    }

    const actRow = h('div', { class: 'major-event-actions pokdeng-actions' });
    if (session && session.phase === 'playing') {
      actRow.append(
        h('button', { type: 'button', class: 'btn-primary', 'data-act': 'pokDengDraw' }, 'จั่วใบ 3'),
        h('button', { type: 'button', class: 'btn-sage', 'data-act': 'pokDengStand' }, 'อยู่แค่นี้'),
      );
    } else {
      actRow.append(
        h('button', {
          type: 'button',
          class: 'btn-primary',
          'data-act': 'pokDengDeal',
          'data-bet': String(selectedBet),
          disabled: quota.remaining <= 0 || !canAfford || Boolean(session?.raided),
        }, quota.remaining <= 0 ? 'ครบโควตาสัปดาห์นี้แล้ว' : (session ? `เล่นตาใหม่ (${selectedBet} บ.)` : `แจกไพ่ (${selectedBet} บ.)`)),
        h('button', { type: 'button', class: 'btn-ghost', 'data-act': 'pokDengClose' }, 'เลิกวง'),
      );
    }
    table.appendChild(actRow);
    body.appendChild(table);
  } else if (activeKind === 'mamaCup') {
    const quota = getMamaCupQuota(state);
    const session = modal.session || null;
    const selectedRecipeId = MAMA_CUP_RECIPES.some((r) => r.id === modal.recipeId)
      ? modal.recipeId
      : MAMA_CUP_RECIPES[0].id;
    titleEl.textContent = 'ศึกต้มมาม่าชิงค่าน้ำฟรี';

    const potRecipeMap = { egg_lava: 'egg', cheese_bomb: 'cheese', secret_broth: 'tomyum' };
    const recipeIconMap = { egg_lava: 'recipe_egg', cheese_bomb: 'recipe_cheese', secret_broth: 'recipe_tomyum' };
    const potRecipe = potRecipeMap[session?.recipeId || selectedRecipeId] || 'egg';
    const potStage = session?.outcome || 'idle';

    const wrap = h('div', { class: 'mama-shell mama-cup-table', 'data-mama-cup': 'true' });
    const topBar = h('div', { class: 'card-top mama-cup-topbar' });
    topBar.append(
      hIcon('span', { class: 'card-title' }, 'mama_cup', 'เลือกสูตรลับลงหม้อ วัดฝีมือชาวซอย 9!', 18),
      h('span', { class: 'tag sage white-edition-badge' }, `โควตาสัปดาห์นี้ ${quota.used}/${quota.max}`)
    );
    wrap.appendChild(topBar);

    const stageBox = h('div', { class: 'mama-stage' });
    const potWrap = h('div', { class: 'mama-pot-wrap' });
    potWrap.appendChild(createMamaPotSvg(potRecipe, potStage));
    stageBox.appendChild(potWrap);
    if (session) {
      stageBox.appendChild(h('span', { class: 'mama-stamp', 'data-mama-outcome': session.outcome }, session.stamp));
    }
    wrap.appendChild(stageBox);

    if (session) {
      const resBox = h('div', { class: 'card-item mama-cup-result', 'data-mama-outcome': session.outcome });
      const rTop = h('div', { class: 'card-top' });
      rTop.append(
        h('span', { class: 'card-title' }, `${session.dishName} (${session.score}/100 แต้ม)`),
        h('span', { class: session.outcome === 'win_chef' ? 'tag gold' : 'tag sage' }, session.stamp)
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

    const recipeList = h('div', { class: 'mama-cup-recipes' });
    for (const r of MAMA_CUP_RECIPES) {
      const isSel = selectedRecipeId === r.id;
      const btn = h('button', {
        type: 'button',
        class: `mama-recipe-btn card-item mama-cup-recipe-btn${isSel ? ' is-selected btn-primary' : ' btn-ghost'}`,
        'data-act': 'mamaCupSelect',
        'data-recipe-id': r.id,
        'aria-pressed': String(isSel),
      });
      const iconKey = recipeIconMap[r.id] || 'mama_cup';
      btn.append(
        hIcon('strong', {}, iconKey, r.name, 20),
        h('span', { class: 'card-desc' }, r.sub)
      );
      recipeList.appendChild(btn);
    }
    wrap.appendChild(recipeList);

    const actRow = h('div', { class: 'major-event-actions mama-cup-actions' });
    actRow.append(
      h('button', {
        type: 'button',
        class: 'btn-primary',
        'data-act': 'mamaCupCook',
        'data-recipe-id': selectedRecipeId,
        disabled: quota.remaining <= 0,
      }, quota.remaining <= 0 ? 'ครบโควตาสัปดาห์นี้แล้ว' : 'เปิดเตาต้มเลย!'),
      h('button', { type: 'button', class: 'btn-ghost', 'data-act': 'mamaCupClose' }, 'ปิดหม้อ')
    );
    wrap.appendChild(actRow);
    body.appendChild(wrap);
  } else if (activeKind === 'chat') {
    const activeChatTab = modal.tab === 'records' ? 'records' : (modal.tab === 'dm' ? 'dm' : 'group');
    const list = Array.isArray(state.chats) ? state.chats : (state.chatNotices || []);
    const recordMsgs = list.filter((m) => isChatRecordNotice(m));
    const dmMsgs = list.filter((m) => !isChatRecordNotice(m) && resolveChatChannel(m) === 'dm');
    const groupMsgs = list.filter((m) => !isChatRecordNotice(m) && resolveChatChannel(m) !== 'dm');
    const dmPendingCount = dmMsgs.filter((m) => isChatThreadUnresolved(state, [m])).length;
    titleEl.textContent = `แชทนิติ · ${getDormDisplayName(state)}`;

    // v0.2.9+: Prominent Major Multi-Week Event Card at top of Juristic Chat (with Lottery Ticket strip)
    if (state.majorEvent && state.majorEvent.id) {
      const mev = state.majorEvent;
      const isLottery = mev.id === 'lottery_frenzy';
      const isShareCircle = mev.id === 'share_circle';
      const isWhiteEvent = mev.id === 'pha_pa_unity' || mev.id === 'alley_market';
      const mCard = h('div', {
        class: `card-item major-event-card${isLottery ? ' is-lottery-ticket' : ''}${isShareCircle ? ' is-share-circle' : ''}${isWhiteEvent ? ' is-white-event is-white-edition' : ''}`,
        'data-major-event-id': mev.id,
        ...(isLottery && mev.outcome ? { 'data-lottery-outcome': mev.outcome } : {}),
        ...(isShareCircle && mev.outcome ? { 'data-share-outcome': mev.outcome } : {}),
        ...(isWhiteEvent && mev.outcome ? { 'data-white-outcome': mev.outcome } : {}),
      });
      const mTop = h('div', { class: `card-top${isWhiteEvent ? ' white-edition-ribbon' : ''}` });
      const whiteIcon = mev.id === 'pha_pa_unity' ? 'pha_pa' : 'alley_market';
      mTop.append(
        hIcon('span', { class: 'card-title' }, isWhiteEvent ? whiteIcon : 'warn', `เหตุการณ์ใหญ่: ${mev.title}`, 18),
        h('span', { class: isWhiteEvent ? 'tag sage white-edition-badge' : 'tag shady' }, `สัปดาห์ ${mev.stage || 1}/${mev.maxStages || 2}`)
      );
      mCard.append(mTop);
      if (isLottery && (mev.luckyNumber || mev.drawNumber)) {
        const ticketStrip = h('div', { class: 'lottery-ticket-strip' });
        if (mev.luckyNumber) {
          ticketStrip.appendChild(h('span', { class: 'tag gold', 'data-lottery-lucky': mev.luckyNumber }, `เลขเด็ดงวดนี้: ${mev.luckyNumber}`));
        }
        if (mev.drawNumber) {
          ticketStrip.appendChild(h('span', { class: 'tag shady', 'data-lottery-draw': mev.drawNumber }, `เลขที่ออก: ${mev.drawNumber}`));
        }
        mCard.appendChild(ticketStrip);
      } else if (isShareCircle && mev.hostRoomId) {
        const shareStrip = h('div', { class: 'lottery-ticket-strip share-circle-strip' });
        shareStrip.appendChild(h('span', { class: 'tag gold', 'data-share-host': mev.hostRoomId }, `ท้าวแชร์: ห้อง ${mev.hostRoomId}`));
        if (mev.shareForfeited) {
          shareStrip.appendChild(h('span', { class: 'tag shady' }, 'นิติหลุดวง (เงินไม่พองวด 2)'));
        } else if ((mev.sharePaid || 0) > 0) {
          shareStrip.appendChild(h('span', { class: 'tag' }, `นิติส่งแล้ว ${(mev.sharePaid || 0).toLocaleString()} บ.`));
        }
        mCard.appendChild(shareStrip);
      } else if (isWhiteEvent && (mev.hostRoomId || (mev.marketIncome || 0) > 0)) {
        const whiteStrip = h('div', { class: 'lottery-ticket-strip white-event-strip' });
        if (mev.hostRoomId) {
          const roomLabel = mev.hostRoomNo || formatRoomNumber(state, mev.hostRoomId);
          whiteStrip.appendChild(h('span', { class: 'tag gold', 'data-white-host': mev.hostRoomId }, `เจ้าภาพ: ห้อง ${roomLabel}`));
        }
        if ((mev.marketIncome || 0) > 0) {
          whiteStrip.appendChild(h('span', { class: 'tag sage' }, `ค่าแผงถูกกฎหมาย +${(mev.marketIncome || 0).toLocaleString()} บ.`));
        }
        mCard.appendChild(whiteStrip);
      }
      mCard.append(h('p', { class: 'card-desc' }, mev.desc || ''));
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
        mCard.appendChild(mBtns);
      } else if (mev.summary) {
        mCard.appendChild(hIcon('p', { class: 'card-desc note-line' }, 'check', `ผลดำเนินการ: ${mev.summary}`, 14));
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
        if (betBox.childNodes.length > 0) mCard.appendChild(betBox);
      }
      body.appendChild(mCard);
    }

    const chatTabs = h('div', { class: 'tab-bar tab-bar-3 chat-folder-tabs', role: 'tablist', 'aria-label': 'แท็บแชทนิติ' });
    chatTabs.append(
      h('button', {
        type: 'button',
        role: 'tab',
        'aria-selected': String(activeChatTab === 'group'),
        class: activeChatTab === 'group' ? 'btn-primary' : 'btn-ghost',
        'data-act': 'openChat',
        'data-tab': 'group',
      }, `แชทกลุ่ม (${groupMsgs.length})`),
      h('button', {
        type: 'button',
        role: 'tab',
        'aria-selected': String(activeChatTab === 'dm'),
        class: activeChatTab === 'dm' ? 'btn-primary' : 'btn-ghost',
        'data-act': 'openChat',
        'data-tab': 'dm',
      }, dmPendingCount > 0 ? `ส่วนตัว (${dmPendingCount})` : `ส่วนตัว (${dmMsgs.length})`),
      h('button', {
        type: 'button',
        role: 'tab',
        'aria-selected': String(activeChatTab === 'records'),
        class: activeChatTab === 'records' ? 'btn-primary' : 'btn-ghost',
        'data-act': 'openChat',
        'data-tab': 'records',
      }, `บันทึก (${recordMsgs.length})`)
    );
    body.appendChild(chatTabs);

    const occupiedCount = Object.values(state.rooms || {}).filter((r) => r && r.householdId).length;
    if (occupiedCount > 0) {
      const pdQuota = getPokDengQuota(state);
      const pdStrip = h('div', { class: 'card-item pokdeng-invite-strip' });
      const pdTop = h('div', { class: 'card-top' });
      pdTop.append(
        h('span', { class: 'card-title' }, 'วงป็อกเด้งหลังห้อง'),
        h('span', { class: 'tag shady' }, `โควตา ${pdQuota.used}/${pdQuota.max} ตา`)
      );
      pdStrip.append(
        pdTop,
        h('button', {
          type: 'button',
          class: 'btn-ghost',
          'data-act': 'openPokDeng',
          disabled: pdQuota.remaining <= 0,
        }, pdQuota.remaining > 0 ? 'แอบเข้าวงป็อกเด้ง (100/300/500 บ.)' : 'ครบโควตาวงไพ่สัปดาห์นี้แล้ว')
      );
      body.appendChild(pdStrip);

      const mcQuota = getMamaCupQuota(state);
      const mcStrip = h('div', { class: 'card-item mama-cup-invite-strip is-white-edition' });
      const mcTop = h('div', { class: 'card-top' });
      mcTop.append(
        hIcon('span', { class: 'card-title' }, 'mama_cup', 'ศึกต้มมาม่าชิงค่าน้ำฟรี', 18),
        h('span', { class: 'tag sage white-edition-badge' }, `โควตา ${mcQuota.used}/${mcQuota.max} รอบ`)
      );
      mcStrip.append(
        mcTop,
        h('button', {
          type: 'button',
          class: 'btn-sage',
          'data-act': 'openMamaCup',
          disabled: mcQuota.remaining <= 0,
        }, mcQuota.remaining > 0 ? 'ไปชิมมาม่า (สายขาว · อารมณ์บวกทั้งหอ)' : 'ครบโควตาต้มมาม่าสัปดาห์นี้แล้ว')
      );
      body.appendChild(mcStrip);
    }

    const resolveSenderInfo = (m) => {
      if (m.meta?.personId && state.persons?.[m.meta.personId]) {
        const p = state.persons[m.meta.personId];
        return { look: p.look || null, mood: p.mood >= 70 ? 'happy' : 'main', isChild: p.age < 15 };
      }
      if (m.roomId && state.rooms?.[m.roomId]?.householdId) {
        const hh = state.households?.[state.rooms[m.roomId].householdId];
        const head = hh ? state.persons?.[hh.memberIds[0]] : null;
        if (head) return { look: head.look || null, mood: head.mood >= 70 ? 'happy' : (m.escalated ? 'angry' : 'main'), isChild: head.age < 15 };
      }
      const cleanName = String(m.senderName || '').replace(/\s*\([^)]*\)\s*/g, '').trim();
      if (cleanName) {
        const matched = Object.values(state.persons || {}).find((p) => p && p.name === cleanName);
        if (matched) return { look: matched.look || null, mood: matched.mood >= 70 ? 'happy' : 'main', isChild: matched.age < 15 };
      }
      return { look: null, mood: m.escalated ? 'angry' : 'main', isChild: false };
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

    if (activeChatTab === 'group' || activeChatTab === 'dm') {
      const channelMsgs = activeChatTab === 'dm' ? dmMsgs : groupMsgs;

      if (activeChatTab === 'dm') {
        const overdueRooms = getOverdueRentRooms(state).filter((item) => {
          if (item.hasPendingDefer) return false;
          return !dmMsgs.some((m) => m.kind === 'rent_defer' && m.actionState === 'pending' && m.roomId === item.roomId);
        });
        if (overdueRooms.length > 0) {
          const chaseCard = h('div', { class: 'card-item', 'data-role': 'dm-overdue-quick-chase' });
          chaseCard.append(
            hIcon('span', { class: 'card-title' }, 'warn', `ทักทวงค่าเช่าค้างได้ทันที (${overdueRooms.length} ห้อง)`, 16),
            h('p', { class: 'card-desc' }, 'กดทักแชทส่วนตัว 1 ต่อ 1 เพื่อตกลงผัดจ่าย คิดค่าปรับ หรือเก็บทันที')
          );
          for (const item of overdueRooms) {
            const rowEl = h('div', { class: 'overdue-room-row' });
            const info = h('div', { class: 'overdue-room-info' });
            const namesStr = item.memberNames.length > 0 ? item.memberNames.join(', ') : 'ผู้เช่า';
            info.append(
              h('div', { class: 'card-title' }, `ชั้น ${item.floor} ช่อง ${item.slot + 1} · ค้าง ${item.arrears} เดือน`),
              h('p', { class: 'card-desc' }, `${namesStr} · ${item.rent.toLocaleString()} บ./ด.`)
            );
            rowEl.append(
              info,
              h('button', {
                type: 'button',
                class: 'btn-primary overdue-room-btn',
                'data-act': 'chaseRentDm',
                'data-room-id': item.roomId,
              }, 'ทักทวงค่าเช่า')
            );
            chaseCard.appendChild(rowEl);
          }
          body.appendChild(chaseCard);
        }
      }

      if (channelMsgs.length === 0) {
        const empty = h('div', { class: 'card-item' });
        empty.appendChild(h('p', { class: 'card-desc' }, activeChatTab === 'dm'
          ? 'ยังไม่มีแชทส่วนตัวค้างอยู่ (แสดงเฉพาะห้องที่มีเรื่องค้างหรือเพิ่งคุยล่าสุดไม่เกิน 20 ห้อง)'
          : 'แชทกลุ่มหอพักยังเงียบสงบดี ไม่มีเรื่องดราม่าหรือประกาศใหม่'));
        body.appendChild(empty);
      } else {
        // Group related messages in the same week that share anchor room AND action profile into short threads.
        // Standalone cards for quest, rent_defer, and alumni_visit so dedicated/positive threads never mix.
        const threads = [];
        const threadMap = new Map();
        for (const m of channelMsgs) {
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

        const statusMetaMap = {
          pending: { label: 'รอผล', cls: 'status-pending' },
          resolved: { label: 'เคลียร์แล้ว', cls: 'status-resolved' },
          tense: { label: 'ตึงต่อ', cls: 'status-tense' },
        };

        const { pendingThreads, resolvedThreads } = partitionChatThreads(state, threads);

        const renderChatThreadCard = (th) => {
          const primary = th.msgs[0];
          const hasEsc = th.msgs.some((x) => x.escalated);
          const isSysNotice = isSystemChatNotice(primary);
          const primaryProfile = getChatActionProfile(primary);
          const threadStatus = isSysNotice
            ? null
            : (primary.threadStatus || (['complaint', 'gossip', 'move_threat', 'reveal', 'crisis', 'zone_drama', 'legacy_drama'].includes(primary.kind) ? 'pending' : null));
          const isPositiveCard = primaryProfile === 'praise'
            || primary.kind === 'praise'
            || primary.kind === 'alumni_visit'
            || (primary.meta && primary.meta.tone === 'positive')
            || primary.meta?.zoneEventId === 'zone_furn_aquarium_condo';
          const extraCls = threadStatus === 'resolved'
            ? ' resolved'
            : (hasEsc || threadStatus === 'tense'
              ? ' escalated'
              : (isPositiveCard
                ? ' praise'
                : (primary.kind === 'gossip'
                  ? ' gossip'
                  : (primary.kind === 'quest' || primary.kind === 'legacy_drama' ? ' quest' : ''))));
          const isShadyCard = primary.kind === 'gossip' || primary.kind === 'reveal' || primary.kind === 'crisis';
          const chanCls = activeChatTab === 'dm' ? ' is-channel-dm' : ' is-channel-group';
          const shadyCls = isShadyCard ? ' is-shady' : '';
          const threadBox = h('div', {
            class: `chat-thread${extraCls}${chanCls}${shadyCls}`,
            'data-thread-id': primary.id,
            'data-thread-status': threadStatus || '',
          });

          const replyTurns = Math.max(0, Math.floor(Number(primary.replyTurns) || 0));
          if (threadStatus && statusMetaMap[threadStatus] && (threadStatus !== 'pending' || replyTurns > 0)) {
            const stMeta = statusMetaMap[threadStatus];
            const stBar = h('div', { class: 'chat-thread-bar' });
            const turnLabel = replyTurns > 0 ? `โต้ตอบ ${replyTurns}/3` : `สัปดาห์ที่ ${primary.week}`;
            stBar.append(
              h('span', { class: 'chat-thread-label' }, turnLabel),
              h('span', { class: `chat-status-pill ${stMeta.cls}`, 'data-thread-status': threadStatus }, stMeta.label)
            );
            threadBox.appendChild(stBar);
          }

          for (const m of th.msgs) {
            const senderInfo = resolveSenderInfo(m);
            const row = h('div', { class: 'gc-row' });
            const bust = h('div', { class: 'bust-frame bust-chat' });
            bust.appendChild(createBustSvg(senderInfo.look, senderInfo.mood, senderInfo.isChild));
            const bubble = h('div', { class: 'gc-bubble' });
            const headRow = h('div', { class: 'gc-head' });
            const sender = m.senderName ? `${m.senderName} · ส.${m.week}` : `สัปดาห์ที่ ${m.week}`;
            const bMeta = resolveChatBadgeMeta(m);
            headRow.append(
              h('span', { class: 'gc-sender' }, sender),
              hIcon('span', { class: `tag${m.escalated ? ' shady' : ''}` }, bMeta.icon, bMeta.label, 12)
            );
            bubble.append(headRow, h('p', { class: 'card-desc' }, m.text));
            row.append(bust, bubble);
            threadBox.appendChild(row);

            // Short neighbor reply bubble for complaint threads pointing at an occupied sourceRoomId (before interactive replies)
            const hasInteractiveReplies = Array.isArray(m.replies) && m.replies.length > 0;
            if (!hasInteractiveReplies && m.kind === 'complaint' && m.sourceRoomId && state.rooms?.[m.sourceRoomId]?.householdId) {
              const srcRoom = state.rooms[m.sourceRoomId];
              const srcHh = state.households?.[srcRoom.householdId];
              const srcHead = srcHh ? state.persons?.[srcHh.memberIds[0]] : null;
              if (srcHead) {
                const replyRow = h('div', { class: 'gc-row gc-reply' });
                const rBust = h('div', { class: 'bust-frame bust-chat' });
                rBust.appendChild(createBustSvg(srcHead.look || null, srcHh.shadyDealActive ? 'main' : 'sleepy', srcHead.age < 15));
                const rBub = h('div', { class: 'gc-bubble' });
                const rHead = h('div', { class: 'gc-head' });
                rHead.append(
                  h('span', { class: 'gc-sender' }, `${srcHead.name} (F${srcRoom.floor}-ช่อง ${srcRoom.slot + 1})`),
                  h('span', { class: 'tag' }, 'ตอบกลับ')
                );
                let hashSum = 0;
                const hashKey = `${m.id || ''}:${srcRoom.id}`;
                for (let i = 0; i < hashKey.length; i += 1) hashSum = (hashSum + hashKey.charCodeAt(i)) % 97;
                const excuse = srcHh.shadyDealActive
                  ? 'เรื่องเล็กน้อยน่าเจ้าของหอ โอนค่าดูแลรอบนี้ให้เรียบร้อยแล้วนะ เงียบ ๆ ไว้'
                  : NEIGHBOR_EXCUSES[hashSum % NEIGHBOR_EXCUSES.length];
                rBub.append(rHead, h('p', { class: 'card-desc' }, excuse));
                if (srcHh.shadyDealActive) {
                  rBub.appendChild(hIcon('span', { class: 'gc-slip-pill' }, 'shades', 'สลิปสินบนเข้าบัญชีนิติแล้ว', 13));
                }
                replyRow.append(rBust, rBub);
                threadBox.appendChild(replyRow);
              }
            }

            // v0.2.7.1: Render interactive Juristic <-> Tenant reply loop bubbles
            if (hasInteractiveReplies) {
              for (const rep of m.replies) {
                if (rep.senderRole === 'juristic') {
                  const jRow = h('div', { class: 'gc-row gc-juristic' });
                  const jAvatar = h('div', { class: 'gc-juristic-avatar', 'aria-hidden': 'true' });
                  jAvatar.appendChild(createUiIcon('shield', 20));
                  const jBub = h('div', { class: 'gc-bubble' });
                  const jHead = h('div', { class: 'gc-head' });
                  jHead.append(
                    h('span', { class: 'gc-sender' }, rep.senderName || 'นิติหอพัก'),
                    h('span', { class: 'tag tag-juristic' }, 'นิติ')
                  );
                  jBub.append(jHead, h('p', { class: 'card-desc' }, rep.text));
                  jRow.append(jAvatar, jBub);
                  threadBox.appendChild(jRow);
                } else if (rep.senderRole === 'witness') {
                  const wPerson = rep.personId && state.persons?.[rep.personId] ? state.persons[rep.personId] : null;
                  const wMood = rep.tone === 'stir' ? 'angry' : 'happy';
                  const wRow = h('div', { class: 'gc-row gc-witness' });
                  const wBust = h('div', { class: 'bust-frame bust-chat' });
                  wBust.appendChild(createBustSvg(wPerson?.look || null, wMood, wPerson ? wPerson.age < 15 : false));
                  const wBub = h('div', { class: 'gc-bubble' });
                  const wHead = h('div', { class: 'gc-head' });
                  wHead.append(
                    h('span', { class: 'gc-sender' }, rep.senderName || 'พยานข้างห้อง'),
                    h('span', { class: 'tag tag-witness' }, rep.badge ? `พยาน · ${rep.badge}` : 'พยาน')
                  );
                  wBub.append(wHead, h('p', { class: 'card-desc' }, rep.text));
                  if (rep.effectNote) {
                    wBub.appendChild(h('span', { class: 'gc-effect-note' }, rep.effectNote));
                  }
                  wRow.append(wBust, wBub);
                  threadBox.appendChild(wRow);
                } else {
                  const repPerson = rep.personId && state.persons?.[rep.personId] ? state.persons[rep.personId] : null;
                  const repMood = rep.tone === 'defiant' || rep.tone === 'scrutiny' ? 'angry' : (rep.tone === 'accept' ? 'happy' : 'main');
                  const tRow = h('div', { class: 'gc-row gc-tenant-reply' });
                  const tBust = h('div', { class: 'bust-frame bust-chat' });
                  tBust.appendChild(createBustSvg(repPerson?.look || null, repMood, repPerson ? repPerson.age < 15 : false));
                  const tBub = h('div', { class: 'gc-bubble' });
                  const tHead = h('div', { class: 'gc-head' });
                  const tagCls = rep.tone === 'defiant' || rep.tone === 'scrutiny' ? 'tag shady' : 'tag';
                  tHead.append(
                    h('span', { class: 'gc-sender' }, rep.senderName || 'ลูกบ้าน'),
                    h('span', { class: tagCls }, rep.badge || 'ตอบกลับ')
                  );
                  tBub.append(tHead, h('p', { class: 'card-desc' }, rep.text));
                  if (rep.effectNote) {
                    tBub.appendChild(h('span', { class: 'gc-effect-note' }, rep.effectNote));
                  }
                  tRow.append(tBust, tBub);
                  threadBox.appendChild(tRow);
                }
              }
            }

            // Interactive 3-button reply for monthly rent deferral
            if (m.kind === 'rent_defer') {
              if (m.actionState === 'pending') {
                const rentRow = h('div', { class: 'chat-actions chat-rent-actions' });
                const mkRentBtn = (cls, rentAct, titleTxt, subTxt) => {
                  const btn = h('button', {
                    type: 'button',
                    class: `${cls} chat-act-btn`,
                    'data-act': 'replyRentDefer',
                    'data-chat-id': m.id,
                    'data-rent-act': rentAct,
                  });
                  btn.append(
                    h('span', { class: 'chat-act-title' }, titleTxt),
                    h('span', { class: 'chat-act-effect' }, subTxt)
                  );
                  return btn;
                };
                rentRow.append(
                  mkRentBtn('btn-sage', 'defer', 'ยอมให้ผัด 1 สัปดาห์', 'อารมณ์ +5 · จ่ายสัปดาห์หน้า'),
                  mkRentBtn('btn-primary', 'fine', 'คิดค่าปรับล่าช้า', '+250 บ. · อารมณ์ -8'),
                  mkRentBtn('btn-ghost', 'ultimatum', 'ยื่นคำขาดให้จ่ายเดี๋ยวนี้', 'เก็บเต็มทันที · นักข่าว +4%')
                );
                threadBox.appendChild(rentRow);
              } else {
                const stateLabels = {
                  deferred: 'ตอบกลับแล้ว: ยอมให้ผัด 1 สัปดาห์',
                  fined: 'ตอบกลับแล้ว: เก็บค่าเช่าพร้อมปรับ +250',
                  ultimatum: 'ตอบกลับแล้ว: ยื่นคำขาดเก็บค่าเช่าทันที',
                };
                threadBox.appendChild(h('p', { class: 'card-desc note-line' }, stateLabels[m.actionState] || 'จัดการแล้ว'));
              }
            }

            // Interactive Accept / Decline for Special Tenant Quests (4-week deadline)
            if (m.kind === 'quest') {
              const dl = m.meta?.deadlineWeek || (m.week + 4);
              const qType = m.meta?.questType || '';
              const mkQuestShortcutBtn = () => {
                if (qType === 'quest_keycard') {
                  const qFloor = Math.max(2, Math.floor(Number(m.meta?.floor) || 2));
                  return h('button', {
                    type: 'button',
                    class: 'btn-primary',
                    'data-act': 'openBuilding',
                    'data-tab': 'structure',
                  }, `ไปติดคีย์การ์ดชั้น F${qFloor} ทันที`);
                }
                if (qType === 'quest_noodle') {
                  return h('button', {
                    type: 'button',
                    class: 'btn-primary',
                    'data-act': 'openBuilding',
                    'data-tab': 'communal',
                    'data-zone': 'F1',
                  }, 'ไปตั้งตู้บะหมี่ชั้น 1 ทันที');
                }
                if (qType === 'quest_ac' && m.roomId && state.rooms?.[m.roomId]) {
                  return h('button', {
                    type: 'button',
                    class: 'btn-primary',
                    'data-act': 'openRoom',
                    'data-room-id': m.roomId,
                    'data-tab': 'furniture',
                  }, 'ไปติดแอร์ห้องนี้ทันที');
                }
                return null;
              };
              if (m.actionState === 'pending') {
                threadBox.appendChild(h('p', { class: 'card-desc cost-hint' }, `เดดไลน์: สัปดาห์ที่ ${dl} (เหลือ ${Math.max(0, dl - state.week)} สัปดาห์)`));
                const qRow = h('div', { class: 'chat-actions' });
                qRow.append(
                  h('button', {
                    type: 'button',
                    class: 'btn-sage',
                    'data-act': 'acceptQuest',
                    'data-chat-id': m.id,
                  }, 'รับคำขอ'),
                  h('button', {
                    type: 'button',
                    class: 'btn-ghost',
                    'data-act': 'declineQuest',
                    'data-chat-id': m.id,
                  }, 'ปฏิเสธ')
                );
                threadBox.appendChild(qRow);
              } else {
                const qLabels = {
                  accepted: `กำลังดำเนินการ · ครบกำหนดสัปดาห์ที่ ${dl} (เหลือ ${Math.max(0, dl - state.week)} สัปดาห์)`,
                  completed: 'ทำคำขอสำเร็จแล้ว รับโบนัสเรียบร้อย',
                  expired: 'คำขอหมดเวลาแล้ว',
                  declined: 'ปฏิเสธคำขอนี้แล้ว',
                };
                threadBox.appendChild(
                  m.actionState === 'completed'
                    ? hIcon('p', { class: 'card-desc note-line' }, 'check', qLabels.completed, 14)
                    : h('p', { class: 'card-desc note-line' }, qLabels[m.actionState] || 'ดำเนินการแล้ว')
                );
                if (m.actionState === 'accepted') {
                  const shortcutBtn = mkQuestShortcutBtn();
                  if (shortcutBtn) {
                    const sRow = h('div', { class: 'chat-actions' });
                    sRow.appendChild(shortcutBtn);
                    threadBox.appendChild(sRow);
                  }
                }
              }
            }
          }

          // v0.3.20 + v0.3.26: Context-aware Juristic reply commands with 2-line effect preview
          const actionSpecs = getChatActionSpecs(state, primary);
          if (actionSpecs.length > 0) {
            const toneClassMap = {
              positive: 'btn-sage',
              warm: 'btn-warm',
              danger: 'btn-primary',
              neutral: 'btn-ghost',
            };
            const cmdRow = h('div', { class: 'chat-actions chat-juristic-actions' });
            for (const spec of actionSpecs) {
              const btnAttrs = {
                type: 'button',
                class: `${toneClassMap[spec.tone] || 'btn-ghost'} chat-act-btn`,
                'data-act': 'replyJuristicChat',
                'data-chat-id': primary.id,
                'data-reply-act': spec.id,
              };
              if (spec.disabled) btnAttrs.disabled = true;
              if (spec.disabledReason) btnAttrs.title = spec.disabledReason;
              const btn = h('button', btnAttrs);
              btn.append(
                h('span', { class: 'chat-act-title' }, spec.label),
                h('span', { class: 'chat-act-effect' }, spec.effectText || '')
              );
              cmdRow.appendChild(btn);
            }
            threadBox.appendChild(cmdRow);
          }

          // Secondary quick jump buttons attached to bottom of thread
          const firstSource = th.msgs.find((x) => x.sourceRoomId && state.rooms?.[x.sourceRoomId])?.sourceRoomId || null;
          const firstCaller = th.msgs.find((x) => x.roomId && state.rooms?.[x.roomId] && x.roomId !== firstSource)?.roomId || null;
          if (firstSource || firstCaller) {
            const jumpRow = h('div', { class: 'chat-actions chat-jump-actions' });
            if (firstSource) {
              jumpRow.appendChild(h('button', {
                type: 'button',
                class: 'btn-ghost',
                'data-act': 'openRoom',
                'data-room-id': firstSource,
              }, 'ไปดูห้องต้นเรื่อง'));
            }
            if (firstCaller) {
              jumpRow.appendChild(h('button', {
                type: 'button',
                class: 'btn-ghost',
                'data-act': 'openRoom',
                'data-room-id': firstCaller,
              }, primary.kind === 'gossip' ? 'ไปดูห้องสายข่าว' : 'ไปดูห้อง'));
            }
            threadBox.appendChild(jumpRow);
          }

          body.appendChild(threadBox);
        };

        if (pendingThreads.length > 0) {
          body.appendChild(
            h('div', { class: 'chat-group-head is-pending', 'data-chat-group': 'pending' }, `รอจัดการ (${pendingThreads.length})`)
          );
          for (const th of pendingThreads) renderChatThreadCard(th);
        } else if (resolvedThreads.length > 0) {
          body.appendChild(
            h('div', { class: 'chat-group-head is-clear', 'data-chat-group': 'pending' }, 'รอจัดการ (0) · ไม่มีเรื่องค้าง')
          );
        }

        if (resolvedThreads.length > 0) {
          body.appendChild(
            h('div', { class: 'chat-group-head is-resolved', 'data-chat-group': 'resolved' }, `จัดการแล้ว (${resolvedThreads.length})`)
          );
          for (const th of resolvedThreads) renderChatThreadCard(th);
        }
      }
    } else {
      // Sub-tab: บันทึก (Testimony notes, fines & system notices)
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
        body.appendChild(recCard);
      }

      const activeNotes = Object.values(state.persons || [])
        .filter((p) => p && p.status === 'active' && Array.isArray(p.interviewNotes) && p.interviewNotes.length > 0);
      if (activeNotes.length > 0) {
        const noteCard = h('div', { class: 'card-item' });
        noteCard.appendChild(hIcon('span', { class: 'card-title' }, 'check', 'คำให้การตอนสัมภาษณ์ (ผู้เช่าปัจจุบัน)', 16));
        for (const p of activeNotes) {
          noteCard.appendChild(h('p', { class: 'card-desc note-line' }, `${p.name}: ${p.interviewNotes.join(' · ')}`));
        }
        body.appendChild(noteCard);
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
      body.appendChild(sysCard);
    }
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

    const tabBar = h('div', { class: 'tab-bar legend-top-tabs' });
    tabBar.append(
      h('button', {
        type: 'button',
        class: activeTab === 'legend' ? 'btn-primary' : 'btn-ghost',
        'data-act': 'openMilestones',
        'data-tab': 'legend',
      }, `สมุดตำนาน (${colProg.unlockedCount}/${colProg.totalCount})`),
      h('button', {
        type: 'button',
        class: activeTab === 'missions' ? 'btn-primary' : 'btn-ghost',
        'data-act': 'openMilestones',
        'data-tab': 'missions',
      }, `ภารกิจ (${msStatus.claimedCount}/${msStatus.totalCount})`),
      h('button', {
        type: 'button',
        class: activeTab === 'book' ? 'btn-primary' : 'btn-ghost',
        'data-act': 'openMilestones',
        'data-tab': 'book',
      }, `เรื่องในหอ (${discovered.size}/${chemMeta.length || 10})`)
    );
    body.appendChild(tabBar);

    if (activeTab === 'legend') {
      const catalog = getLegendCatalog();
      const col = state.collection || { tenants: {}, events: {}, titles: {}, relics: {} };
      const equippedRelics = Array.isArray(state.equippedRelics) ? state.equippedRelics : [];
      const subTab = ['tenants', 'events', 'titles', 'relics'].includes(modal.subTab) ? modal.subTab : 'tenants';

      // 1. Overall progress bar + 25/50/75/100% milestone bonus chips
      const progCard = h('div', { class: 'card-item legend-progress-card' });
      const pTop = h('div', { class: 'card-top' });
      pTop.append(
        hIcon('span', { class: 'card-title' }, 'trophy', `ปลดแล้ว ${colProg.unlockedCount}/${colProg.totalCount} (${colProg.pct}%)`, 16),
        h('span', { class: colProg.bonuses.legendGoldSign ? 'tag vip-tag' : 'tag' }, colProg.bonuses.legendGoldSign ? 'ป้ายทองตำนานซอย 9' : `ตู้โชว์ ${colProg.maxRelicSlots} ช่อง`)
      );
      const pTrack = h('div', { class: 'legend-progress-track' });
      const pFill = h('div', { class: 'legend-progress-fill' });
      pFill.style.width = `${colProg.pct}%`;
      pTrack.appendChild(pFill);

      const bonusGrid = h('div', { class: 'legend-bonus-grid' });
      const tiers = [
        { pct: 25, label: '25%: ลดจ้างพนักงาน -15%', active: colProg.pct >= 25 },
        { pct: 50, label: '50%: ตู้โชว์นิติ 3 ช่อง', active: colProg.pct >= 50 },
        { pct: 75, label: '75%: ค่าเช่าทั้งตึก +5%', active: colProg.pct >= 75 },
        { pct: 100, label: '100%: ป้ายทอง ตำนานซอย 9', active: colProg.pct >= 100 },
      ];
      for (const t of tiers) {
        bonusGrid.appendChild(h('span', {
          class: t.active ? 'legend-bonus-chip is-unlocked' : 'legend-bonus-chip',
        }, t.label));
      }
      progCard.append(pTop, pTrack, bonusGrid);
      body.appendChild(progCard);

      // 2. ตู้โชว์นิติ (Relic Loadout)
      const caseCard = h('div', { class: 'card-item relic-case-card' });
      const cTop = h('div', { class: 'card-top' });
      cTop.append(
        hIcon('span', { class: 'card-title' }, 'sparkle', 'ตู้โชว์นิติ (ของตกค้างที่ติดตั้ง)', 16),
        h('span', { class: 'tag tag-juristic' }, `${equippedRelics.length}/${colProg.maxRelicSlots} ช่อง`)
      );
      caseCard.appendChild(cTop);
      const slotsWrap = h('div', { class: 'relic-slots-list' });
      for (let i = 0; i < colProg.maxRelicSlots; i += 1) {
        const rid = equippedRelics[i] || null;
        const rMeta = rid ? (catalog.relics || []).find((r) => r && r.id === rid) : null;
        const sRow = h('div', { class: rMeta ? 'relic-slot-row is-filled' : 'relic-slot-row' });
        if (rMeta) {
          const info = h('div', { class: 'relic-slot-info' });
          info.append(
            h('div', { class: 'card-title' }, rMeta.name),
            h('p', { class: 'card-desc' }, rMeta.effectText)
          );
          sRow.append(
            info,
            h('button', {
              type: 'button',
              class: 'btn-ghost relic-slot-btn',
              'data-act': 'unequipRelic',
              'data-relic-id': rMeta.id,
            }, 'ถอดออก')
          );
        } else {
          sRow.appendChild(h('p', { class: 'card-desc' }, `ช่องที่ ${i + 1}: ว่าง (เลือกของตกค้างที่ปลดแล้วจากแท็บ ของตกค้าง)`));
        }
        slotsWrap.appendChild(sRow);
      }
      caseCard.appendChild(slotsWrap);
      body.appendChild(caseCard);

      // 3. 4 Sub-tabs: ลูกบ้าน / เหตุการณ์ / ฉายา / ของตกค้าง
      const subTabsDef = [
        { id: 'tenants', label: 'ลูกบ้าน' },
        { id: 'events', label: 'เหตุการณ์' },
        { id: 'titles', label: 'ฉายา' },
        { id: 'relics', label: 'ของตกค้าง' },
      ];
      const subBar = h('div', { class: 'legend-subtab-bar' });
      for (const st of subTabsDef) {
        const list = catalog[st.id] || [];
        const bag = col[st.id] || {};
        const count = list.filter((it) => it && bag[it.id]).length;
        subBar.appendChild(h('button', {
          type: 'button',
          class: subTab === st.id ? 'btn-primary' : 'btn-ghost',
          'data-act': 'openLegendSubTab',
          'data-sub-tab': st.id,
        }, `${st.label} (${count}/${list.length})`));
      }
      body.appendChild(subBar);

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
      for (const item of msStatus.items) {
        const c = h('div', { class: 'card-item' });
        const top = h('div', { class: 'card-top' });
        top.append(
          h('span', { class: 'card-title' }, item.title),
          h('span', { class: 'tag' }, `${item.progress}/${item.target}`)
        );
        const claimBtn = item.claimed
          ? hIcon('button', {
            type: 'button',
            class: 'btn-ghost',
            'data-act': 'claimMilestone',
            'data-milestone-id': item.id,
            disabled: true,
          }, 'check', 'รับรางวัลแล้ว', 14)
          : h('button', {
            type: 'button',
            class: item.claimable ? 'milestone-claim-btn' : 'btn-ghost',
            'data-act': 'claimMilestone',
            'data-milestone-id': item.id,
            disabled: !item.claimable,
          }, item.claimable ? 'กดรับรางวัล' : 'ยังไม่ครบเงื่อนไข');
        c.append(
          top,
          h('p', { class: 'card-desc' }, `รางวัล: ${item.rewardText}`),
          claimBtn
        );
        body.appendChild(c);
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

      const rentBar = h('div', { class: 'tag-row' });
      rentBar.append(
        h('span', { class: 'tag' }, tier.label),
        h('span', { class: 'tag', 'data-role': 'room-rent' }, `ค่าเช่า ${getRoomRent(state, room.id).toLocaleString()}/ด.`)
      );
      const roomArrears = hh ? Math.max(0, Math.floor(Number(hh.rentArrears) || 0)) : 0;
      if (roomArrears > 0) {
        rentBar.appendChild(hIcon('span', { class: 'tag overdue-tag', 'data-role': 'room-overdue-tag' }, 'warn', `ค้างค่าเช่า ${roomArrears} เดือน`, 13));
      }
      if (room.legacy === 'blessed') {
        rentBar.appendChild(hIcon('span', { class: 'tag legacy-blessed' }, 'sparkle', 'ห้องมงคล (+8%)', 13));
      } else if (room.legacy === 'haunted') {
        rentBar.appendChild(hIcon('span', { class: 'tag legacy-haunted' }, 'candle', 'ห้องประวัติเสีย', 13));
      }
      body.appendChild(rentBar);

      // 3 Sub-Tabs: คนในห้อง / โครงสร้าง / เฟอร์นิเจอร์
      const roomTabs = h('div', { class: 'tab-bar tab-bar-3', role: 'tablist', 'aria-label': 'หมวดจัดการห้อง' });
      const mkRoomTab = (tabId, label) => h('button', {
        type: 'button',
        role: 'tab',
        'aria-selected': String(activeRoomTab === tabId),
        class: activeRoomTab === tabId ? 'btn-primary' : 'btn-ghost',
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
            info.append(
              h('div', { class: 'card-title' }, `${p.name} (${p.age} ปี)${p.vipTag ? ` · ${p.vipTag}` : ''}`),
              h('p', { class: 'card-desc' }, `${job ? `${job.name} (กะ${TOD_LABELS[job.shift]})` : 'วัยเรียน'} · อารมณ์ ${Math.round(p.mood)}%`)
            );
            const tags = h('div', { class: 'tag-row' });
            const revSet = new Set(Array.isArray(p.revealedTraits) ? p.revealedTraits : []);
            for (const tId of p.traits || []) {
              if (revSet.has(tId)) {
                const tm = data.traits.traits.find((t) => t.id === tId);
                if (tm) tags.appendChild(h('span', { class: 'tag' }, tm.name));
              } else {
                tags.appendChild(h('span', { class: 'tag unknown-trait' }, '???'));
              }
            }
            if (hasActiveSecretTrait(p) && p.hiddenRevealed) {
              const sm = getSecretTraitMeta(p.secretTrait);
              tags.appendChild(h('span', { class: 'tag shady' }, `จับโป๊ะแล้ว: ${sm?.name || p.secretTrait}`));
            } else if (hasActiveSecretTrait(p) && room.lastClueWeek > 0) {
              tags.appendChild(h('span', { class: 'tag shady' }, 'น่าสงสัย (พบเบาะแส)'));
            }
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
              class: 'btn-sage',
              'data-act': 'inspectRoom',
              'data-room-id': room.id,
              disabled: alreadyInspected,
            }, alreadyInspected ? 'ตรวจสัปดาห์นี้แล้ว' : 'เคาะตรวจ/สืบห้อง'),
            h('button', { type: 'button', class: 'btn-ghost', 'data-act': 'evictRoom', 'data-room-id': room.id }, 'เชิญย้ายออก')
          );
          const moveWait = Math.max(0, (hh.moveLockUntil || 0) - state.week);
          occCard.append(
            actRow,
            h('button', {
              type: 'button',
              class: 'btn-ghost',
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
          sec.appendChild(hIcon('div', { class: 'furn-slot-head' }, SLOT_ICONS[slot] || 'star', SLOT_LABELS[slot] || slot, 15));
          const grid = h('div', { class: 'furn-visual-grid' });
          for (const it of items) {
            const isInstalled = installedId === it.id;
            const vCard = h('div', {
              class: `furn-visual-card${isInstalled ? ' is-installed' : ''}`,
              'data-furn-id': it.id,
              'data-slot': slot,
            });
            if (slot === 'window') {
              vCard.appendChild(h('span', { class: 'furn-coexist-badge' }, 'ติดคู่แอร์ได้'));
            }
            const iconBox = h('div', { class: 'furn-icon-box' });
            iconBox.appendChild(createFurnitureIcon(it.id, 42, 'furn-svg-icon'));
            vCard.append(
              iconBox,
              h('div', { class: 'furn-card-name' }, it.name),
              h('div', { class: 'furn-card-effect' }, it.desc),
              h('button', {
                type: 'button',
                class: isInstalled ? 'btn-sage furn-price-btn is-installed' : 'btn-primary furn-price-btn',
                'data-act': 'confirmBuyFurn',
                'data-room-id': room.id,
                'data-furn-id': it.id,
                disabled: isInstalled,
              }, isInstalled ? 'ติดตั้งแล้ว' : `${it.cost.toLocaleString()} บ.`)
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
    titleEl.textContent = activeBuildTab === 'communal'
      ? 'ส่วนกลาง & ใต้ดิน'
      : (activeBuildTab === 'staff'
        ? 'พนักงานหอ & รีวิว'
        : (activeBuildTab === 'themes'
          ? 'ธีมตึก & ของแต่งหน้าตึก'
          : (activeBuildTab === 'bulk'
            ? 'เหมาติดของหลายห้อง'
            : `ตึก & กฎหอ (${state.floors.length}ช·${curW}ช่อง)`)));

    const bTabBar = h('div', { class: 'tab-bar building-tab-bar' });
    bTabBar.append(
      h('button', {
        type: 'button',
        class: activeBuildTab === 'structure' ? 'btn-primary' : 'btn-ghost',
        'data-act': 'switchBuildingTab',
        'data-tab': 'structure',
      }, 'โครงสร้าง & กฎ'),
      h('button', {
        type: 'button',
        class: activeBuildTab === 'communal' ? 'btn-primary' : 'btn-ghost',
        'data-act': 'switchBuildingTab',
        'data-tab': 'communal',
      }, 'ส่วนกลาง & ใต้ดิน'),
      h('button', {
        type: 'button',
        class: activeBuildTab === 'staff' ? 'btn-primary' : 'btn-ghost',
        'data-act': 'switchBuildingTab',
        'data-tab': 'staff',
      }, 'พนักงานหอ'),
      h('button', {
        type: 'button',
        class: activeBuildTab === 'themes' ? 'btn-primary' : 'btn-ghost',
        'data-act': 'switchBuildingTab',
        'data-tab': 'themes',
      }, 'ธีม & ของแต่ง'),
      h('button', {
        type: 'button',
        class: activeBuildTab === 'bulk' ? 'btn-primary building-tab-full' : 'btn-sage building-tab-full',
        'data-act': 'switchBuildingTab',
        'data-tab': 'bulk',
      }, 'เหมาติดแอร์ / เฟอร์นิเจอร์หลายห้อง')
    );
    body.appendChild(bTabBar);

    if (activeBuildTab === 'communal') {
      const selZone = COMMUNAL_ZONES.includes(modal.zone) ? modal.zone : 'B1';
      const zoneBar = h('div', { class: 'communal-zone-bar' });
      const zoneLabels = { B1: 'B1 ใต้ดิน', B2: 'B2 ใต้ดิน', B3: 'B3 ใต้ดิน', F1: 'F1 ชั้นล่าง', R: 'R ดาดฟ้า' };
      for (const z of COMMUNAL_ZONES) {
        const zs = getCommunalZoneSummary(state, z);
        const zBtn = h('button', {
          type: 'button',
          class: selZone === z ? 'btn-primary communal-zone-btn' : 'btn-ghost communal-zone-btn',
          'data-act': 'selectCommunalZone',
          'data-zone': z,
        });
        const topLine = h('span', { class: 'communal-zone-name' });
        if (!zs.unlocked) topLine.appendChild(createUiIcon('lock', 13));
        topLine.appendChild(document.createTextNode(zoneLabels[z]));
        zBtn.append(
          topLine,
          h('span', { class: 'communal-zone-count' }, (z === 'B2' || z === 'B3') && !zs.unlocked ? 'ยังไม่ขุด' : `${zs.usedSlots}/${zs.maxSlots} ช่อง`)
        );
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
          h('button', {
            type: 'button',
            class: digInfo.canDig ? 'btn-sage' : 'btn-ghost',
            style: 'width:100%;min-height:44px;',
            'data-act': 'confirmDigBasement',
            disabled: !digInfo.canDig,
          }, digInfo.canDig ? `ขุดชั้น ${selZone} (${digInfo.cost.toLocaleString()} บาท)` : 'ยังขุดไม่ได้')
        );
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
          cCard.appendChild(hIcon('p', { class: 'lock-banner' }, 'lock', ul.reason, 14));
        } else if (!hasSpace) {
          cCard.appendChild(h('p', { class: 'card-desc cost-hint' }, `พื้นที่ไม่พอ (ต้องการ ${needSlots} ช่อง · เหลือ ${summary.freeSlots}/${summary.maxSlots} ช่อง)`));
        }
        cCard.appendChild(h('button', {
          type: 'button',
          class: canBuild ? 'btn-sage' : 'btn-ghost',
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
      rTop.append(
        hIcon('span', { class: 'card-title' }, 'star', 'รีวิวแอปแผนที่หอพัก', 16),
        h('span', { class: ratingVal >= 4.0 ? 'tag' : 'tag shady' }, `${ratingVal.toFixed(2)} / 5.0 ดาว`)
      );
      const rHint = ratingVal >= 4.5
        ? 'เรตติ้งรีวิวดีเยี่ยม ช่วยดึงผู้สมัครเช่าใหม่เข้ามาเพิ่มขึ้น'
        : (ratingVal < 3.0
          ? 'เรตติ้งรีวิวต่ำ ผู้สมัครใหม่ลดลง ควรเร่งกู้ชื่อเสียงหอพัก'
          : 'เรตติ้งรีวิวระดับกลาง สามารถกู้ชื่อเสียงเพิ่มเพื่อดึงใบสมัครใหม่');
      ratingCard.append(rTop, h('p', { class: 'card-desc' }, rHint));
      if (ratingVal < 4.5) {
        const rActions = h('div', { class: 'major-event-actions' });
        rActions.append(
          h('button', {
            type: 'button',
            class: 'btn-primary',
            'data-act': 'manageMapReview',
            'data-mode': 'boost',
            disabled: state.cash < 1200,
          }, 'จ้างหน้าม้าปั่น 5 ดาว (1,200 · เรตติ้ง +0.4, เพจแฉ +4%)'),
          h('button', {
            type: 'button',
            class: 'btn-sage',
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
      const paySummary = h('div', { class: 'card-item' });
      paySummary.append(
        h('span', { class: 'card-title' }, 'พนักงานประจำหอพัก (3 ตำแหน่ง)'),
        h('p', { class: 'card-desc' }, `ค่าจ้างรายสัปดาห์รวมตอนนี้: ${totalWeeklyPay.toLocaleString()} บาท/สัปดาห์ (หักอัตโนมัติทุกสัปดาห์)`)
      );
      body.appendChild(paySummary);

      for (const st of staffList) {
        const hired = Boolean(state.staff?.[st.id]);
        const sCard = h('div', { class: 'card-item staff-card' });
        const sTop = h('div', { class: 'card-top' });
        sTop.append(
          h('span', { class: 'card-title' }, st.name),
          h('span', { class: hired ? 'tag tag-juristic' : 'tag' }, hired ? 'ประจำการแล้ว' : 'ยังไม่จ้าง')
        );
        sCard.append(
          sTop,
          h('p', { class: 'card-desc' }, st.desc),
          h('p', { class: 'communal-stat-line' }, `ค่าจ้างแรกเข้า ${st.hireCost.toLocaleString()} บาท · เงินเดือน ${st.weeklySalary.toLocaleString()} บาท/สัปดาห์`)
        );
        const staffDisc = getCollectionProgress(state).bonuses.staffHireDiscountPct || 0;
        const effectiveHireCost = Math.max(0, Math.round(st.hireCost * (1 - staffDisc)));
        if (hired) {
          sCard.appendChild(h('button', {
            type: 'button',
            class: 'btn-ghost staff-action-btn',
            'data-act': 'fireStaff',
            'data-role': st.id,
          }, `เลิกจ้าง ${st.name}`));
        } else {
          sCard.appendChild(h('button', {
            type: 'button',
            class: 'btn-sage staff-action-btn',
            'data-act': 'hireStaff',
            'data-role': st.id,
            disabled: state.cash < effectiveHireCost,
          }, `จ้าง ${st.name} (${effectiveHireCost.toLocaleString()} บาท${staffDisc > 0 ? ' · ลด 15%' : ''})`));
        }
        body.appendChild(sCard);
      }
    } else if (activeBuildTab === 'themes') {
      // Free Custom Dorm Name Editor (available from day 1, max 24 chars, zero RNG mutation)
      const curDormName = getDormDisplayName(state);
      const signCard = h('div', { class: 'card-item rating-card dorm-name-card' });
      const signTop = h('div', { class: 'card-top' });
      signTop.append(
        hIcon('span', { class: 'card-title' }, 'star', 'ป้ายชื่อหอพัก (เปลี่ยนฟรี)', 16),
        h('span', { class: 'tag', id: 'custom-dorm-name-count' }, `${countDormNameChars(curDormName)}/${DORM_NAME_MAX_LEN}`)
      );
      signCard.append(
        signTop,
        h('p', { class: 'card-desc' }, 'เปลี่ยนชื่อหอพักบนป้ายหลังคาจริง แชทนิติ และหนังสือพิมพ์ได้ฟรีตลอด (สูงสุด 24 ตัวอักษร)')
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
          class: 'btn-ghost dorm-name-rand-btn',
          'data-act': 'randomDormName',
          'data-target-input': 'custom-dorm-name-input',
          'data-target-count': 'custom-dorm-name-count',
        }, 'sparkle', 'สุ่มชื่อ', 15),
        h('button', {
          type: 'button',
          class: 'btn-primary staff-action-btn',
          'data-act': 'saveCustomDormName',
        }, 'บันทึกชื่อ')
      );
      signCard.append(inputEl, signActions);
      body.appendChild(signCard);

      // 3 Prestige Props (shown right below free rename card so customSign 120k neon upgrade is easy to find)
      const propsHead = h('div', { class: 'card-item' });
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
          class: owned ? 'btn-ghost staff-action-btn' : 'btn-sage staff-action-btn',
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

      const catBar = h('div', { class: 'bulk-cat-bar' });
      catBar.append(
        h('button', {
          type: 'button',
          class: bulkCat === 'furniture' ? 'btn-primary' : 'btn-ghost',
          'data-act': 'selectBulkCategory',
          'data-category': 'furniture',
        }, 'เฟอร์นิเจอร์ในห้อง'),
        h('button', {
          type: 'button',
          class: bulkCat === 'upgrade' ? 'btn-primary' : 'btn-ghost',
          'data-act': 'selectBulkCategory',
          'data-category': 'upgrade',
        }, 'งานช่างโครงสร้าง')
      );
      body.appendChild(catBar);

      const pickerCard = h('div', { class: 'card-item' });
      pickerCard.appendChild(h('label', { class: 'card-title', for: 'bulk-item-select' }, 'เลือกรายการที่จะเหมาติด'));
      const selEl = h('select', {
        id: 'bulk-item-select',
        class: 'bulk-item-select',
        'data-act': 'selectBulkItem',
      });
      if (bulkCat === 'furniture') {
        for (const slot of FURN_SLOTS) {
          const slotItems = furnCatalog.filter((f) => f.slot === slot);
          if (slotItems.length === 0) continue;
          const grp = h('optgroup', { label: SLOT_LABELS[slot] || slot });
          for (const it of slotItems) {
            const info = getBulkInstallEligibleRooms(state, 'furniture', it.id);
            const miss = info.eligibleRooms.length;
            const statusText = info.totalRooms === 0
              ? 'ยังไม่มีห้อง'
              : (miss === 0 ? 'ครบทุกห้อง' : `ขาด ${miss} ห้อง`);
            const opt = h('option', { value: it.id }, `${it.name} · ${it.cost.toLocaleString()} บ. (${statusText})`);
            if (it.id === selItemId) opt.selected = true;
            grp.appendChild(opt);
          }
          selEl.appendChild(grp);
        }
      } else {
        for (const it of upgCatalog) {
          const info = getBulkInstallEligibleRooms(state, 'upgrade', it.id);
          const miss = info.eligibleRooms.length;
          const statusText = info.totalRooms === 0
            ? 'ยังไม่มีห้อง'
            : (miss === 0 ? 'ครบทุกห้อง' : `ขาด ${miss} ห้อง`);
          const opt = h('option', { value: it.id }, `${it.name} · ${it.cost.toLocaleString()} บ. (${statusText})`);
          if (it.id === selItemId) opt.selected = true;
          selEl.appendChild(opt);
        }
      }
      pickerCard.appendChild(selEl);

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
            class: 'btn-primary bulk-confirm-btn',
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
    // Dorm Identity + Soi 9 Market Trend + Current Season Banner
    const identity = computeDormIdentity(state);
    const trend = getMarketTrendInfo(state);
    const season = getSeasonInfo(state.week);
    const idCard = h('div', { class: 'card-item identity-banner' });
    idCard.append(
      hIcon('span', { class: 'card-title' }, identity.icon, `ฉายาหอ: ${identity.name}`, 17),
      h('p', { class: 'card-desc' }, identity.desc),
      h('span', { class: `trend-chip trend-${trend.kind}` }, `ข่าวซอย 9: ${trend.name} — ${trend.effect}`),
      hIcon('p', { class: 'card-desc' }, season.icon, `ฤดูปัจจุบัน: ${season.name} (${season.desc})`, 14)
    );

    // Big Building-Wide Events (1x per 48 weeks)
    const bigCard = h('div', { class: 'card-item' });
    bigCard.appendChild(h('span', { class: 'card-title' }, 'กิจกรรมใหญ่ประจำตึก (จัดได้ปีละครั้ง)'));
    for (const bev of BIG_EVENTS) {
      const lastW = Number(state.bigEventLastWeek?.[bev.id] || 0);
      const remain = lastW > 0 ? Math.max(0, 48 - (state.week - lastW)) : 0;
      const bRow = h('div', { class: 'rule-row' });
      const bInfo = h('div', {});
      bInfo.append(
        h('div', { class: 'card-title' }, `${bev.name}`),
        h('p', { class: 'card-desc' }, bev.desc)
      );
      bRow.append(
        bInfo,
        h('button', {
          type: 'button',
          class: remain > 0 ? 'btn-ghost rule-toggle-btn' : 'btn-primary rule-toggle-btn',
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
        metaLine.append(
          document.createTextNode(`${job?.name || ''} · กะ${TOD_LABELS[app.shift]} · `),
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
            class: 'btn-primary',
            'data-act': 'openInterview',
            'data-app-id': app.id,
            'data-room-id': targetRoomId || '',
          }, 'สัมภาษณ์'),
          h('button', {
            type: 'button',
            class: 'btn-sage',
            'data-act': 'acceptApplicant',
            'data-app-id': app.id,
            'data-room-id': targetRoomId || '',
            disabled: !targetRoomId,
          }, targetRoomId ? 'รับเข้าเลย' : 'สร้างห้องก่อน'),
          h('button', {
            type: 'button',
            class: 'btn-ghost',
            'data-act': 'rejectApplicant',
            'data-app-id': app.id,
          }, 'ปฏิเสธ')
        );
        card.append(row, btnRow);
        body.appendChild(card);
      }
      if (vacantRooms.length > 0) {
        body.appendChild(h('button', { type: 'button', class: 'btn-ghost', 'data-act': 'refreshApplicants' }, 'สุ่มใบสมัครชุดใหม่'));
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
      info.append(
        h('div', { class: 'card-title' }, `${app.name} (${app.age} ปี)`),
        h('p', { class: 'card-desc' }, `${job?.name || ''} · กะ${TOD_LABELS[app.shift]} · มัดจำ +${(app.depositOffer || 0).toLocaleString()}`),
        h('p', { class: 'card-desc impression-line' }, getApplicantFirstImpression(state, app))
      );
      const tags = h('div', { class: 'tag-row' });
      if (VALID_VEHICLE_TYPES.includes(app.vehicleType)) {
        tags.appendChild(hIcon('span', { class: 'tag' }, app.vehicleType, VEHICLE_LABELS[app.vehicleType], 13));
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
      const askedCount = (app.askedTopics || []).length;
      const maxPatience = app.patience || 3;
      topCard.append(
        row,
        h('p', { class: 'card-desc' }, `ความอดทน: ถามไปแล้ว ${askedCount}/${maxPatience} ข้อ${askedCount >= maxPatience ? ' (ถามต่ออาจเกร็งถอนตัว)' : ''}`)
      );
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

      // 5 Interview Topics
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
              class: 'btn-ghost',
              'data-act': 'askInterview',
              'data-app-id': app.id,
              'data-topic': t.id,
              'data-room-id': targetRoomId || '',
              disabled: true,
            }, 'check', t.label, 14)
            : h('button', {
              type: 'button',
              class: 'btn-primary',
              'data-act': 'askInterview',
              'data-app-id': app.id,
              'data-topic': t.id,
              'data-room-id': targetRoomId || '',
              disabled: false,
            }, t.label)
        );
      }
      qCard.appendChild(qGrid);

      // Topic 5: Deposit Negotiation (+500 / -300)
      const depRow = h('div', { class: 'two-col-actions' });
      depRow.append(
        h('button', {
          type: 'button',
          class: 'btn-ghost',
          'data-act': 'negotiateDeposit',
          'data-app-id': app.id,
          'data-mode': 'raise',
          'data-room-id': targetRoomId || '',
          disabled: Boolean(app.negotiatedDeposit),
        }, 'ขอเพิ่มมัดจำ +500'),
        h('button', {
          type: 'button',
          class: 'btn-ghost',
          'data-act': 'negotiateDeposit',
          'data-app-id': app.id,
          'data-mode': 'lower',
          'data-room-id': targetRoomId || '',
          disabled: Boolean(app.negotiatedDeposit),
        }, 'ลดมัดจำ -300')
      );
      qCard.appendChild(depRow);
      body.appendChild(qCard);

      // Bottom Decision Row
      const decRow = h('div', { class: 'two-col-actions' });
      decRow.append(
        h('button', {
          type: 'button',
          class: 'btn-sage',
          'data-act': 'acceptApplicant',
          'data-app-id': app.id,
          'data-room-id': targetRoomId || '',
          disabled: !targetRoomId,
        }, targetRoomId ? 'รับเข้าเลย' : 'สร้างห้องก่อน'),
        h('button', {
          type: 'button',
          class: 'btn-ghost',
          'data-act': 'rejectApplicant',
          'data-app-id': app.id,
        }, 'ปฏิเสธ')
      );
      body.appendChild(decRow);
    }
  } else if (activeKind === 'alumni') {
    const activeAlumniTab = modal.tab === 'family' ? 'family' : 'registry';
    titleEl.textContent = activeAlumniTab === 'family' ? 'ทะเบียนหอ · ผังตระกูล' : 'ทะเบียนหอ & ศิษย์เก่า';

    // Sub-tabs: ทำเนียบ & ถ้วยรางวัล | ผังตระกูล
    const subTabs = h('div', { class: 'chat-subtabs', role: 'tablist', 'aria-label': 'หมวดทะเบียนหอ' });
    const mkAlumniTab = (tabId, iconKey, label) => hIcon('button', {
      type: 'button',
      role: 'tab',
      class: activeAlumniTab === tabId ? 'chat-tab-btn active' : 'chat-tab-btn',
      'aria-selected': String(activeAlumniTab === tabId),
      'data-act': 'switchAlumniTab',
      'data-tab': tabId,
    }, iconKey, label, 15);
    subTabs.append(
      mkAlumniTab('registry', 'trophy', 'ทำเนียบ & ถ้วยรางวัล'),
      mkAlumniTab('family', 'tree', 'ผังตระกูล')
    );
    body.appendChild(subTabs);

    if (activeAlumniTab === 'family') {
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
            class: 'btn-primary',
            'data-act': 'jumpToRoom',
            'data-room-id': spRoom.id,
          }, `ไปดูห้อง F${spRoom.floor} ช่อง ${spRoom.slot + 1}`));
        }
        body.appendChild(detCard);
      }

      const introCard = h('div', { class: 'card-item' });
      introCard.append(
        hIcon('span', { class: 'card-title' }, 'tree', `ผังตระกูลหอพัก (${trees.length} ตระกูล · ${totalLinked} คน)`, 17),
        h('p', { class: 'card-desc' }, 'แตะที่ชื่อลูกบ้านในผังเพื่อดูประวัติห้อง สถานะปัจจุบัน หรือเส้นทางแยกครอบครัว')
      );
      body.appendChild(introCard);

      if (trees.length === 0) {
        const emptyCard = h('div', { class: 'card-item' });
        emptyCard.append(
          h('span', { class: 'card-title' }, 'ยังไม่มีสายสัมพันธ์คู่สมรสหรือลูกหลาน'),
          h('p', { class: 'card-desc' }, 'เมื่อลูกบ้านในหอจีบกัน แต่งงานย้ายรวมห้อง และมีลูก ผังตระกูลจะถูกบันทึกขึ้นที่นี่อัตโนมัติ')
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
            h('span', { class: 'tag' }, `${tree.generationCount} รุ่น · ${tree.size} คน`)
          );
          tCard.appendChild(tTop);

          const genLabels = ['รุ่นบุกเบิก', 'รุ่นลูก', 'รุ่นหลาน', 'รุ่นเหลน'];
          tree.generations.forEach((genRow, genIdx) => {
            if (genIdx > 0) {
              // Crisp SVG orthogonal branch connector between generations (Zero-Emoji)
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
                class: `family-node-btn ${statusCls}${isSel ? ' selected' : ''}`,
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
      const statCard = h('div', { class: 'card-item' });
      statCard.append(
        hIcon('span', { class: 'card-title' }, identity.icon, identity.name, 17),
        h('p', { class: 'card-desc' }, identity.desc),
        h('p', { class: 'card-desc' }, `อยู่ปัจจุบัน ${activePop} · ย้ายออกปกติ ${normalOut} · ออกก่อนกำหนด ${state.stats.earlyMoveOuts}`),
        h('p', { class: 'card-desc' }, `ลูกหลานแยกห้อง ${state.stats.age20RentedLocal} · คู่แต่งงาน ${state.stats.marriages} · เกิดใหม่ ${state.stats.births} · ล่วงลับ ${state.stats.passedAway}`)
      );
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

      // Annual Awards Trophy Case
      const awards = Array.isArray(state.annualAwards) ? state.annualAwards : [];
      const trophyCard = h('div', { class: 'card-item' });
      trophyCard.appendChild(hIcon('span', { class: 'card-title' }, 'trophy', `ตู้ถ้วยรางวัลประจำปี (${awards.length} ถ้วย)`, 17));
      if (awards.length === 0) {
        trophyCard.appendChild(h('p', { class: 'card-desc' }, 'บริหารหอครบทุก 48 สัปดาห์ (1 ปี) เพื่อรับถ้วยรางวัลหอพักประจำปี'));
      } else {
        for (const aw of awards) {
          const awRow = h('div', { class: 'award-row' });
          const awInfo = h('div', {});
          awInfo.append(
            h('div', { class: 'card-title' }, `ปีที่ ${aw.year}: ${aw.title}`),
            h('p', { class: 'card-desc' }, aw.summary || '')
          );
          const iconWrap = h('span', { class: 'award-icon' });
          const iconKey = ['star', 'flame', 'trophy', 'shield'].includes(aw.icon) ? aw.icon : 'trophy';
          iconWrap.appendChild(createUiIcon(iconKey, 20));
          awRow.append(iconWrap, awInfo);
          trophyCard.appendChild(awRow);
        }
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

      const logCard = h('div', { class: 'card-item' });
      logCard.appendChild(h('span', { class: 'card-title' }, 'บันทึกล่าสุด'));
      for (const lg of (state.logs || []).slice(0, 15)) {
        logCard.appendChild(h('p', { class: 'card-desc' }, `[ส.${lg.week}] ${lg.text}`));
      }
      body.appendChild(logCard);
    }
  } else if (activeKind === 'endingNewspaper') {
    closeBtn.hidden = true;
    const ending = state.endingReached || {};
    const stats = ending.stats || {};
    const endWeek = Math.max(1, Math.floor(ending.week || state.week || ENDING_TARGET_WEEK));
    const endYear = Math.max(1, Math.floor(stats.year || (Math.floor((endWeek - 1) / WEEKS_PER_YEAR) + 1)));
    const isEarlyBad = ending.id === 'shutdown_bad' && endWeek < ENDING_TARGET_WEEK;
    const durationHeading = isEarlyBad
      ? `สรุปผลงานตลอด ${endYear} ปี (สัปดาห์ที่ ${endWeek})`
      : `สรุปผลงานตลอด ${ENDING_TARGET_YEAR} ปี`;

    titleEl.textContent = 'หนังสือพิมพ์ซอย 9 ฉบับพิเศษ';
    const paper = h('div', { class: ending.id === 'shutdown_bad' ? 'newspaper-sheet is-bad' : 'newspaper-sheet' });
    const masthead = h('div', { class: 'newspaper-masthead' });
    masthead.append(
      h('div', { class: 'newspaper-brand' }, 'หนังสือพิมพ์ซอย 9 ฉบับพิเศษ'),
      h('div', { class: 'newspaper-meta' }, `ฉบับพิเศษ สัปดาห์ที่ ${endWeek} · ${getDormDisplayName(state)}`)
    );
    const badgeRow = h('div', { class: 'newspaper-badge-row' });
    badgeRow.append(
      h('span', { class: ending.id === 'shutdown_bad' ? 'newspaper-badge is-bad' : 'newspaper-badge' }, ending.badge || 'ฉบับพิเศษ'),
      h('span', { class: 'newspaper-ending-name' }, ending.title || 'หอในฝันแห่งซอย 9')
    );
    const headline = h('h3', { class: 'newspaper-headline' }, ending.headline || '');
    const summary = h('p', { class: 'newspaper-summary' }, ending.summary || '');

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

    paper.append(masthead, badgeRow, headline, summary, statsTitle, statsGrid);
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

    const actions = h('div', { class: 'newspaper-actions' });
    if (ending.id !== 'shutdown_bad') {
      actions.appendChild(
        hIcon('button', {
          type: 'button',
          class: 'btn-sage newspaper-btn',
          'data-act': 'continueEndless',
        }, 'play', 'เล่นต่อแบบ Endless', 16)
      );
    }
    actions.appendChild(
      hIcon('button', {
        type: 'button',
        class: 'btn-primary newspaper-btn',
        'data-act': 'openNgPlus',
      }, 'trophy', 'เริ่มใหม่ (โหมดท้าทาย New Game+)', 16)
    );
    actions.appendChild(
      hIcon('button', {
        type: 'button',
        class: 'btn-ghost newspaper-btn',
        'data-act': 'openSupport',
      }, 'heart', 'เลี้ยงกาแฟผู้สร้าง', 16)
    );
    body.append(paper, actions);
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
    titleEl.textContent = `ตั้งค่า & เสียง (v${GAME_VERSION})`;
    const activeMut = getMutatorMeta(state.mutator);
    const modeCard = h('div', { class: 'card-item mode-status-card' });
    const modeTop = h('div', { class: 'card-top' });
    modeTop.append(
      hIcon('span', { class: 'card-title' }, activeMut ? (activeMut.icon || 'warn') : 'building', 'โหมดที่กำลังเล่น', 16),
      h('span', { class: activeMut ? 'tag mutator-pill' : 'tag' }, activeMut ? activeMut.shortName : 'โหมดปกติ')
    );
    modeCard.appendChild(modeTop);
    if (activeMut) {
      modeCard.appendChild(h('p', { class: 'card-desc' }, activeMut.desc));
    } else if (state.endlessMode) {
      modeCard.appendChild(h('p', { class: 'card-desc' }, `กำลังเล่นต่อแบบ Endless ไม่จำกัดเวลาหลังจบปีที่ ${ENDING_TARGET_YEAR}`));
    } else {
      modeCard.appendChild(h('p', { class: 'card-desc' }, 'โหมดมาตรฐานซอย 9 (ปลดล็อกโหมดท้าทาย New Game+ ได้ด้านล่าง)'));
    }
    const decList = Array.isArray(state.decadeReports) ? state.decadeReports : [];
    if (decList.length > 0) {
      const latestDec = decList[decList.length - 1];
      modeCard.appendChild(h('p', { class: 'card-desc note-line' }, `หมุดครบรอบล่าสุด: ปีที่ ${latestDec.year} · ลูกหลานรุ่นที่ ${Math.max(1, latestDec.maxGen || 1)} (${decList.length}/5 หมุด)`));
    }
    modeCard.appendChild(
      hIcon('button', {
        type: 'button',
        class: decList.length > 0 ? 'btn-sage decade-history-btn' : 'btn-ghost decade-history-btn',
        'data-act': 'openDecadeHistory',
      }, 'trophy', `ดูประวัติหมุดครบรอบ (${decList.length}/5)`, 16)
    );
    const soundCard = h('div', { class: 'card-item' });
    const sRow = h('div', { class: 'rule-row' });
    const sInfo = h('div', {});
    sInfo.append(
      hIcon('div', { class: 'card-title' }, 'sound', 'เสียงเอฟเฟกต์ Web Audio SFX', 16),
      h('p', { class: 'card-desc' }, uiState.soundMuted ? 'ปิดเสียงอยู่ (กดเปิดเพื่อฟังเสียงแตะปุ่ม รับเงิน แชท และงานช่าง)' : 'เปิดเสียงอยู่ (รองรับเสียงแตะปุ่ม เหรียญ แชท เคาะประตู ลิฟต์ และเตือนเพ่งเล็ง)')
    );
    sRow.append(
      sInfo,
      h('button', {
        type: 'button',
        class: uiState.soundMuted ? 'btn-ghost rule-toggle-btn' : 'btn-sage rule-toggle-btn',
        'data-act': 'toggleSound',
        'aria-pressed': String(!uiState.soundMuted),
      }, uiState.soundMuted ? 'ปิดเสียง' : 'เปิดอยู่')
    );
    soundCard.append(
      sRow,
      hIcon('button', {
        type: 'button',
        class: 'btn-ghost',
        'data-act': 'testSound',
        disabled: Boolean(uiState.soundMuted),
      }, 'sound', 'ทดสอบเสียงหอพัก', 15)
    );

    const makeVolRow = (actName, currentLevel, disabledFlag) => {
      const row = h('div', { class: 'audio-vol-row', role: 'group', 'aria-label': 'ระดับความดัง' });
      const opts = [
        { id: 'low', label: 'เบา' },
        { id: 'medium', label: 'กลาง' },
        { id: 'high', label: 'ดัง' },
      ];
      for (const opt of opts) {
        const isActive = (currentLevel || 'medium') === opt.id;
        row.appendChild(h('button', {
          type: 'button',
          class: isActive ? 'btn-sage audio-vol-btn is-active' : 'btn-ghost audio-vol-btn',
          'data-act': actName,
          'data-vol': opt.id,
          'aria-pressed': String(isActive),
          disabled: Boolean(disabledFlag),
        }, opt.label));
      }
      return row;
    };

    const bgmOn = uiState.bgmEnabled !== false;
    const bgmCard = h('div', { class: 'card-item audio-channel-card' });
    const bgmRow = h('div', { class: 'rule-row' });
    const bgmInfo = h('div', {});
    bgmInfo.append(
      hIcon('div', { class: 'card-title' }, 'music', 'เพลงพื้นหลัง (BGM)', 16),
      h('p', { class: 'card-desc' }, bgmOn ? `Lo-fi ซอย 9 · ${uiState.bgmMoodLabel || 'ซอย 9 ชิล ๆ'} (เริ่มเล่นหลังแตะจอครั้งแรก)` : 'ปิดเพลงพื้นหลังอยู่')
    );
    bgmRow.append(
      bgmInfo,
      h('button', {
        type: 'button',
        class: bgmOn ? 'btn-sage rule-toggle-btn' : 'btn-ghost rule-toggle-btn',
        'data-act': 'toggleBgm',
        'aria-pressed': String(bgmOn),
      }, bgmOn ? 'เปิดอยู่' : 'ปิดอยู่')
    );
    bgmCard.append(bgmRow, makeVolRow('setBgmVolume', uiState.bgmVolume, !bgmOn));

    const ambOn = uiState.ambientEnabled !== false;
    const ambCard = h('div', { class: 'card-item audio-channel-card' });
    const ambRow = h('div', { class: 'rule-row' });
    const ambInfo = h('div', {});
    ambInfo.append(
      hIcon('div', { class: 'card-title' }, 'breeze', 'เสียงบรรยากาศซอย 9', 16),
      h('p', { class: 'card-desc' }, ambOn ? `${uiState.ambientLabel || 'ลมซอย 9 เบา ๆ และเสียงนก'} (ปรับตามฤดูและเวลา)` : 'ปิดเสียงบรรยากาศอยู่')
    );
    ambRow.append(
      ambInfo,
      h('button', {
        type: 'button',
        class: ambOn ? 'btn-sage rule-toggle-btn' : 'btn-ghost rule-toggle-btn',
        'data-act': 'toggleAmbient',
        'aria-pressed': String(ambOn),
      }, ambOn ? 'เปิดอยู่' : 'ปิดอยู่')
    );
    ambCard.append(ambRow, makeVolRow('setAmbientVolume', uiState.ambientVolume, !ambOn));

    const animOn = uiState.sceneAnimEnabled !== false;
    const animCard = h('div', { class: 'card-item anim-toggle-card' });
    const animRow = h('div', { class: 'rule-row' });
    const animInfo = h('div', {});
    animInfo.append(
      hIcon('div', { class: 'card-title' }, 'sparkle', 'อนิเมชั่นฉาก', 16),
      h('p', { class: 'card-desc' }, animOn ? 'เปิดท่าขยับกระดาษตัด ท่านอนหลับกลางคืน และของตกแต่งมีชีวิต' : 'ปิดอนิเมชั่นฉากอยู่ (ตัวละครและของตกแต่งนิ่ง ประหยัดแบต)')
    );
    animRow.append(
      animInfo,
      h('button', {
        type: 'button',
        id: 'scene-anim-toggle-btn',
        class: animOn ? 'btn-sage rule-toggle-btn' : 'btn-ghost rule-toggle-btn',
        'data-act': 'toggleSceneAnim',
        'aria-pressed': String(animOn),
      }, animOn ? 'เปิดอยู่' : 'ปิดอยู่')
    );
    animCard.appendChild(animRow);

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

    const cloudCard = h('div', { class: 'card-item cloud-card' });
    const cloudTop = h('div', { class: 'card-top' });
    let cloudStatusText = 'ยังไม่ได้ล็อกอิน';
    let cloudStatusClass = 'cloud-status-pill';
    if (!cloud.configured) {
      cloudStatusText = 'ยังไม่เปิดเชื่อมต่อเซิร์ฟเวอร์';
      cloudStatusClass = 'cloud-status-pill is-warn';
    } else if (cloud.session) {
      if (cloud.conflict) {
        cloudStatusText = 'รอเลือกฝั่งเซฟ';
        cloudStatusClass = 'cloud-status-pill is-warn';
      } else {
        cloudStatusText = 'เชื่อมต่อแล้ว';
        cloudStatusClass = 'cloud-status-pill is-connected';
      }
    }
    cloudTop.append(
      hIcon('span', { class: 'card-title' }, 'cloud', 'เซฟออนไลน์ (Cloud Save)', 16),
      h('span', { class: cloudStatusClass }, cloudStatusText)
    );
    cloudCard.appendChild(cloudTop);

    if (pwaInfo.inAppBrowser) {
      const inAppNote = h('div', { class: 'cloud-inapp-banner' });
      inAppNote.append(
        createUiIcon('warn', 16),
        h('span', {}, `กำลังเปิดผ่าน ${pwaInfo.inAppBrowser}: ${IN_APP_CLOUD_BANNER_MSG}`)
      );
      cloudCard.appendChild(inAppNote);
    }

    if (!cloud.configured) {
      cloudCard.append(
        h('p', { class: 'card-desc' }, 'ยังไม่เปิดเชื่อมต่อเซิร์ฟเวอร์เซฟออนไลน์ เล่นและบันทึกในเครื่องได้ตามปกติ (มีระบบสำรองอัตโนมัติในเครื่องและรหัส NLFH1.)'),
        h('button', { type: 'button', class: 'btn-ghost', 'data-act': 'openCloudSave' }, 'ดูรายละเอียดเซฟออนไลน์')
      );
    } else if (!cloud.session) {
      cloudCard.append(
        h('p', { class: 'card-desc' }, 'ล็อกอินหรือสมัครด้วยอีเมลเพื่อสำรองเซฟข้ามเครื่อง และเทียบเซฟก่อนทับทุกครั้ง'),
        hIcon('button', { type: 'button', class: 'btn-primary', 'data-act': 'openCloudSave' }, 'cloud', 'เข้าสู่ระบบ / สมัครเซฟออนไลน์', 16)
      );
    } else {
      const syncedLabel = formatCloudDate(cloud.lastSyncedAt);
      cloudCard.append(
        h('div', { class: 'cloud-email-text' }, cloud.session.email || 'บัญชีที่เชื่อมต่อแล้ว'),
        h('p', { class: 'card-desc' }, cloud.conflict
          ? 'พบเซฟทั้งในเครื่องและบนคลาวด์ กรุณากดเลือกฝั่งเซฟก่อนเริ่มซิงก์อัตโนมัติ'
          : (syncedLabel ? `เชื่อมต่อแล้ว · ซิงก์ล่าสุด ${syncedLabel}` : 'เชื่อมต่อแล้ว · พร้อมซิงก์อัตโนมัติสิ้นเดือนและตอนสลับหน้า'))
      );
      const cloudBtns = h('div', { class: 'cloud-actions-stack' });
      if (cloud.conflict) {
        cloudBtns.appendChild(h('button', { type: 'button', class: 'btn-primary', 'data-act': 'openCloudSave' }, 'เทียบเซฟในเครื่อง vs บนคลาวด์'));
      } else {
        cloudBtns.appendChild(h('button', {
          type: 'button',
          class: 'btn-primary',
          'data-act': 'cloudSyncNow',
          disabled: cloud.busy ? 'true' : null,
        }, cloud.busy ? 'กำลังซิงก์...' : 'บันทึกขึ้นคลาวด์ตอนนี้'));
      }
      cloudBtns.append(
        h('button', { type: 'button', class: 'btn-sage', 'data-act': 'openCloudSave' }, 'จัดการเซฟออนไลน์'),
        h('button', { type: 'button', class: 'btn-ghost', 'data-act': 'cloudSignOut', disabled: cloud.busy ? 'true' : null }, 'ออกจากระบบ')
      );
      cloudCard.appendChild(cloudBtns);
    }

    const saveCard = h('div', { class: 'card-item' });
    saveCard.append(
      h('span', { class: 'card-title' }, 'รหัสย้ายเครื่อง (NLFH1.)'),
      h('button', { type: 'button', class: 'btn-sage', 'data-act': 'copySaveCode' }, 'คัดลอกรหัสย้ายเซฟ'),
      h('input', { type: 'text', id: 'import-code-input', placeholder: 'วางรหัส NLFH1.... ที่นี่' }),
      h('button', { type: 'button', class: 'btn-primary', 'data-act': 'importSaveCode' }, 'นำเข้าเซฟ')
    );

    const unlockedBadges = getCommemorativeBadges(state);
    const giftCard = h('div', { class: 'card-item gift-code-card' });
    giftCard.append(
      hIcon('span', { class: 'card-title' }, 'sparkle', 'โค้ดของขวัญซอย 9', 16),
      h('p', { class: 'card-desc' }, 'กรอกโค้ดกิจกรรมซอย 9 เพื่อรับของขวัญและตราที่ระลึกเฉพาะกิจ (1 ครั้งต่อเซฟ)'),
      h('input', {
        type: 'text',
        id: 'gift-code-input',
        class: 'gift-code-input',
        maxlength: '32',
        autocomplete: 'off',
        autocapitalize: 'characters',
        spellcheck: 'false',
        placeholder: 'กรอกรหัสของขวัญซอย 9',
        'aria-label': 'กรอกรหัสของขวัญซอย 9',
      }),
      h('button', {
        type: 'button',
        class: 'btn-primary gift-code-btn',
        'data-act': 'redeemGiftCode',
      }, 'รับของขวัญ')
    );
    if (unlockedBadges.length > 0) {
      const bWrap = h('div', { class: 'gift-badge-list', 'data-commemorative-badges': String(unlockedBadges.length) });
      for (const b of unlockedBadges) {
        const bItem = h('div', { class: 'gift-badge-item' });
        bItem.append(hIcon('span', { class: 'tag vip-tag gift-badge-pill' }, 'trophy', b.name, 14));
        if (b.desc) bItem.append(h('p', { class: 'card-desc' }, b.desc));
        bWrap.appendChild(bItem);
      }
      giftCard.appendChild(bWrap);
    }

    const pwa = uiState.pwa || {};
    let installCard = null;
    if (!pwa.inIframe) {
      if (pwa.isStandalone || pwa.installed) {
        installCard = h('div', { class: 'card-item pwa-install-card' });
        const row = h('div', { class: 'card-top' });
        row.append(
          hIcon('span', { class: 'card-title' }, 'phone', 'ติดตั้งลงมือถือ', 16),
          hIcon('span', { class: 'tag pwa-installed-badge' }, 'check', 'ติดตั้งบนเครื่องแล้ว', 14)
        );
        installCard.append(
          row,
          h('p', { class: 'card-desc' }, 'กำลังเปิดเล่นผ่านแอปเต็มจอบนเครื่องของคุณ')
        );
      } else if (pwa.inAppBrowser) {
        installCard = h('div', { class: 'card-item pwa-install-card' });
        installCard.append(
          hIcon('div', { class: 'card-title' }, 'phone', 'ติดตั้งลงมือถือ', 16),
          h('p', { class: 'card-desc' }, `กำลังเปิดผ่าน ${pwa.inAppBrowser} แนะนำเปิดลิงก์เกมใน Safari หรือ Chrome ก่อนเพื่อติดตั้งลงหน้าจอโฮม`)
        );
      } else {
        installCard = h('div', { class: 'card-item pwa-install-card' });
        installCard.append(
          hIcon('div', { class: 'card-title' }, 'phone', 'ติดตั้งลงมือถือ', 16),
          h('p', { class: 'card-desc' }, 'เพิ่มไอคอนเกมไว้ที่หน้าจอโฮม เปิดเล่นเต็มจอได้ทันที และยังเปิดหน้าเกมได้แม้เน็ตหลุด'),
          h('p', { class: 'card-desc pwa-save-warning' }, 'หากเคยเล่นในเบราว์เซอร์มาก่อน แนะนำคัดลอกรหัสย้ายเซฟ (NLFH1.) เก็บไว้ก่อนเปิดเล่นผ่านไอคอนหน้าโฮม เพราะบางเครื่อง (โดยเฉพาะ iOS) แยกข้อมูลเซฟออกจากแท็บเบราว์เซอร์'),
          hIcon('button', { type: 'button', class: 'btn-primary pwa-install-btn', 'data-act': 'installPwa' }, 'phone', 'ติดตั้งลงมือถือ', 16)
        );
      }
    }

    const helpCard = h('div', { class: 'card-item' });
    helpCard.append(
      h('span', { class: 'card-title' }, 'คู่มือและบทสอนเล่น'),
      hIcon('button', { type: 'button', class: 'btn-sage', 'data-act': 'openGuide' }, 'book', 'คู่มือช่วยเล่น', 16),
      h('p', { class: 'card-desc', style: 'margin:2px 0 8px;' }, 'อ่านโพยระบบ & ภาพคู่มือ 6 หน้า (ตัวเลขตรงตามสูตรเกม)'),
      h('button', { type: 'button', class: 'btn-ghost', 'data-act': 'restartTutorial' }, 'ดูบทสอน 6 ขั้นซ้ำ'),
      h('p', { class: 'card-desc', style: 'margin:2px 0 0;' }, 'เริ่มไฮไลต์สอนกดบนหน้าจอใหม่ทีละขั้น')
    );

    body.append(
      modeCard,
      soundCard,
      bgmCard,
      ambCard,
      animCard,
      cloudCard,
      saveCard,
      giftCard
    );
    if (installCard) body.appendChild(installCard);
    body.append(
      helpCard,
      hIcon('button', { type: 'button', class: 'btn-primary', 'data-act': 'openNgPlus' }, 'trophy', 'เริ่มเกมใหม่ / โหมดท้าทาย', 16),
      h('button', { type: 'button', class: 'btn-ghost', 'data-act': 'openWhatsNew' }, 'มีอะไรใหม่')
    );
    if (!uiState.showTitle) {
      body.appendChild(hIcon('button', { type: 'button', class: 'btn-ghost', 'data-act': 'returnToTitle' }, 'building', 'กลับหน้าไตเติ้ล', 16));
    }
    body.appendChild(h('button', { type: 'button', class: 'btn-ghost', 'data-act': 'resetGame' }, 'เริ่มเกมใหม่ทั้งหมด'));
    body.appendChild(hIcon('button', { type: 'button', class: 'btn-sage', 'data-act': 'openSupport' }, 'heart', 'เลี้ยงกาแฟผู้สร้าง', 16));
    body.appendChild(h('p', {
      class: 'card-desc settings-copyright',
      style: 'text-align:center;font-size:14px;opacity:0.75;margin:4px 0 0;',
    }, 'สงวนลิขสิทธิ์ (c) 2026 Bothklon'));
  } else if (activeKind === 'cloudSave') {
    titleEl.textContent = 'เซฟออนไลน์ (Cloud Save)';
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
      const offCard = h('div', { class: 'card-item cloud-card' });
      offCard.append(
        hIcon('div', { class: 'card-title' }, 'cloud', 'ยังไม่เปิดเชื่อมต่อเซิร์ฟเวอร์', 16),
        h('p', { class: 'card-desc' }, 'เวอร์ชันนี้ยังไม่ได้ตั้งค่าปลายทางเซฟออนไลน์ คุณสามารถเล่นต่อได้เต็มระบบ เกมจะบันทึกในเครื่องพร้อมสำรองหมุนเวียน (nlfh_save_bak_v1) และใช้รหัสย้ายเครื่อง NLFH1. ได้ตามปกติ')
      );
      body.appendChild(offCard);
    } else if (cloud.recovery) {
      const passwordField = (id, label, placeholder) => {
        const field = h('label', { class: 'cloud-field', for: id });
        field.append(
          h('span', { class: 'cloud-field-label' }, label),
          h('input', {
            type: 'password',
            id,
            class: 'cloud-input',
            placeholder,
            autocomplete: 'new-password',
            autocapitalize: 'none',
            autocorrect: 'off',
            spellcheck: 'false',
            minlength: '6',
          })
        );
        return field;
      };
      const recoveryActions = h('div', { class: 'cloud-actions-stack' });
      recoveryActions.append(
        h('button', {
          type: 'button',
          class: 'btn-primary',
          'data-act': 'cloudSetNewPassword',
          disabled: cloud.busy ? 'true' : null,
        }, cloud.busy ? 'กำลังบันทึกรหัสใหม่...' : 'บันทึกรหัสผ่านใหม่'),
        h('button', {
          type: 'button',
          class: 'btn-ghost',
          'data-act': 'cloudCancelRecovery',
          disabled: cloud.busy ? 'true' : null,
        }, 'ยังไม่เปลี่ยนรหัส')
      );
      const recoveryCard = h('div', { class: 'card-item cloud-card' });
      recoveryCard.append(
        hIcon('div', { class: 'card-title' }, 'cloud', 'ตั้งรหัสผ่านใหม่', 16),
        passwordField('cloud-new-password-input', 'รหัสผ่านใหม่ (อย่างน้อย 6 ตัวอักษร)', 'กรอกรหัสผ่านใหม่'),
        passwordField('cloud-confirm-password-input', 'ยืนยันรหัสผ่านใหม่', 'กรอกรหัสผ่านใหม่อีกครั้ง'),
        h('p', { class: 'card-desc' }, 'บันทึกแล้วเกมจะเข้าสู่ระบบให้ และเทียบเซฟให้เลือกก่อนทับทุกครั้ง'),
        recoveryActions
      );
      body.appendChild(recoveryCard);
    } else if (!cloud.session) {
      const authTab = cloud.authTab === 'signup' ? 'signup' : 'login';
      const authCard = h('div', { class: 'card-item cloud-card' });
      const tabsRow = h('div', { class: 'cloud-auth-tabs', role: 'tablist' });
      tabsRow.append(
        h('button', {
          type: 'button',
          class: authTab === 'login' ? 'btn-primary cloud-auth-tab' : 'btn-ghost cloud-auth-tab',
          'data-act': 'setCloudAuthTab',
          'data-tab': 'login',
          'aria-selected': String(authTab === 'login'),
        }, 'เข้าสู่ระบบ'),
        h('button', {
          type: 'button',
          class: authTab === 'signup' ? 'btn-primary cloud-auth-tab' : 'btn-ghost cloud-auth-tab',
          'data-act': 'setCloudAuthTab',
          'data-tab': 'signup',
          'aria-selected': String(authTab === 'signup'),
        }, 'สมัครใหม่')
      );

      const emailField = h('label', { class: 'cloud-field', for: 'cloud-email-input' });
      emailField.append(
        h('span', { class: 'cloud-field-label' }, 'อีเมล'),
        h('input', {
          type: 'email',
          id: 'cloud-email-input',
          class: 'cloud-input',
          value: cloud.draftEmail || '',
          placeholder: 'you@example.com',
          autocomplete: 'email',
          autocapitalize: 'none',
          autocorrect: 'off',
          spellcheck: 'false',
          inputmode: 'email',
        })
      );

      const passField = h('label', { class: 'cloud-field', for: 'cloud-password-input' });
      passField.append(
        h('span', { class: 'cloud-field-label' }, 'รหัสผ่าน (อย่างน้อย 6 ตัวอักษร)'),
        h('input', {
          type: 'password',
          id: 'cloud-password-input',
          class: 'cloud-input',
          placeholder: 'กรอกรหัสผ่านอย่างน้อย 6 ตัว',
          autocomplete: authTab === 'signup' ? 'new-password' : 'current-password',
          autocapitalize: 'none',
          autocorrect: 'off',
          spellcheck: 'false',
          minlength: '6',
        })
      );

      const actions = h('div', { class: 'cloud-actions-stack' });
      if (authTab === 'login') {
        actions.append(
          h('button', {
            type: 'button',
            class: 'btn-primary',
            'data-act': 'cloudSignIn',
            disabled: cloud.busy ? 'true' : null,
          }, cloud.busy ? 'กำลังเข้าสู่ระบบ...' : 'เข้าสู่ระบบ'),
          h('button', {
            type: 'button',
            class: 'btn-ghost',
            'data-act': 'cloudResetPassword',
            disabled: cloud.busy ? 'true' : null,
          }, 'ลืมรหัสผ่าน?')
        );
      } else {
        actions.append(
          h('button', {
            type: 'button',
            class: 'btn-primary',
            'data-act': 'cloudSignUp',
            disabled: cloud.busy ? 'true' : null,
          }, cloud.busy ? 'กำลังสมัครบัญชี...' : 'สมัครบัญชีเซฟออนไลน์')
        );
      }

      authCard.append(
        tabsRow,
        emailField,
        passField,
        h('p', { class: 'card-desc' }, 'ใช้อีเมลที่จำได้จริงกันลืมรหัส หลังเข้าสู่ระบบเกมจะเทียบเซฟให้เลือกก่อนทับทุกครั้ง'),
        actions
      );
      body.appendChild(authCard);
    } else if (cloud.conflict && cloud.conflict.status === 'conflict') {
      const { localMeta, cloudMeta, recommended } = cloud.conflict;
      const preferCloud = recommended === 'use_cloud';
      const conflictCard = h('div', { class: 'card-item cloud-card' });
      conflictCard.append(
        hIcon('div', { class: 'card-title' }, 'warn', 'พบเซฟทั้งในเครื่องและบนคลาวด์', 16),
        h('p', { class: 'card-desc' }, 'กรุณาเลือกเซฟที่ต้องการใช้ก่อน ระบบจะยังไม่ทับข้อมูลอัตโนมัติจนกว่าคุณจะยืนยัน')
      );

      const grid = h('div', { class: 'cloud-conflict-grid' });
      const localBox = h('div', { class: 'cloud-side-card' });
      const localHead = h('div', { class: 'cloud-side-head' });
      localHead.append(
        h('span', { class: 'tag' }, 'ในเครื่อง'),
        h('span', { class: 'cloud-side-meta' }, `v${localMeta.version || GAME_VERSION}`)
      );
      localBox.append(
        localHead,
        h('div', { class: 'cloud-side-name' }, localMeta.dormName),
        h('div', { class: 'cloud-side-meta' }, `ปี ${localMeta.year} ส.${localMeta.week} · เงิน ${Number(localMeta.cash || 0).toLocaleString()} บาท`)
      );

      const cloudBox = h('div', { class: preferCloud ? 'cloud-side-card is-cloud is-recommended' : 'cloud-side-card is-cloud' });
      const cloudHead = h('div', { class: 'cloud-side-head' });
      cloudHead.appendChild(h('span', { class: 'tag' }, 'บนคลาวด์'));
      if (preferCloud) {
        cloudHead.appendChild(h('span', { class: 'cloud-status-pill is-connected' }, 'แนะนำ'));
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
          class: preferCloud ? 'btn-primary' : 'btn-sage',
          'data-act': 'cloudUseCloudSave',
          disabled: cloud.busy ? 'true' : null,
        }, cloud.busy ? 'กำลังโหลดเซฟ...' : 'โหลดเซฟจากคลาวด์'),
        h('button', {
          type: 'button',
          class: preferCloud ? 'btn-ghost' : 'btn-primary',
          'data-act': 'cloudKeepLocalAndUpload',
          disabled: cloud.busy ? 'true' : null,
        }, cloud.busy ? 'กำลังอัปโหลด...' : 'เก็บเซฟในเครื่อง & อัปขึ้นคลาวด์')
      );

      conflictCard.append(
        grid,
        h('p', { class: 'card-desc' }, 'หากเลือกโหลดเซฟจากคลาวด์ ระบบจะสำรองเซฟในเครื่องปัจจุบันลงช่องสำรอง (nlfh_save_bak_v1) ให้ก่อนโดยอัตโนมัติ'),
        pickActions
      );
      body.appendChild(conflictCard);
    } else {
      const acctCard = h('div', { class: 'card-item cloud-card' });
      const topRow = h('div', { class: 'card-top' });
      topRow.append(
        hIcon('span', { class: 'card-title' }, 'cloud', 'บัญชีเซฟออนไลน์', 16),
        h('span', { class: 'cloud-status-pill is-connected' }, 'เชื่อมต่อแล้ว')
      );
      const isCloudEmpty = cloud.conflict && cloud.conflict.status === 'cloud_empty';
      acctCard.append(
        topRow,
        h('div', { class: 'cloud-email-text' }, cloud.session.email || 'เข้าสู่ระบบแล้ว'),
        h('p', { class: 'card-desc' }, isCloudEmpty
          ? 'ยังไม่มีข้อมูลเซฟบนคลาวด์สำหรับบัญชีนี้ กดปุ่มด้านล่างเพื่ออัปโหลดเซฟในเครื่องขึ้นไปเก็บไว้ได้เลย'
          : (cloud.lastSyncedAt
            ? `ซิงก์ล่าสุดเมื่อ ${fmtDate(cloud.lastSyncedAt)} · ระบบจะซิงก์อัตโนมัติทุกสิ้นเดือน (เว้นช่วง 90 วินาที) และเมื่อสลับหน้าจอ`
            : 'เชื่อมต่อแล้ว ระบบจะซิงก์อัตโนมัติทุกสิ้นเดือนและเมื่อสลับหน้าจอ'))
      );

      const actStack = h('div', { class: 'cloud-actions-stack' });
      if (isCloudEmpty) {
        actStack.appendChild(h('button', {
          type: 'button',
          class: 'btn-primary',
          'data-act': 'cloudKeepLocalAndUpload',
          disabled: cloud.busy ? 'true' : null,
        }, cloud.busy ? 'กำลังอัปโหลด...' : 'อัปโหลดเซฟในเครื่องขึ้นคลาวด์'));
      } else {
        actStack.appendChild(h('button', {
          type: 'button',
          class: 'btn-primary',
          'data-act': 'cloudSyncNow',
          disabled: cloud.busy ? 'true' : null,
        }, cloud.busy ? 'กำลังซิงก์...' : 'บันทึกขึ้นคลาวด์ตอนนี้'));
      }
      actStack.append(
        h('button', {
          type: 'button',
          class: 'btn-sage',
          'data-act': 'cloudCheckRemote',
          disabled: cloud.busy ? 'true' : null,
        }, 'ตรวจเทียบเซฟบนคลาวด์อีกครั้ง'),
        h('button', {
          type: 'button',
          class: 'btn-ghost',
          'data-act': 'cloudSignOut',
          disabled: cloud.busy ? 'true' : null,
        }, 'ออกจากระบบ'),
        h('button', {
          type: 'button',
          class: 'btn-ghost cloud-danger-btn',
          'data-act': 'cloudConfirmDelete',
          disabled: cloud.busy ? 'true' : null,
        }, 'ลบเซฟบนคลาวด์')
      );
      acctCard.appendChild(actStack);
      body.appendChild(acctCard);
    }

    body.appendChild(h('button', { type: 'button', class: 'btn-ghost confirm-btn', 'data-act': 'openSettings' }, 'กลับหน้าตั้งค่า'));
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
    titleEl.textContent = 'ยืนยันเริ่มเกมใหม่';
    const curYear = Math.max(1, Math.floor((Math.max(1, Math.floor(state.week || 1)) - 1) / WEEKS_PER_YEAR) + 1);
    const activeTenants = Object.values(state.persons || {}).filter((p) => p && p.status === 'active').length;
    const colProg = getCollectionProgress(state);
    const nextMut = modal?.mutatorId ? getMutatorMeta(modal.mutatorId) : null;
    const nextModeLabel = nextMut ? `โหมดท้าทาย: ${nextMut.name}` : 'โหมดปกติ (มาตรฐานซอย 9)';

    const warnCard = h('div', { class: 'card-item confirm-reset-card' });
    const summaryList = h('div', { class: 'confirm-summary-list' });
    for (const [label, value, stack] of [
      ['ความคืบหน้าปัจจุบัน', `ปีที่ ${curYear} (ส.${state.week || 1})`, false],
      ['เงินหอปัจจุบัน', `${Math.round(state.cash || 0).toLocaleString()} บาท`, false],
      ['จำนวนลูกบ้าน', `${activeTenants} คน`, false],
      ['สมุดตำนานซอย 9', `${colProg.unlockedCount}/${colProg.totalCount}`, false],
      ['โหมดใหม่ที่จะเริ่ม', nextModeLabel, true],
    ]) {
      const row = h('div', { class: stack ? 'confirm-summary-row confirm-summary-row-stack' : 'confirm-summary-row' });
      row.append(h('span', {}, label), h('strong', {}, value));
      summaryList.appendChild(row);
    }
    warnCard.append(
      h('p', { class: 'card-desc confirm-warn-text' }, 'ข้อมูลเซฟปัจจุบันจะถูกล้างออกทั้งหมดเพื่อเริ่มรอบใหม่'),
      summaryList
    );
    const curDormName = getDormDisplayName(state);
    const nameCard = h('div', { class: 'card-item confirm-dorm-name-box' });
    const cHead = h('div', { class: 'dorm-name-head' });
    cHead.append(
      h('label', { class: 'dorm-name-label', for: 'confirm-dorm-name-input' }, 'ชื่อหอพักรอบใหม่ (ไม่บังคับ)'),
      h('span', { class: 'dorm-name-count', id: 'confirm-dorm-name-count' }, `${countDormNameChars(curDormName)}/${DORM_NAME_MAX_LEN}`)
    );
    const cRow = h('div', { class: 'dorm-name-row' });
    cRow.append(
      h('input', {
        type: 'text',
        id: 'confirm-dorm-name-input',
        class: 'custom-sign-input dorm-name-input',
        placeholder: 'หอนี้มีเรื่อง',
        value: curDormName,
        'aria-label': 'ชื่อหอพักรอบใหม่',
      }),
      hIcon('button', {
        type: 'button',
        class: 'btn-ghost dorm-name-rand-btn',
        'data-act': 'randomDormName',
        'data-target-input': 'confirm-dorm-name-input',
        'data-target-count': 'confirm-dorm-name-count',
      }, 'sparkle', 'สุ่มชื่อ', 15)
    );
    nameCard.append(cHead, cRow);

    const btnRow = h('div', { class: 'confirm-actions' });
    btnRow.append(
      h('button', { type: 'button', class: 'btn-ghost confirm-btn', 'data-act': 'cancelConfirmNewGame' }, 'ยกเลิก'),
      h('button', { type: 'button', class: 'btn-danger confirm-btn', 'data-act': 'confirmExecuteNewGame' }, 'ยืนยันเริ่มใหม่ (ล้างเซฟเดิม)')
    );
    body.append(warnCard, nameCard, btnRow);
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
    const card = h('div', { class: 'card-item support-card' });
    card.appendChild(h('p', { class: 'card-desc' }, 'เกมนี้เปิดให้เล่นฟรีครบทุกโหมด หากถูกใจหอนี้มีเรื่อง สามารถเลี้ยงกาแฟสนับสนุนได้ตามสะดวก'));
    const qrFrame = h('div', { class: 'support-qr-frame' });
    const img = h('img', {
      class: 'donate-img',
      src: './assets/donate-qr.jpg',
      alt: 'QR PromptPay เลี้ยงกาแฟผู้สร้าง Bothklon',
      loading: 'eager',
    });
    qrFrame.appendChild(img);
    card.appendChild(qrFrame);
    card.appendChild(h('p', { class: 'card-desc support-mobile-hint' }, 'หากเล่นบนมือถือ ให้กดปุ่มด้านล่างหรือกดค้างที่รูปเพื่อบันทึก QR แล้วเปิดแอปธนาคารสแกนจากอัลบั้ม'));
    const btnRow = h('div', { class: 'support-actions' });
    const saveLink = h('a', {
      class: 'btn-primary support-download-btn',
      href: './assets/donate-qr.jpg',
      download: 'nosy-landlord-promptpay-qr.jpg',
    }, 'บันทึกรูป QR');
    const closeSupportBtn = h('button', { type: 'button', class: 'btn-ghost', 'data-act': 'closeModal' }, 'ปิด');
    btnRow.append(saveLink, closeSupportBtn);
    body.append(card, btnRow);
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

    const tabBar = h('div', { class: 'guide-tabs-4', role: 'tablist', 'aria-label': 'หมวดคู่มือช่วยเล่น' });
    for (const t of GUIDE_TABS) {
      const isCur = t.id === activeTab;
      tabBar.appendChild(h('button', {
        type: 'button',
        role: 'tab',
        class: isCur ? 'guide-tab-btn is-active' : 'guide-tab-btn',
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
    const card = h('div', { class: 'card-item guide-section-card' });
    card.appendChild(h('div', { class: 'card-title' }, curSec.title));
    const list = h('div', { class: 'guide-section-list' });
    for (const item of curSec.items || []) {
      const row = h('div', { class: 'guide-section-item' });
      row.append(
        h('div', { class: 'guide-item-head' }, item.heading),
        h('p', { class: 'card-desc' }, item.body)
      );
      list.appendChild(row);
    }
    card.appendChild(list);

    const visualBtn = hIcon('button', {
      type: 'button',
      class: 'btn-sage guide-visual-btn',
      'data-act': 'openGuideImages',
    }, 'book', 'ดูภาพคู่มือ 6 หน้า (แบบการ์ดภาพ)', 16);

    body.append(tabBar, card, visualBtn);
    if (activeTab === 'drama') {
      body.appendChild(h('button', {
        type: 'button',
        class: 'btn-ghost confirm-btn',
        'data-act': 'restartGuideCoach',
      }, 'ดูคำแนะนำก้าวแรกอีกครั้ง'));
    }
    if (modal?.returnTo === 'settings') {
      body.appendChild(h('button', { type: 'button', class: 'btn-ghost confirm-btn', 'data-act': 'openSettings' }, 'กลับหน้าตั้งค่า'));
    }
  } else if (activeKind === 'guideImages') {
    const total = GUIDE_PAGES.length;
    const pageIdx = Math.max(0, Math.min(total - 1, Math.floor(Number(modal?.page) || 0)));
    const page = GUIDE_PAGES[pageIdx];
    const isZoomed = Boolean(modal?.zoomed);
    titleEl.textContent = `ภาพคู่มือเจ้าหอ (${pageIdx + 1}/${total})`;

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

    const metaRow = h('div', { class: 'guide-meta-row' });
    metaRow.append(
      h('span', { class: 'guide-page-title' }, page.title),
      h('button', {
        type: 'button',
        class: isZoomed ? 'btn-sage guide-zoom-btn' : 'btn-ghost guide-zoom-btn',
        'data-act': 'toggleGuideZoom',
        'aria-pressed': String(isZoomed),
      }, isZoomed ? 'ย่อกลับ' : 'ขยายดูชัด')
    );

    const stage = h('div', {
      class: isZoomed ? 'guide-stage is-zoomed' : 'guide-stage',
      'data-guide-swipe': '1',
    });
    stage.appendChild(h('img', {
      class: 'guide-img',
      src: page.src,
      alt: page.alt,
      loading: 'eager',
      draggable: 'false',
    }));

    const navRow = h('div', { class: 'guide-nav-row' });
    navRow.append(
      h('button', {
        type: 'button',
        class: 'btn-ghost guide-nav-btn',
        'data-act': 'guidePrev',
        disabled: pageIdx <= 0,
      }, 'ก่อนหน้า'),
      h('span', { class: 'guide-nav-counter' }, `${pageIdx + 1} / ${total}`),
      h('button', {
        type: 'button',
        class: pageIdx < total - 1 ? 'btn-primary guide-nav-btn' : 'btn-sage guide-nav-btn',
        'data-act': pageIdx < total - 1 ? 'guideNext' : 'closeModal',
      }, pageIdx < total - 1 ? 'ถัดไป' : 'เข้าใจแล้ว')
    );

    body.append(
      tabBar,
      metaRow,
      stage,
      navRow,
      h('button', { type: 'button', class: 'btn-ghost confirm-btn', 'data-act': 'openGuide' }, 'กลับคู่มือช่วยเล่น')
    );
  } else if (activeKind === 'whatsNew') {
    const wn = data.whatsNew || {};
    titleEl.textContent = wn.title || `อัปเดต v${state.gameVersion}`;
    const card = h('div', { class: 'card-item' });
    for (const line of wn.highlights || []) {
      card.appendChild(h('p', { class: 'card-desc' }, `• ${line}`));
    }
    body.append(card, h('button', { type: 'button', class: 'btn-primary', 'data-act': 'closeModal' }, 'ลุยเลย'));
  }

  if (!headEl || !bodyEl) {
    if (headEl) headEl.remove();
    if (bodyEl) bodyEl.remove();
    headEl = h('div', { class: 'sheet-head' });
    bodyEl = h('div', { class: 'sheet-body' });
    sheetEl.prepend(headEl, bodyEl);
  }
  headEl.replaceChildren(titleEl, closeBtn);
  bodyEl.replaceChildren(body);

  if (!sheetEl.open) sheetEl.showModal();

  cancelSheetScrollRestore(sheetEl);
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
