/**
 * UI View Layer (XSS-safe: textContent only for all dynamic strings)
 * Handles HUD, Dock, Bottom Sheet <dialog>, 6-Step Spotlight Tutorial, and Donate Lazy-Load.
 */

import {
  FURN_SLOTS,
  getGameData,
  getBuildingWidth,
  getFloorUnlockCost,
  getSideExpandCost,
  getStairCost,
  getRoomRent,
  getChoiceAvailability,
} from './engine.js';
import { createBustSvg } from './avatar.js';

const SLOT_LABELS = {
  bed: 'เตียงนอน',
  cooling: 'ความเย็น',
  decor: 'ของแต่งห้อง',
  security: 'ความปลอดภัย',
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
    body: 'มีห้องว่างแล้ว ใบสมัครจะเด้งเข้ามา แตะปุ่ม "ใบสมัคร" ด้านล่างหรือแตะห้องว่างเพื่อรับคนเข้าอยู่',
    pos: 'top',
  },
  {
    id: 'start_time',
    title: 'ขั้น 4/6: กดเดินเวลา',
    body: 'แตะปุ่มความเร็วขวาล่าง (1x / 2x / 4x) เวลาจะไหลอัตโนมัติและเก็บค่าเช่าทุก 4 สัปดาห์',
    pos: 'top',
  },
  {
    id: 'explain_hud',
    title: 'ขั้น 5/6: สองกระเป๋า & ความเสี่ยง',
    body: 'เงินสะอาดจ่ายของไม่เพิ่มเสี่ยง ส่วนซองสายเทาได้ไวแต่เพิ่ม เพ่งเล็ง และเสี่ยงโดนเพจแฉ',
    pos: 'bottom',
    hasNextBtn: true,
  },
  {
    id: 'build_f1',
    title: 'ขั้น 6/6: ติดสิ่งอำนวยความสะดวกชั้น 1',
    body: 'ชั้น 1 คือโซนส่วนกลาง แตะช่องว่างช่องใดก็ได้บนชั้น 1 เพื่อติดตู้ซักผ้าหรือตู้บะหมี่ช่วยทำเงินสะอาดรายสัปดาห์ (หรือกดเริ่มเล่นเลย)',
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

export function renderHud(hudEl, state, timeSnap, uiState) {
  clear(hudEl);
  const year = Math.floor((state.week - 1) / 4) + 1;
  const weekInMonth = ((state.week - 1) % 4) + 1;

  const row1 = h('div', { class: 'hud-row' });
  const brand = h('div', { class: 'hud-brand' });
  brand.append(
    h('span', { class: 'hud-stamp' }, 'หอนี้มีเรื่อง'),
    h('span', { class: 'hud-date' }, `ปี ${year} · ส.${weekInMonth}/4`)
  );

  const actions = h('div', { class: 'hud-actions' });
  actions.append(
    h('button', { type: 'button', class: 'hud-icon-btn', 'data-act': 'openDonate', 'aria-label': 'สนับสนุน' }, '♥'),
    h('button', { type: 'button', class: 'hud-icon-btn', 'data-act': 'openSettings', 'aria-label': 'ตั้งค่า' }, '⚙')
  );
  row1.append(brand, actions);

  const stats = h('div', {
    class: uiState.tutorialStep === 'explain_hud' ? 'hud-stats tutorial-spotlight' : 'hud-stats',
  });
  const makePill = (cls, lbl, val) => {
    const p = h('div', { class: `stat-pill ${cls}` });
    p.append(h('span', { class: 'lbl' }, lbl), h('span', { class: 'val' }, val));
    return p;
  };
  stats.append(
    makePill('clean', 'เงินสะอาด', `${state.cleanCash.toLocaleString()}`),
    makePill('dirty', 'ซองเทา', `${state.dirtyCash.toLocaleString()}`),
    makePill(state.heat >= 60 ? 'warn' : '', 'เพ่งเล็ง', `${Math.round(state.heat)}%`),
    makePill(state.pageRisk >= 60 ? 'warn' : '', 'เพจแฉ', `${Math.round(state.pageRisk)}%`)
  );

  const barWrap = h('div', { class: 'time-bar-wrap' });
  const track = h('div', { class: 'time-track' });
  const fill = h('div', { class: 'time-fill', id: 'time-progress-fill' });
  fill.style.width = `${Math.round(timeSnap.progress * 100)}%`;
  track.appendChild(fill);
  const tagText = timeSnap.autoPaused
    ? `พักอัตโนมัติ · ${TOD_LABELS[timeSnap.timeOfDay]}`
    : (timeSnap.speed === 0 ? 'หยุดเวลา' : `วัน ${timeSnap.dayOfWeek}/7 · ${TOD_LABELS[timeSnap.timeOfDay]}`);
  barWrap.append(track, h('span', { class: 'time-tag', id: 'time-tag-text' }, tagText));

  hudEl.append(row1, stats, barWrap);
}

export function updateTimeBarOnly(timeSnap) {
  const fill = document.getElementById('time-progress-fill');
  if (fill) fill.style.width = `${Math.round(timeSnap.progress * 100)}%`;
  const tag = document.getElementById('time-tag-text');
  if (tag) {
    tag.textContent = timeSnap.autoPaused
      ? `พักอัตโนมัติ · ${TOD_LABELS[timeSnap.timeOfDay]}`
      : (timeSnap.speed === 0 ? 'หยุดเวลา' : `วัน ${timeSnap.dayOfWeek}/7 · ${TOD_LABELS[timeSnap.timeOfDay]}`);
  }
}

export function renderDock(dockEl, state, timeSnap, uiState) {
  clear(dockEl);
  const vacantCount = Object.values(state.rooms || {}).filter((r) => !r.householdId).length;
  const appCount = (state.applicants || []).length;
  const localChildCount = (state.applicants || []).filter((a) => a.isLocalChild).length;
  const activePop = Object.values(state.persons || {}).filter((p) => p.status === 'active').length;

  const mkBtn = (act, title, sub, extraCls = '') => {
    const b = h('button', { type: 'button', class: extraCls, 'data-act': act });
    b.append(h('span', {}, title), h('span', { class: 'dock-sub' }, sub));
    return b;
  };

  const appSub = localChildCount > 0
    ? (vacantCount > 0 ? `${appCount} คน·ลูก ${localChildCount}` : `ลูกหลาน ${localChildCount}`)
    : (vacantCount > 0 ? `${appCount} คน` : 'ว่าง 0');

  dockEl.append(
    mkBtn('openBuilding', 'ตึก/ขยาย', `${state.floors.length}ช·${getBuildingWidth(state)}ช่อง`),
    mkBtn(
      'openApplicants',
      'ใบสมัคร',
      appSub,
      uiState.tutorialStep === 'accept_tenant' ? 'tutorial-spotlight' : ''
    ),
    mkBtn('openAlumni', 'ทะเบียนหอ', `${activePop} อยู่·${state.alumni.length} ออก`),
    mkBtn(
      'cycleSpeed',
      timeSnap.speed === 0 ? 'หยุดอยู่' : `เดิน ${timeSnap.speed}x`,
      '1·2·4·8x',
      `btn-primary ${uiState.tutorialStep === 'start_time' ? 'tutorial-spotlight' : ''}`
    )
  );
}

export function renderStageBubbles(containerEl, activeBubble) {
  clear(containerEl);
  if (!activeBubble) return;
  const btn = h('button', {
    type: 'button',
    class: 'room-bubble-btn',
    'data-act': 'openActiveBubble',
  }, `💬 ${activeBubble.label}`);
  containerEl.appendChild(btn);
}

export function spawnFloatBadge(containerEl, label, kind = 'clean', { x = null, y = null, delayMs = 0 } = {}) {
  if (!containerEl || !label) return;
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

export function renderTutorialCard(cardEl, uiState) {
  const step = TUTORIAL_STEPS.find((s) => s.id === uiState.tutorialStep);
  if (!step || uiState.modal) {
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
      const statusLabel = rel.status === 'deceased' ? 'ล่วงลับ' : 'ย้ายออกแล้ว';
      box.appendChild(h('span', { class: 'tag rel-tag' }, `${role}: ${rel.name} (${statusLabel})`));
    }
  }
  return box;
}

function buildWalletToggle(uiState) {
  const wrap = h('div', { class: 'wallet-toggle' });
  wrap.append(
    h('button', {
      type: 'button',
      class: `btn-sage ${uiState.payWallet === 'clean' ? 'active' : ''}`,
      'data-act': 'setWallet',
      'data-wallet': 'clean',
    }, 'จ่ายเงินสะอาด (เพ่งเล็ง +0)'),
    h('button', {
      type: 'button',
      class: `btn-shady ${uiState.payWallet === 'dirty' ? 'active' : ''}`,
      'data-act': 'setWallet',
      'data-wallet': 'dirty',
    }, 'จ่ายซองเทา (เพ่งเล็ง +)')
  );
  return wrap;
}

export function renderSheet(sheetEl, state, uiState) {
  const data = getGameData();
  const modal = uiState.modal;

  // Determine modal priority: pendingEvent > lifeNotice > monthlyReport > explicit uiState.modal
  let activeKind = modal?.kind || null;
  let isCenter = false;
  if (!activeKind && state.pendingEvent) {
    activeKind = 'pendingEvent';
    isCenter = true;
  } else if (!activeKind && uiState.lifeNotice) {
    activeKind = 'lifeNotice';
    isCenter = true;
  } else if (!activeKind && uiState.monthlyReport) {
    activeKind = 'monthly';
    isCenter = true;
  } else if (activeKind === 'donate' || activeKind === 'whatsNew') {
    isCenter = true;
  }

  if (!activeKind) {
    if (sheetEl.open) sheetEl.close();
    return;
  }

  sheetEl.className = isCenter ? 'center' : '';
  clear(sheetEl);

  const head = h('div', { class: 'sheet-head' });
  const titleEl = h('h2', { id: 'sheet-title' }, '');
  const closeBtn = h('button', { type: 'button', class: 'btn-ghost', 'data-act': 'closeModal', 'aria-label': 'ปิด' }, 'ปิด');
  head.append(titleEl, closeBtn);
  const body = h('div', { class: 'sheet-body' });
  sheetEl.append(head, body);

  if (activeKind === 'pendingEvent') {
    closeBtn.hidden = true;
    const ev = state.pendingEvent;
    const isArc = ev.type === 'arc';
    const isRaid = ev.type === 'police_raid';
    const isExpose = ev.type === 'page_expose';
    titleEl.textContent = isArc ? `${ev.arcTitle} (${ev.epIndex + 1}/3)` : ev.title;
    const text = isArc ? ev.episode.text : ev.text;
    const subTitle = isArc ? ev.episode.title : null;
    if (subTitle) body.appendChild(h('h3', {}, subTitle));
    body.appendChild(h('p', { class: 'card-desc' }, text));

    const choices = isArc ? ev.episode.choices : ev.choices;
    const anyAffordable = choices.some((c) => getChoiceAvailability(state, c));
    const actName = isArc
      ? 'pickArcChoice'
      : (isRaid ? 'pickRaidChoice' : (isExpose ? 'pickExposeChoice' : 'pickBubbleChoice'));
    choices.forEach((ch, idx) => {
      const canPick = anyAffordable ? getChoiceAvailability(state, ch) : idx === 0;
      const btn = h('button', {
        type: 'button',
        class: idx === 0 ? 'btn-primary' : 'btn-ghost',
        'data-act': actName,
        'data-idx': idx,
        disabled: !canPick,
      }, ch.label);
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
    titleEl.textContent = `สรุปบัญชีเดือนที่ ${r.month}`;
    const card = h('div', { class: 'card-item' });
    card.append(
      h('p', { class: 'card-desc' }, `ค่าเช่าที่เก็บได้: +${r.rentTotal.toLocaleString()} บาท`),
      h('p', { class: 'card-desc' }, `ค่าบำรุงตึกและห้อง: -${r.upkeep.toLocaleString()} บาท`),
      h('p', { class: 'card-title' }, `คงเหลือสุทธิรอบนี้: ${r.netClean >= 0 ? '+' : ''}${r.netClean.toLocaleString()} บาท`),
      h('p', { class: 'card-desc' }, `ห้องมีผู้เช่า ${r.occupiedRooms}/${r.totalRooms} ห้อง · ค้างจ่าย ${r.unpaidCount} ห้อง`)
    );
    body.append(card, h('button', { type: 'button', class: 'btn-primary', 'data-act': 'closeMonthly' }, 'รับทราบ'));
  } else if (activeKind === 'buildStairs') {
    const floorNum = modal.floor;
    const cost = getStairCost(floorNum);
    titleEl.textContent = `สร้างบันไดเชื่อมชั้น ${floorNum}`;
    body.appendChild(buildWalletToggle(uiState));
    const card = h('div', { class: 'card-item' });
    card.append(
      h('div', { class: 'card-top' }, null),
      h('p', { class: 'card-desc' }, 'ต้องสร้างบันไดเชื่อมชั้นก่อนจึงจะวางห้องพักบนชั้นนี้ได้')
    );
    card.firstChild.append(
      h('span', { class: 'card-title' }, `บันไดปูนชั้น ${floorNum}`),
      h('span', { class: 'card-cost' }, `${cost.toLocaleString()} บาท`)
    );
    card.appendChild(h('button', {
      type: 'button',
      class: 'btn-primary',
      'data-act': 'confirmBuildStairs',
      'data-floor': floorNum,
    }, 'สร้างบันได'));
    body.appendChild(card);
  } else if (activeKind === 'buildRoom') {
    titleEl.textContent = `สร้างห้องพัก ชั้น ${modal.floor} ช่อง ${modal.slot + 1}`;
    body.appendChild(buildWalletToggle(uiState));
    for (const lvl of [1, 2, 3]) {
      const tier = data.catalog.ROOM_TIERS[String(lvl)];
      const card = h('div', { class: 'card-item' });
      const top = h('div', { class: 'card-top' });
      top.append(
        h('span', { class: 'card-title' }, tier.label),
        h('span', { class: 'card-cost' }, `${tier.buildCost.toLocaleString()} บาท`)
      );
      card.append(
        top,
        h('p', { class: 'card-desc' }, `ใช้ ${tier.width} ช่อง · จุ ${tier.maxOccupants} คน · ค่าเช่าฐาน ${tier.baseRent.toLocaleString()}/ด.`),
        h('button', {
          type: 'button',
          class: 'btn-primary',
          'data-act': 'confirmBuildRoom',
          'data-floor': modal.floor,
          'data-slot': modal.slot,
          'data-level': lvl,
        }, `สร้าง ${tier.label}`)
      );
      body.appendChild(card);
    }
  } else if (activeKind === 'f1Slot') {
    const f1 = state.floors[0];
    const currentId = f1?.amenities?.[modal.slot];
    titleEl.textContent = `ชั้น 1 ส่วนกลาง · ช่อง ${modal.slot + 1}`;
    if (currentId) {
      const cur = data.catalog.F1_AMENITIES.find((a) => a.id === currentId);
      const card = h('div', { class: 'card-item' });
      card.append(
        h('span', { class: 'card-title' }, cur?.name || currentId),
        h('p', { class: 'card-desc' }, cur?.desc || 'กำลังเปิดให้บริการรายสัปดาห์')
      );
      body.appendChild(card);
    } else {
      body.appendChild(buildWalletToggle(uiState));
      for (const item of data.catalog.F1_AMENITIES) {
        const card = h('div', { class: 'card-item' });
        const top = h('div', { class: 'card-top' });
        top.append(h('span', { class: 'card-title' }, item.name), h('span', { class: 'card-cost' }, `${item.cost.toLocaleString()} บาท`));
        card.append(
          top,
          h('p', { class: 'card-desc' }, item.desc),
          h('button', {
            type: 'button',
            class: 'btn-sage',
            'data-act': 'confirmBuildF1',
            'data-slot': modal.slot,
            'data-amenity': item.id,
          }, 'ติดตั้ง')
        );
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
      titleEl.textContent = `ชั้น ${room.floor} · ห้อง Lv.${room.level}`;
      const rentBar = h('div', { class: 'tag-row' });
      rentBar.append(
        h('span', { class: 'tag' }, tier.label),
        h('span', { class: 'tag', 'data-role': 'room-rent' }, `ค่าเช่า ${getRoomRent(state, room.id).toLocaleString()}/ด.`)
      );
      body.appendChild(rentBar);
      body.appendChild(buildWalletToggle(uiState));

      if (hh) {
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
            h('div', { class: 'card-title' }, `${p.name} (${p.age} ปี)`),
            h('p', { class: 'card-desc' }, `${job ? `${job.name} (กะ${TOD_LABELS[job.shift]})` : 'วัยเรียน'} · อารมณ์ ${Math.round(p.mood)}%`)
          );
          const tags = h('div', { class: 'tag-row' });
          for (const tId of p.traits || []) {
            const tm = data.traits.traits.find((t) => t.id === tId);
            if (tm) tags.appendChild(h('span', { class: 'tag' }, tm.name));
          }
          if (p.secretTrait && p.hiddenRevealed) {
            const sm = data.traits.secretTraits.find((s) => s.id === p.secretTrait);
            tags.appendChild(h('span', { class: 'tag shady' }, `จับโป๊ะแล้ว: ${sm?.name || p.secretTrait}`));
          } else if (p.secretTrait && room.lastClueWeek > 0) {
            tags.appendChild(h('span', { class: 'tag shady' }, 'น่าสงสัย (พบเบาะแสกลางคืน)'));
          }
          info.appendChild(tags);
          const relBox = buildRelationSection(state, p, room.id);
          if (relBox) info.appendChild(relBox);
          row.append(bust, info);
          occCard.appendChild(row);
        }

        // Investigation & Shady Decision Actions
        const revealedShady = hh.memberIds
          .map((pid) => state.persons[pid])
          .find((p) => p && p.status === 'active' && p.secretTrait && p.hiddenRevealed);
        const alreadyInspected = (room.lastInspectedWeek || 0) >= state.week;

        if (revealedShady && !hh.shadyDealActive) {
          const shadyBox = h('div', { class: 'card-item' });
          shadyBox.appendChild(h('span', { class: 'card-title' }, 'จับโป๊ะสายเทาได้แล้ว เลือกทางจัดการ'));
          shadyBox.append(
            h('button', { type: 'button', class: 'btn-shady', 'data-act': 'decideShady', 'data-room-id': room.id, 'data-shady-act': 'extort' }, 'เรียกเก็บซองปิดปาก (+1,200 เทา, เพ่งเล็ง+)'),
            h('button', { type: 'button', class: 'btn-primary', 'data-act': 'decideShady', 'data-room-id': room.id, 'data-shady-act': 'evict' }, 'เชิญออกทันที (เพ่งเล็ง -6%)'),
            h('button', { type: 'button', class: 'btn-sage', 'data-act': 'decideShady', 'data-room-id': room.id, 'data-shady-act': 'report' }, 'แจ้งสายตรวจ (+1,000, เพ่งเล็ง -14%)')
          );
          occCard.appendChild(shadyBox);
        } else if (revealedShady && hh.shadyDealActive) {
          occCard.appendChild(h('p', { class: 'card-desc' }, 'สถานะ: กำลังเก็บซองปิดปากรายสัปดาห์จากห้องนี้'));
        }

        const actRow = h('div', { class: 'wallet-toggle' });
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
        occCard.appendChild(actRow);
        body.appendChild(occCard);
      } else {
        const vacCard = h('div', { class: 'card-item' });
        vacCard.append(
          h('span', { class: 'card-title' }, 'ห้องว่างพร้อมรับผู้เช่า'),
          h('p', { class: 'card-desc' }, `มีใบสมัครรอคัดเลือก ${state.applicants.length} คน`),
          h('button', { type: 'button', class: 'btn-primary', 'data-act': 'openApplicants', 'data-room-id': room.id }, 'เลือกผู้เช่าเข้าห้องนี้')
        );
        body.appendChild(vacCard);
      }

      // Upgrade Lv.1 -> Lv.2 -> Lv.3
      const nextTier = data.catalog.ROOM_TIERS[String(room.level + 1)];
      if (nextTier) {
        const upCard = h('div', { class: 'card-item' });
        const top = h('div', { class: 'card-top' });
        top.append(h('span', { class: 'card-title' }, `ขยายเป็น ${nextTier.label}`), h('span', { class: 'card-cost' }, `${nextTier.upgradeCost.toLocaleString()} บาท`));
        upCard.append(
          top,
          h('p', { class: 'card-desc' }, `ใช้ ${nextTier.width} ช่อง · จุ ${nextTier.maxOccupants} คน · ค่าเช่าฐาน ${nextTier.baseRent.toLocaleString()}/ด.`),
          h('button', { type: 'button', class: 'btn-sage', 'data-act': 'confirmUpgradeRoom', 'data-room-id': room.id }, 'ขยายห้อง')
        );
        body.appendChild(upCard);
      }

      // Furniture by FURN_SLOTS (Single Source of Truth)
      for (const slot of FURN_SLOTS) {
        const installedId = room.furniture?.[slot];
        const items = data.catalog.FURNITURE.filter((f) => f.slot === slot);
        const fCard = h('div', { class: 'card-item' });
        fCard.appendChild(h('span', { class: 'card-title' }, `เฟอร์นิเจอร์: ${SLOT_LABELS[slot] || slot}`));
        for (const it of items) {
          const isInstalled = installedId === it.id;
          const row = h('div', { class: 'card-top' });
          row.append(
            h('span', { class: 'card-desc' }, `${it.name} (${it.desc})`),
            h('button', {
              type: 'button',
              class: isInstalled ? 'btn-ghost' : 'btn-primary',
              'data-act': 'confirmBuyFurn',
              'data-room-id': room.id,
              'data-furn-id': it.id,
              disabled: isInstalled,
            }, isInstalled ? 'ติดแล้ว' : `${it.cost.toLocaleString()}`)
          );
          fCard.appendChild(row);
        }
        body.appendChild(fCard);
      }
    }
  } else if (activeKind === 'building') {
    const floorCost = getFloorUnlockCost(state);
    const sideCost = getSideExpandCost(state);
    const curW = getBuildingWidth(state);
    titleEl.textContent = `โครงสร้างตึก (${state.floors.length} ชั้น · ${curW} ช่อง/ชั้น)`;
    body.appendChild(buildWalletToggle(uiState));

    const floorCard = h('div', { class: 'card-item' });
    const floorTop = h('div', { class: 'card-top' });
    floorTop.append(
      h('span', { class: 'card-title' }, `ต่อเติมชั้น ${state.floors.length + 1}`),
      h('span', { class: 'card-cost' }, `${floorCost.toLocaleString()} บาท`)
    );
    floorCard.append(
      floorTop,
      h('p', { class: 'card-desc' }, `เพิ่มพื้นที่ ${curW} ช่องใหม่ ต่อสูงขึ้นได้ไม่จำกัดชั้น`),
      h('button', { type: 'button', class: 'btn-primary', 'data-act': 'confirmBuildFloor' }, 'สร้างชั้นใหม่')
    );

    const sideCard = h('div', { class: 'card-item' });
    const sideTop = h('div', { class: 'card-top' });
    sideTop.append(
      h('span', { class: 'card-title' }, `ขยายด้านข้างเป็น ${curW + 1} ช่อง/ชั้น`),
      h('span', { class: 'card-cost' }, `${sideCost.toLocaleString()} บาท`)
    );
    sideCard.append(
      sideTop,
      h('p', { class: 'card-desc' }, 'เพิ่ม +1 ช่องให้ครบทุกชั้นพร้อมกัน (รวมชั้น 1 ส่วนกลาง) ไม่จำกัดความกว้าง'),
      h('button', { type: 'button', class: 'btn-sage', 'data-act': 'confirmExpandWidth' }, 'ขยายความกว้าง +1 ช่อง')
    );

    body.append(floorCard, sideCard);
  } else if (activeKind === 'applicants') {
    const vacantRooms = Object.values(state.rooms).filter((r) => !r.householdId);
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
        bust.appendChild(createBustSvg(app.look, 'main', false));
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
        if (app.isLocalChild) {
          info.appendChild(h('p', { class: 'card-desc' }, `รอห้องว่างอีก ${weeksLeft} สัปดาห์`));
        }
        if (app.publicHint) {
          info.appendChild(h('p', { class: 'card-desc' }, `หมายเหตุ: ${app.publicHint}`));
        }
        const tags = h('div', { class: 'tag-row' });
        if (app.isLocalChild) {
          tags.appendChild(h('span', { class: 'tag local-child' }, 'ลูกหลานในหอ'));
        }
        for (const tId of app.traits || []) {
          const tm = data.traits.traits.find((t) => t.id === tId);
          if (tm) tags.appendChild(h('span', { class: 'tag' }, tm.name));
        }
        info.appendChild(tags);
        row.append(bust, info);
        const btnRow = h('div', { class: 'wallet-toggle' });
        btnRow.append(
          h('button', {
            type: 'button',
            class: 'btn-sage',
            'data-act': 'acceptApplicant',
            'data-app-id': app.id,
            'data-room-id': targetRoomId || '',
            disabled: !targetRoomId,
          }, targetRoomId ? 'รับเข้าห้อง' : 'ต่อ/สร้างห้องก่อน'),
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
  } else if (activeKind === 'alumni') {
    titleEl.textContent = 'ทะเบียนศิษย์เก่า & บันทึกหอ';
    const statCard = h('div', { class: 'card-item' });
    statCard.append(
      h('span', { class: 'card-title' }, 'สถิติวงจรชีวิต'),
      h('p', { class: 'card-desc' }, `แต่งงาน ${state.stats.marriages} · เกิดใหม่ ${state.stats.births} · อายุ 20 แยกเช่า ${state.stats.age20RentedLocal} · ถึงแก่กรรม ${state.stats.passedAway}`)
    );
    body.appendChild(statCard);

    if (state.alumni.length > 0) {
      const aCard = h('div', { class: 'card-item' });
      aCard.appendChild(h('span', { class: 'card-title' }, `ทำเนียบศิษย์เก่า (${state.alumni.length})`));
      for (const al of state.alumni.slice(0, 12)) {
        aCard.appendChild(h('p', { class: 'card-desc' }, `• ${al.name} (${al.ageAtExit} ปี) — ${al.summary}`));
      }
      body.appendChild(aCard);
    }

    const logCard = h('div', { class: 'card-item' });
    logCard.appendChild(h('span', { class: 'card-title' }, 'บันทึกล่าสุด'));
    for (const lg of (state.logs || []).slice(0, 12)) {
      logCard.appendChild(h('p', { class: 'card-desc' }, `[ส.${lg.week}] ${lg.text}`));
    }
    body.appendChild(logCard);
  } else if (activeKind === 'settings') {
    titleEl.textContent = `ตั้งค่า & ย้ายเซฟ (v${state.gameVersion})`;
    const saveCard = h('div', { class: 'card-item' });
    saveCard.append(
      h('span', { class: 'card-title' }, 'รหัสย้ายเครื่อง (NLFH1.)'),
      h('button', { type: 'button', class: 'btn-sage', 'data-act': 'copySaveCode' }, 'คัดลอกรหัสย้ายเซฟ'),
      h('input', { type: 'text', id: 'import-code-input', placeholder: 'วางรหัส NLFH1.... ที่นี่' }),
      h('button', { type: 'button', class: 'btn-primary', 'data-act': 'importSaveCode' }, 'นำเข้าเซฟ')
    );
    body.append(
      saveCard,
      h('button', { type: 'button', class: 'btn-ghost', 'data-act': 'openWhatsNew' }, 'มีอะไรใหม่ (What\'s New)'),
      h('button', { type: 'button', class: 'btn-ghost', 'data-act': 'restartTutorial' }, 'ดูบทสอน 6 ขั้นซ้ำ'),
      h('button', { type: 'button', class: 'btn-ghost', 'data-act': 'resetGame' }, 'เริ่มเกมใหม่ทั้งหมด')
    );
  } else if (activeKind === 'donate') {
    titleEl.textContent = 'สนับสนุนผู้พัฒนา';
    const card = h('div', { class: 'card-item' });
    card.appendChild(h('p', { class: 'card-desc' }, 'เกมนี้เล่นฟรีไม่มีโฆษณา ถ้าชอบหอนี้มีเรื่อง สแกนเลี้ยงกาแฟได้ครับ'));
    // Lazy-load donate QR only when modal opens
    const img = h('img', {
      class: 'donate-img',
      src: './assets/donate-qr.jpg',
      alt: 'QR สนับสนุนผู้พัฒนา',
      loading: 'lazy',
    });
    card.appendChild(img);
    body.appendChild(card);
  } else if (activeKind === 'whatsNew') {
    const wn = data.whatsNew || {};
    titleEl.textContent = wn.title || `อัปเดต v${state.gameVersion}`;
    const card = h('div', { class: 'card-item' });
    for (const line of wn.highlights || []) {
      card.appendChild(h('p', { class: 'card-desc' }, `• ${line}`));
    }
    body.append(card, h('button', { type: 'button', class: 'btn-primary', 'data-act': 'closeModal' }, 'ลุยเลย'));
  }

  if (!sheetEl.open) sheetEl.showModal();
}
