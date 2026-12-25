/**
 * Room Pets (4 Types) & Soi 9 Alley Mascots (2 Front-of-Dorm Locals) — v0.3.16
 * - Pure flat papercut SVG (Zero .innerHTML, Zero <filter>, Zero blur, Zero emojis)
 * - Zero RNG mutation: pet type is 100% deterministic from fnv1a hash (except arc_duck_noise -> white_duck)
 * - Zero Baked Canvas rebake: room pets live in #actors-layer (#room-pets-layer),
 *   alley mascots live in #layer-live-fx (#alley-mascots-layer), hitboxes live in #layer-hits.
 */

import { el } from './core/scene-kit.js';
import { fnv1a } from './rng.js';
import { getRoomCurtainState } from './engine.js';

export const ROOM_PET_TYPES = Object.freeze(['orange_cat', 'tiny_dog', 'rabbit', 'white_duck']);

export const ROOM_PET_LABELS = Object.freeze({
  orange_cat: 'แมวส้ม',
  tiny_dog: 'น้องหมาตัวจิ๋ว',
  rabbit: 'กระต่าย',
  white_duck: 'เป็ดขาว',
});

export const ALLEY_MASCOTS = Object.freeze([
  {
    id: 'mascot_cat',
    kind: 'orange_cat',
    name: 'แมวส้มอ้วนหน้าหอ',
    side: 'left',
    quips: [
      'เจ้าส้มหน้าหอทำเสียงครืดเบา ๆ แล้วกลิ้งโชว์พุง ลูกบ้านเดินผ่านยิ้มตามกันทั้งแถว!',
      'ลูบคางเจ้าส้มไปสองที มันมองหน้าเหมือนจะบอกว่า "ค่าเช่าเดือนนี้เก็บครบนะเจ้านาย"',
      'เจ้าส้มกระโดดมานั่งเฝ้าหน้าซุ้มประตูเหมือน รปภ. กะเช้า อารมณ์ตึกดีขึ้นเลย!',
      'เจ้าส้มสะบัดหางฟู ๆ ต้อนรับแขกหน้าซอย 9 เรียกสายตาคนเดินผ่านได้เพียบ',
    ],
  },
  {
    id: 'mascot_dog',
    kind: 'alley_dog',
    name: 'หมาซอยนอนตากแดด',
    side: 'right',
    quips: [
      'เจ้าตูบซอย 9 กระดิกหางดุ๊กดิ๊กจนฝุ่นฟุตบาทฟุ้ง ลูกบ้านเห็นแล้วใจฟู!',
      'เกาพุงเจ้าตูบหน้าหอ มันทำตาพริ้มพร้อมเห่าทักทายไรเดอร์อย่างเป็นมิตร',
      'เจ้าตูบช่วยนั่งเฝ้าหน้าตึกให้ฟรีไม่คิดค่าแรง อารมณ์ลูกบ้านทั้งหอดีขึ้น!',
      'เจ้าตูบซอย 9 พลิกตัวตากแดดโชว์ความชิล สมฉายาเจ้าถิ่นประจำซอยตัวจริง',
    ],
  },
]);

/**
 * Pure deterministic resolver for a room's visible pet (NEVER mutates RNG or state).
 * Returns null if the room has no pet to display, else:
 * { petType, label, mode: 'peek' | 'chill', source: 'duck_arc' | 'secret_pet' | 'pet_condo', sleeping }
 */
