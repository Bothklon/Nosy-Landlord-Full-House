/**
 * Basement (B1-B3) paper-cut dioramas.
 * - Every room is a small open box: back wall, two angled side walls, ceiling lip and a floor plane.
 * - Pure vector paths baked into the L2-L3 plate (zero <filter>, zero blur, zero live DOM, zero RNG).
 * - Room-local coordinates: w = slots * slotW - 4, h = 84. Back wall y 6..60, floor y 60..84.
 */
import { el, l, circle, thaiLabel, SHADOWBOX_PALETTE, RR, paperShape } from '../core/scene-kit.js';
import { shadeHex } from '../core/shadowbox-kit.js';

const P = SHADOWBOX_PALETTE;
const WALL_L = 9;
const WALL_T = 6;
const FLOOR_Y = 60;
const INK_D = '#14233C';
const CREAM_L = '#FFF1D2';

const fill = (g, d, color, opacity = null) => g.appendChild(el('path', { d, fill: color, opacity }));
const box = (g, x, y, w, h, color, r = 0, opacity = null) => g.appendChild(el('rect', { x, y, width: w, height: h, rx: r || null, fill: color, opacity }));
const line = (g, d, color, sw = 1, extra = {}) => g.appendChild(l(d, color, sw, extra));
const dot = (g, x, y, r, color, opacity = null) => g.appendChild(el('circle', { cx: x, cy: y, r, fill: color, opacity }));
const card = (g, d, color, shadow = 1, opts = {}) => g.appendChild(paperShape(d, color, { shadow, rimOpacity: 0.32, ...opts }));
const contact = (g, x, y, rx, ry = 2.2) => g.appendChild(el('ellipse', { cx: x, cy: y, rx, ry, fill: '#0A1322', opacity: 0.34 }));

/** Open-box shell with watercolor wash bands so no wall is a single flat color. */
function shell(g, w, h, { wall, floor, base = shadeHex(wall, 0.62), light = CREAM_L, wash = 0.1 }) {
  box(g, 0, 0, w, h, shadeHex(wall, 0.5), 3);
  box(g, WALL_L, WALL_T, w - WALL_L * 2, FLOOR_Y - WALL_T, wall);
  // Hand-painted wash: uneven pigment pools along the top and the foot of the wall
  const R0 = w - WALL_L;
  fill(g, `M${WALL_L} ${WALL_T}H${R0}V17Q${w * 0.82} 25 ${w * 0.62} 18T${w * 0.3} 20T${WALL_L} 16Z`, '#0E1A2B', 0.16);
  fill(g, `M${WALL_L} ${FLOOR_Y}V48Q${w * 0.2} 42 ${w * 0.4} 48T${w * 0.75} 46T${R0} 50V${FLOOR_Y}Z`, light, wash);
  // Side walls + ceiling lip (left one is in shade, right one catches the light)
  fill(g, `M0 0L${WALL_L} ${WALL_T}V${FLOOR_Y}L0 ${h}Z`, shadeHex(wall, 0.66));
  fill(g, `M${w} 0L${R0} ${WALL_T}V${FLOOR_Y}L${w} ${h}Z`, shadeHex(wall, 0.84));
  fill(g, `M0 0H${w}L${R0} ${WALL_T}H${WALL_L}Z`, shadeHex(wall, 0.44));
  // Floor plane, far edge darker than the near edge
  fill(g, `M0 ${h}L${WALL_L} ${FLOOR_Y}H${R0}L${w} ${h}Z`, floor);
  fill(g, `M${WALL_L} ${FLOOR_Y}H${R0}L${w - 6} 67H6Z`, '#0E1A2B', 0.2);
  box(g, WALL_L, FLOOR_Y - 3.5, w - WALL_L * 2, 3.5, base);
}

/** Floor seams running toward the viewer. */
function floorSeams(g, w, h, step, color, opacity = 0.35) {
  let d = '';
  const mid = w / 2;
  for (let x = WALL_L + step; x < w - WALL_L; x += step) d += `M${x} ${FLOOR_Y}L${(mid + (x - mid) * 1.05).toFixed(1)} ${h}`;
  line(g, `${d}M4 70H${w - 4}`, color, 0.8, { opacity });
}

/** Front lip, cast shadow of the ceiling slab and paper grain: closes the box. */
function closeBox(g, w, h) {
  box(g, 0, 0, w, 24, 'url(#grad-ceiling-shade)');
  box(g, 0, 0, w, h, 'url(#pat-paper-grain)');
  line(g, `M1 ${h - 0.8}H${w - 1}`, P.rimLight, 1.2, { opacity: 0.38 });
}

/** Light pool cut from two stacked translucent sheets instead of a blurred glow. */
function lightCone(g, x, y, half, bottom, color = '#FFE4A0', opacity = 0.13) {
  fill(g, `M${x - 5} ${y}H${x + 5}L${x + half} ${bottom}H${x - half}Z`, color, opacity);
  fill(g, `M${x - 3} ${y}H${x + 3}L${x + half * 0.58} ${bottom}H${x - half * 0.58}Z`, color, opacity);
}

function pendant(g, x, y, color, half = 30, bottom = 74) {
  lightCone(g, x, y + 5, half, bottom);
  line(g, `M${x} 0V${y}`, INK_D, 1.2);
  card(g, `M${x - 7} ${y + 5}Q${x - 6} ${y - 2} ${x} ${y - 2}T${x + 7} ${y + 5}Z`, color, 1);
  box(g, x - 3.5, y + 5, 7, 2, '#FFF3B8', 1);
}

function tube(g, x, y, w, color = '#FFF6DD') {
  fill(g, `M${x} ${y + 3}H${x + w}L${x + w + 12} 76H${x - 12}Z`, '#FFE9B4', 0.09);
  line(g, `M${x + 6} 0V${y}M${x + w - 6} 0V${y}`, INK_D, 1);
  box(g, x - 2, y - 2, w + 4, 3, '#4A6079', 1);
  box(g, x, y + 0.6, w, 2.6, color, 1.2);
}

/** Sign hung from the ceiling on two strings. Tall enough for Thai upper + lower vowels. */
export function hangingSign(g, x, w, text, { frame = P.navyDeep, inner = P.creamCore, ink = P.navyDeep, accent = P.mustard } = {}) {
  line(g, `M${x + 9} 0V5M${x + w - 9} 0V5`, '#C9B48C', 1.2);
  card(g, RR(x, 3, w, 20, 4), frame, 2, { rimOpacity: 0.55 });
  box(g, x + 2, 5, w - 4, 16, inner, 2.6);
  box(g, x + 4, 19, w - 8, 1.1, accent, 0.5);
  g.appendChild(el('text', {
    x: x + w / 2, y: 16.2, 'text-anchor': 'middle', 'font-size': 12, 'font-weight': 800, fill: ink,
    'font-family': '"Noto Sans Thai", "Leelawadee UI", Thonburi, sans-serif',
  }, text));
}

function levelTag(g, w, lv) {
  const gold = lv >= 3;
  card(g, RR(w - 41, 4, 36, 18, 5), gold ? P.mustard : lv === 2 ? P.tealMid : P.navyDeep, 1, { rimOpacity: 0.8, rimColor: P.creamCore });
  g.appendChild(thaiLabel(w - 23, 17, `Lv.${lv}`, { size: 12, fill: gold ? P.navyDeep : P.creamCore, weight: 800 }));
}

/* ------------------------------------------------------------------ parking */

