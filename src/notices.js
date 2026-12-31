/**
 * In-App Browser Detector (LINE / Facebook / Instagram / TikTok) & Notice Banner
 * Sets CSS custom property --notice so the 9:16 layout never overflows.
 */

/**
 * Safe version comparison helper (v0.3.3):
 * Uses strict inequality (remote !== local) instead of semver ">" so rollback
 * from a cached 1.0.0 build to 0.3.3 is detected cleanly without reload loops.
 */
export function shouldNotifyVersionChange(localVersion, remoteVersion) {
  try {
    const local = typeof localVersion === 'string' ? localVersion.trim() : '';
    const remote = typeof remoteVersion === 'string' ? remoteVersion.trim() : '';
    return Boolean(remote && local && remote !== local);
  } catch {
    return false;
  }
}

export const IN_APP_CLOUD_BANNER_MSG = 'แนะนำกดเปิดใน Chrome/Safari หรือสมัครเซฟออนไลน์เพื่อกันเซฟหายเวลาแอปเด้ง';

export function detectInAppBrowser(ua = typeof navigator !== 'undefined' ? navigator.userAgent : '') {
  const s = String(ua || '');
  if (/Line\//i.test(s)) return 'LINE';
  if (/Messenger|Orca-Android/i.test(s)) return 'Messenger';
  if (/FBAN|FBAV|FB_IAB/i.test(s)) return 'Facebook';
  if (/Instagram/i.test(s)) return 'Instagram';
  if (/BytedanceWebview|TikTok/i.test(s)) return 'TikTok';
  return null;
}

/**
 * Places where a phone may forget the dorm after the browser closes.
 * iPhone and iPad delete what a game keeps while it sits inside another website; private tabs do the same.
 */
export function getSaveRisk({ isIos = false, isFramed = false, isPrivate = false, inApp = null } = {}) {
  if (isIos && isFramed) {
    return { kind: 'framed', text: 'เปิดเกมในหน้านี้ iPhone อาจลบเซฟเมื่อปิดเบราว์เซอร์', action: 'เล่นเต็มหน้า' };
  }
  if (isPrivate) {
    return { kind: 'private', text: 'หน้านี้เป็นโหมดส่วนตัว ปิดแล้วเซฟจะหาย', action: 'กันเซฟหาย' };
  }
  if (inApp) {
    return { kind: 'inApp', text: `เปิดผ่าน ${inApp} เซฟอาจหาย`, action: 'กันเซฟหาย' };
  }
  return null;
}

/** Safari refuses private file storage in private tabs with this exact message. Anything else counts as a normal tab. */
export async function detectSafariPrivate(storage = typeof navigator !== 'undefined' ? navigator.storage : null) {
  try {
    if (typeof storage?.getDirectory !== 'function') return false;
    await storage.getDirectory();
    return false;
  } catch (err) {
    return /unknown transient reason/i.test(String(err?.message || ''));
  }
}

let topBarResizeObserver = null;
let resizeBound = false;

function syncBarHeightVar(barEl, cssVar, fallbackPx = 44) {
  if (typeof document === 'undefined') return;
  if (!barEl || barEl.hidden) {
    document.documentElement.style.setProperty(cssVar, '0px');
    return;
  }
  const rectH = barEl.getBoundingClientRect ? barEl.getBoundingClientRect().height : 0;
  const h = Math.ceil(rectH || fallbackPx);
  document.documentElement.style.setProperty(cssVar, `${h}px`);
}

function observeTopBar(barEl, cssVar, fallbackPx) {
  if (typeof window === 'undefined' || !barEl) return;
  syncBarHeightVar(barEl, cssVar, fallbackPx);
  if (typeof requestAnimationFrame === 'function') {
    requestAnimationFrame(() => syncBarHeightVar(barEl, cssVar, fallbackPx));
  }
  if (typeof ResizeObserver !== 'undefined') {
    if (!topBarResizeObserver) {
      topBarResizeObserver = new ResizeObserver(() => {
        const nb = document.getElementById('notice-bar');
        const ub = document.getElementById('update-bar');
        syncBarHeightVar(nb, '--notice', 44);
        syncBarHeightVar(ub, '--update', 56);
      });
    }
    try { topBarResizeObserver.observe(barEl); } catch {}
  }
  if (!resizeBound) {
    resizeBound = true;
    window.addEventListener('resize', () => {
      const nb = document.getElementById('notice-bar');
      const ub = document.getElementById('update-bar');
      syncBarHeightVar(nb, '--notice', 44);
      syncBarHeightVar(ub, '--update', 56);
    }, { passive: true });
  }
}

export function initNotices(noticeBarEl, { isIos = false, isFramed = false, isPrivate = false, onAction } = {}) {
  if (!noticeBarEl) return { inApp: null };
  const appName = detectInAppBrowser();
  const risk = getSaveRisk({ isIos, isFramed, isPrivate, inApp: appName });
  if (!risk) {
    noticeBarEl.hidden = true;
    document.documentElement.classList.remove('has-notice');
    document.documentElement.style.setProperty('--notice', '0px');
    return { inApp: null };
  }

  while (noticeBarEl.firstChild) noticeBarEl.removeChild(noticeBarEl.firstChild);

  const msg = document.createElement('span');
  msg.textContent = risk.text;

  const actionBtn = document.createElement('button');
  actionBtn.type = 'button';
  actionBtn.className = 'notice-bar-action';
  actionBtn.textContent = risk.action;
  actionBtn.addEventListener('click', () => onAction?.(risk.kind));

  const closeBtn = document.createElement('button');
  closeBtn.type = 'button';
  closeBtn.textContent = 'รับทราบ';
  closeBtn.addEventListener('click', () => {
    noticeBarEl.hidden = true;
    document.documentElement.classList.remove('has-notice');
    document.documentElement.style.setProperty('--notice', '0px');
  });

  const actions = document.createElement('div');
  actions.className = 'update-bar-actions';
  actions.append(actionBtn, closeBtn);
  noticeBarEl.append(msg, actions);
  noticeBarEl.hidden = false;
  document.documentElement.classList.add('has-notice');
  observeTopBar(noticeBarEl, '--notice', 44);

  return { inApp: appName };
}

/**
 * v0.3.5: Actionable update bar (no blur/backdrop-filter, >= 44x44px buttons, >= 14px font).
 * Syncs --update CSS variable so #update-bar never overlaps #hud or #notice-bar.
 */
export function hideUpdateBar(updateBarEl) {
  if (!updateBarEl) return;
  updateBarEl.hidden = true;
  document.documentElement.classList.remove('has-update-bar');
  document.documentElement.style.setProperty('--update', '0px');
}

export function showUpdateBar(updateBarEl, remoteVersion, { onReload, onDismiss } = {}) {
  if (!updateBarEl || !remoteVersion) return false;
  while (updateBarEl.firstChild) updateBarEl.removeChild(updateBarEl.firstChild);

  const msg = document.createElement('span');
  msg.className = 'update-bar-msg';
  msg.textContent = `พบรุ่นใหม่ v${String(remoteVersion).trim()}`;

  const actions = document.createElement('div');
  actions.className = 'update-bar-actions';

  const reloadBtn = document.createElement('button');
  reloadBtn.type = 'button';
  reloadBtn.className = 'update-bar-reload-btn';
  reloadBtn.textContent = 'รีโหลดอัปเดต';
  reloadBtn.addEventListener('click', () => {
    if (typeof onReload === 'function') {
      onReload();
    } else if (typeof location !== 'undefined') {
      location.reload();
    }
  });

  const closeBtn = document.createElement('button');
  closeBtn.type = 'button';
  closeBtn.className = 'update-bar-close-btn';
  closeBtn.textContent = 'ปิด';
  closeBtn.addEventListener('click', () => {
    hideUpdateBar(updateBarEl);
    if (typeof onDismiss === 'function') onDismiss();
  });

  actions.append(reloadBtn, closeBtn);
  updateBarEl.append(msg, actions);
  updateBarEl.hidden = false;
  document.documentElement.classList.add('has-update-bar');
  observeTopBar(updateBarEl, '--update', 56);
  return true;
}