export function resolveRoomPetInfo(state, roomObj, timeOfDay = 'morning') {
  if (!state || !roomObj || !roomObj.householdId) return null;
  const hh = state.households?.[roomObj.householdId];
  if (!hh || !Array.isArray(hh.memberIds) || hh.memberIds.length === 0) return null;

  const members = hh.memberIds
    .map((id) => state.persons?.[id])
    .filter((p) => p && p.status === 'active');
  if (members.length === 0) return null;

  const allowPets = Boolean(state.dormRules?.allowPets);
  const hasPetCondo = roomObj.furniture?.pet === 'pet_condo';
  const petOwner = members.find((p) => p.secretTrait === 'secret_pet') || null;
  const isDuckArcRoom = Boolean(
    (state.activeArc?.arcId === 'arc_duck_noise' && state.activeArc?.roomId === roomObj.id)
    || (state.pendingEvent?.arcId === 'arc_duck_noise' && state.pendingEvent?.roomId === roomObj.id)
  );

  if (!isDuckArcRoom && !petOwner && !hasPetCondo) return null;

  let petType = 'orange_cat';
  let source = 'pet_condo';
  let mode = 'chill';

  if (isDuckArcRoom) {
    petType = 'white_duck';
    source = 'duck_arc';
    mode = allowPets ? 'chill' : 'peek';
  } else if (petOwner) {
    const idx = fnv1a(`${roomObj.id}:${petOwner.id}`) % ROOM_PET_TYPES.length;
    petType = ROOM_PET_TYPES[idx];
    source = 'secret_pet';
    mode = allowPets ? 'chill' : 'peek';
  } else if (hasPetCondo) {
    // Condo without secret_pet: friendly cat/pet lounging on condo (never treated as rule violation)
    petType = allowPets
      ? ROOM_PET_TYPES[fnv1a(`${roomObj.id}:condo`) % ROOM_PET_TYPES.length]
      : 'orange_cat';
    source = 'pet_condo';
    mode = 'chill';
  }

  const sleeping = mode === 'chill' && timeOfDay === 'night';
  return {
    petType,
    label: ROOM_PET_LABELS[petType] || 'แมวส้ม',
    mode,
    source,
    sleeping,
  };
}

