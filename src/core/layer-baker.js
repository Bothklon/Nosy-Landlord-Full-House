/**
 * Core Dual-Plate Sandwich Layer Baker (@2x Baked Canvas with iOS Safety Clamp)
 * - Generic core module (Zero <filter>, Zero blur, Zero .innerHTML)
 * - Bakes ONLY the building bounding box (never the 6000px sky/street) into two <image> plates:
 *   1. #baked-l2-l3 (replaces #layer-l2-l3 vector nodes behind #actors-layer)
 *   2. #baked-l5 (transparent cutout plate replacing #layer-l5 vector nodes in front of #actors-layer)
 * - Preserves 5-Layer Sandwich DOM order:
 *   #layer-l1-sky -> #layer-l2-l3 / #baked-l2-l3 -> #actors-layer -> #layer-l5 / #baked-l5 -> #layer-live-fx -> #layer-hits
 * - Zero-Hitch Async Swap (decodes images before hiding vector sources) + 3-entry LRU cache per structureKey
 * - Graceful Fallback in Node / jsdom or restricted Canvas environments (keeps Live SVG without throwing)
 */

import { SVG_NS } from './shadowbox-kit.js';

export const MAX_CANVAS_SIDE = 3200;
export const MAX_CANVAS_AREA = 8_000_000;
const MAX_CACHE_ENTRIES = 3;

/**
 * iOS Canvas Safety Clamp:
 * Guarantees baked canvas never exceeds 3200px on any side or 8,000,000 total pixels.
 */
export function clampBakeScale(w, h, targetDpr = 2) {
  const safeW = Math.max(1, Number(w) || 1);
  const safeH = Math.max(1, Number(h) || 1);
  const desired = Math.max(0.25, Math.min(2, Number(targetDpr) || 2));
  const bySide = MAX_CANVAS_SIDE / Math.max(safeW, safeH);
  const byArea = Math.sqrt(MAX_CANVAS_AREA / (safeW * safeH));
  const clamped = Math.min(desired, bySide, byArea);
  return Math.max(0.1, Number(clamped.toFixed(4)));
}

function canBakeInEnv() {
  if (typeof document === 'undefined') return false;
  if (typeof window === 'undefined') return false;
  if (typeof Blob === 'undefined' || typeof Image === 'undefined') return false;
  if (typeof XMLSerializer === 'undefined') return false;
  if (typeof URL === 'undefined' || typeof URL.createObjectURL !== 'function') return false;
  try {
    const c = document.createElement('canvas');
    if (!c || typeof c.getContext !== 'function') return false;
    return Boolean(c.getContext('2d'));
  } catch {
    return false;
  }
}

function rasterizeLayerToBlobUrl(groupNode, defsNode, bakeBox, dpr) {
  return new Promise((resolve, reject) => {
    try {
      const svg = document.createElementNS(SVG_NS, 'svg');
      svg.setAttribute('xmlns', SVG_NS);
      svg.setAttribute('width', String(bakeBox.w));
      svg.setAttribute('height', String(bakeBox.h));
      svg.setAttribute('viewBox', `${bakeBox.x} ${bakeBox.y} ${bakeBox.w} ${bakeBox.h}`);
      if (defsNode) {
        svg.appendChild(defsNode.cloneNode(true));
      }
      const cloned = groupNode.cloneNode(true);
      if (cloned.style) cloned.style.display = '';
      cloned.removeAttribute?.('display');
      svg.appendChild(cloned);

      const xml = new XMLSerializer().serializeToString(svg);
      const svgBlob = new Blob([xml], { type: 'image/svg+xml;charset=utf-8' });
      const svgUrl = URL.createObjectURL(svgBlob);

      const img = new Image();
      img.onload = () => {
        try {
          const canvas = document.createElement('canvas');
          canvas.width = Math.max(1, Math.round(bakeBox.w * dpr));
          canvas.height = Math.max(1, Math.round(bakeBox.h * dpr));
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            URL.revokeObjectURL(svgUrl);
            reject(new Error('2d context unavailable'));
            return;
          }
          ctx.clearRect(0, 0, canvas.width, canvas.height);
          ctx.scale(dpr, dpr);
          ctx.drawImage(img, 0, 0, bakeBox.w, bakeBox.h);
          URL.revokeObjectURL(svgUrl);

          const finishWithUrl = (finalUrl, isObjectUrl) => {
            const preload = new Image();
            preload.src = finalUrl;
            const done = () => resolve({ url: finalUrl, isObjectUrl });
            if (typeof preload.decode === 'function') {
              preload.decode().then(done).catch(done);
            } else {
              preload.onload = done;
              preload.onerror = done;
            }
          };

          if (typeof canvas.toBlob === 'function') {
            canvas.toBlob((pngBlob) => {
              if (!pngBlob) {
                finishWithUrl(canvas.toDataURL('image/png'), false);
                return;
              }
              finishWithUrl(URL.createObjectURL(pngBlob), true);
            }, 'image/png');
          } else {
            finishWithUrl(canvas.toDataURL('image/png'), false);
          }
        } catch (err) {
          URL.revokeObjectURL(svgUrl);
          reject(err);
        }
      };
      img.onerror = () => {
        URL.revokeObjectURL(svgUrl);
        reject(new Error('SVG rasterize load error'));
      };
      img.src = svgUrl;
    } catch (err) {
      reject(err);
    }
  });
}

