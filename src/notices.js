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

export function detectInAppBrowser(ua = typeof navigator !== 'undefined' ? navigator.userAgent : '') {
  const s = String(ua || '');
  if (/Line\//i.test(s)) return 'LINE';
  if (/FBAN|FBAV|FB_IAB/i.test(s)) return 'Facebook';
  if (/Instagram/i.test(s)) return 'Instagram';
  if (/BytedanceWebview|TikTok/i.test(s)) return 'TikTok';
  return null;
}

export function initNotices(noticeBarEl, onDismiss) {
  if (!noticeBarEl) return { inApp: null };
  const appName = detectInAppBrowser();
  if (!appName) {
    noticeBarEl.hidden = true;
    document.documentElement.classList.remove('has-notice');
    document.documentElement.style.setProperty('--notice', '0px');
    return { inApp: null };
  }

  while (noticeBarEl.firstChild) noticeBarEl.removeChild(noticeBarEl.firstChild);

  const msg = document.createElement('span');
  msg.textContent = `กำลังเปิดผ่าน ${appName} แนะนำเปิดใน Safari หรือ Chrome เพื่อให้เซฟเกมไม่หาย`;

  const closeBtn = document.createElement('button');
  closeBtn.type = 'button';
  closeBtn.textContent = 'รับทราบ';
  closeBtn.addEventListener('click', () => {
    noticeBarEl.hidden = true;
    document.documentElement.classList.remove('has-notice');
    document.documentElement.style.setProperty('--notice', '0px');
    if (onDismiss) onDismiss();
  });

  noticeBarEl.append(msg, closeBtn);
  noticeBarEl.hidden = false;
  document.documentElement.classList.add('has-notice');
  requestAnimationFrame(() => {
    const h = Math.ceil(noticeBarEl.getBoundingClientRect().height || 44);
    document.documentElement.style.setProperty('--notice', `${h}px`);
  });

  return { inApp: appName };
}

/**
 * v0.3.4: Actionable update bar (no blur/backdrop-filter, >= 44x44px buttons, >= 14px font).
 * Calling onReload triggers location.reload() without clearing localStorage saves.
 */
export function hideUpdateBar(updateBarEl) {
  if (!updateBarEl) return;
  updateBarEl.hidden = true;
  document.documentElement.classList.remove('has-update-bar');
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
  return true;
}