function drawOrangeCat(g, { scale = 1, sleeping = false, peek = false } = {}) {
  const wrap = el('g', { transform: `scale(${scale})` });
  if (peek) {
    // Layered paper-cut peeking head & ears (zero dark outline)
    wrap.appendChild(el('path', {
      d: 'M-7.8 3.2 L-8.8 -7.8 L-1.8 -3.8 L4.2 -3.8 L11.2 -7.8 L10.2 3.2 Z',
      fill: '#0E1A2E',
      opacity: 0.22,
    }));
    wrap.appendChild(el('path', {
      d: 'M-9 2 L-10 -9.5 L-3 -5.2 L3 -5.2 L10 -9.5 L9 2 Z',
      fill: '#E88C3A',
    }));
    wrap.appendChild(el('polygon', { points: '-8.4,-3.8 -8.8,-7.6 -4.6,-5', fill: '#F5B4BA' }));
    wrap.appendChild(el('polygon', { points: '8.4,-3.8 8.8,-7.6 4.6,-5', fill: '#F5B4BA' }));
    wrap.appendChild(el('ellipse', { cx: 0, cy: 0.8, rx: 4.5, ry: 2.2, fill: '#FFF4DE' }));
    wrap.appendChild(el('circle', { cx: -3.5, cy: -1.6, r: 1.4, fill: '#14233C' }));
    wrap.appendChild(el('circle', { cx: 3.5, cy: -1.6, r: 1.4, fill: '#14233C' }));
    wrap.appendChild(el('circle', { cx: -3.9, cy: -2.1, r: 0.45, fill: '#FFFDF7' }));
    wrap.appendChild(el('circle', { cx: 3.1, cy: -2.1, r: 0.45, fill: '#FFFDF7' }));
    wrap.appendChild(el('polygon', { points: '0,-0.2 -1.6,1.6 1.6,1.6', fill: '#D95C66' }));
    g.appendChild(wrap);
    return;
  }
  // 1. Offset cardstock backing shadow
  wrap.appendChild(el('ellipse', { cx: 1.2, cy: 1.4, rx: 10.6, ry: 7.4, fill: '#0E1A2E', opacity: 0.22 }));
  wrap.appendChild(el('circle', { cx: -4.8, cy: -5.6, r: 6.2, fill: '#0E1A2E', opacity: 0.22 }));
  // 2. Layered tail (darker ginger cardstock)
  wrap.appendChild(el('path', {
    class: 'pet-tail',
    d: 'M8 1 Q16.5 -4 14 -11.5',
    fill: 'none',
    stroke: '#C96D24',
    'stroke-width': 3.4,
    'stroke-linecap': 'round',
  }));
  // 3. Stacked chubby body: darker lower haunch + main ginger + cream belly + tabby stripes
  wrap.appendChild(el('ellipse', { cx: 0.5, cy: 0.8, rx: 10.6, ry: 7.4, fill: '#C96D24' }));
  wrap.appendChild(el('ellipse', { cx: 0, cy: 0, rx: 10.4, ry: 7.2, fill: '#E88C3A' }));
  wrap.appendChild(el('ellipse', { cx: -1, cy: 2.4, rx: 5.8, ry: 3.8, fill: '#FFF4DE' }));
  wrap.appendChild(el('path', { d: 'M-2.2 -6.2v3.2M1.8 -6.4v3.4M5.4 -5.2v2.8', stroke: '#B85915', 'stroke-width': 1.5, 'stroke-linecap': 'round' }));
  // 4. Stacked ears (ginger outer + soft pastel pink inner) & head with cream highlight
  wrap.appendChild(el('polygon', { points: '-11.5,-10.5 -11.2,-17.5 -5.8,-12.6', fill: '#DF7F2E' }));
  wrap.appendChild(el('polygon', { points: '-0.8,-10.5 -1.1,-17.5 -6.2,-12.6', fill: '#DF7F2E' }));
  wrap.appendChild(el('polygon', { points: '-10.4,-11.5 -10.3,-15.5 -7.2,-12.6', fill: '#F5B4BA' }));
  wrap.appendChild(el('polygon', { points: '-1.9,-11.5 -2,-15.5 -5,-12.6', fill: '#F5B4BA' }));
  wrap.appendChild(el('circle', { cx: -6, cy: -7, r: 6.3, fill: '#F29F4E' }));
  wrap.appendChild(el('path', { d: 'M-9.5 -11.5 Q-6 -13.2 -2.5 -11.5', fill: 'none', stroke: '#FFFDF7', 'stroke-width': 1.1, 'stroke-linecap': 'round', opacity: 0.58 }));
  // Warm cream muzzle + expressive eyes + coral nose
  wrap.appendChild(el('ellipse', { cx: -6, cy: -4.4, rx: 3.4, ry: 2.2, fill: '#FFF4DE' }));
  if (sleeping) {
    wrap.appendChild(el('path', { d: 'M-9.5 -7.2q1.8 1.8 3.6 0M-5 -7.2q1.8 1.8 3.6 0', fill: 'none', stroke: '#14233C', 'stroke-width': 1.35, 'stroke-linecap': 'round' }));
  } else {
    wrap.appendChild(el('circle', { cx: -8.2, cy: -7.6, r: 1.25, fill: '#14233C' }));
    wrap.appendChild(el('circle', { cx: -3.8, cy: -7.6, r: 1.25, fill: '#14233C' }));
    wrap.appendChild(el('circle', { cx: -8.6, cy: -8, r: 0.42, fill: '#FFFDF7' }));
    wrap.appendChild(el('circle', { cx: -4.2, cy: -8, r: 0.42, fill: '#FFFDF7' }));
  }
  wrap.appendChild(el('polygon', { points: '-6,-5.8 -7.3,-4.4 -4.7,-4.4', fill: '#D95C66' }));
  g.appendChild(wrap);
}