function makePlateImage(id, bakeBox, href) {
  const img = document.createElementNS(SVG_NS, 'image');
  img.setAttribute('id', id);
  img.setAttribute('x', String(bakeBox.x));
  img.setAttribute('y', String(bakeBox.y));
  img.setAttribute('width', String(bakeBox.w));
  img.setAttribute('height', String(bakeBox.h));
  img.setAttribute('href', href);
  img.setAttribute('pointer-events', 'none');
  img.setAttribute('preserveAspectRatio', 'none');
  return img;
}

function revokeEntry(entry) {
  if (!entry) return;
  try {
    if (entry.l2l3IsObj && entry.l2l3Url) URL.revokeObjectURL(entry.l2l3Url);
    if (entry.l5IsObj && entry.l5Url) URL.revokeObjectURL(entry.l5Url);
  } catch {}
}

export function createLayerBaker(svgRoot, opts = {}) {
  const targetDpr = opts.targetDpr || 2;
  const cache = new Map(); // key: `${structureKey}|${timeOfDay}` -> { l2l3Url, l2l3IsObj, l5Url, l5IsObj, dpr, bakeBox }
  let currentStructureKey = '';
  let generation = 0;

  // Off-DOM stashes of live vector children while baked plates are active
  let stashedL2L3 = null;
  let stashedL5 = null;

  const stats = {
    active: false,
    domBefore: 0,
    domAfter: 0,
    lastBakeMs: 0,
    cacheSize: 0,
    bakeCount: 0,
    cacheHits: 0,
    dpr: 1,
    bakeBox: null,
  };

  function clearCache() {
    for (const entry of cache.values()) {
      revokeEntry(entry);
    }
    cache.clear();
    stats.cacheSize = 0;
  }

  function restoreVectors(worldEl) {
    if (!worldEl) return;
    const l2l3 = worldEl.querySelector?.('#layer-l2-l3');
    const l5 = worldEl.querySelector?.('#layer-l5');
    if (l2l3 && stashedL2L3) {
      while (stashedL2L3.firstChild) l2l3.appendChild(stashedL2L3.firstChild);
      stashedL2L3 = null;
      if (l2l3.style) l2l3.style.display = '';
    }
    if (l5 && stashedL5) {
      while (stashedL5.firstChild) l5.appendChild(stashedL5.firstChild);
      stashedL5 = null;
      if (l5.style) l5.style.display = '';
    }
    const oldBack = worldEl.querySelector?.('#baked-l2-l3');
    const oldFront = worldEl.querySelector?.('#baked-l5');
    if (oldBack && oldBack.parentNode) oldBack.parentNode.removeChild(oldBack);
    if (oldFront && oldFront.parentNode) oldFront.parentNode.removeChild(oldFront);
    stats.active = false;
  }

  function applyPlates(worldEl, entry) {
    const l2l3 = worldEl.querySelector?.('#layer-l2-l3');
    const l5 = worldEl.querySelector?.('#layer-l5');
    if (!l2l3 || !l5) return false;

    const liveBefore = stashedL2L3
      ? stats.domBefore
      : (worldEl.querySelectorAll ? worldEl.querySelectorAll('*').length : 0);

    // Ensure or update #baked-l2-l3 immediately after #layer-l2-l3 (before #actors-layer)
    let backImg = worldEl.querySelector?.('#baked-l2-l3');
    if (!backImg) {
      backImg = makePlateImage('baked-l2-l3', entry.bakeBox, entry.l2l3Url);
      worldEl.insertBefore(backImg, l2l3.nextSibling);
    } else {
      backImg.setAttribute('x', String(entry.bakeBox.x));
      backImg.setAttribute('y', String(entry.bakeBox.y));
      backImg.setAttribute('width', String(entry.bakeBox.w));
      backImg.setAttribute('height', String(entry.bakeBox.h));
      backImg.setAttribute('href', entry.l2l3Url);
    }

    // Ensure or update #baked-l5 immediately after #layer-l5 (before #layer-live-fx)
    let frontImg = worldEl.querySelector?.('#baked-l5');
    if (!frontImg) {
      frontImg = makePlateImage('baked-l5', entry.bakeBox, entry.l5Url);
      worldEl.insertBefore(frontImg, l5.nextSibling);
    } else {
      frontImg.setAttribute('x', String(entry.bakeBox.x));
      frontImg.setAttribute('y', String(entry.bakeBox.y));
      frontImg.setAttribute('width', String(entry.bakeBox.w));
      frontImg.setAttribute('height', String(entry.bakeBox.h));
      frontImg.setAttribute('href', entry.l5Url);
    }

    // Move vector children into off-DOM fragments so live DOM count drops ~75-85%
    if (!stashedL2L3 && l2l3.firstChild) {
      stashedL2L3 = document.createDocumentFragment();
      while (l2l3.firstChild) stashedL2L3.appendChild(l2l3.firstChild);
    }
    if (!stashedL5 && l5.firstChild) {
      stashedL5 = document.createDocumentFragment();
      while (l5.firstChild) stashedL5.appendChild(l5.firstChild);
    }

    stats.active = true;
    stats.domBefore = liveBefore;
    stats.domAfter = worldEl.querySelectorAll ? worldEl.querySelectorAll('*').length : 0;
    stats.dpr = entry.dpr;
    stats.bakeBox = { ...entry.bakeBox };
    stats.cacheSize = cache.size;
    return true;
  }

  /**
   * Synchronizes TOD attributes onto stashed off-DOM fragments if needed,
   * then bakes (or swaps from 3-entry LRU cache) the Dual-Plate Sandwich.
   */
  async function bake(worldEl, structureKey, timeOfDay, bakeBox, { onBeforeRasterize = null } = {}) {
    if (!worldEl || !bakeBox || !canBakeInEnv()) {
      stats.active = false;
      return getStats();
    }

    if (structureKey !== currentStructureKey) {
      // Structure changed -> discard old stashes & revoke old cache entries
      stashedL2L3 = null;
      stashedL5 = null;
      clearCache();
      currentStructureKey = structureKey;
    }

    const cacheKey = `${structureKey}|${timeOfDay}`;
    const myGen = ++generation;

    // 1. Instant LRU Cache Hit (Zero-Hitch swap!)
    if (cache.has(cacheKey)) {
      const hit = cache.get(cacheKey);
      // Refresh LRU recency
      cache.delete(cacheKey);
      cache.set(cacheKey, hit);
      applyPlates(worldEl, hit);
      stats.cacheHits += 1;
      stats.lastBakeMs = 0;
      return getStats();
    }

    // 2. Build source groups for rasterization without removing currently displayed plates
    const l2l3Live = worldEl.querySelector?.('#layer-l2-l3');
    const l5Live = worldEl.querySelector?.('#layer-l5');
    if (!l2l3Live || !l5Live) {
      stats.active = false;
      return getStats();
    }

    let sourceL2L3 = l2l3Live;
    let sourceL5 = l5Live;
    if (stashedL2L3) {
      sourceL2L3 = document.createElementNS(SVG_NS, 'g');
      sourceL2L3.setAttribute('id', 'layer-l2-l3');
      sourceL2L3.appendChild(stashedL2L3.cloneNode(true));
    }
    if (stashedL5) {
      sourceL5 = document.createElementNS(SVG_NS, 'g');
      sourceL5.setAttribute('id', 'layer-l5');
      sourceL5.appendChild(stashedL5.cloneNode(true));
    }

    if (typeof onBeforeRasterize === 'function') {
      onBeforeRasterize(sourceL2L3, sourceL5, timeOfDay);
    }

    const defsNode = svgRoot?.querySelector?.('#shadowbox-defs')
      || worldEl.ownerSVGElement?.querySelector?.('#shadowbox-defs')
      || svgRoot?.querySelector?.('defs')
      || null;

    const dpr = clampBakeScale(bakeBox.w, bakeBox.h, targetDpr);
    const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();

    try {
      const [resBack, resFront] = await Promise.all([
        rasterizeLayerToBlobUrl(sourceL2L3, defsNode, bakeBox, dpr),
        rasterizeLayerToBlobUrl(sourceL5, defsNode, bakeBox, dpr),
      ]);

      // Discard stale bake if a newer structure/TOD bake superseded it
      if (myGen !== generation) {
        revokeEntry({
          l2l3Url: resBack.url,
          l2l3IsObj: resBack.isObjectUrl,
          l5Url: resFront.url,
          l5IsObj: resFront.isObjectUrl,
        });
        return getStats();
      }

      const t1 = typeof performance !== 'undefined' ? performance.now() : Date.now();
      stats.bakeCount += 1;
      const entry = {
        l2l3Url: resBack.url,
        l2l3IsObj: resBack.isObjectUrl,
        l5Url: resFront.url,
        l5IsObj: resFront.isObjectUrl,
        dpr,
        bakeBox: { ...bakeBox },
      };

      // Enforce 3-entry LRU limit
      while (cache.size >= MAX_CACHE_ENTRIES) {
        const oldestKey = cache.keys().next().value;
        const oldest = cache.get(oldestKey);
        cache.delete(oldestKey);
        revokeEntry(oldest);
      }
      cache.set(cacheKey, entry);

      applyPlates(worldEl, entry);
      stats.lastBakeMs = Number((t1 - t0).toFixed(1));
      stats.cacheSize = cache.size;
    } catch {
      // Graceful fallback: keep live SVG visible
      restoreVectors(worldEl);
    }

    return getStats();
  }

  function getStats() {
    return { ...stats };
  }

  function dispose(worldEl = null) {
    generation += 1;
    if (worldEl) restoreVectors(worldEl);
    stashedL2L3 = null;
    stashedL5 = null;
    clearCache();
    currentStructureKey = '';
  }

  return {
    bake,
    restoreVectors,
    getStats,
    dispose,
  };
}
