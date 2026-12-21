/**
 * In-App Browser Detector (LINE / Facebook / Instagram / TikTok) & Notice Banner
 * Sets CSS custom property --notice so the 9:16 layout never overflows.
 */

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