function drawTinyDog(g, { scale = 1, sleeping = false, peek = false, alley = false } = {}) {
  const bodyCol = alley ? '#D6A86C' : '#F2D29B';
  const shadeCol = alley ? '#B5844A' : '#D4AE70';
  const earCol = alley ? '#8C582B' : '#B5743A';
  const snoutCol = alley ? '#FFF3DA' : '#FFF9EB';
  const wrap = el('g', { transform: `scale(${scale})` });
  if (peek) {
    wrap.appendChild(el('ellipse', { cx: 1.2, cy: -0.8, rx: 7.6, ry: 6, fill: '#0E1A2E', opacity: 0.22 }));
    wrap.appendChild(el('ellipse', { cx: -7.5, cy: -1.8, rx: 2.9, ry: 5.2, fill: earCol }));
    wrap.appendChild(el('ellipse', { cx: 7.5, cy: -1.8, rx: 2.9, ry: 5.2, fill: earCol }));
    wrap.appendChild(el('ellipse', { cx: 0, cy: -2, rx: 7.5, ry: 6, fill: bodyCol }));
    wrap.appendChild(el('ellipse', { cx: 0, cy: 0.2, rx: 3.6, ry: 2.2, fill: snoutCol }));
    wrap.appendChild(el('circle', { cx: -2.8, cy: -3.2, r: 1.3, fill: '#14233C' }));
    wrap.appendChild(el('circle', { cx: 2.8, cy: -3.2, r: 1.3, fill: '#14233C' }));
    wrap.appendChild(el('circle', { cx: -3.2, cy: -3.6, r: 0.42, fill: '#FFFDF7' }));
    wrap.appendChild(el('circle', { cx: 2.4, cy: -3.6, r: 0.42, fill: '#FFFDF7' }));
    wrap.appendChild(el('circle', { cx: 0, cy: -0.6, r: 1.5, fill: '#14233C' }));
    g.appendChild(wrap);
    return;
  }
  // 1. Offset cardstock shadow
  wrap.appendChild(el('rect', { x: -8.8, y: -4.6, width: 21, height: 12, rx: 6, fill: '#0E1A2E', opacity: 0.22 }));
  wrap.appendChild(el('circle', { cx: -6.8, cy: -6.1, r: 6.2, fill: '#0E1A2E', opacity: 0.22 }));
  // 2. Wagging tail
  wrap.appendChild(el('path', {
    class: 'pet-tail',
    d: 'M10 -1 Q16 -7 14 -12',
    fill: 'none',
    stroke: earCol,
    'stroke-width': 3.2,
    'stroke-linecap': 'round',
  }));
  // 3. Layered cardstock body (lower shade + main tan + cream belly)
  wrap.appendChild(el('rect', { x: -10, y: -5.2, width: 21, height: 11.8, rx: 5.9, fill: shadeCol }));
  wrap.appendChild(el('rect', { x: -10, y: -6, width: 20.6, height: 11.2, rx: 5.6, fill: bodyCol }));
  wrap.appendChild(el('ellipse', { cx: 1.5, cy: 2.8, rx: 6.2, ry: 2.6, fill: snoutCol }));
  // 4. Coral paper-cut collar + gold tag
  wrap.appendChild(el('rect', { x: -8.2, y: -5.6, width: 4.2, height: 10.6, rx: 1.8, fill: '#D95C66' }));
  wrap.appendChild(el('circle', { cx: -6.2, cy: 3.5, r: 1.6, fill: '#F2C14E' }));
  // 5. Stacked head + floppy two-tone ears + cream snout + catchlights
  wrap.appendChild(el('ellipse', { cx: -13.5, cy: -6.2, rx: 2.8, ry: 5.4, fill: earCol }));
  wrap.appendChild(el('ellipse', { cx: -2.4, cy: -6.2, rx: 2.6, ry: 4.7, fill: earCol }));
  wrap.appendChild(el('circle', { cx: -8, cy: -7.5, r: 6.3, fill: bodyCol }));
  wrap.appendChild(el('path', { d: 'M-11.2 -12 Q-8 -13.6 -4.8 -12', fill: 'none', stroke: '#FFFDF7', 'stroke-width': 1.1, 'stroke-linecap': 'round', opacity: 0.55 }));
  wrap.appendChild(el('ellipse', { cx: -8, cy: -5, r: 3.2, rx: 3.5, ry: 2.3, fill: snoutCol }));
  if (sleeping) {
    wrap.appendChild(el('path', { d: 'M-10.5 -8q1.5 1.5 3 0M-6.5 -8q1.5 1.5 3 0', fill: 'none', stroke: '#14233C', 'stroke-width': 1.35, 'stroke-linecap': 'round' }));
  } else {
    wrap.appendChild(el('circle', { cx: -10, cy: -8.2, r: 1.25, fill: '#14233C' }));
    wrap.appendChild(el('circle', { cx: -5.8, cy: -8.2, r: 1.25, fill: '#14233C' }));
    wrap.appendChild(el('circle', { cx: -10.4, cy: -8.6, r: 0.42, fill: '#FFFDF7' }));
    wrap.appendChild(el('circle', { cx: -6.2, cy: -8.6, r: 0.42, fill: '#FFFDF7' }));
  }
  wrap.appendChild(el('circle', { cx: -8, cy: -5.6, r: 1.5, fill: '#14233C' }));
  wrap.appendChild(el('circle', { cx: -8.5, cy: -6, r: 0.45, fill: '#FFFDF7', opacity: 0.7 }));
  g.appendChild(wrap);
}

