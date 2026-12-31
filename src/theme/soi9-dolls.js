/** Paper dolls: prizes of the balloon stall and toy decoration of the market. Static art, no state. */
import { el, f, l, C, paperShape, SHADOWBOX_PALETTE as P } from '../core/scene-kit.js';

const card = (d, fill) => paperShape(d, fill, { shadow: 1 });
const pair = (x, y, r) => C(-x, y, r) + C(x, y, r);
const snout = (y, w, h, fill) => el('ellipse', { cx: 0, cy: y, rx: w, ry: h, fill });

/** Ears and other parts behind the head, head colour, then the parts on the face. */
const DOLLS = {
  bear: ['#B97A4B', () => [card(pair(10, -11, 6), '#B97A4B'), f(pair(10, -11, 3), '#F2C9A0')], () => [snout(5, 7, 5.4, '#F2D9B8'), f(C(0, 2.6, 2.2), P.navyDeep)]],
  cat: ['#E8953D', () => [card('M-15-3L-14-20-2-12zM15-3L14-20 2-12z', '#E8953D')], () => [f('M-2 3h4l-2 2.6z', P.coralDark), l('M-7 5l-9-2M-7 7l-9 2M7 5l9-2M7 7l9 2M-6-9l5 2.4M6-9l-5 2.4', P.navyDeep, 1.2)]],
  rabbit: ['#F4E4E0', () => [card('M-12-8q-6-24 2-26q8 2 6 24zM12-8q6-24-2-26q-8 2-6 24z', '#F4E4E0'), f('M-10-12q-3-16 1-18q4 2 2 17zM10-12q3-16-1-18q-4 2-2 17z', '#E9A6A6')], () => [f('M-2.4 2h4.8l-2.4 3z', '#D9707C'), f(box(-2.6, 6, 5.2, 4), P.paperWhite), f(pair(9, 4, 2.6), '#E9A6A6')]],
  duck: [P.mustard, () => [l('M0-14q-2-7 5-8M0-14q2-5 7-3', P.mustardDark, 2.2)], () => [card('M-9 3Q0-2 9 3Q6 9 0 9T-9 3z', '#E8743D'), l('M-7 4Q0 7 7 4', '#A8452A', 1.1)]],
  buffalo: ['#5D6675', () => [card('M-10-9Q-26-10-23-24Q-15-17-6-13zM10-9Q26-10 23-24Q15-17 6-13z', '#E7D8B8'), card('M-13-3l-10 1 8 6zM13-3l10 1-8 6z', '#5D6675')], () => [snout(7, 9, 5.6, '#B9A79C'), f(pair(3.4, 6.4, 1.4), P.navyDeep)]],
  elephant: ['#8FA9C4', () => [card('M-8-10Q-28-16-26 2Q-22 12-10 7zM8-10Q28-16 26 2Q22 12 10 7z', '#8FA9C4'), f('M-11-6Q-22-9-21 1Q-18 7-11 4zM11-6Q22-9 21 1Q18 7 11 4z', '#E9B9B4')], () => [card('M-4 1Q-5 14 2 19Q8 19 8 14Q3 15 4 1z', '#8FA9C4'), l('M-3 7h6M-2 11h6', '#5F7A98', 1.1)]],
};

function box(x, y, w, h) {
  return `M${x} ${y}h${w}v${h}h${-w}z`;
}

/** Head of about 36 x 36 around 0,0. */
export function buildDoll(id) {
  const [fill, back, face] = DOLLS[id] || DOLLS.bear;
  return [...back(), card(C(0, 0, 15), fill), ...face(), f(pair(6, -3, 1.9), P.navyDeep), f(pair(5.4, -3.6, 0.7), P.paperWhite)];
}
