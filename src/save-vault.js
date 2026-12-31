/**
 * Save vault: a second, slow-to-forget home for dorms next to the localStorage save.
 * - Keeps the latest copy of every dorm (one per seed), so a new game or another tab never erases an old one
 * - When a dorm jumps back in time, the furthest copy stays under its own key
 * - Pure rules on top (testable in Node), a tiny IndexedDB store below; every failure is silent and harmless
 */

export const VAULT_DB = 'nlfh_vault_v1';
const VAULT_STORE = 'dorms';
export const VAULT_MAX = 10;
const PUT_GAP_MS = 5000;
const OPEN_TIMEOUT_MS = 1500;

const num = (v) => (Number.isFinite(Number(v)) ? Number(v) : 0);

/** Small label card around a raw save string. Null for broken saves and for dorms nobody has started yet. */
export function describeSave(raw, savedAt = 0) {
  if (typeof raw !== 'string' || !raw) return null;
  let s;
  try { s = JSON.parse(raw); } catch { return null; }
  if (!s || typeof s !== 'object' || Array.isArray(s)) return null;
  const rooms = Object.keys(s.rooms || {}).length;
  const week = Math.max(1, Math.floor(num(s.week)));
  if (week <= 1 && rooms === 0) return null;
  const seed = String(num(s.seed) >>> 0);
  return {
    key: seed, seed, week, rooms, savedAt: num(savedAt),
    cash: Math.round(num(s.cash)),
    name: typeof s.customDormName === 'string' ? s.customDormName : '',
    raw,
  };
}

/** What to write so that `rec` is stored without losing a further copy of the same dorm. */
export function planPut(records, rec, max = VAULT_MAX) {
  const all = new Map((records || []).map((r) => [r.key, r]));
  const puts = [];
  const prev = all.get(rec.key);
  if (prev && prev.week > rec.week) {
    const farKey = `${rec.seed}:far`;
    const far = all.get(farKey);
    if (!far || far.week <= prev.week) puts.push({ ...prev, key: farKey });
  }
  puts.push(rec);
  puts.forEach((r) => all.set(r.key, r));
  // Too many: the smallest dorms go first, never the one just written
  const dels = [...all.values()]
    .filter((r) => r.key !== rec.key)
    .sort((a, b) => a.week - b.week || a.savedAt - b.savedAt)
    .slice(0, Math.max(0, all.size - max))
    .map((r) => r.key);
  return { puts: puts.filter((r) => !dels.includes(r.key)), dels };
}

/** The copy to open at start: only when the save is gone, or when it fell behind the same dorm. */
export function pickBootCopy(currentRaw, records) {
  const list = (records || []).filter((r) => r && !String(r.key).includes(':'));
  if (!currentRaw) return list.sort((a, b) => b.savedAt - a.savedAt)[0] || null;
  const now = describeSave(currentRaw);
  if (!now) return null;
  const same = list.find((r) => r.key === now.key);
  return same && same.week > now.week ? same : null;
}

/** Dorms the player can bring back, newest first, without the one already open. */
export function listRestorable(records, currentRaw) {
  const now = describeSave(currentRaw);
  return (records || [])
    .filter((r) => r && r.raw && !(now && r.seed === now.seed && r.week <= now.week))
    .sort((a, b) => b.savedAt - a.savedAt);
}

/** A dorm travels to the game's own page in the part of the link that is never sent to a server. */
const MOVE_HASH = '#dorm=';
const MOVE_MAX = 60000;

export function buildMoveUrl(pageUrl, code = '') {
  const base = String(pageUrl).split('#')[0];
  const part = code ? `${MOVE_HASH}${encodeURIComponent(code)}` : '';
  return part.length <= MOVE_MAX ? { url: base + part, hasDorm: Boolean(part) } : { url: base, hasDorm: false };
}

export function readMoveCode(hash) {
  const s = String(hash || '');
  if (!s.startsWith(MOVE_HASH)) return null;
  try { return decodeURIComponent(s.slice(MOVE_HASH.length)); } catch { return null; }
}

/** Notices when another tab wrote the save after this one did. */
export function createWriteGuard(read) {
  let last = null;
  const get = () => { try { return read(); } catch { return null; } };
  return {
    note() { last = get(); },
    isForeign() {
      const raw = get();
      return Boolean(raw) && last !== null && raw !== last;
    },
  };
}

function createIdbStore() {
  let opening = null;
  const open = () => {
    if (opening) return opening;
    opening = new Promise((resolve) => {
      const timer = setTimeout(() => resolve(null), OPEN_TIMEOUT_MS);
      const done = (db) => { clearTimeout(timer); resolve(db); };
      try {
        const req = indexedDB.open(VAULT_DB, 1);
        req.onupgradeneeded = () => req.result.createObjectStore(VAULT_STORE, { keyPath: 'key' });
        req.onsuccess = () => {
          const db = req.result;
          // Phones may drop the connection in the background: open again next time
          db.onclose = () => { opening = null; };
          db.onversionchange = () => { db.close(); opening = null; };
          done(db);
        };
        req.onerror = () => done(null);
        req.onblocked = () => done(null);
      } catch {
        done(null);
      }
    });
    return opening;
  };
  /** One transaction reads, plans and writes, so two tabs cannot step on each other. */
  const run = async (mode, plan) => {
    const db = await open();
    if (!db) { opening = null; return null; }
    return new Promise((resolve) => {
      let out = null;
      const timer = setTimeout(() => resolve(null), OPEN_TIMEOUT_MS);
      const done = (v) => { clearTimeout(timer); resolve(v); };
      try {
        const tx = db.transaction(VAULT_STORE, mode);
        const store = tx.objectStore(VAULT_STORE);
        const req = store.getAll();
        req.onsuccess = () => {
          out = req.result || [];
          if (!plan) return;
          const { puts, dels } = plan(out);
          dels.forEach((k) => store.delete(k));
          puts.forEach((r) => store.put(r));
        };
        tx.oncomplete = () => done(out);
        tx.onerror = () => done(null);
        tx.onabort = () => done(null);
      } catch {
        opening = null;
        done(null);
      }
    });
  };
  return {
    all: async () => (await run('readonly')) || [],
    update: async (plan) => Boolean(await run('readwrite', plan)),
  };
}

export function createSaveVault({ store = createIdbStore(), nowFn = () => Date.now() } = {}) {
  let lastPut = 0;
  let timer = null;
  let pendingRead = null;
  const put = async (raw, savedAt = nowFn()) => {
    const rec = describeSave(raw, savedAt);
    if (!rec) return false;
    try {
      return await store.update((all) => planPut(all, rec));
    } catch {
      return false;
    }
  };
  const flush = () => {
    if (timer) clearTimeout(timer);
    timer = null;
    const read = pendingRead;
    pendingRead = null;
    if (!read) return Promise.resolve(false);
    lastPut = nowFn();
    let raw = null;
    try { raw = read(); } catch {}
    return put(raw);
  };
  return {
    put,
    flush,
    /** Called on every save; copies at most once per few seconds. `read` returns the raw save. */
    mirror(read) {
      pendingRead = read;
      if (timer) return;
      const wait = Math.max(0, PUT_GAP_MS - (nowFn() - lastPut));
      timer = setTimeout(flush, wait);
    },
    async list() {
      try { return await store.all(); } catch { return []; }
    },
  };
}
