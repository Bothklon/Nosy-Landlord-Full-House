/**
 * Supabase Cloud Save Client (Pure Vanilla JS ES Module + native fetch)
 * - Zero external SDK / CDN dependencies (offline-first, no-build, PlayDeck-safe)
 * - Reuses existing NLFH1. transfer format via save.js (never adds required fields to NLFH1.)
 * - Zero RNG mutation, AbortController timeout (~9s), safe try/catch everywhere
 * - Never logs passwords or tokens to console
 */

import { CLOUD_CONFIG } from './cloud-config.js';
import {
  GAME_VERSION,
  WEEKS_PER_YEAR,
  DEFAULT_DORM_NAME,
  getDormDisplayName,
} from './engine.js';
import { exportSaveCode } from './save.js';

export const AUTH_STORAGE_KEY = 'bothklon_auth_v1';
export const CLOUD_TIMEOUT_MS = 9000;
export const KEEPALIVE_MAX_BYTES = 60000;
export const AUTO_SYNC_MONTH_INTERVAL_MS = 90000;
export const AUTO_SYNC_HIDE_INTERVAL_MS = 30000;
export const MANUAL_SYNC_INTERVAL_MS = 10000;
// Must stay listed in Supabase Auth > URL Configuration > Redirect URLs
export const PASSWORD_RESET_REDIRECT_URL = 'https://bothklon.github.io/Nosy-Landlord-Full-House/';
export const RECOVERY_LINK_EXPIRED_MSG = 'ลิงก์ตั้งรหัสผ่านใหม่หมดอายุหรือถูกใช้ไปแล้ว กรุณากดลืมรหัสผ่านเพื่อขอลิงก์ใหม่ แล้วใช้ลิงก์จากอีเมลฉบับล่าสุด';
export const CLOUD_NOT_CONFIGURED_MSG = 'ยังไม่เปิดเชื่อมต่อเซิร์ฟเวอร์เซฟออนไลน์ เล่นและบันทึกในเครื่องได้ตามปกติ';

function getSafeStorage(customStorage) {
  if (customStorage && typeof customStorage.getItem === 'function' && typeof customStorage.setItem === 'function') {
    return customStorage;
  }
  try {
    if (typeof localStorage !== 'undefined' && localStorage && typeof localStorage.getItem === 'function') {
      return localStorage;
    }
  } catch {}
  return null;
}

function getFetchImpl(customFetch) {
  if (typeof customFetch === 'function') return customFetch;
  if (typeof fetch === 'function') return fetch;
  return null;
}

function resolveConfig(overrideConfig) {
  const runtimeOverride = (typeof globalThis !== 'undefined' && globalThis.__NLFH_CLOUD_CONFIG_OVERRIDE__ && typeof globalThis.__NLFH_CLOUD_CONFIG_OVERRIDE__ === 'object')
    ? globalThis.__NLFH_CLOUD_CONFIG_OVERRIDE__
    : null;
  const src = (overrideConfig && typeof overrideConfig === 'object') ? overrideConfig : runtimeOverride;
  if (!src) return CLOUD_CONFIG;
  return {
    url: typeof src.url === 'string' ? src.url : CLOUD_CONFIG.url,
    publishableKey: typeof src.publishableKey === 'string' ? src.publishableKey : CLOUD_CONFIG.publishableKey,
    gameId: typeof src.gameId === 'string' && src.gameId ? src.gameId : CLOUD_CONFIG.gameId,
    maxSaveChars: Number.isFinite(Number(src.maxSaveChars)) && Number(src.maxSaveChars) > 0
      ? Math.floor(Number(src.maxSaveChars))
      : CLOUD_CONFIG.maxSaveChars,
  };
}

function normalizeBaseUrl(url) {
  return String(url || '').trim().replace(/\/+$/, '');
}