/** Front / rear view papercut vehicle standing on baseY. */
function car(g, cx, baseY, color, { type = 'sedan', s = 1, rear = false } = {}) {
  const dark = shadeHex(color, 0.68);
  const c = el('g', { transform: `translate(${cx} ${baseY}) scale(${s})` });
  contact(c, 0, 0, 26, 2.8);
  box(c, -20, -8, 8, 8, '#0C1524', 2);
  box(c, 12, -8, 8, 8, '#0C1524', 2);
  if (type === 'van') {
    card(c, 'M-21 -5V-26Q-20 -34 -12 -34H12Q20 -34 21 -26V-5Q21 -3 19 -3H-19Q-21 -3 -21 -5Z', color, 1);
    fill(c, 'M-16 -19L-14 -29Q-13.500 -31 -11 -31H11Q13.500 -31 14 -29L16 -19Z', '#1D3147');
    fill(c, 'M-13 -20L-11 -30H-3L-7 -20Z', '#A9D3DE', 0.55);
  } else if (type === 'pickup') {
    card(c, 'M-15 -16L-12 -29Q-11.500 -31 -9 -31H9Q11.500 -31 12 -29L15 -16Z', dark, 0);
    fill(c, 'M-12 -17L-10 -27.500H10L12 -17Z', '#1D3147');
    fill(c, 'M-10 -18L-8.500 -26.500H-2L-5 -18Z', '#A9D3DE', 0.55);
    card(c, 'M-22 -5V-15Q-22 -19 -18 -19H18Q22 -19 22 -15V-5Q22 -3 20 -3H-20Q-22 -3 -22 -5Z', color, 1);
  } else {
    card(c, 'M-17 -15L-12.500 -25Q-11.500 -27.500 -8.500 -27.500H8.500Q11.500 -27.500 12.500 -25L17 -15Z', dark, 0);
    fill(c, 'M-13 -15.500L-10 -24Q-9.500 -25 -8 -25H8Q9.500 -25 10 -24L13 -15.500Z', '#1D3147');
    fill(c, 'M-11 -16L-8.500 -24H-2L-5 -16Z', '#A9D3DE', 0.55);
    box(c, -21.5, -18, 4.5, 3, dark, 1.2);
    box(c, 17, -18, 4.5, 3, dark, 1.2);
    card(c, 'M-21 -5V-11Q-21 -16 -16 -16H16Q21 -16 21 -11V-5Q21 -3 19 -3H-19Q-21 -3 -21 -5Z', color, 1);
  }
  // Pressed-paper crease, lamps, bumper, licence plate
  line(c, 'M-15 -13.500H15', '#FFF8EB', 0.9, { opacity: 0.45 });
  const lamp = rear ? '#FF7B6B' : '#FFF0B0';
  box(c, -19, -12, 7, 4, lamp, 1.6);
  box(c, 12, -12, 7, 4, lamp, 1.6);
  if (!rear) box(c, -8, -11.5, 16, 3, INK_D, 1.2);
  box(c, -21, -6.5, 42, 3.5, dark, 1.4);
  box(c, -5.5, rear ? -11.5 : -7.5, 11, 4, '#FFFDF7', 0.8);
  line(c, rear ? 'M-3.500 -9.500H3.500' : 'M-3.500 -5.500H3.500', INK_D, 0.9);
  g.appendChild(c);
}

/** Side-view scooter leaning on its stand. */
function scooter(g, x, baseY, color, s = 1) {
  const c = el('g', { transform: `translate(${x} ${baseY}) scale(${s})` });
  contact(c, 15, 0, 18, 2);
  [[4, -4.5], [26, -4.5]].forEach(([wx, wy]) => {
    dot(c, wx, wy, 4.8, '#0C1524');
    dot(c, wx, wy, 2, '#9FB2C4');
  });
  line(c, 'M26 -5L22 -20L18 -21', '#C7D3DD', 1.8);
  card(c, 'M1 -9Q3 -15 9 -14L14 -13Q16 -7 20 -7L22 -17L25 -15L24 -4H10Q9 -9 1 -9Z', color, 1);
  fill(c, 'M2 -14.500Q8 -17 15 -14.500L14 -12.500H3Z', INK_D);
  dot(c, 24.5, -16, 1.8, '#FFF0B0');
  g.appendChild(c);
}

function hazardPillar(g, x, top, bottom, w = 9) {
  card(g, RR(x, top, w, bottom - top, 1), '#8796A5', 1);
  box(g, x + w - 2.6, top, 2.6, bottom - top, '#5C6D80');
  box(g, x, bottom - 20, w, 14, P.mustard);
  fill(g, `M${x} ${bottom - 13}L${x + w} ${bottom - 19}V${bottom - 15}L${x} ${bottom - 9}Z`, INK_D);
}

function trafficCone(g, x, y) {
  contact(g, x, y, 6, 1.6);
  card(g, `M${x - 4} ${y - 1}L${x - 1} ${y - 12}H${x + 1}L${x + 4} ${y - 1}Z`, '#E8794A', 0);
  box(g, x - 2.6, y - 7, 5.2, 2.4, '#FFFDF7');
  box(g, x - 6, y - 2, 12, 2.4, '#C25A32', 1);
}

