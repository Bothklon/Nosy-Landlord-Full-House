/** Looks of the market the player opens with the market book: sign colours, bulbs and hanging paper. */
import { f, l, at, C, R, paperShape, thaiLabel, SHADOWBOX_PALETTE as P } from '../core/scene-kit.js';
import { buildDoll } from './soi9-dolls.js';
import { buildCard } from './soi9-cards.js';

const n1 = (v) => Number(v.toFixed(1));
const card = (d, fill, shadow = 1) => paperShape(d, fill, { shadow });
const DOLL_ORDER = ['bear', 'cat', 'rabbit', 'duck', 'buffalo', 'elephant'];

function star(r) {
  let d = '';
  for (let i = 0; i < 10; i += 1) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const rr = i % 2 ? r * 0.5 : r;
    d += `${i ? 'L' : 'M'}${n1(Math.cos(a) * rr)} ${n1(16 + Math.sin(a) * rr)}`;
  }
  return `${d}z`;
}

const CARD_ORDER = ['moon', 'cat', 'star', 'heart', 'key', 'flame'];

const petals = (r, size) => [0, 1, 2, 3, 4].map((i) => C(n1(Math.cos(i * 1.257) * r), n1(16 + Math.sin(i * 1.257) * r), size)).join('');

/** One hanging piece, its string starts at 0,0 and it is about 30 wide and 34 high. */
const PIECES = {
  lantern(i) {
    const c = [P.coral, P.mustard, P.tealMid][i % 3];
    return [f(C(0, 17, 19), P.warmYellow, { opacity: 0.22 }), card('M-9 4H9Q17 17 9 30H-9Q-17 17-9 4z', c), l('M-4 5q-6 12 0 24M4 5q6 12 0 24', P.navyNight, 1.2, { opacity: 0.3 }), f(R(-8, 2, 16, 4) + R(-8, 28, 16, 4), P.navyDeep), l('M0 32v8M-3 32v6M3 32v6', P.coralDark, 1.4)];
  },
  fair(i) {
    const [a, b] = [[P.coral, P.creamCore], [P.mustard, P.coralDark], [P.tealMid, P.creamCore]][i % 3];
    let rays = '';
    for (let k = 0; k < 6; k += 1) rays += `M0 16L${n1(Math.cos(k * 1.047) * 15)} ${n1(16 + Math.sin(k * 1.047) * 15)}L${n1(Math.cos(k * 1.047 + 0.52) * 15)} ${n1(16 + Math.sin(k * 1.047 + 0.52) * 15)}z`;
    return [card(C(0, 16, 15), a), f(rays, b), f(C(0, 16, 4.5), P.navyDeep), l('M-3 31l-3 9M3 31l3 9', a, 2.4)];
  },
  toys: (i) => [at(0, 18, 0.92, buildDoll(DOLL_ORDER[i % DOLL_ORDER.length]))],
  smoke: (i) => (i % 2
    ? [l('M0 0V36', '#D9B27C', 2.6), card('M-7 5q7-4 14 0v7q-7 4-14 0zM-7 14q7-4 14 0v7q-7 4-14 0zM-7 23q7-4 14 0v7q-7 4-14 0z', '#CD762A'), l('M-4 8l6 2M-4 17l6 2M-4 26l6 2', '#7A3F1C', 1.4)]
    : [f(C(0, 18, 19), '#FF9A4D', { opacity: 0.2 }), card('M0 34Q-16 31-13 17Q-10 9-4 4Q-5 12-1 13Q-1 4 6-2Q6 8 11 14Q18 30 0 34z', '#D9482F'), f('M0 32Q-8 30-6 21Q-3 16 1 12Q2 19 5 21Q8 30 0 32z', P.warmYellow)]),
  paper(i) {
    if (i % 2) return [card('M-16 4H16V24H4L0 31-4 24H-16z', [P.coral, P.tealMid][((i - 1) / 2) % 2]), f(C(-7, 14, 2.4) + C(0, 14, 2.4) + C(7, 14, 2.4), P.paperWhite)];
    return [card('M-15 2H15V32H-15z', '#F7F0DC'), f(R(-11, 6, 22, 5) + R(-11, 14, 10, 8), P.navyDeep), l('M2 15h9M2 19h9M-11 25h22M-11 29h16', '#6F7684', 1.6)];
  },
  fate: (i) => [at(0, 18, 0.33, buildCard(CARD_ORDER[i % CARD_ORDER.length]))],
  garden(i) {
    const c = ['#E88BA0', P.mustard, '#B79AD6'][i % 3];
    return [card('M-16 16q4-15 16-12q12-3 16 12q-3 14-16 13q-13 1-16-13z', P.leafDark), f('M-14 26l-5 9 9-4zM14 26l5 9-9-4z', P.leafLight), f(petals(7.4, 5.4), c), f(C(0, 16, 4.2), P.creamCore)];
  },
  stars: (i) => [f(C(0, 16, 21), P.warmYellow, { opacity: 0.16 }), card(star(i % 2 ? 12 : 16), i % 3 === 1 ? '#C9D6F2' : P.warmYellow)],
};

/** sign = frame, board and letter colour. An id that is not here falls back to the plain look. */
export const THEMES = {
  plain: { sign: [P.coralDark, P.navyDeep, P.mustard], bulb: P.warmYellow },
  lantern: { sign: ['#8E2F3C', '#4A1826', '#FFD98A'], bulb: '#FFB37A' },
  fair: { sign: ['#1F6B70', '#FFF5DC', '#A83F49'], bulb: '#FFD98A' },
  toys: { sign: ['#C9743F', '#FFF5DC', '#7A4630'], bulb: '#FFC9B0' },
  smoke: { sign: ['#A8341F', '#2B1C22', '#FFB35C'], bulb: '#FF9A5C' },
  paper: { sign: ['#3A4252', '#F7F0DC', '#1F2633'], bulb: '#FFF1C9' },
  fate: { sign: ['#74406A', '#2A1838', '#F2CF7A'], bulb: '#E3B8FF' },
  garden: { sign: ['#2F6B4F', '#F4F1DC', '#2F6B4F'], bulb: '#D9F0B0' },
  stars: { sign: ['#5B6FA6', '#121D38', '#FFF5DC'], bulb: '#CFE0FF' },
};

export const getThemeStyle = (id) => THEMES[id] || THEMES.plain;

/** Two garlands beside the sign, and one piece in every gap between the stalls. */
export function buildThemeDecor(id) {
  const piece = PIECES[id];
  if (!piece) return [];
  const [, , ink] = THEMES[id].sign;
  const out = [l('M-90-34Q0 34 86 26M480-34Q390 34 304 26', ink === '#FFF5DC' ? '#C9D6F2' : P.navyDeep, 1.6)];
  const spots = [[-46, -9], [2, 10], [46, 21], [436, -9], [388, 10], [344, 21]];
  spots.forEach(([x, y], i) => out.push(at(x, y, 1, piece(i))));
  [[131, 94], [259, 94], [3, 306], [131, 306], [259, 306], [387, 306]].forEach(([x, y], i) => out.push(l(`M${x} ${y - 8}v8`, P.navyDeep, 1.4), at(x, y, 0.8, piece(i + 1))));
  return out;
}

export const buildSignText = (id, text) => thaiLabel(195, 55, text, { size: 22, weight: 900, fill: getThemeStyle(id).sign[2] });