export function isCloudConfigured(overrideConfig = null) {
  const cfg = resolveConfig(overrideConfig);
  const base = normalizeBaseUrl(cfg.url);
  const key = String(cfg.publishableKey || '').trim();
  return Boolean(base && /^https?:\/\//i.test(base) && key);
}

export function buildSavePreviewMeta(state, appVersion = GAME_VERSION) {
  const week = Math.max(1, Math.floor(Number(state?.week) || 1));
  const year = Math.max(1, Math.floor((week - 1) / WEEKS_PER_YEAR) + 1);
  const cash = Math.round(Number(state?.cash) || 0);
  let dormName = DEFAULT_DORM_NAME;
  try {
    dormName = getDormDisplayName(state) || DEFAULT_DORM_NAME;
  } catch {
    dormName = String(state?.customDormName || DEFAULT_DORM_NAME);
  }
  return {
    dormName: String(dormName || DEFAULT_DORM_NAME),
    year,
    week,
    cash,
    version: String(appVersion || state?.gameVersion || GAME_VERSION),
  };
}

export function isStarterEmptyDorm(state) {
  if (!state || typeof state !== 'object') return true;
  const week = Math.max(1, Math.floor(Number(state.week) || 1));
  const hasRooms = Object.keys(state.rooms || {}).length > 0;
  const hasStairs = (state.floors || []).some((f) => f && Number(f.floor) >= 2 && Boolean(f.hasStairs));
  return week === 1 && !hasRooms && !hasStairs;
}

export function decideSaveConflict(localState, cloudRecord) {
  const localMeta = buildSavePreviewMeta(localState);
  if (!cloudRecord || typeof cloudRecord !== 'object' || !cloudRecord.save_code) {
    return {
      status: 'cloud_empty',
      recommended: 'upload_local',
      localMeta,
      cloudMeta: null,
    };
  }
  const cloudWeek = Math.max(1, Math.floor(Number(cloudRecord.save_week) || 1));
  const cloudYear = Math.max(1, Math.floor(Number(cloudRecord.save_year) || (Math.floor((cloudWeek - 1) / WEEKS_PER_YEAR) + 1)));
  const cloudMeta = {
    dormName: String(cloudRecord.dorm_name || DEFAULT_DORM_NAME),
    year: cloudYear,
    week: cloudWeek,
    cash: Math.round(Number(cloudRecord.cash) || 0),
    version: String(cloudRecord.app_version || ''),
    updatedAt: typeof cloudRecord.updated_at === 'string' ? cloudRecord.updated_at : '',
  };
  const starterLocal = isStarterEmptyDorm(localState);
  const cloudHasProgress = cloudWeek > 1 || cloudMeta.dormName !== DEFAULT_DORM_NAME || cloudMeta.cash !== 18500;
  return {
    status: 'conflict',
    recommended: (starterLocal && cloudHasProgress) ? 'use_cloud' : 'choose',
    localMeta,
    cloudMeta,
  };
}

export function translateCloudError(rawMsg = '', status = 0) {
  const s = String(rawMsg || '').toLowerCase();
  if (s.includes('not_configured') || s.includes('not configured')) {
    return CLOUD_NOT_CONFIGURED_MSG;
  }
  if (s.includes('save_too_large') || s.includes('max_save_chars')) {
    return 'ข้อมูลเซฟมีขนาดใหญ่เกิน 600,000 ตัวอักษร ยังอัปขึ้นคลาวด์ไม่ได้ แนะนำเก็บสำรองรหัสย้ายเครื่อง NLFH1. ไว้ก่อน';
  }
  if (s.includes('abort') || s.includes('timeout') || s.includes('timed out')) {
    return 'เชื่อมต่อเซิร์ฟเวอร์นานเกินกำหนด กรุณาลองใหม่อีกครั้ง (เซฟในเครื่องยังปลอดภัย)';
  }
  if (s.includes('failed to fetch') || s.includes('network') || s.includes('offline') || status === 0 && s) {
    if (s.includes('invalid login') || s.includes('invalid_grant')) {
      return 'อีเมลหรือรหัสผ่านไม่ถูกต้อง กรุณาตรวจสอบแล้วลองใหม่';
    }
    if (s.includes('failed to fetch') || s.includes('network') || s.includes('offline') || s.includes('load failed')) {
      return 'เชื่อมต่อเน็ตไม่ได้ชั่วคราว ระบบยังคงบันทึกเซฟในเครื่องให้ตามปกติ';
    }
  }
  if (s.includes('invalid login credentials') || s.includes('invalid_credentials') || s.includes('invalid_grant')) {
    return 'อีเมลหรือรหัสผ่านไม่ถูกต้อง กรุณาตรวจสอบแล้วลองใหม่';
  }
  if (s.includes('email not confirmed') || s.includes('email_not_confirmed')) {
    return 'ยังไม่ได้ยืนยันอีเมล กรุณาเปิดกล่องจดหมายเพื่อกดลิงก์ยืนยันบัญชีก่อนเข้าสู่ระบบ';
  }
  if (s.includes('user already registered') || s.includes('already been registered') || s.includes('already exists') || s.includes('user_already_exists')) {
    return 'อีเมลนี้ถูกสมัครใช้งานแล้ว กรุณาสลับไปหน้าเข้าสู่ระบบหรือกดลืมรหัสผ่าน';
  }
  if (s.includes('password should be at least') || s.includes('weak_password') || s.includes('at least 6')) {
    return 'รหัสผ่านต้องมีอย่างน้อย 6 ตัวอักษร';
  }
  if (s.includes('unable to validate email') || s.includes('invalid email') || s.includes('email_address_invalid')) {
    return 'รูปแบบอีเมลไม่ถูกต้อง กรุณาตรวจสอบอีกครั้ง';
  }
  if (s.includes('rate limit') || status === 429) {
    return 'ส่งคำขอถี่เกินไป กรุณารอสักครู่แล้วลองใหม่อีกครั้ง';
  }
  if (status === 401 || s.includes('jwt expired') || s.includes('session_expired')) {
    return 'เซสชันหมดอายุ กรุณาเข้าสู่ระบบใหม่อีกครั้ง';
  }
  if (status >= 500) {
    return 'เซิร์ฟเวอร์ขัดข้องชั่วคราว ระบบยังคงบันทึกเซฟในเครื่องให้ตามปกติ';
  }
  return 'ไม่สามารถเชื่อมต่อเซฟออนไลน์ได้ในขณะนี้ ระบบยังคงบันทึกเซฟในเครื่องให้ตามปกติ';
}

export function loadAuthSession(customStorage = null) {
  const store = getSafeStorage(customStorage);
  if (!store) return null;
  try {
    const raw = store.getItem(AUTH_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return null;
    const accessToken = typeof parsed.accessToken === 'string' ? parsed.accessToken : '';
    const refreshToken = typeof parsed.refreshToken === 'string' ? parsed.refreshToken : '';
    const userId = typeof parsed.userId === 'string' ? parsed.userId : '';
    if (!accessToken || !userId) return null;
    return {
      accessToken,
      refreshToken,
      userId,
      email: typeof parsed.email === 'string' ? parsed.email : '',
      expiresAt: Number.isFinite(Number(parsed.expiresAt)) ? Number(parsed.expiresAt) : 0,
    };
  } catch {
    return null;
  }
}

export function saveAuthSession(session, customStorage = null) {
  const store = getSafeStorage(customStorage);
  if (!store || !session || typeof session !== 'object') return false;
  try {
    const payload = {
      accessToken: String(session.accessToken || ''),
      refreshToken: String(session.refreshToken || ''),
      userId: String(session.userId || ''),
      email: String(session.email || ''),
      expiresAt: Number.isFinite(Number(session.expiresAt)) ? Number(session.expiresAt) : 0,
    };
    store.setItem(AUTH_STORAGE_KEY, JSON.stringify(payload));
    return true;
  } catch {
    return false;
  }
}

export function clearAuthSession(customStorage = null) {
  const store = getSafeStorage(customStorage);
  if (!store) return;
  try {
    store.removeItem(AUTH_STORAGE_KEY);
  } catch {}
}

function parseSessionPayload(data, fallbackEmail = '', nowMs = Date.now()) {
  const src = data?.session && typeof data.session === 'object' ? data.session : data;
  const accessToken = typeof src?.access_token === 'string' ? src.access_token : '';
  const refreshToken = typeof src?.refresh_token === 'string' ? src.refresh_token : '';
  const userObj = src?.user || data?.user || null;
  const userId = typeof userObj?.id === 'string' ? userObj.id : '';
  if (!accessToken || !userId) return null;
  let expiresAt = 0;
  if (Number.isFinite(Number(src?.expires_at)) && Number(src.expires_at) > 0) {
    const rawExp = Number(src.expires_at);
    expiresAt = rawExp > 1e12 ? rawExp : rawExp * 1000;
  } else if (Number.isFinite(Number(src?.expires_in)) && Number(src.expires_in) > 0) {
    expiresAt = nowMs + (Number(src.expires_in) * 1000);
  } else {
    expiresAt = nowMs + (3600 * 1000);
  }
  return {
    accessToken,
    refreshToken,
    userId,
    email: typeof userObj?.email === 'string' ? userObj.email : String(fallbackEmail || ''),
    expiresAt,
  };
}

async function fetchJsonWithTimeout(url, init = {}, opts = {}) {
  const fetchImpl = getFetchImpl(opts.fetchImpl);
  if (!fetchImpl) {
    return { ok: false, status: 0, data: null, errorCode: 'NETWORK', errorMessage: 'network unavailable' };
  }
  const timeoutMs = Number.isFinite(Number(opts.timeoutMs)) && Number(opts.timeoutMs) > 0
    ? Number(opts.timeoutMs)
    : CLOUD_TIMEOUT_MS;
  const hasAbort = typeof AbortController === 'function';
  const controller = hasAbort ? new AbortController() : null;
  let timer = null;
  try {
    if (controller) {
      timer = setTimeout(() => {
        try { controller.abort(); } catch {}
      }, timeoutMs);
    }
    const fetchOpts = { ...init };
    if (controller && !fetchOpts.keepalive) {
      fetchOpts.signal = controller.signal;
    }
    const res = await fetchImpl(url, fetchOpts);
    const status = Number(res?.status || 0);
    let data = null;
    let rawText = '';
    try {
      rawText = typeof res?.text === 'function' ? await res.text() : '';
      if (rawText) {
        try {
          data = JSON.parse(rawText);
        } catch {
          data = null;
        }
      }
    } catch {
      data = null;
    }
    if (res?.ok) {
      return { ok: true, status, data };
    }
    const errRaw = data?.error_description || data?.msg || data?.message || data?.error || rawText || `HTTP ${status}`;
    return { ok: false, status, data, errorCode: data?.error_code || data?.code || `HTTP_${status}`, errorMessage: String(errRaw) };
  } catch (err) {
    const name = String(err?.name || '');
    const msg = name === 'AbortError' ? 'timeout' : String(err?.message || 'network error');
    return { ok: false, status: 0, data: null, errorCode: name === 'AbortError' ? 'TIMEOUT' : 'NETWORK', errorMessage: msg };
  } finally {
    if (timer !== null) clearTimeout(timer);
  }
}

function validateEmailPassword(email, password) {
  const cleanEmail = String(email || '').trim().toLowerCase();
  const cleanPass = String(password || '');
  if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    return { ok: false, error: 'รูปแบบอีเมลไม่ถูกต้อง กรุณาตรวจสอบอีกครั้ง' };
  }
  if (cleanPass.length < 6) {
    return { ok: false, error: 'รหัสผ่านต้องมีอย่างน้อย 6 ตัวอักษร' };
  }
  return { ok: true, email: cleanEmail, password: cleanPass };
}

export async function signUp(email, password, opts = {}) {
  const cfg = resolveConfig(opts.config);
  if (!isCloudConfigured(cfg)) {
    return { ok: false, code: 'NOT_CONFIGURED', error: CLOUD_NOT_CONFIGURED_MSG };
  }
  const check = validateEmailPassword(email, password);
  if (!check.ok) return { ok: false, code: 'INVALID_INPUT', error: check.error };

  const base = normalizeBaseUrl(cfg.url);
  const res = await fetchJsonWithTimeout(`${base}/auth/v1/signup`, {
    method: 'POST',
    headers: {
      apikey: cfg.publishableKey,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ email: check.email, password: check.password }),
  }, opts);

  if (!res.ok) {
    return { ok: false, code: res.errorCode, error: translateCloudError(res.errorMessage, res.status) };
  }

  const nowMs = typeof opts.nowFn === 'function' ? opts.nowFn() : Date.now();
  const session = parseSessionPayload(res.data, check.email, nowMs);
  if (session) {
    saveAuthSession(session, opts.storage);
    return {
      ok: true,
      needsEmailConfirm: false,
      session,
      message: 'สมัครบัญชีและเข้าสู่ระบบเรียบร้อย',
    };
  }
  return {
    ok: true,
    needsEmailConfirm: true,
    session: null,
    message: 'สมัครบัญชีแล้ว กรุณาตรวจกล่องจดหมายอีเมลเพื่อยืนยันบัญชีก่อนเข้าสู่ระบบ',
  };
}