function parkingScene(g, w, h, lv, slots) {
  shell(g, w, h, { wall: lv >= 3 ? '#3E566E' : lv === 2 ? '#4B6377' : '#5A6C7B', floor: '#6B7883', wash: 0.12 });
  // Two-tone painted dado like a real car park
  const band = lv >= 3 ? P.mustardDark : lv === 2 ? P.tealMid : '#A85A4C';
  box(g, WALL_L, 44, w - WALL_L * 2, 12.5, band, 0, 0.85);
  box(g, WALL_L, 42.2, w - WALL_L * 2, 1.6, CREAM_L, 0, 0.75);
  // Overhead pipe + brackets
  line(g, `M${WALL_L} 27H${w - WALL_L}`, '#24384D', 5);
  line(g, `M${WALL_L} 26H${w - WALL_L}`, '#C46F55', 2.8);
  for (let x = 130; x < w - 20; x += 62) box(g, x, 23, 3, 7, '#24384D', 1);

  // Entry ramp: opening, daylight at the top and a slope with arrows
  const gx = 13;
  const gw = 94;
  card(g, RR(gx - 5, 26, gw + 10, 38, 3), '#8E9CA8', 2);
  box(g, gx, 30, gw, 32, '#0E1726', 1.5);
  fill(g, `M${gx + 26} 40H${gx + gw - 26}L${gx + gw - 3} 62H${gx + 3}Z`, '#53667A');
  fill(g, `M${gx + 28} 35H${gx + gw - 28}V40H${gx + 26}Z`, '#FFD98C');
  fill(g, `M${gx + 34} 40H${gx + gw - 34}L${gx + gw - 26} 62H${gx + 26}Z`, '#FFE4A0', 0.2);
  line(g, `M${gx + 40} 48L${gx + 47} 43L${gx + 54} 48M${gx + 38} 57L${gx + 47} 50.500L${gx + 56} 57`, '#FFF1D2', 2.4, { opacity: 0.9 });
  for (let i = 0; i < 3; i += 1) box(g, gx + 1, 30 + i * 2.6, gw - 2, 1.9, i % 2 ? '#5C7389' : '#718AA0', 0.6);
  let chev = '';
  for (let i = 0; i < 4; i += 1) {
    chev += `M${gx - 5} ${38 + i * 7}L${gx} ${34 + i * 7}V${37.5 + i * 7}L${gx - 5} ${41.5 + i * 7}Z`;
    chev += `M${gx + gw} ${34 + i * 7}L${gx + gw + 5} ${38 + i * 7}V${41.5 + i * 7}L${gx + gw} ${37.5 + i * 7}Z`;
  }
  fill(g, chev, P.mustard);
  dot(g, gx + gw + 2.5, 29.5, 2.4, '#6BE0A0');

  // Lane line on the near floor
  line(g, `M8 80.500H${w - 8}`, P.mustard, 2.2, { 'stroke-dasharray': '14 8', opacity: 0.85 });

  const x0 = 124;
  const x1 = w - 14;
  const bays = Math.max(2, slots);
  if (lv < 3) {
    const start = lv === 2 ? x0 + 38 : x0;
    const bw = (x1 - start) / bays;
    // Bay markings drawn on the floor plane
    let marks = '';
    for (let i = 0; i <= bays; i += 1) {
      const bx = start + i * bw;
      marks += `M${bx.toFixed(1)} ${FLOOR_Y}L${(bx + (bx - w / 2) * 0.03).toFixed(1)} 76`;
    }
    line(g, marks, '#FFF8EB', 1.6, { opacity: 0.75 });
    const lampW = Math.min(54, bw - 16);
    for (let i = 0; i < bays; i += 1) tube(g, start + i * bw + (bw - lampW) / 2, 31, lampW);
    for (let i = 1; i < bays; i += 1) hazardPillar(g, start + i * bw - 4.5, 28, 63);
    const mid = (i) => start + (i + 0.5) * bw;
    if (lv === 1) {
      car(g, mid(0), 75, '#C95D55', { type: 'sedan' });
      scooter(g, mid(1) - 34, 74, '#3D9A97', 0.98);
      scooter(g, mid(1) + 4, 74, '#E2A93B', 0.98);
      for (let i = 2; i < bays; i += 1) car(g, mid(i), 75, i % 2 ? '#4E86A6' : '#E3CFA4', { type: 'pickup', rear: true });
    } else {
      const fleet = [['#3D8F94', 'van'], ['#D9665C', 'sedan'], ['#E6B24A', 'pickup'], ['#7D93B5', 'sedan']];
      for (let i = 0; i < bays; i += 1) car(g, mid(i), 75, fleet[i % 4][0], { type: fleet[i % 4][1], rear: i % 2 === 1 });
      // Barrier with a ticket post
      contact(g, x0 + 5, 77, 9);
      card(g, RR(x0, 50, 10, 27, 2), P.mustard, 1);
      box(g, x0 + 2, 53, 6, 5, INK_D, 1);
      dot(g, x0 + 5, 62, 1.6, '#D95C66');
      line(g, `M${x0 + 6} 53L${x0 + 37} 36`, '#FFFDF7', 4);
      line(g, `M${x0 + 11} 50.300L${x0 + 37} 36`, '#D95C66', 4, { 'stroke-dasharray': '5 5', 'stroke-linecap': 'butt' });
    }
  } else {
    // Automated two-tier stacker: steel frame, platforms, hoist chains and a control post
    const cols = bays;
    const cw = (x1 - x0) / cols;
    card(g, RR(x0, 25, x1 - x0, 52, 2), '#1B2C40', 2);
    for (let i = 0; i < cols; i += 1) {
      const bx = x0 + i * cw;
      fill(g, `M${bx + 7} 28H${bx + cw - 5}L${bx + cw - 14} 49H${bx + 16}Z`, '#FFE4A0', 0.13);
      fill(g, `M${bx + 7} 54H${bx + cw - 5}L${bx + cw - 14} 74H${bx + 16}Z`, '#8AD6DC', 0.13);
      box(g, bx + 12, 27.5, cw - 22, 1.8, '#FFF3B8', 0.8);
      box(g, bx + 12, 54, cw - 22, 1.6, '#BDF0EE', 0.8);
      line(g, `M${bx + 11} 28V50M${bx + cw - 9} 28V50`, '#A9B8C6', 1, { 'stroke-dasharray': '2 1.500' });
    }
    const top = ['#7D93B5', '#D9665C', '#3D8F94', '#E3CFA4'];
    const low = ['#E6B24A', '#4E86A6', '#C95D55', '#5CA58A'];
    for (let i = 0; i < cols; i += 1) {
      const cx = x0 + (i + 0.5) * cw + 1;
      car(g, cx, 50, top[i % 4], { type: i === 1 ? 'pickup' : 'sedan', s: 0.72 });
      car(g, cx, 75, low[i % 4], { type: i === 2 ? 'van' : 'sedan', s: 0.62, rear: true });
    }
    card(g, RR(x0, 49.5, x1 - x0, 4, 1), P.mustard, 1);
    card(g, RR(x0, 74.5, x1 - x0, 3.5, 1), P.mustardDark, 0);
    for (let i = 0; i <= cols; i += 1) {
      const px = x0 + i * cw - (i === cols ? 6 : 0);
      card(g, RR(px, 25, 6, 53, 1), P.mustard, 1);
      box(g, px + 4, 25, 2, 53, P.mustardDark);
      dot(g, px + 2.4, 51.5, 1, INK_D);
    }
  }
  trafficCone(g, 118, 79);
  closeBox(g, w, h);
  hangingSign(g, 8, 124, lv >= 3 ? 'ลิฟต์จอดรถใต้หอ' : 'โรงจอดรถใต้หอ');
  const cap = lv >= 3 ? 50 : lv === 2 ? 25 : 10;
  hangingSign(g, w - 122, 114, `Lv.${lv} · จุ ${cap} คัน`, lv >= 3 ? { frame: '#9A6C14', inner: '#FFE9AE' } : {});
}

/* ------------------------------------------------------------------ storage */

function carton(g, x, y, w, h, color, mark = 0) {
  card(g, RR(x, y - h, w, h, 1), color, 1);
  fill(g, `M${x + w - 3.5} ${y - h}h3.500v${h}h-3.500z`, shadeHex(color, 0.82));
  box(g, x + w / 2 - 2, y - h, 3.4, h * 0.5, '#F6E3B8', 0, 0.85);
  if (mark) line(g, `M${x + 3} ${y - 3.5}h${Math.max(3, w * 0.3)}`, '#8A5A34', 1.2);
}