function drawRabbit(g, { scale = 1, sleeping = false, peek = false } = {}) {
  const wrap = el('g', { transform: `scale(${scale})` });
  // Offset shadow for ears
  wrap.appendChild(el('ellipse', { cx: -2.8, cy: -12.8, rx: 2.3, ry: 6.8, fill: '#0E1A2E', opacity: 0.18 }));
  wrap.appendChild(el('ellipse', { cx: 2.7, cy: -12.8, rx: 2.3, ry: 6.8, fill: '#0E1A2E', opacity: 0.18 }));
  // Stacked cream ears + rose inner cutouts (zero dark outline)
  wrap.appendChild(el('ellipse', { cx: -4, cy: -14, rx: 2.4, ry: 6.9, fill: '#E9DEC9' }));
  wrap.appendChild(el('ellipse', { cx: -4.2, cy: -14.2, rx: 2.2, ry: 6.6, fill: '#FFFDF7' }));
  wrap.appendChild(el('ellipse', { cx: -4.2, cy: -14, rx: 1.1, ry: 4.4, fill: '#F2B4BF' }));
  wrap.appendChild(el('ellipse', { cx: 1.5, cy: -14, rx: 2.4, ry: 6.9, fill: '#E9DEC9' }));
  wrap.appendChild(el('ellipse', { cx: 1.3, cy: -14.2, rx: 2.2, ry: 6.6, fill: '#FFFDF7' }));
  wrap.appendChild(el('ellipse', { cx: 1.3, cy: -14, rx: 1.1, ry: 4.4, fill: '#F2B4BF' }));
  if (peek) {
    wrap.appendChild(el('circle', { cx: 0, cy: -2.8, r: 6.5, fill: '#0E1A2E', opacity: 0.18 }));
    wrap.appendChild(el('circle', { cx: -1, cy: -3.6, r: 6.6, fill: '#E9DEC9' }));
    wrap.appendChild(el('circle', { cx: -1.3, cy: -4, r: 6.4, fill: '#FFFDF7' }));
    wrap.appendChild(el('circle', { cx: -3.5, cy: -4.8, r: 1.25, fill: '#14233C' }));
    wrap.appendChild(el('circle', { cx: 1.2, cy: -4.8, r: 1.25, fill: '#14233C' }));
    wrap.appendChild(el('circle', { cx: -3.9, cy: -5.2, r: 0.4, fill: '#FFFDF7' }));
    wrap.appendChild(el('circle', { cx: 0.8, cy: -5.2, r: 0.4, fill: '#FFFDF7' }));
    wrap.appendChild(el('circle', { cx: -1.2, cy: -2.6, r: 1.25, fill: '#D95C66' }));
    g.appendChild(wrap);
    return;
  }
  // Offset shadow + stacked ivory body & pom-pom tail
  wrap.appendChild(el('ellipse', { cx: 2.2, cy: 2.4, rx: 8.6, ry: 6.4, fill: '#0E1A2E', opacity: 0.18 }));
  wrap.appendChild(el('circle', { cx: 9.7, cy: 1.8, r: 3.3, fill: '#E9DEC9' }));
  wrap.appendChild(el('circle', { cx: 9.4, cy: 1.4, r: 3.1, fill: '#FFFDF7' }));
  wrap.appendChild(el('ellipse', { cx: 1.4, cy: 1.5, rx: 8.6, ry: 6.5, fill: '#E9DEC9' }));
  wrap.appendChild(el('ellipse', { cx: 1, cy: 0.9, rx: 8.3, ry: 6.2, fill: '#FFFDF7' }));
  wrap.appendChild(el('circle', { cx: -1.6, cy: -6.1, r: 5.6, fill: '#E9DEC9' }));
  wrap.appendChild(el('circle', { cx: -2, cy: -6.5, r: 5.5, fill: '#FFFDF7' }));
  // Soft rosy cheek + expressive eyes + coral nose
  wrap.appendChild(el('circle', { cx: -5, cy: -5.2, r: 1.2, fill: '#F5B4BA', opacity: 0.65 }));
  if (sleeping) {
    wrap.appendChild(el('path', { d: 'M-5 -7q1.6 1.5 3.2 0M-0.5 -7q1.6 1.5 3.2 0', fill: 'none', stroke: '#14233C', 'stroke-width': 1.35, 'stroke-linecap': 'round' }));
  } else {
    wrap.appendChild(el('circle', { cx: -4, cy: -7, r: 1.25, fill: '#14233C' }));
    wrap.appendChild(el('circle', { cx: 0.2, cy: -7, r: 1.25, fill: '#14233C' }));
    wrap.appendChild(el('circle', { cx: -4.4, cy: -7.4, r: 0.4, fill: '#FFFDF7' }));
    wrap.appendChild(el('circle', { cx: -0.2, cy: -7.4, r: 0.4, fill: '#FFFDF7' }));
  }
  wrap.appendChild(el('circle', { cx: -2, cy: -4.8, r: 1.2, fill: '#D95C66' }));
  g.appendChild(wrap);
}