export async function signIn(email, password, opts = {}) {
  const cfg = resolveConfig(opts.config);
  if (!isCloudConfigured(cfg)) {
    return { ok: false, code: 'NOT_CONFIGURED', error: CLOUD_NOT_CONFIGURED_MSG };
  }
  const check = validateEmailPassword(email, password);
  if (!check.ok) return { ok: false, code: 'INVALID_INPUT', error: check.error };

  const base = normalizeBaseUrl(cfg.url);
  const res = await fetchJsonWithTimeout(`${base}/auth/v1/token?grant_type=password`, {
    method: 'POST',
    headers: {
      apikey: cfg.publishableKey,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ email: check.email, password: check.password }),
  }, opts);

  if (!res.ok) {
    return { ok: false, code: res.errorCode, error: translateCloudError(res.errorMessage, res.status) };
  }

  const nowMs = typeof opts.nowFn === 'function' ? opts.nowFn() : Date.now();
  const session = parseSessionPayload(res.data, check.email, nowMs);
  if (!session) {
    return { ok: false, code: 'INVALID_SESSION', error: 'ไม่สามารถอ่านข้อมูลการเข้าสู่ระบบได้ กรุณาลองใหม่' };
  }
  saveAuthSession(session, opts.storage);
  return { ok: true, session, message: 'เข้าสู่ระบบเรียบร้อย' };
}