function storageScene(g, w, h, lv) {
  shell(g, w, h, { wall: '#9A6B51', floor: '#8C7763', wash: 0.16 });
  // Painted brick courses, a few bricks picked out in a second pigment
  let mortar = '';
  let warm = '';
  for (let r = 0; r < 8; r += 1) {
    const y = 9 + r * 6;
    mortar += `M${WALL_L} ${y}H${w - WALL_L}`;
    for (let x = WALL_L + (r % 2 ? 6 : 13); x < w - WALL_L - 2; x += 14) {
      mortar += `M${x} ${y}v6`;
      if ((r * 5 + Math.round(x)) % 11 === 0 && x + 13 < w - WALL_L) warm += `M${x + 0.6} ${y + 0.6}h12.800v4.800h-12.800z`;
    }
  }
  fill(g, warm, '#C48A66', 0.75);
  line(g, mortar, '#6E4938', 0.8, { opacity: 0.6 });
  floorSeams(g, w, h, 26, '#5B4838');

  // Steel rack with things tenants really leave behind
  card(g, RR(14, 27, 74, 44, 1), '#3F302A', 2, { rim: false });
  const rack = lv >= 2 ? '#2F7C83' : '#5E7285';
  // Upper shelf
  carton(g, 19, 45, 17, 13, '#DDB079', 1);
  card(g, RR(39, 34, 19, 11, 2), P.coral, 1);
  line(g, 'M45 34v-2.500h7v2.500M44 34v11M53 34v11', '#7E2F38', 1.3);
  [['#5FA39A', 9], ['#F2C14E', 11], ['#E9DCC0', 8], ['#7D93B5', 10]].forEach(([c, bh], i) => box(g, 62 + i * 5, 45 - bh, 4.2, bh, c, 0.6));
  // Lower shelf
  carton(g, 19, 67, 21, 15, '#C99A62', 1);
  carton(g, 43, 67, 16, 11, '#E6C590');
  carton(g, 45, 56, 12, 6, '#B98650');
  card(g, 'M63 57H83L81 67H65Z', '#4E9C94', 1);
  line(g, 'M66 60H80M66.500 63.500H79.500', '#BDE3DA', 1);
  [46, 68].forEach((y) => card(g, RR(13, y - 1, 76, 3.2, 0.8), rack, 1));
  box(g, 13, 26, 3.4, 48, rack);
  box(g, 85.5, 26, 3.4, 48, rack);

  if (lv === 1) {
    // Old standing fan + rolled mat
    contact(g, 113, 77, 11);
    line(g, 'M113 48V75', '#D6DEE4', 2.6);
    card(g, RR(105, 73, 16, 4, 2), '#4E86A6', 0);
    card(g, circlePath(113, 41, 11.5), '#4E86A6', 1);
    dot(g, 113, 41, 9.4, '#E7F1F2');
    [0, 120, 240].forEach((a) => g.appendChild(el('path', { d: 'M113 41Q107 35 111 32.500Q117 33 113 41Z', fill: '#6DA8B0', transform: `rotate(${a} 113 41)` })));
    dot(g, 113, 41, 2.2, P.coral);
  } else {
    // Private lockers with roller doors, more of them on Lv.3
    const n = lv >= 3 ? 2 : 1;
    const lw = lv >= 3 ? 21 : 28;
    for (let i = 0; i < n; i += 1) {
      const lx = (lv >= 3 ? 91 : 98) + i * (lw + 1.5);
      const col = i ? '#D9A03A' : '#C95D55';
      card(g, RR(lx, 27, lw, 47, 2), '#33465A', 1);
      box(g, lx + 2.5, 31, lw - 5, 42, col, 1);
      let ribs = '';
      for (let y = 35; y < 70; y += 4) ribs += `M${lx + 2.5} ${y}h${lw - 5}`;
      line(g, ribs, shadeHex(col, 0.72), 1);
      box(g, lx + lw / 2 - 4, 47, 8, 7, '#FFF5DC', 1);
      g.appendChild(thaiLabel(lx + lw / 2, 53, String(i + 1), { size: 7, fill: INK_D, weight: 800 }));
      dot(g, lx + lw / 2, 69, 1.5, '#FFE4A0');
    }
  }
  // Trolley waiting at the front
  if (lv >= 2) {
    contact(g, 62, 81, 18, 1.8);
    carton(g, 48, 76, 16, 11, '#E6C590', 1);
    carton(g, 65, 76, 11, 8, '#C99A62');
    line(g, 'M44 76.500H80L84 60', '#D6DEE4', 2);
    dot(g, 50, 79.5, 2.2, INK_D);
    dot(g, 75, 79.5, 2.2, INK_D);
  }
  pendant(g, 100, 25, P.mustard, 26);
  closeBox(g, w, h);
  hangingSign(g, 6, 92, 'ห้องเก็บของ', { accent: P.woodLight });
  levelTag(g, w, lv);
}

function circlePath(x, y, r) {
  return `M${x - r} ${y}a${r} ${r} 0 1 0 ${r * 2} 0a${r} ${r} 0 1 0-${r * 2} 0z`;
}

/* -------------------------------------------------------------------- waste */

function wheelieBin(g, x, y, color, kind) {
  const dark = shadeHex(color, 0.7);
  contact(g, x + 12, y + 0.5, 14, 2);
  dot(g, x + 4.5, y - 2, 2.8, '#0C1524');
  dot(g, x + 19.5, y - 2, 2.8, '#0C1524');
  // Things poking out of the bin tell the player what it is for
  if (kind === 'bottle') {
    [[6, '#A7DDE2'], [12, '#7CC4A6'], [17, '#CDEBEA']].forEach(([dx, c], i) => {
      box(g, x + dx - 1.2, y - 40 + i, 2.4, 4, '#FFFDF7', 0.8);
      box(g, x + dx - 2.4, y - 37 + i, 4.8, 9, c, 1.6);
    });
  } else if (kind === 'paper') {
    fill(g, `M${x + 3} ${y - 30}L${x + 5} ${y - 40}L${x + 13} ${y - 38}L${x + 11} ${y - 28}Z`, '#FFF5DC');
    fill(g, `M${x + 11} ${y - 28}L${x + 14} ${y - 37}L${x + 22} ${y - 35}L${x + 20} ${y - 28}Z`, '#DDB079');
    line(g, `M${x + 6.5} ${y - 36.5}l4.500 1M${x + 6} ${y - 33.5}l4.500 1`, '#9A8A70', 0.9);
  } else if (kind === 'leaf') {
    fill(g, `M${x + 12} ${y - 28}Q${x + 2} ${y - 32} ${x + 4} ${y - 40}Q${x + 13} ${y - 38} ${x + 12} ${y - 28}Z`, '#8CC98A');
    fill(g, `M${x + 12} ${y - 28}Q${x + 12} ${y - 38} ${x + 21} ${y - 39}Q${x + 22} ${y - 31} ${x + 12} ${y - 28}Z`, '#5FA96E');
  }
  card(g, `M${x} ${y - 27}H${x + 24}L${x + 21.5} ${y - 1}H${x + 2.5}Z`, color, 1);
  fill(g, `M${x + 19} ${y - 27}H${x + 24}L${x + 21.5} ${y - 1}H${x + 18}Z`, dark, 0.6);
  card(g, RR(x - 1.5, y - 30, 27, 4.5, 1.8), dark, 0);
  // Three-arrow recycling mark
  const cx = x + 11.5;
  const cy = y - 13;
  for (let i = 0; i < 3; i += 1) {
    g.appendChild(el('path', { d: `M${cx - 3.6} ${cy - 3.4}L${cx} ${cy - 5.6}L${cx + 3} ${cy - 3.6}`, fill: 'none', stroke: '#FFFDF7', 'stroke-width': 1.7, 'stroke-linejoin': 'round', transform: `rotate(${i * 120} ${cx} ${cy})` }));
  }
}