function drawWhiteDuck(g, { scale = 1, sleeping = false, peek = false } = {}) {
  const wrap = el('g', { transform: `scale(${scale})` });
  if (peek) {
    wrap.appendChild(el('circle', { cx: 1.2, cy: -2.8, r: 6.2, fill: '#0E1A2E', opacity: 0.18 }));
    wrap.appendChild(el('ellipse', { cx: 6.5, cy: -2.8, rx: 4.1, ry: 2, fill: '#D4821F' }));
    wrap.appendChild(el('ellipse', { cx: 6.4, cy: -3.3, rx: 4, ry: 1.8, fill: '#F2A33A' }));
    wrap.appendChild(el('circle', { cx: 0.4, cy: -3.6, r: 6.3, fill: '#DCE6EC' }));
    wrap.appendChild(el('circle', { cx: 0, cy: -4, r: 6.1, fill: '#FFFDF7' }));
    wrap.appendChild(el('circle', { cx: 1.5, cy: -5.2, r: 1.3, fill: '#14233C' }));
    wrap.appendChild(el('circle', { cx: 1.1, cy: -5.6, r: 0.42, fill: '#FFFDF7' }));
    g.appendChild(wrap);
    return;
  }
  // 1. Offset cardstock shadow + webbed orange feet
  wrap.appendChild(el('ellipse', { cx: 1.2, cy: 2.5, rx: 9.6, ry: 6.2, fill: '#0E1A2E', opacity: 0.18 }));
  wrap.appendChild(el('path', { d: 'M-3 7.2h-4.2M3 7.2h-4.2', stroke: '#E8962E', 'stroke-width': 2.4, 'stroke-linecap': 'round' }));
  // 2. Layered white-duck body (cool pale shadow underbelly + crisp cream top + folded wing cutout)
  wrap.appendChild(el('ellipse', { cx: 0.4, cy: 1.7, rx: 9.7, ry: 6.3, fill: '#DCE6EC' }));
  wrap.appendChild(el('ellipse', { cx: 0, cy: 1, rx: 9.4, ry: 6, fill: '#FFFDF7' }));
  wrap.appendChild(el('path', { d: 'M-2.8 -0.2 Q3.2 -2.2 7.2 2.2 Q2.2 5.4 -2.8 3.2 Z', fill: '#DCE6EC' }));
  // 3. Layered bill + neck & head
  wrap.appendChild(el('ellipse', { cx: -12.4, cy: -5.4, rx: 4.1, ry: 1.9, fill: '#D4821F' }));
  wrap.appendChild(el('ellipse', { cx: -12.5, cy: -5.9, rx: 4, ry: 1.7, fill: '#F2A33A' }));
  wrap.appendChild(el('circle', { cx: -5.6, cy: -6.1, r: 5.6, fill: '#DCE6EC' }));
  wrap.appendChild(el('circle', { cx: -6, cy: -6.5, r: 5.5, fill: '#FFFDF7' }));
  if (sleeping) {
    wrap.appendChild(el('path', { d: 'M-8.5 -7q1.6 1.5 3.2 0', fill: 'none', stroke: '#14233C', 'stroke-width': 1.35, 'stroke-linecap': 'round' }));
  } else {
    wrap.appendChild(el('circle', { cx: -7.2, cy: -7.4, r: 1.25, fill: '#14233C' }));
    wrap.appendChild(el('circle', { cx: -7.6, cy: -7.8, r: 0.42, fill: '#FFFDF7' }));
  }
  g.appendChild(wrap);
}