export async function refreshSession(opts = {}) {
  const cfg = resolveConfig(opts.config);
  if (!isCloudConfigured(cfg)) {
    return { ok: false, code: 'NOT_CONFIGURED', error: CLOUD_NOT_CONFIGURED_MSG };
  }
  const current = opts.session || loadAuthSession(opts.storage);
  if (!current || !current.refreshToken) {
    clearAuthSession(opts.storage);
    return { ok: false, code: 'SESSION_EXPIRED', error: translateCloudError('session_expired', 401) };
  }

  const base = normalizeBaseUrl(cfg.url);
  const res = await fetchJsonWithTimeout(`${base}/auth/v1/token?grant_type=refresh_token`, {
    method: 'POST',
    headers: {
      apikey: cfg.publishableKey,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ refresh_token: current.refreshToken }),
  }, opts);

  if (!res.ok) {
    if (res.status === 400 || res.status === 401) {
      clearAuthSession(opts.storage);
    }
    return { ok: false, code: 'SESSION_EXPIRED', error: translateCloudError(res.errorMessage, res.status || 401) };
  }

  const nowMs = typeof opts.nowFn === 'function' ? opts.nowFn() : Date.now();
  const nextSession = parseSessionPayload(res.data, current.email, nowMs);
  if (!nextSession) {
    clearAuthSession(opts.storage);
    return { ok: false, code: 'SESSION_EXPIRED', error: translateCloudError('session_expired', 401) };
  }
  saveAuthSession(nextSession, opts.storage);
  return { ok: true, session: nextSession };
}