function wasteScene(g, w, h, lv) {
  shell(g, w, h, { wall: '#6FA396', floor: '#8FA79C', wash: 0.2 });
  // Glazed tiles: grid plus a few hand-painted odd tiles
  let grid = '';
  let odd = '';
  for (let y = 24; y < 56; y += 8) grid += `M${WALL_L} ${y}H${w - WALL_L}`;
  for (let x = WALL_L + 8; x < w - WALL_L; x += 8) grid += `M${x} 24V56`;
  for (let i = 0; i < 9; i += 1) odd += `M${WALL_L + 8 + ((i * 5) % 14) * 8} ${24 + ((i * 3) % 4) * 8}h8v8h-8z`;
  fill(g, odd, '#B7D8C4', 0.5);
  line(g, grid, '#DDEFE3', 0.7, { opacity: 0.5 });
  box(g, WALL_L, 21, w - WALL_L * 2, 3, '#2F6A63');
  floorSeams(g, w, h, 18, '#53766D');
  // Drain pipe
  line(g, 'M128 6V58', '#2F5F62', 5);
  line(g, 'M127 6V58', '#8FC3BE', 2);
  box(g, 124, 33, 8, 3.5, '#2F5F62', 1);

  wheelieBin(g, 14, 77, '#3F9463', 'leaf');
  wheelieBin(g, 43, 77, '#3C83AE', 'paper');
  wheelieBin(g, 72, 77, '#E0A93C', 'bottle');
  if (lv === 1) {
    // Tied bag + flattened cardboard
    fill(g, 'M104 50L122 47L124 74L106 76Z', '#D2A36C');
    line(g, 'M113 49L115 75', '#A87843', 1);
    contact(g, 112, 78, 12);
    card(g, 'M101 78Q99 66 108 63L106 59H115L113 63Q123 67 120 78Z', '#5B6B7D', 1);
    line(g, 'M107 63.500H114M105 69Q106 73 105 76', '#C9D4DD', 1.1);
  } else {
    // Bottle press; Lv.3 adds a conveyor and a pressed bale
    contact(g, 114, 79, 17);
    card(g, RR(102, 34, 25, 44, 3), lv >= 3 ? '#E9B949' : '#D9776A', 2);
    box(g, 105, 38, 19, 14, INK_D, 2);
    [['#A7DDE2', 107], ['#F6E3B8', 112], ['#7CC4A6', 117]].forEach(([c, bx], i) => box(g, bx, 45 - i, 4, 7 + i, c, 1));
    line(g, 'M114.500 38V43M108 43.500H121', '#D6DEE4', 2);
    dot(g, 107.5, 57, 1.9, '#6BE0A0');
    dot(g, 113, 57, 1.9, '#FFF5DC');
    card(g, RR(105, 62, 19, 13, 1), '#33465A', 0);
    box(g, 107, 65, 15, 8, '#9AD0CF', 1);
    line(g, 'M111 65v8M117 65v8M107 69h15', '#4E8C91', 1);
    if (lv >= 3) {
      contact(g, 80, 82, 18, 1.4);
      card(g, RR(94, 73, 12, 9, 1), '#8CC9CE', 1);
      line(g, 'M98 73v9M102 73v9', '#FFFDF7', 1);
    }
  }
  pendant(g, 58, 25, '#2F7C83', 34);
  closeBox(g, w, h);
  hangingSign(g, 6, 92, 'คัดแยกขยะ', { frame: P.tealDark, inner: P.paperWhite, ink: P.tealDark, accent: '#3F9463' });
  levelTag(g, w, lv);
}

/* ---------------------------------------------------------------------- gym */

function treadmill(g, x, y, color) {
  contact(g, x + 24, y + 1, 29, 2.4);
  card(g, `M${x} ${y - 4}L${x + 46} ${y - 8}L${x + 48} ${y - 2}L${x + 1} ${y}Z`, '#243449', 1);
  fill(g, `M${x + 4} ${y - 4.2}L${x + 40} ${y - 7.2}L${x + 41} ${y - 5.4}L${x + 4} ${y - 2.6}Z`, '#8FA3B5');
  line(g, `M${x + 42} ${y - 5}L${x + 37} ${y - 32}`, color, 3.6);
  line(g, `M${x + 38} ${y - 25}L${x + 21} ${y - 22}V${y - 18}`, '#D6DEE4', 2.2);
  card(g, `M${x + 29} ${y - 37}L${x + 43} ${y - 34}L${x + 42} ${y - 28}L${x + 30} ${y - 30}Z`, INK_D, 1);
  fill(g, `M${x + 31} ${y - 35}L${x + 40.5} ${y - 33}L${x + 40} ${y - 30}L${x + 31.5} ${y - 31.8}Z`, '#8AE0D2');
}

function gymScene(g, w, h, lv) {
  shell(g, w, h, { wall: '#35596E', floor: '#46586B', wash: 0.12 });
  // Diagonal color-block stripe
  fill(g, `M${WALL_L} ${FLOOR_Y - 3.5}V40L60 ${WALL_T}H84L28 ${FLOOR_Y - 3.5}Z`, P.coral, 0.8);
  fill(g, `M34 ${FLOOR_Y - 3.5}L90 ${WALL_T}H97L41 ${FLOOR_Y - 3.5}Z`, P.mustard, 0.85);
  // Interlocking rubber mats
  let mat = '';
  let tint = '';
  for (let x = 12, i = 0; x < w - 30; x += 26, i += 1) {
    mat += `M${x + 26} ${FLOOR_Y}v7q3 2 0 4v13`;
    if (i % 2) tint += `M${x} ${FLOOR_Y}h26v24h-26z`;
  }
  fill(g, tint, '#6C8094', 0.3);
  line(g, `${mat}M6 72H${w - 6}`, '#26384B', 1, { opacity: 0.7 });

  // Mirror wall: three sheets, sheen, faint reflections of the lamps
  const mx = 92;
  const mw = w - mx - 92;
  card(g, RR(mx, 25, mw, 29, 2), '#D8B778', 1);
  const pane = (mw - 6) / 3;
  for (let i = 0; i < 3; i += 1) {
    const px = mx + 2 + i * (pane + 1);
    box(g, px, 27, pane, 25, i === 1 ? '#A8D4DB' : '#94C5CF', 1);
    fill(g, `M${px + 5} 52L${px + 17} 27H${px + 23}L${px + 11} 52Z`, '#FFFDF7', 0.32);
    fill(g, `M${px} 52V46Q${px + pane / 2} 42 ${px + pane} 46V52Z`, '#5F8F9F', 0.55);
  }

  // Heavy bag on the left
  line(g, 'M34 0V26M34 26L29 32M34 26L39 32', '#D6DEE4', 1.3);
  card(g, RR(26, 32, 16, 34, 5), '#C5524F', 2);
  box(g, 26, 38, 16, 3.2, '#FFF5DC');
  box(g, 26, 57, 16, 3.2, '#8E3438');
  line(g, 'M29.500 43V54', '#F0A58E', 1.6, { opacity: 0.8 });
  contact(g, 34, 78, 10);

  treadmill(g, 62, 78, P.mustard);
  if (lv >= 2) treadmill(g, 120, 78, P.coral);
  else {
    // Bench + kettlebells
    contact(g, 146, 78, 24);
    line(g, 'M130 77V68M162 77V68', '#D6DEE4', 2.6);
    card(g, RR(124, 63, 44, 6, 2.5), P.coral, 1);
  }

  // Barbell rack / dumbbells on the right
  const rx = w - 84;
  if (lv >= 3) {
    contact(g, rx + 38, 79, 40);
    [6, 66].forEach((dx) => {
      card(g, RR(rx + dx, 27, 5, 50, 1), P.mustard, 1);
      for (let y = 32; y < 72; y += 6) dot(g, rx + dx + 2.5, y, 0.9, INK_D);
    });
    card(g, RR(rx + 6, 26, 65, 4, 1), P.mustard, 0);
    line(g, `M${rx - 4} 43H${rx + 80}`, '#E8EEF2', 2.4);
    [[-6, 18, P.coral], [-1, 13, INK_D], [77, 18, P.coral], [73, 13, INK_D]].forEach(([dx, ph, c]) => card(g, RR(rx + dx, 43 - ph / 2, 4.2, ph, 1.4), c, 1));
    card(g, RR(rx + 16, 66, 44, 5.5, 2.4), '#2F7C83', 1);
    line(g, `M${rx + 22} 71V78M${rx + 54} 71V78`, '#D6DEE4', 2.4);
  } else {
    contact(g, rx + 38, 79, 38);
    card(g, `M${rx + 4} 50H${rx + 72}L${rx + 76} 77H${rx}Z`, '#2B3E54', 1);
    [54, 66].forEach((y, r) => {
      card(g, RR(rx + 1, y + 3, 74, 3.4, 1), '#8FA3B5', 0);
      for (let i = 0; i < 4; i += 1) {
        const dx = rx + 6 + i * 17;
        const c = [P.coral, P.mustard, '#5FB0A6', '#E9DCC0'][(i + r) % 4];
        box(g, dx + 3, y - 1, 7, 2, '#E8EEF2');
        box(g, dx, y - 4, 4, 8, c, 1.2);
        box(g, dx + 9, y - 4, 4, 8, c, 1.2);
      }
    });
    if (lv === 1) {
      // Wall clock
      dot(g, rx + 38, 36, 8, '#FFF5DC');
      g.appendChild(circle(rx + 38, 36, 8, 'none', P.mustard, 1.8));
      line(g, `M${rx + 38} 31.500V36L${rx + 41.5} 38`, INK_D, 1.4);
    } else {
      card(g, RR(rx + 20, 26, 36, 19, 2), P.coral, 1);
      line(g, `M${rx + 26} 35.500H${rx + 50}`, '#FFF5DC', 2);
      [28, 46].forEach((dx) => box(g, rx + dx, 30.5, 3, 10, '#FFF5DC', 1));
    }
  }
  // Exercise ball at the front
  contact(g, w - 100, 81, 9, 1.6);
  dot(g, w - 100, 72, 9, '#5FB0A6');
  fill(g, `M${w - 107} 69Q${w - 103} 62 ${w - 96} 65Q${w - 103} 65 ${w - 107} 69Z`, '#CFEDE4', 0.8);
  tube(g, 98, 20, 62);
  if (lv >= 2) tube(g, w - 78, 23, 54);
  closeBox(g, w, h);
  hangingSign(g, w / 2 - 52, 104, 'ฟิตเนสใต้ดิน', { accent: P.coral });
  levelTag(g, w, lv);
}