function appendTinyPetZzz(parent) {
  const zG = el('g', { class: 'pet-zzz', 'pointer-events': 'none' });
  const shadow = el('text', {
    x: 7,
    y: -14,
    'font-size': 12,
    'font-weight': 900,
    'font-family': 'sans-serif',
    fill: '#0E1A2E',
    opacity: 0.45,
  });
  shadow.textContent = 'z';
  const t = el('text', {
    x: 6,
    y: -15,
    'font-size': 12,
    'font-weight': 900,
    'font-family': 'sans-serif',
    fill: '#FFE47A',
  });
  t.textContent = 'z';
  zG.appendChild(shadow);
  zG.appendChild(t);
  parent.appendChild(zG);
}

export function buildRoomPetSvg(petInfo, x, y, roomId) {
  const isPeek = petInfo.mode === 'peek';
  const g = el('g', {
    class: `room-pet pet-mode-${petInfo.mode} pet-type-${petInfo.petType}`,
    'data-room-pet': roomId,
    'data-pet-type': petInfo.petType,
    'data-pet-mode': petInfo.mode,
    'data-pet-source': petInfo.source,
    transform: `translate(${x.toFixed(1)} ${y.toFixed(1)})`,
    'pointer-events': 'none',
  });

  const bodyWrap = el('g', { class: isPeek ? 'pet-anim-peek' : (petInfo.sleeping ? 'pet-anim-sleep' : 'pet-anim-chill') });
  const opts = { scale: 0.92, sleeping: petInfo.sleeping, peek: isPeek };
  if (petInfo.petType === 'tiny_dog') drawTinyDog(bodyWrap, opts);
  else if (petInfo.petType === 'rabbit') drawRabbit(bodyWrap, opts);
  else if (petInfo.petType === 'white_duck') drawWhiteDuck(bodyWrap, opts);
  else drawOrangeCat(bodyWrap, opts);

  g.appendChild(bodyWrap);
  if (petInfo.sleeping) {
    appendTinyPetZzz(g);
  }
  return g;
}

/**
 * Synchronizes #room-pets-layer inside #actors-layer WITHOUT rebuilding <g id="world">
 * or invalidating Baked Canvas @2x (rebake delta = 0).
 */
export function syncRoomPetsLayer(worldEl, state, { timeOfDay = 'morning', slotLeftX, floorBaseY, DIM } = {}) {
  if (!worldEl || !state || typeof worldEl.querySelector !== 'function') return;
  const actorsLayer = worldEl.querySelector('#actors-layer');
  if (!actorsLayer) return;

  let petsLayer = actorsLayer.querySelector('#room-pets-layer');
  if (!petsLayer) {
    petsLayer = el('g', { id: 'room-pets-layer', 'pointer-events': 'none' });
    actorsLayer.appendChild(petsLayer);
  }

  while (petsLayer.firstChild) petsLayer.removeChild(petsLayer.firstChild);

  for (const roomObj of Object.values(state.rooms || {})) {
    if (getRoomCurtainState(state, roomObj, timeOfDay) !== 'open') continue;
    const info = resolveRoomPetInfo(state, roomObj, timeOfDay);
    if (!info) continue;
    const rx = slotLeftX(roomObj.slot);
    const rw = (roomObj.width || 1) * DIM.slotW;
    const baseY = floorBaseY(state, roomObj.floor);
    const hasCondo = roomObj.furniture?.pet === 'pet_condo';

    // Position neatly at lower floor corner clear of tenant faces, sleep blankets/Zzz, and top-left Lv. pill
    let px;
    let py;
    if (info.mode === 'peek') {
      // Peek subtly from bottom-left beside bed/floor edge
      px = rx + 20;
      py = baseY - 2;
    } else if (hasCondo) {
      // Lounge right on/beside the cat condo cushion on right side
      px = rx + rw - (roomObj.width >= 2 ? 48 : 40);
      py = baseY - 8;
    } else {
      // Relaxed in lower-right floor area clear of center standing actors & door
      px = rx + rw - 38;
      py = baseY - 4;
    }
    petsLayer.appendChild(buildRoomPetSvg(info, px, py, roomObj.id));
  }
}