export async function signOut(opts = {}) {
  const cfg = resolveConfig(opts.config);
  const current = opts.session || loadAuthSession(opts.storage);
  if (isCloudConfigured(cfg) && current?.accessToken) {
    try {
      const base = normalizeBaseUrl(cfg.url);
      await fetchJsonWithTimeout(`${base}/auth/v1/logout`, {
        method: 'POST',
        headers: {
          apikey: cfg.publishableKey,
          Authorization: `Bearer ${current.accessToken}`,
        },
      }, { ...opts, timeoutMs: 4000 });
    } catch {
      // Best-effort remote logout; always clear local session regardless
    }
  }
  clearAuthSession(opts.storage);
  return { ok: true, message: 'ออกจากระบบแล้ว (เซฟในเครื่องยังคงอยู่ครบ)' };
}

export async function requestPasswordReset(email, opts = {}) {
  const cfg = resolveConfig(opts.config);
  if (!isCloudConfigured(cfg)) {
    return { ok: false, code: 'NOT_CONFIGURED', error: CLOUD_NOT_CONFIGURED_MSG };
  }
  const cleanEmail = String(email || '').trim().toLowerCase();
  if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    return { ok: false, code: 'INVALID_INPUT', error: 'กรุณากรอกอีเมลให้ถูกต้องก่อนกดลืมรหัสผ่าน' };
  }
  const base = normalizeBaseUrl(cfg.url);
  const res = await fetchJsonWithTimeout(`${base}/auth/v1/recover?redirect_to=${encodeURIComponent(PASSWORD_RESET_REDIRECT_URL)}`, {
    method: 'POST',
    headers: {
      apikey: cfg.publishableKey,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ email: cleanEmail }),
  }, opts);

  if (!res.ok) {
    return { ok: false, code: res.errorCode, error: translateCloudError(res.errorMessage, res.status) };
  }
  return { ok: true, message: 'ส่งลิงก์ตั้งรหัสผ่านใหม่ไปที่อีเมลแล้ว กรุณาตรวจกล่องจดหมาย' };
}