/* ------------------------------------------------------------------ karaoke */

function arcade(g, x, y, color, screen) {
  contact(g, x + 11, y + 1, 14);
  card(g, `M${x} ${y}V${y - 40}Q${x} ${y - 45} ${x + 5} ${y - 45}H${x + 17}Q${x + 22} ${y - 45} ${x + 22} ${y - 40}V${y}Z`, color, 2);
  box(g, x + 2.5, y - 43, 17, 5, '#FFE4A0', 1.5);
  box(g, x + 3, y - 36, 16, 12, INK_D, 1.5);
  box(g, x + 4.5, y - 34.5, 13, 9, screen, 0.8);
  // Tiny pixel invader
  fill(g, `M${x + 8} ${y - 32}h6v2h1.500v2.500h-9v-2.500h1.500z`, '#FFFDF7');
  fill(g, `M${x + 1} ${y - 22}H${x + 21}L${x + 23} ${y - 16}H${x - 1}Z`, shadeHex(color, 0.65));
  line(g, `M${x + 6} ${y - 18}v-4`, '#E8EEF2', 1.4);
  dot(g, x + 6, y - 22.5, 1.8, P.coral);
  dot(g, x + 13, y - 19, 1.4, P.mustard);
  dot(g, x + 17, y - 19, 1.4, '#8AE0D2');
  box(g, x + 7, y - 11, 8, 6, shadeHex(color, 0.6), 1);
}

function speaker(g, x, y) {
  card(g, RR(x, y - 34, 16, 34, 2), '#2A2440', 1);
  dot(g, x + 8, y - 26, 4, '#8D79B8');
  dot(g, x + 8, y - 26, 1.8, INK_D);
  dot(g, x + 8, y - 11, 6, '#8D79B8');
  dot(g, x + 8, y - 11, 3, INK_D);
}

function karaokeScene(g, w, h, lv) {
  shell(g, w, h, { wall: '#5B3F74', floor: '#6E4660', light: '#FF9FCB', wash: 0.16 });
  // Quilted acoustic panels in two pigments
  let a = '';
  let b = '';
  for (let r = 0; r < 4; r += 1) {
    for (let c = 0; c * 14 + 16 < w - 12; c += 1) {
      const cx = 16 + c * 14 + (r % 2 ? 7 : 0);
      const cy = 22 + r * 9;
      if (cx > w - 15) continue;
      const d = `M${cx} ${cy - 7}L${cx + 6} ${cy}L${cx} ${cy + 7}L${cx - 6} ${cy}Z`;
      if ((r + c) % 3) a += d; else b += d;
    }
  }
  fill(g, a, '#6D4D89', 0.8);
  fill(g, b, '#8A5C98', 0.65);
  // Carpet
  let rug = '';
  for (let x = 20; x < w - 16; x += 22) rug += `M${x} 77l5 -3l5 3l-5 3z`;
  fill(g, rug, '#E2A0A8', 0.35);

  // Mirror ball with paper light rays
  const cx = 30;
  const rays = [[-20, 52, '#FFE4A0'], [34, 58, '#8AE0D2'], [100, 60, '#FF9FCB'], [170, 44, '#FFE4A0']];
  if (lv >= 2) rays.forEach(([dx, y, c]) => fill(g, `M${cx} 30L${cx + dx} ${y}L${cx + dx + (dx < 0 ? 15 : -15)} ${y + 13}Z`, c, 0.17));

  // Stage screen: sunset music video with a two-tone lyric line
  const sx = 74;
  const sw = 92;
  card(g, RR(sx - 3, 24, sw + 6, 37, 3), '#1A1730', 2, { rimColor: '#FF9FCB', rimOpacity: 0.95, rimWidth: 1.5 });
  box(g, sx, 27, sw, 31, '#F5A777', 1.5);
  box(g, sx, 27, sw, 9, '#E3798B', 1.5);
  dot(g, sx + 62, 42, 8, '#FFE9AE');
  fill(g, `M${sx} 47L${sx + 18} 38L${sx + 33} 45L${sx + 50} 36L${sx + 72} 47L${sx + sw} 41V53H${sx}Z`, '#8B4F7E');
  box(g, sx, 47, sw, 11, '#3F6E8E', 1.5);
  line(g, `M${sx + 54} 49.500h16M${sx + 58} 52h9`, '#FFE9AE', 1.2);
  // Palm
  line(g, `M${sx + 11} 58Q${sx + 14} 46 ${sx + 12} 39`, '#33244A', 1.8);
  line(g, `M${sx + 12} 39q-7 -3 -10 2M${sx + 12} 39q-3 -7 -8 -6M${sx + 12} 39q4 -7 9 -4M${sx + 12} 39q7 -1 9 4`, '#33244A', 1.7);
  box(g, sx + 26, 53, 24, 2.6, '#FFE066', 1.2);
  box(g, sx + 50, 53, 20, 2.6, '#FFFDF7', 1.2);

  speaker(g, 52, 62);
  speaker(g, 172, 62);

  // Tufted sofa seen from the front, with cushions
  contact(g, 108, 81, 76, 2.4);
  card(g, RR(38, 62, 140, 11, 5), '#C24B5C', 1);
  let tuft = '';
  for (let x = 58; x < 172; x += 20) tuft += `M${x} 64v7`;
  line(g, tuft, '#8B2F43', 1.1);
  card(g, RR(36, 71, 144, 9, 3), '#DB6671', 1);
  card(g, RR(31, 65, 12, 15, 4), '#B24054', 1);
  card(g, RR(173, 65, 12, 15, 4), '#B24054', 1);
  g.appendChild(el('g', { transform: 'rotate(-10 54 68)' })).appendChild(paperShape(RR(48, 62, 12, 11, 2.5), P.mustard, { shadow: 1 }));
  g.appendChild(el('g', { transform: 'rotate(9 162 68)' })).appendChild(paperShape(RR(156, 62, 12, 11, 2.5), '#5FB0A6', { shadow: 1 }));
  // Low table: jug, glasses, snack bowl, microphone
  card(g, RR(82, 72, 52, 4, 1.6), '#F0D3A0', 1);
  box(g, 87, 76, 3, 6, '#9A6B51');
  box(g, 126, 76, 3, 6, '#9A6B51');
  box(g, 90, 63, 7, 9, '#F2C14E', 1.4);
  box(g, 90, 62, 7, 2.6, '#FFFDF7', 1.2);
  box(g, 100, 66, 4.5, 6, '#A7DDE2', 1);
  fill(g, 'M109 68H121L119 72H111Z', '#FFF5DC');
  fill(g, 'M110 68Q112 64 115 66Q118 63.500 120 68Z', '#E8955A');
  line(g, 'M124 71L130 68', INK_D, 1.8);
  dot(g, 131, 67, 2.2, '#D6DEE4');

  // Arcade corner
  const nArc = lv >= 3 ? 3 : lv;
  const arcs = [['#2F8B92', '#1E4F70'], ['#E0A03C', '#7A2F56'], ['#D9665C', '#24406B']];
  const span = w - 14 - 200;
  for (let i = 0; i < nArc; i += 1) arcade(g, 200 + (span / nArc) * (i + 0.5) - 11, 76, arcs[i][0], arcs[i][1]);
  // Dart board fills the left corner until the mirror ball replaces it
  if (lv === 1) {
    dot(g, 28, 38, 9, INK_D);
    dot(g, 28, 38, 7.4, '#FFF5DC');
    dot(g, 28, 38, 5, P.coral);
    dot(g, 28, 38, 2.6, '#FFF5DC');
    dot(g, 28, 38, 1.2, P.coral);
  }

  if (lv >= 2) {
    line(g, `M${cx} 0V25`, '#D6DEE4', 1);
    dot(g, cx, 30, 6.5, '#C9D7E6');
    fill(g, `M${cx - 5} 27h4v3h-4zM${cx + 1} 25h3v3h-3zM${cx} 31h4v3h-4z`, '#FFFDF7');
    fill(g, `M${cx - 5} 31h3v3h-3zM${cx + 1} 28h4v3h-4z`, '#FF9FCB');
  }
  closeBox(g, w, h);
  hangingSign(g, 132, 112, 'เกม & คาราโอเกะ', { frame: '#3C234B', ink: '#3C234B', accent: '#E57EC2' });
  levelTag(g, w, lv);
}