/**
 * Renders the 2 Soi 9 Alley Mascots on the sidewalk/curb below F1 (clear of F1 shops & + บันได ชั้น 2)
 * into #layer-live-fx, and their >= 44x44px click hitboxes into #layer-hits.
 */
export function renderAlleyMascots(layerLiveFx, layerHits, bounds, streetY, bX) {
  if (!layerLiveFx || !layerHits) return;
  const mascotLayer = el('g', { id: 'alley-mascots-layer', 'pointer-events': 'none' });

  const positions = {
    left: { x: bX + 30, y: streetY + 35 },
    right: { x: bX + bounds.buildingW - 34, y: streetY + 35 },
  };

  for (const m of ALLEY_MASCOTS) {
    const pos = positions[m.side] || positions.left;
    const mg = el('g', {
      class: `alley-mascot alley-mascot-${m.id}`,
      'data-mascot-id': m.id,
      transform: `translate(${pos.x.toFixed(1)} ${pos.y.toFixed(1)})`,
      'pointer-events': 'none',
    });

    // Subtle ground shadow oval scaled to match natural mascot proportion
    mg.appendChild(el('ellipse', { cx: 0, cy: 5.5, rx: 10, ry: 2.5, fill: '#14233C', opacity: 0.22 }));

    const animWrap = el('g', { class: 'pet-anim-chill' });
    if (m.kind === 'alley_dog') {
      drawTinyDog(animWrap, { scale: 0.82, alley: true });
    } else {
      drawOrangeCat(animWrap, { scale: 0.78 });
    }
    mg.appendChild(animWrap);
    mascotLayer.appendChild(mg);

    // Hitbox in #layer-hits: 76x68 world units (guarantees >= 44x44px on mobile 390x844 even zoomed out, strictly below F1 shops)
    const hit = el('g', {
      class: 'svg-hit alley-mascot-hit',
      'data-act': 'petAlleyMascot',
      'data-mascot-id': m.id,
      'aria-label': `ลูบ${m.name}`,
      style: 'cursor:pointer',
    });
    hit.appendChild(el('rect', {
      x: pos.x - 38,
      y: pos.y - 30,
      width: 76,
      height: 68,
      rx: 10,
      fill: 'transparent',
    }));
    layerHits.appendChild(hit);
  }

  layerLiveFx.appendChild(mascotLayer);
}

/**
 * Spawns a lightweight flat SVG heart/paw pop above a petted alley mascot in #layer-live-fx,
 * strictly capped to prevent DOM bloat at 8x.
 */
export function spawnMascotPetFx(worldEl, mascotId) {
  if (!worldEl || typeof worldEl.querySelector !== 'function') return;
  const fxLayer = worldEl.querySelector('#layer-live-fx');
  const mascotNode = worldEl.querySelector(`.alley-mascot[data-mascot-id="${mascotId}"]`);
  if (!fxLayer || !mascotNode) return;

  // Enforce strict node cap (<= 6 active mascot pops)
  const existing = fxLayer.querySelectorAll('.fx-mascot-heart');
  if (existing.length >= 6 && existing[0]?.parentNode) {
    existing[0].parentNode.removeChild(existing[0]);
  }

  const tf = mascotNode.getAttribute('transform') || 'translate(60 300)';
  const m = tf.match(/translate\(([-\d.]+)\s+([-\d.]+)\)/);
  const mx = m ? Number(m[1]) : 60;
  const my = m ? Number(m[2]) : 300;

  const pop = el('g', {
    class: 'fx-mascot-heart',
    transform: `translate(${mx.toFixed(1)} ${(my - 18).toFixed(1)})`,
    'pointer-events': 'none',
  });
  const animInner = el('g', { class: 'fx-mascot-heart-pop' });
  animInner.appendChild(el('path', {
    d: 'M0 6 L-7 -1 C-10 -4 -9 -9 -5.5 -10.5 C-3 -11.5 -1 -10 0 -8 C1 -10 3 -11.5 5.5 -10.5 C9 -9 10 -4 7 -1 Z',
    fill: '#D95C66',
    stroke: '#FFFDF7',
    'stroke-width': 1.6,
  }));
  pop.appendChild(animInner);
  fxLayer.appendChild(pop);

  if (typeof setTimeout === 'function') {
    setTimeout(() => {
      if (pop.parentNode) pop.parentNode.removeChild(pop);
    }, 1100);
  }
}
