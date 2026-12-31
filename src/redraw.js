/**
 * Partial & Smooth SVG Redraw Controller (Shadowbox 5-Layer + Baked Canvas @2x)
 * - Rebuilds <g id="world"> ONLY on genuine structural changes:
 *   floors count, buildingWidth, stairs, F1 amenities, rooms, room level, furniture, active resident IDs, tutorialTarget.
 * - NEVER rebuilds DOM when only timeOfDay, mood, lastClueWeek, or hiddenRevealed change;
 *   applies targeted partial patches directly on existing .who and .night-clue-badge nodes in #layer-hits.
 * - Triggers Dual-Plate Baked Canvas asynchronously via optional layerBaker (zero hitch, 3-entry LRU cache).
 */

import { createPieceCache } from './core/piece-cache.js';
import { getUnlockStatus, getCollectionProgress, getBasementDepth, getBasementItemDepth, hasActiveSecretTrait } from './engine.js';
import { syncActorAnimVisuals } from './anim.js';
import { syncRoomPetsLayer } from './pets.js';
import { syncVehiclesLayer } from './vehicles.js';
import { B1_GROUND_GAP, syncLotteryStallFx, syncWhiteEditionFx } from './theme/dorm-scenes.js';
import {
  DIM,
  floorTopY,
  floorBaseY,
  slotLeftX,
  getWorldBounds,
  getBuildingBakeBox,
  createNightClueBadge,
  renderBuildingWorld,
  syncRoomPrivacyLayer,
  applyWorldTimeOfDay,
  applyWorldSeason,
  applyShadowboxTod,
  getActorMoodClass,
  isPersonWorkingAt,
} from './art.js';

function getRoomClueText(state, roomObj) {
  if (!roomObj?.householdId || !(roomObj.lastClueWeek > 0)) return null;
  const hh = state.households?.[roomObj.householdId];
  if (!hh) return null;
  const shadyP = (hh.memberIds || [])
    .map((id) => state.persons?.[id])
    .find((p) => p && hasActiveSecretTrait(p) && !(p.secretTrait === 'secret_pet' && state.dormRules?.allowPets));
  if (!shadyP) return null;
  if (shadyP.hiddenRevealed) {
    const clueMap = {
      powder_dealer: 'สายขายแป้ง!',
      secret_gamble: 'โต๊ะบอลดึก!',
      mule_account: 'แก๊งบัญชีม้า!',
      secret_pet: 'แอบเลี้ยงสัตว์!',
      secret_roommate: 'แอบหารห้อง!',
      secret_hoarder: 'สต็อกของล้น!',
    };
    return clueMap[shadyP.secretTrait] || 'จับโป๊ะแล้ว!';
  }
  return 'น่าสงสัยดึก!';
}

export function computeStructureKey(state, tutorialTarget) {
  const floorSig = (state.floors || [])
    .map((f) => `${f.floor}:${f.slots || 0}:${f.hasStairs ? 1 : 0}:${f.hasElevator ? 1 : 0}:${f.hasKeycard ? 1 : 0}:${(f.amenities || []).join(',')}:${(f.amenityLevels || []).join(',')}`)
    .join('|');
  const roomSig = Object.values(state.rooms || {})
    .map((r) => {
      const up = r.upgrades || {};
      const upSig = `${up.thick_wall ? 1 : 0}${up.seal_door ? 1 : 0}${up.sound_floor ? 1 : 0}`;
      return `${r.id}:${r.level}:${r.householdId || ''}:${Object.values(r.furniture || {}).join(',')}:${upSig}`;
    })
    .join('|');
  const communalSig = ['B1', 'R'].map((z) => {
    const items = (state.communal?.[z] || [])
      .map((it) => `${it.id}:${getBasementItemDepth(it)}.${it.startSlot}:${it.slots}:${it.level || 1}`)
      .join(',');
    const unlocked = getUnlockStatus(state, `zone_${z}`).unlocked ? 1 : 0;
    const gapTag = z === 'B1' ? `:gap${B1_GROUND_GAP}:d${getBasementDepth(state)}` : '';
    return `${z}:${unlocked}${gapTag}:${items}`;
  }).join('|');
  const activeIds = Object.values(state.persons || {})
    .filter((p) => p.status === 'active')
    .map((p) => p.id)
    .sort()
    .join(',');
  const pp = state.prestigeProps || {};
  const legendGold = getCollectionProgress(state)?.bonuses?.legendGoldSign ? 1 : 0;
  const themeSig = `${state.buildingTheme || 'classic'}:${pp.gateArch ? 1 : 0}${pp.luckyCat ? 1 : 0}${pp.customSign ? 1 : 0}:${state.equippedTitleId || ''}:${state.customDormName || ''}:${legendGold}:roofSignV2`;
  return `${state.buildingWidth || 5}#${floorSig}#${roomSig}#${communalSig}#${themeSig}#${activeIds}#${tutorialTarget || ''}`;
}