/* ----------------------------------------------------------------- workshop */

function workshopScene(g, w, h, lv, zone) {
  shell(g, w, h, { wall: '#667B82', floor: '#857766', wash: 0.14 });
  floorSeams(g, w, h, 22, '#54483C');
  // Pegboard with outlined tools
  card(g, RR(13, 25, 72, 29, 2), '#D9AE74', 1);
  let holes = '';
  for (let y = 29; y < 53; y += 5) for (let x = 18; x < 83; x += 6) holes += `M${x} ${y}h1v1h-1z`;
  fill(g, holes, '#94683C', 0.7);
  // Hammer
  line(g, 'M23 33V49', '#8A4F2E', 2.6);
  card(g, 'M18 30H27L29 33H18Z', '#4C5D6E', 1);
  // Spanner
  line(g, 'M36 35V48', '#E8EEF2', 2.8);
  fill(g, 'M32.500 28.500L34.500 32H37.500L39.500 28.500Q41 34 36 36Q31 34 32.500 28.500Z', '#E8EEF2');
  dot(g, 36, 48, 2.4, '#E8EEF2');
  // Hand saw
  card(g, 'M45 31L64 34V38L45 41Z', '#E8EEF2', 1);
  card(g, RR(62, 32, 9, 9, 2.4), P.coral, 0);
  box(g, 64.5, 34.5, 4, 4, '#D9AE74', 1);
  // Screwdrivers
  [[48, P.mustard], [55, '#3D8F94'], [62, P.coral]].forEach(([x, c]) => {
    box(g, x - 1.6, 44, 3.2, 5, c, 1);
    line(g, `M${x} 49v4`, '#E8EEF2', 1.4);
  });
  // Tape roll
  g.appendChild(circle(78, 38, 3.8, 'none', INK_D, 2.6));

  // Pump / machine corner grows with the level
  const px = 92;
  line(g, `M${px + 8} 6V34M${px + 34} 6V40`, '#3B5560', 5);
  line(g, `M${px + 7} 6V34M${px + 33} 6V40`, '#C46F55', 2.6);
  contact(g, px + 21, 78, 23);
  if (lv >= 2) {
    card(g, RR(px, 32, 21, 45, 6), lv >= 3 ? P.mustard : '#3D8F94', 2);
    box(g, px, 41, 21, 2.4, INK_D, 0, 0.35);
    box(g, px, 65, 21, 2.4, INK_D, 0, 0.35);
    dot(g, px + 10.5, 53, 6, '#FFF5DC');
    g.appendChild(circle(px + 10.5, 53, 6, 'none', INK_D, 1.4));
    line(g, `M${px + 10.5} 53L${px + 14} 49.500`, P.coral, 1.6);
  } else {
    // Ladder
    line(g, `M${px + 3} 76L${px + 8} 30M${px + 19} 76L${px + 15} 30`, '#E3B25A', 2.6);
    line(g, `M${px + 7} 38h9M${px + 6} 47h11M${px + 5} 56h12M${px + 4} 65h14`, '#E3B25A', 2);
  }
  card(g, RR(px + 24, 37, 19, 40, 2), '#40566B', 1);
  box(g, px + 27, 41, 13, 9, '#FFF5DC', 1);
  fill(g, `M${px + 34.5} 41.500L${px + 30.5} 46.500H${px + 33}L${px + 31.5} 49.500L${px + 36.5} 44.800H${px + 34}Z`, '#E8794A');
  [[0, '#6BE0A0'], [4.5, P.mustard], [9, P.coral]].forEach(([dx, c]) => dot(g, px + 29 + dx, 55, 1.6, c));
  line(g, `M${px + 28} 62h11M${px + 28} 66h11M${px + 28} 70h11`, '#23364A', 1.4);

  // Workbench: thick top, drawers, vise, toolbox
  contact(g, 48, 80, 42);
  card(g, RR(12, 65, 28, 14, 1), '#9C5F3C', 1);
  box(g, 15, 68, 22, 4, '#C08558', 1);
  box(g, 15, 73.5, 22, 4, '#C08558', 1);
  dot(g, 26, 70, 1, INK_D);
  dot(g, 26, 75.5, 1, INK_D);
  line(g, 'M78 66V79', '#8A4F2E', 4);
  card(g, RR(9, 60.5, 77, 5.5, 1.6), '#D99B72', 2);
  card(g, RR(16, 51, 25, 10, 2), P.coral, 1);
  line(g, 'M23 51v-3.500h11v3.500', '#7E2F38', 2);
  box(g, 16, 54.5, 25, 1.6, '#7E2F38');
  box(g, 26.5, 53.5, 4, 3.6, '#FFE4A0', 0.8);
  if (lv >= 2) {
    // Drill press
    box(g, 66, 58, 15, 3, '#33465A', 1);
    line(g, 'M78 58V44', '#33465A', 3);
    card(g, RR(65, 43, 15, 7, 2), '#5FB0A6', 1);
    line(g, 'M69 50V57', '#E8EEF2', 1.8);
  } else {
    // Paint tins
    [[52, '#3D8F94'], [61, P.mustard]].forEach(([x, c]) => {
      box(g, x, 53, 7.5, 8, '#D6DEE4', 1);
      box(g, x, 55.5, 7.5, 4, c);
    });
  }
  pendant(g, 58, 22, P.coral, 32, 62);
  closeBox(g, w, h);
  hangingSign(g, 6, 92, `คลังช่าง ${zone}`);
  levelTag(g, w, lv);
}

/* ------------------------------------------------------------------- public */