// Reads the URL hash that Supabase appends after a password reset link is opened.
// Returns null when the hash is unrelated to password recovery.
export function parseRecoveryHash(hash, nowMs = Date.now()) {
  const raw = String(hash || '').replace(/^#/, '');
  if (!raw) return null;
  const params = new URLSearchParams(raw);
  if (params.get('error_code') || params.get('error')) {
    return { status: 'error', error: RECOVERY_LINK_EXPIRED_MSG };
  }
  if (params.get('type') !== 'recovery') return null;
  const accessToken = params.get('access_token') || '';
  if (!accessToken) return { status: 'error', error: RECOVERY_LINK_EXPIRED_MSG };
  const expiresIn = Number(params.get('expires_in'));
  return {
    status: 'ok',
    accessToken,
    refreshToken: params.get('refresh_token') || '',
    expiresAt: nowMs + (Number.isFinite(expiresIn) && expiresIn > 0 ? expiresIn : 3600) * 1000,
  };
}

export async function updatePasswordWithRecovery(password, confirmPassword, recovery, opts = {}) {
  const cfg = resolveConfig(opts.config);
  if (!isCloudConfigured(cfg)) {
    return { ok: false, code: 'NOT_CONFIGURED', error: CLOUD_NOT_CONFIGURED_MSG };
  }
  if (!recovery?.accessToken) {
    return { ok: false, code: 'RECOVERY_EXPIRED', error: RECOVERY_LINK_EXPIRED_MSG };
  }
  const nextPassword = String(password || '');
  if (nextPassword.length < 6) {
    return { ok: false, code: 'INVALID_INPUT', error: 'รหัสผ่านต้องมีอย่างน้อย 6 ตัวอักษร' };
  }
  if (nextPassword !== String(confirmPassword || '')) {
    return { ok: false, code: 'INVALID_INPUT', error: 'รหัสผ่านทั้งสองช่องไม่ตรงกัน กรุณากรอกใหม่' };
  }
  const base = normalizeBaseUrl(cfg.url);
  const res = await fetchJsonWithTimeout(`${base}/auth/v1/user`, {
    method: 'PUT',
    headers: {
      apikey: cfg.publishableKey,
      Authorization: `Bearer ${recovery.accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ password: nextPassword }),
  }, opts);

  if (!res.ok) {
    if (res.errorCode === 'same_password') {
      return { ok: false, code: 'SAME_PASSWORD', error: 'รหัสนี้คือรหัสผ่านเดิมของบัญชี ใช้เข้าสู่ระบบได้เลย หรือตั้งรหัสอื่นที่ต่างจากเดิม' };
    }
    if (res.status === 401 || res.status === 403) {
      return { ok: false, code: 'RECOVERY_EXPIRED', error: RECOVERY_LINK_EXPIRED_MSG };
    }
    return { ok: false, code: res.errorCode, error: translateCloudError(res.errorMessage, res.status) };
  }

  const user = res.data?.user || res.data;
  const session = typeof user?.id === 'string' && user.id ? {
    accessToken: recovery.accessToken,
    refreshToken: recovery.refreshToken || '',
    userId: user.id,
    email: typeof user.email === 'string' ? user.email : '',
    expiresAt: recovery.expiresAt || 0,
  } : null;
  if (session) saveAuthSession(session, opts.storage);
  return { ok: true, session, message: 'ตั้งรหัสผ่านใหม่เรียบร้อย' };
}

async function runAuthedRequest(requestFn, opts = {}) {
  const cfg = resolveConfig(opts.config);
  if (!isCloudConfigured(cfg)) {
    return { ok: false, code: 'NOT_CONFIGURED', error: CLOUD_NOT_CONFIGURED_MSG };
  }
  let session = opts.session || loadAuthSession(opts.storage);
  if (!session || !session.accessToken) {
    return { ok: false, code: 'NOT_SIGNED_IN', error: 'ยังไม่ได้เข้าสู่ระบบเซฟออนไลน์' };
  }

  const nowMs = typeof opts.nowFn === 'function' ? opts.nowFn() : Date.now();
  if (session.expiresAt > 0 && (session.expiresAt - nowMs) < 60000 && session.refreshToken) {
    const refreshed = await refreshSession({ ...opts, session, config: cfg });
    if (refreshed.ok) {
      session = refreshed.session;
    } else if (refreshed.code === 'SESSION_EXPIRED') {
      return refreshed;
    }
  }

  let res = await requestFn(session, cfg);
  if (!res.ok && res.status === 401 && session.refreshToken) {
    const refreshed = await refreshSession({ ...opts, session, config: cfg });
    if (!refreshed.ok) {
      return { ok: false, code: 'SESSION_EXPIRED', error: translateCloudError('session_expired', 401) };
    }
    session = refreshed.session;
    res = await requestFn(session, cfg);
  }
  return { ...res, session };
}

export async function fetchCloudSave(opts = {}) {
  const res = await runAuthedRequest(async (session, cfg) => {
    const base = normalizeBaseUrl(cfg.url);
    const gameIdEnc = encodeURIComponent(cfg.gameId);
    const url = `${base}/rest/v1/game_saves?game_id=eq.${gameIdEnc}&select=save_code,app_version,save_year,save_week,dorm_name,cash,updated_at&limit=1`;
    return fetchJsonWithTimeout(url, {
      method: 'GET',
      headers: {
        apikey: cfg.publishableKey,
        Authorization: `Bearer ${session.accessToken}`,
        Accept: 'application/json',
      },
    }, opts);
  }, opts);

  if (!res.ok) {
    return {
      ok: false,
      code: res.code || res.errorCode || 'FETCH_FAILED',
      error: res.error || translateCloudError(res.errorMessage, res.status),
    };
  }
  const rows = Array.isArray(res.data) ? res.data : [];
  return { ok: true, record: rows[0] || null, session: res.session };
}

function getUtf8ByteLength(str) {
  const s = String(str || '');
  if (typeof TextEncoder === 'function') {
    return new TextEncoder().encode(s).length;
  }
  return s.length;
}

export async function uploadCloudSave(payload, opts = {}) {
  const cfg = resolveConfig(opts.config);
  if (!isCloudConfigured(cfg)) {
    return { ok: false, code: 'NOT_CONFIGURED', error: CLOUD_NOT_CONFIGURED_MSG };
  }

  let saveCode = '';
  let appVersion = GAME_VERSION;
  let saveYear = 1;
  let saveWeek = 1;
  let dormName = DEFAULT_DORM_NAME;
  let cash = 0;

  if (payload && typeof payload === 'object' && typeof payload.save_code === 'string') {
    saveCode = payload.save_code;
    appVersion = String(payload.app_version || GAME_VERSION);
    saveWeek = Math.max(1, Math.floor(Number(payload.save_week) || 1));
    saveYear = Math.max(1, Math.floor(Number(payload.save_year) || (Math.floor((saveWeek - 1) / WEEKS_PER_YEAR) + 1)));
    dormName = String(payload.dorm_name || DEFAULT_DORM_NAME);
    cash = Math.round(Number(payload.cash) || 0);
  } else if (payload && typeof payload === 'object') {
    const meta = buildSavePreviewMeta(payload);
    saveCode = exportSaveCode(payload);
    appVersion = meta.version;
    saveYear = meta.year;
    saveWeek = meta.week;
    dormName = meta.dormName;
    cash = meta.cash;
  } else {
    return { ok: false, code: 'INVALID_PAYLOAD', error: 'ไม่พบข้อมูลเซฟสำหรับอัปโหลด' };
  }

  if (saveCode.length > cfg.maxSaveChars) {
    return {
      ok: false,
      code: 'SAVE_TOO_LARGE',
      error: translateCloudError('save_too_large', 413),
    };
  }

  const wantKeepalive = Boolean(opts.keepalive);
  const res = await runAuthedRequest(async (session, activeCfg) => {
    const base = normalizeBaseUrl(activeCfg.url);
    const url = `${base}/rest/v1/game_saves?on_conflict=user_id,game_id`;
    // Intentionally omit updated_at so the database trigger owns the server timestamp
    const bodyObj = {
      user_id: session.userId,
      game_id: activeCfg.gameId,
      save_code: saveCode,
      app_version: appVersion,
      save_year: saveYear,
      save_week: saveWeek,
      dorm_name: dormName,
      cash,
    };
    const bodyJson = JSON.stringify(bodyObj);
    const useKeepalive = wantKeepalive && getUtf8ByteLength(bodyJson) < KEEPALIVE_MAX_BYTES;
    return fetchJsonWithTimeout(url, {
      method: 'POST',
      keepalive: useKeepalive,
      headers: {
        apikey: activeCfg.publishableKey,
        Authorization: `Bearer ${session.accessToken}`,
        'Content-Type': 'application/json',
        Prefer: 'resolution=merge-duplicates,return=representation',
      },
      body: bodyJson,
    }, opts);
  }, opts);

  if (!res.ok) {
    return {
      ok: false,
      code: res.code || res.errorCode || 'UPLOAD_FAILED',
      error: res.error || translateCloudError(res.errorMessage, res.status),
    };
  }
  const rows = Array.isArray(res.data) ? res.data : [];
  return {
    ok: true,
    record: rows[0] || null,
    session: res.session,
    message: 'บันทึกขึ้นคลาวด์เรียบร้อย',
  };
}

export async function deleteCloudSave(opts = {}) {
  const res = await runAuthedRequest(async (session, cfg) => {
    const base = normalizeBaseUrl(cfg.url);
    const uidEnc = encodeURIComponent(session.userId);
    const gameIdEnc = encodeURIComponent(cfg.gameId);
    const url = `${base}/rest/v1/game_saves?user_id=eq.${uidEnc}&game_id=eq.${gameIdEnc}`;
    return fetchJsonWithTimeout(url, {
      method: 'DELETE',
      headers: {
        apikey: cfg.publishableKey,
        Authorization: `Bearer ${session.accessToken}`,
      },
    }, opts);
  }, opts);

  if (!res.ok) {
    return {
      ok: false,
      code: res.code || res.errorCode || 'DELETE_FAILED',
      error: res.error || translateCloudError(res.errorMessage, res.status),
    };
  }
  return { ok: true, message: 'ลบเซฟบนคลาวด์เรียบร้อย (เซฟในเครื่องยังคงอยู่)' };
}

/**
 * Quota-safe auto-sync controller:
 * - Never auto-uploads until armed (after conflict check / user choice)
 * - Enforces >= 90s gap on month-end, >= 30s gap on page hide (only when dirty), >= 10s gap on manual click
 */
export function createCloudAutoSyncController({
  monthIntervalMs = AUTO_SYNC_MONTH_INTERVAL_MS,
  hideIntervalMs = AUTO_SYNC_HIDE_INTERVAL_MS,
  manualIntervalMs = MANUAL_SYNC_INTERVAL_MS,
  nowFn = () => Date.now(),
} = {}) {
  let armed = false;
  let dirty = false;
  let inFlight = false;
  let lastUploadTs = 0;
  let lastSyncedAt = '';

  return {
    isArmed: () => armed,
    isDirty: () => dirty,
    isInFlight: () => inFlight,
    getLastSyncedAt: () => lastSyncedAt,
    getLastUploadTs: () => lastUploadTs,
    arm() {
      armed = true;
    },
    disarm() {
      armed = false;
      dirty = false;
    },
    markDirty() {
      dirty = true;
    },
    canUpload(reason = 'manual') {
      const now = nowFn();
      if (inFlight) return { allowed: false, reason: 'in_flight', waitSec: 1 };
      const elapsed = lastUploadTs > 0 ? (now - lastUploadTs) : Infinity;
      if (reason === 'manual') {
        if (elapsed < manualIntervalMs) {
          return { allowed: false, reason: 'throttled', waitSec: Math.max(1, Math.ceil((manualIntervalMs - elapsed) / 1000)) };
        }
        return { allowed: true, reason: 'ok', waitSec: 0 };
      }
      if (!armed) return { allowed: false, reason: 'not_armed', waitSec: 0 };
      if (reason === 'month_end') {
        if (elapsed < monthIntervalMs) {
          return { allowed: false, reason: 'throttled', waitSec: Math.max(1, Math.ceil((monthIntervalMs - elapsed) / 1000)) };
        }
        return { allowed: true, reason: 'ok', waitSec: 0 };
      }
      if (reason === 'hide') {
        if (!dirty) return { allowed: false, reason: 'no_changes', waitSec: 0 };
        if (elapsed < hideIntervalMs) {
          return { allowed: false, reason: 'throttled', waitSec: Math.max(1, Math.ceil((hideIntervalMs - elapsed) / 1000)) };
        }
        return { allowed: true, reason: 'ok', waitSec: 0 };
      }
      return { allowed: false, reason: 'unknown', waitSec: 0 };
    },
    beginUpload() {
      inFlight = true;
    },
    finishUpload(ok, syncedAtIso = '') {
      inFlight = false;
      if (ok) {
        const now = nowFn();
        lastUploadTs = now;
        dirty = false;
        lastSyncedAt = syncedAtIso || new Date(now).toISOString();
      }
    },
  };
}