/**
 * Low-memory Android phones and in-app browsers (Facebook/LINE) stall on full-size baked plates.
 */
export function isLiteDevice(nav = (typeof navigator !== 'undefined' ? navigator : null), inApp = false) {
  if (!nav || !/Android/i.test(String(nav.userAgent || ''))) return false;
  return Boolean(inApp) || (Number(nav.deviceMemory) || 4) <= 4;
}

/** After a change, let the tap paint first and gather quick changes into one picture. */
const REBAKE_DELAY_MS = 250;

export function createRedrawController(worldEl, { actorMotion = null, layerBaker = null, banterCtrl = null, vehicleCtrl = null } = {}) {
  let lastStructureKey = '';
  let lastTimeOfDay = '';
  let lastSeasonKey = '';
  let lastBakePromise = null;
  let plateFloors = 0; // how tall the dorm on the current picture is
  let lastSize = null; // { streetY, floors, width } of the dorm on the current picture
  let roomHits = null; // room id -> tap area node
  let bakeTimer = null;
  let bakeRun = 0;
  let lastBuild = null;
  // Reusing nodes needs a real browser DOM and a baker; anything else keeps the plain full redraw
  const pieces = layerBaker && typeof worldEl?.insertBefore === 'function' ? createPieceCache() : null;

  function findRoomNode(id) {
    const known = roomHits?.get(id);
    return known && known.isConnected !== false ? known : worldEl.querySelector(`[data-room-id="${id}"]`);
  }

  function patchDynamicVisuals(state, timeOfDay, animCtx = null) {
    if (!worldEl || typeof worldEl.querySelector !== 'function') return;

    // 1. Patch resident living papercraft poses (.paper-actor[data-pose], .who, sleep Zzz, stress FX)
    //    without touching .paper-actor transform or invalidating Baked Canvas @2x
    syncActorAnimVisuals(worldEl, state, {
      timeOfDay,
      isPaused: Boolean(animCtx?.isPaused),
      activeBanter: animCtx?.activeBanter || (banterCtrl?.getActiveBanter ? banterCtrl.getActiveBanter() : null),
      animEnabled: animCtx?.animEnabled !== false,
    });

    // 1b. Sync live room pets (#room-pets-layer inside #actors-layer) with zero rebake delta
    syncRoomPetsLayer(worldEl, state, { timeOfDay, slotLeftX, floorBaseY, DIM });

    // 1b2. Sync live room privacy / lights-off overlays (#room-privacy-layer inside #actors-layer, zero rebake)
    syncRoomPrivacyLayer(worldEl, state, timeOfDay);
    if (typeof syncLotteryStallFx === 'function') {
      syncLotteryStallFx(worldEl, state?.majorEvent?.id === 'lottery_frenzy');
    }
    if (typeof syncWhiteEditionFx === 'function') {
      syncWhiteEditionFx(worldEl, state);
    }

    // 1c. Sync live SVG vehicles (B1 parked, curb overflow + hitboxes, commute trips) with zero rebake delta
    if (vehicleCtrl) {
      vehicleCtrl.syncVehicles(state, timeOfDay);
    } else {
      syncVehiclesLayer(worldEl, state, { DIM, slotLeftX, floorTopY, bounds: getWorldBounds(state) }, { timeOfDay });
    }

    // 2. Patch .night-clue-badge on each built room in #layer-hits (never invalidates Baked plates!)
    for (const roomObj of Object.values(state.rooms || {})) {
      const roomNode = findRoomNode(roomObj.id);
      if (!roomNode || typeof roomNode.querySelector !== 'function') continue;
      const expectedText = getRoomClueText(state, roomObj);
      const existing = roomNode.querySelector('.night-clue-badge');

      if (!expectedText) {
        if (existing && typeof roomNode.removeChild === 'function') {
          roomNode.removeChild(existing);
        }
        continue;
      }

      if (existing) {
        const textNode = typeof existing.querySelector === 'function' ? existing.querySelector('text') : null;
        if (textNode && textNode.textContent !== expectedText) {
          textNode.textContent = expectedText;
        }
      } else {
        const ry = floorTopY(state, roomObj.floor);
        const rx = slotLeftX(roomObj.slot);
        const rw = (roomObj.width || 1) * DIM.slotW;
        roomNode.appendChild(createNightClueBadge(rx, ry, rw, expectedText));
      }
    }
  }

  /** Old picture stays, only new pieces are shown on top of it. */
  function setRebaking(layers, isOn) {
    for (const layer of layers || []) {
      if (isOn) layer.setAttribute('class', 'is-rebaking');
      else layer.removeAttribute('class');
    }
  }

  /** Cuts the old roof off the old picture while a taller dorm waits for its own. */
  function clipPlates(topY) {
    const svg = worldEl.ownerSVGElement;
    for (const img of [worldEl.querySelector('#baked-l2-l3'), worldEl.querySelector('#baked-l5')]) {
      if (topY === null) img?.removeAttribute('clip-path');
      else img?.setAttribute('clip-path', 'url(#plate-clip)');
    }
    if (topY === null || !svg) return;
    let rect = svg.querySelector('#plate-clip > rect');
    if (!rect) {
      const make = (tag) => svg.ownerDocument.createElementNS(svg.namespaceURI, tag);
      const clip = make('clipPath');
      clip.setAttribute('id', 'plate-clip');
      rect = clip.appendChild(make('rect'));
      for (const [name, value] of [['x', -4000], ['width', 12000], ['height', 20000]]) rect.setAttribute(name, String(value));
      svg.insertBefore(clip, svg.firstChild);
    }
    rect.setAttribute('y', String(topY));
  }

  function triggerBake(state, key, timeOfDay, delayMs = 0) {
    if (!layerBaker) return;
    clearTimeout(bakeTimer);
    bakeTimer = null;
    if (delayMs > 0) {
      lastBakePromise = new Promise((resolve) => {
        bakeTimer = setTimeout(() => {
          triggerBake(state, key, lastTimeOfDay);
          resolve(lastBakePromise);
        }, delayMs);
      });
      return;
    }
    const bakeBox = getBuildingBakeBox(state);
    lastBakePromise = layerBaker.bake(worldEl, key, timeOfDay, bakeBox, {
      onBeforeRasterize(srcL2L3, srcL5, tod) {
        applyShadowboxTod(srcL2L3, tod);
        applyShadowboxTod(srcL5, tod);
      },
    });
    if (!pieces || !lastBuild) return;
    const run = ++bakeRun;
    const build = lastBuild;
    lastBakePromise = lastBakePromise.then((stats) => {
      if (run !== bakeRun) return stats;
      pieces.setPlated(stats?.active ? build.keys : null);
      setRebaking(build.layers, false);
      plateFloors = build.floors;
      clipPlates(null);
      return stats;
    });
  }

  function rebuildWorld(state, { timeOfDay, tutorialTarget, isReset }) {
    roomHits = null;
    if (!pieces) {
      renderBuildingWorld(worldEl, state, { timeOfDay, tutorialTarget });
      return false;
    }
    // A picture still in the making shows the dorm before this change: it must not land on top
    layerBaker.dispose?.();
    if (isReset) pieces.setPlated(null); // another dorm may be loaded
    const back = worldEl.querySelector('#baked-l2-l3');
    const front = worldEl.querySelector('#baked-l5');
    const size = { floors: state.floors?.length || 0, width: state.buildingWidth || 5 };
    const isKept = Boolean(!isReset && back && front && lastSize && size.floors >= lastSize.floors && size.width === lastSize.width);
    if (!isKept) pieces.setPlated(null);
    lastBuild = renderBuildingWorld(worldEl, state, { timeOfDay, tutorialTarget, pieces, keepPlates: isKept ? [back, front] : null });
    if (isKept) {
      // A new floor pushes the ground down: move the old picture along
      const dy = lastBuild.streetY - lastSize.streetY;
      if (dy) for (const img of [back, front]) img.setAttribute('y', String(Number(img.getAttribute('y')) + dy));
      setRebaking(lastBuild.layers, true);
      if (size.floors > plateFloors) clipPlates(floorTopY(state, plateFloors));
    }
    lastBuild.floors = size.floors;
    lastSize = { ...size, streetY: lastBuild.streetY };
    roomHits = new Map(Array.from(worldEl.querySelectorAll('#layer-hits > [data-room-id]'), (n) => [n.getAttribute('data-room-id'), n]));
    return isKept;
  }

  function redraw(state, { timeOfDay = 'morning', tutorialTarget = null, seasonInfo = null, force = false, animCtx = null } = {}) {
    const key = computeStructureKey(state, tutorialTarget);
    const seasonKey = seasonInfo ? `${seasonInfo.id}:${seasonInfo.isRainy ? 1 : 0}:${seasonInfo.isFestival ? 1 : 0}` : '';
    if (force || key !== lastStructureKey) {
      const isPlateKept = rebuildWorld(state, { timeOfDay, tutorialTarget, isReset: force });
      if (seasonInfo) applyWorldSeason(worldEl, seasonInfo);
      lastStructureKey = key;
      lastTimeOfDay = timeOfDay;
      lastSeasonKey = seasonKey;
      if (actorMotion) {
        actorMotion.bindWorld(worldEl);
        actorMotion.syncActors(state, timeOfDay);
      }
      if (banterCtrl) {
        banterCtrl.bindWorld(worldEl);
      }
      if (vehicleCtrl) {
        vehicleCtrl.bindWorld(worldEl);
      }
      patchDynamicVisuals(state, timeOfDay, animCtx);
      lastBuild?.attachVectors();
      triggerBake(state, key, timeOfDay, isPlateKept ? REBAKE_DELAY_MS : 0);
      return { rebuilt: true };
    }

    if (timeOfDay !== lastTimeOfDay) {
      applyWorldTimeOfDay(worldEl, timeOfDay);
      lastTimeOfDay = timeOfDay;
      if (actorMotion) {
        actorMotion.syncActors(state, timeOfDay);
      }
      triggerBake(state, key, timeOfDay);
    }

    if (seasonInfo && seasonKey !== lastSeasonKey) {
      applyWorldSeason(worldEl, seasonInfo);
      lastSeasonKey = seasonKey;
    }

    patchDynamicVisuals(state, timeOfDay, animCtx);
    return { rebuilt: false };
  }

  function getBakeStats() {
    return layerBaker ? layerBaker.getStats() : null;
  }

  function waitForBake() {
    return lastBakePromise || Promise.resolve(getBakeStats());
  }

  function clearAllTimers() {
    // Motion is driven in rAF by actor-motion.js; only the delayed bake uses a timer
    clearTimeout(bakeTimer);
  }

  return { redraw, patchDynamicVisuals, getBakeStats, waitForBake, clearAllTimers };
}