/** Paints one amenity. Returns false for unknown ids so future content still gets a bare room. */
export function paintBasementRoom(g, id, w, h, lv, slots, zone) {
  if (id === 'parking') parkingScene(g, w, h, lv, slots);
  else if (id === 'storage') storageScene(g, w, h, lv);
  else if (id === 'waste') wasteScene(g, w, h, lv);
  else if (id === 'basement_gym') gymScene(g, w, h, lv);
  else if (id === 'karaoke_lounge') karaokeScene(g, w, h, lv);
  else if (id === 'tech_workshop') workshopScene(g, w, h, lv, zone);
  else {
    shell(g, w, h, { wall: '#4B6377', floor: '#6B7883' });
    closeBox(g, w, h);
    levelTag(g, w, lv);
    return false;
  }
  return true;
}

/** Empty plot: a freshly dug raw-concrete box with a "vacant" plaque. */
export function paintEmptyBasementSlot(parent, x, y, w, h, label, variant = 0) {
  const g = el('g', { class: 'b1-empty-slot', transform: `translate(${x} ${y})` });
  shell(g, w, h, { wall: '#3F5A74', floor: '#546B80', wash: 0.08 });
  // Formwork seams, tie holes, hairline crack
  line(g, `M${w / 3} ${WALL_T}V56M${(w / 3) * 2} ${WALL_T}V56`, '#2B4058', 1);
  [w / 6, w / 2, (w / 6) * 5].forEach((cx) => { dot(g, cx, 14, 1.3, '#2B4058'); dot(g, cx, 52, 1.3, '#2B4058'); });
  line(g, `M${w - 34} ${WALL_T}l-4 7l5 5l-3 6`, '#2B4058', 1);
  if (variant % 3 === 0) {
    contact(g, 24, 79, 13);
    card(g, 'M12 79Q14 68 24 66Q34 69 37 79Z', '#A9895F', 1);
    line(g, 'M29 73L39 52', '#D99B72', 2.2);
    fill(g, 'M25 70L31 73L28 80Q22 78 25 70Z', '#C9D4DD');
  } else if (variant % 3 === 1) {
    contact(g, w - 26, 79, 17);
    [0, 1, 2].forEach((i) => card(g, RR(w - 42 + i * 2, 73 - i * 4.5, 32 - i * 3, 4.5, 1), i % 2 ? '#C08558' : '#D99B72', i ? 0 : 1));
  } else {
    trafficCone(g, 22, 79);
    trafficCone(g, 37, 80);
  }
  closeBox(g, w, h);
  g.appendChild(el('rect', { x: 3, y: 3, width: w - 6, height: h - 6, rx: 5, fill: 'none', stroke: '#A9CDED', 'stroke-width': 1.6, 'stroke-dasharray': '7 5', opacity: 0.8 }));
  line(g, `M${w / 2 - 36} 0V29M${w / 2 + 36} 0V29`, '#C9B48C', 1.2);
  card(g, RR(w / 2 - 50, 28, 100, 24, 4), P.creamCore, 2);
  g.appendChild(thaiLabel(w / 2, 44.5, label, { size: 13, fill: P.navyDeep, weight: 800 }));
  parent.appendChild(g);
}

/** Real stair flight for the access core (follows the actors' walk path: top-left to bottom-right). */
export function paintBasementStairs(parent, x, y, w, h) {
  const g = el('g', { class: 'b1-stairs', transform: `translate(${x} ${y})` });
  shell(g, w, h, { wall: '#4E7480', floor: '#5F7480', wash: 0.14 });
  lightCone(g, 40, 27, 17, 62, '#FFE4A0', 0.12);
  // Stepped flight cut from one sheet, treads highlighted
  const n = 7;
  const x0 = 4;
  const y0 = 35;
  const dx = (w - 14) / n;
  const dy = (h - 5 - y0) / n;
  let d = `M${x0} ${h - 3}V${y0}`;
  let treads = '';
  for (let i = 0; i < n; i += 1) {
    d += `h${dx.toFixed(2)}v${dy.toFixed(2)}`;
    treads += `M${(x0 + i * dx).toFixed(2)} ${(y0 + i * dy).toFixed(2)}h${dx.toFixed(2)}`;
  }
  card(g, `${d}V${h - 3}Z`, '#B98A63', 2);
  fill(g, `M${x0} ${h - 3}V${y0 + 16}L${w - 22} ${h - 3}Z`, '#7E5940', 0.6);
  line(g, treads, '#FFE9C4', 1.8);
  // Handrail
  let posts = '';
  for (let i = 0; i <= n; i += 3) posts += `M${(x0 + i * dx + 3).toFixed(1)} ${(y0 + i * dy).toFixed(1)}v-11`;
  line(g, posts, '#E8EEF2', 1.4);
  line(g, `M${x0 + 1} ${y0 - 11.5}L${(x0 + 6 * dx + 5).toFixed(1)} ${(y0 + 6 * dy - 10.5).toFixed(1)}`, P.coral, 2.4);
  dot(g, 40, 26, 2.8, '#FFF3B8');
  closeBox(g, w, h);
  card(g, RR(w / 2 - 22, 3, 44, 17, 4), P.tealDark, 1, { rimColor: P.mustard, rimOpacity: 0.8 });
  g.appendChild(thaiLabel(w / 2, 15.6, 'ทางลง', { size: 11, fill: P.creamCore, weight: 800 }));
  parent.appendChild(g);
}

/** Cross-section of the soil: torn paper layers with stones, roots and a few buried finds. */
export function paintEarthCut(parent, x, y, w, h, thin = false) {
  const g = el('g', { class: 'b1-earth-cut', transform: `translate(${x} ${y})` });
  box(g, 0, 0, w, h, '#6B4835');
  const wave = (yy, amp, step, phase) => {
    let d = `M0 ${h}V${yy}`;
    for (let px = 0, i = phase; px < w; px += step, i += 1) {
      const nx = Math.min(w, px + step);
      d += `Q${((px + nx) / 2).toFixed(1)} ${(yy + (i % 2 ? amp : -amp)).toFixed(1)} ${nx.toFixed(1)} ${yy}`;
    }
    return `${d}V${h}Z`;
  };
  fill(g, wave(h * 0.42, h * 0.3, 38, 0), '#543627');
  fill(g, wave(h * 0.74, h * 0.24, 54, 1), '#3E2A22');
  const stones = ['#A98867', '#8D9BA3', '#C9A67C'];
  for (let px = thin ? 20 : 74, i = 0; px < w - 10; px += thin ? 47 : 33, i += 1) {
    g.appendChild(el('ellipse', { cx: px, cy: h * (0.35 + ((i * 7) % 5) * 0.1), rx: 2.4 + (i % 3) * 0.9, ry: 1.5 + (i % 2) * 0.6, fill: stones[i % 3], opacity: 0.85 }));
  }
  if (!thin) {
    let roots = '';
    for (let px = 104; px < w - 20; px += 121) roots += `M${px} 0q2 4 -1 7M${px + 1} 3q5 1 6 5M${px + 9} 0q-1 3 2 6`;
    line(g, roots, '#C49A72', 1.1, { opacity: 0.8 });
    // Buried bone and an old pot
    line(g, `M${w * 0.56} ${h - 4}l9 -2`, '#F2E4C8', 2);
    [[0, 0], [0.6, 2], [9, -2.6], [9.6, -0.6]].forEach(([ox, oy]) => dot(g, w * 0.56 + ox, h - 5 + oy, 1.4, '#F2E4C8'));
    fill(g, `M${w * 0.81} ${h - 8}h7q3 3 0 6h-7q-3 -3 0 -6z`, '#C46F55');
    line(g, `M${w * 0.81} ${h - 8}h7`, '#F0A58E', 1.2);
  }
  line(g, `M0 0.600H${w}`, '#C49A72', 1.2, { opacity: 0.55 });
  parent.appendChild(g);
}
