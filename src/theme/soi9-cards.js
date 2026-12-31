/** Fortune cards of the market: paper pictures, 72 x 104 around 0,0. Static art, no state. */
import { f, l, at, C, R, RR, paperShape, SHADOWBOX_PALETTE as P } from '../core/scene-kit.js';

const card = (d, fill, shadow = 1) => paperShape(d, fill, { shadow });
const rays = (r1, r2, count) => Array.from({ length: count }, (_, i) => {
  const a = (i * Math.PI * 2) / count;
  return `M${(Math.cos(a) * r1).toFixed(1)} ${(Math.sin(a) * r1).toFixed(1)}L${(Math.cos(a) * r2).toFixed(1)} ${(Math.sin(a) * r2).toFixed(1)}`;
}).join('');
const STAR = 'M0-19L5-6 19-6 8 3 12 17 0 9-12 17-8 3-19-6-5-6z';

/** Background colour and the picture in the middle. */
const FACES = {
  ear: ['#CDE3DF', () => [card('M-9 18Q-16 4-13-8Q-9-21 3-20Q16-18 14-3Q12 6 6 10Q4 21-3 22Q-8 22-9 18z', '#E9B48C'), l('M-6-4Q-5-13 3-13Q9-11 7-4Q5 1 0 4Q-2 9-1 13', '#A8663F', 2.6), l('M19-14q6 8 0 18M25-18q9 12 0 26', P.coralDark, 2.4)]],
  hand: ['#F4D9B5', () => [card('M-12 22V0q-6-8-3-10q3-1 6 5V-16q3-4 6 0V-20q3-4 6 0v5q3-3 6 1v6q3-2 5 1V8q0 9-6 14z', '#E9B48C'), l('M-3-14V0M3-16V0M9-9V1', '#A8663F', 1.6), l(C(3, 11, 5), P.coralDark, 2)]],
  heart: ['#F6CFCB', () => [l(rays(24, 29, 10), P.coralDark, 2.4), card('M0 20Q-24 4-19-10Q-11-21 0-9Q11-21 19-10Q24 4 0 20z', P.coral, 2), f('M-13-8q4-7 9-4q-7 3-7 10z', '#fff', { opacity: 0.5 })]],
  flame: ['#3B2B3E', () => [card('M0 24Q-20 20-17 2Q-14-8-6-14Q-7-5-2-3Q-3-16 7-25Q6-12 14-4Q24 18 0 24z', '#E8743D', 2), f('M0 22Q-10 19-8 8Q-5 2 0-3Q1 5 6 8Q11 19 0 22z', P.warmYellow)]],
  moon: ['#22395A', () => [f(C(0, 0, 25), P.warmYellow, { opacity: 0.16 }), card('M8-22Q-16-22-18 0Q-16 22 8 22Q-5 14-5 0Q-5-14 8-22z', P.warmYellow), l('M-14 4q3 4 7 2M-13-5l4 1', P.navyDeep, 1.8), f(C(17, -12, 2) + C(21, 8, 1.6) + C(12, 1, 1.4), P.creamCore)]],
  key: ['#D8E2C2', () => [card(`${C(0, -12, 11)}M-3-2H3V24H-3zM3 12h9v5H3zM3 20h7v4H3z`, P.mustard, 2), f(C(0, -12, 5), '#D8E2C2'), l('M-20-20l4 4M20-20l-4 4M-22 2h5M22 2h-5', P.navyDeep, 2)]],
  cat: ['#F6E3B0', () => [card('M-15-2L-15-20-5-13H5L15-20V-2Q16 12 0 12T-15-2z', P.paperWhite, 2), card('M12 14V-8q5-7 9 0V6q0 7-9 8z', P.paperWhite), f('M-13-16l5 4-5 3zM13-16l-5 4 5 3z', P.coral), l('M-9-3q3-4 6 0M3-3q3-4 6 0M-2 3h4M0 3v3', P.navyDeep, 1.8), f(R(-12, 12, 24, 4), P.coralDark), f(C(0, 18, 5), P.mustard)]],
  star: ['#1B2D48', () => [l('M-4-6L-26-28M4-14L-10-30M-10 4L-30-8', '#8FA9D6', 2.6), at(6, 6, 1, [card(STAR, P.warmYellow, 2)])]],
};

/** The front of a card, or its back when no id is given. */
export function buildCard(id = null) {
  const frame = [card(RR(-36, -52, 72, 104, 8), P.paperWhite, 2)];
  if (!FACES[id]) return [...frame, f(RR(-31, -47, 62, 94, 5), '#74406A'), l(RR(-26, -42, 52, 84, 4), P.mustard, 1.6), l(rays(12, 22, 12), P.mustard, 1.8), card(C(0, 0, 9), P.warmYellow), f(C(4, -2, 8), '#74406A')];
  const [ground, draw] = FACES[id];
  return [...frame, f(RR(-31, -47, 62, 94, 5), ground), l(RR(-28, -44, 56, 88, 4), P.mustardDark, 1.4), ...draw()];
}
