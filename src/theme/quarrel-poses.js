/**
 * Arm poses for the paper people of avatar-base.js, laid over the finished figure: the figure itself is not changed.
 * Poses are drawn facing right and mirrored for the other side. Frame 100 x 170, feet at y 170. Static art, no state.
 */
import { el, f, l, at, C, R, RR, circle, paperShape, shadeHex, SHADOWBOX_PALETTE as P } from '../core/scene-kit.js';
import { AVATAR_SKIN_PALETTES } from '../core/avatar-base.js';
import { buildProp } from './quarrel-props.js';

/** Outlines of the resting arms in avatar-base.js; a test keeps the two files in step. */
export const REST_ARMS = Object.freeze({ l: 'M33 81C24 85 19 98 18 115l13 3q3-20 8-28z', r: 'M67 81C76 85 81 98 82 115l-13 3q-3-20-8-28z' });
const REST_HANDS = { l: ['25', '119'], r: ['76', '122'] };
const SHADOW = P.shadowSoft;

/** pose -> [elbow x, elbow y, hand x, hand y, hand shape] of the back arm (l) and the arm on the side they face (r). */
const POSES = {
  point: { l: [13, 105, 31, 118, 'fist'], r: [84, 98, 105, 86, 'point'] },
  hips: { l: [12, 104, 31, 119, 'fist'], r: [88, 104, 69, 119, 'fist'] },
  fists: { l: [15, 96, 9, 70, 'fist'], r: [85, 96, 91, 70, 'fist'] },
  cross: { l: [23, 107, 60, 101, 'fist'], r: [77, 107, 41, 109, 'fist'] },
  shrug: { l: [19, 109, 2, 95, 'open'], r: [81, 109, 98, 95, 'open'] },
  sorry: { l: [21, 110, 47, 95, 'wai'], r: [79, 110, 53, 95, 'wai'] },
  shock: { l: [15, 98, 29, 67, 'open'], r: [85, 98, 71, 67, 'open'] },
  scratch: { r: [91, 84, 74, 38, 'fist'] },
  talk: { r: [82, 108, 101, 96, 'open'] },
  throw: { l: [13, 105, 31, 118, 'fist'], r: [87, 86, 104, 66, 'open'] },
  wag: { r: [86, 98, 92, 70, 'point'] },
  cheer: { l: [14, 88, 11, 60, 'open'], r: [86, 88, 89, 60, 'open'] },
  popcorn: { l: [20, 111, 37, 116, 'fist'], r: [82, 108, 60, 100, 'fist'] },
  film: { l: [19, 110, 40, 104, 'fist'], r: [87, 104, 82, 82, 'fist'] },
  whisper: { l: [15, 99, 31, 68, 'open'], r: [82, 109, 70, 118, 'fist'] },
};
export const POSE_IDS = Object.freeze(Object.keys(POSES));

const mirror = (spec) => spec && [100 - spec[0], spec[1], 100 - spec[2], spec[3], spec[4]];

function hand(ex, ey, x, y, shape, skin, dark) {
  const len = Math.hypot(x - ex, y - ey) || 1;
  const [ux, uy] = [(x - ex) / len, (y - ey) / len];
  const finger = (turn, size) => {
    const [c, s] = [Math.cos(turn), Math.sin(turn)];
    return `M${x} ${y}l${((ux * c - uy * s) * size).toFixed(1)} ${((ux * s + uy * c) * size).toFixed(1)}`;
  };
  if (shape === 'point') return [l(finger(0, 14), skin, 4.4), circle(x, y, 6, skin), l(`M${x - 2} ${y - 1}l4 3`, dark, 1.2)];
  if (shape === 'open') return [l([-0.62, -0.2, 0.2, 0.62].map((t) => finger(t, 10.5)).join('') + finger(1.35, 8.5), skin, 3.6), circle(x, y, 5.8, skin)];
  if (shape === 'wai') return [f(`M${x - 4} ${y + 7}L${x - 3} ${y - 10}Q${x} ${y - 15} ${x + 3} ${y - 10}L${x + 4} ${y + 7}z`, skin), l(`M50 ${y - 11}V${y + 6}`, dark, 1.2)];
  return [circle(x, y, 6.4, skin), l(`M${x - 2.5} ${y - 3}v3M${x + 0.5} ${y - 3.5}v3M${x + 3} ${y - 2.5}v2.5`, dark, 1.1)];
}

function arm(side, [ex, ey, hx, hy, shape], top, [skin, dark]) {
  const sx = side === 'l' ? 35 : 65;
  const [wx, wy] = [hx - (hx - ex) * 0.22, hy - (hy - ey) * 0.22];
  const d = `M${sx} 89Q${(sx + ex * 3) / 4} ${(89 + ey) / 2 - 3} ${ex} ${ey}L${wx.toFixed(1)} ${wy.toFixed(1)}`;
  const g = el('g', { class: 'pose-arm' });
  g.append(
    l(d, SHADOW, 13, { opacity: 0.17, transform: 'translate(1.8 2.6)' }), ...hand(ex, ey, hx, hy, shape, skin, dark),
    l(d, shadeHex(top, 0.8), 13.4), l(d, shadeHex(top, side === 'l' ? 0.93 : 1), 11.6), l(d, '#FFF8EB', 1.2, { opacity: 0.34, transform: 'translate(-2.6 -2.6)' }),
  );
  return { node: g, d };
}

/** Swaps one resting arm for a bent one, in the figure and in its cast shadow. */
function bend(root, side, spec, top, skin) {
  const rest = [...root.children].filter((n) => n.getAttribute('d') === REST_ARMS[side]);
  const palm = [...root.children].find((n) => n.tagName === 'circle' && n.getAttribute('cx') === REST_HANDS[side][0] && n.getAttribute('cy') === REST_HANDS[side][1]);
  if (!rest.length || !palm) return;
  const { node, d } = arm(side, spec, top, skin);
  const isOver = spec[3] < 74 || ['wai', 'fist'].includes(spec[4]);
  if (isOver) root.appendChild(node);
  else palm.after(node);
  for (const old of [...rest, palm]) old.remove();
  for (const shade of root.querySelectorAll('.avatar-cast-shadow')) for (const part of [...shade.children]) if (part.getAttribute('d') === REST_ARMS[side]) part.replaceWith(l(d, SHADOW, 13));
}

const pan = () => [l('M0 0L14 5', P.navyDeep, 4.6), paperShape('M8-1a21 7 0 1 0 42 0a21 7 0 1 0-42 0z', '#4A5263', { shadow: 1, thickness: 4 }), f('M14-3q4-6 13-4q11-3 16 3q-5 6-15 5q-11 2-14-4z', P.paperWhite), f('M24-4a5 2.6 0 1 0 10 0a5 2.6 0 1 0-10 0z', P.mustard)];
const bottle = () => [paperShape('M-3-30H3V-20Q8-17 8-11V9H-8V-11Q-8-17-3-20z', P.woodDark, { shadow: 1 }), f(R(-8, -10, 16, 11), P.mustard), f(R(-3.5, -34, 7, 5), P.coral), l('M-5-12V6', '#fff', 1.2, { opacity: 0.4 })];
const HOLDS = {
  pan: () => at(76, 122, 1, pan()),
  fish_sauce: () => at(78, 122, 1, bottle()),
  moo_ping_bag: () => at(79, 134, 0.72, [buildProp('moo_ping_bag')]),
};
const pineapple = (x, y, s) => at(x, y, s, [f('M0-6l-4-5 3 1 1-4 1 4 3-1z', P.leafLight), f('M0-6Q5-5 5 1T0 7T-5 1T0-6z', P.mustard), l('M-3.5-2l6 6M3.5-2l-6 6', P.mustardDark, 0.9)]);
const COSTUMES = {
  pineapple: { top: P.tealMid, draw: () => [pineapple(41, 97, 0.92), pineapple(59, 95, 0.92), pineapple(50, 111, 0.92), pineapple(38, 124, 0.92), pineapple(62, 123, 0.92)] },
  glitter: { draw: () => [f([[34, 14], [43, 6], [54, 10], [64, 15], [71, 26], [30, 25], [40, 90], [60, 98], [48, 112]].map(([x, y]) => `M${x} ${y - 4}l1.4 2.6 2.8 1.4-2.8 1.4-1.4 2.6-1.4-2.6-2.8-1.4 2.8-1.400z`).join(''), P.mustard), f(C(50, 16, 1.6) + C(37, 19, 1.5) + C(60, 6, 1.5) + C(55, 88, 1.5), P.coral)] },
};

/** Changes of clothes and hand things that must be known before the figure is drawn. */
export function dressFor(look, { hold, costume } = {}) {
  return { ...look, ...(hold ? { prop: 'none' } : {}), ...(COSTUMES[costume]?.top ? { top: COSTUMES[costume].top, acc: 'none', sig: undefined } : {}) };
}

/** options: { pose, facing: 1 | -1, hold, costume }. A hand that holds something stays down; the other one does the talking. */
export function posePerson(figure, look, { pose = '', facing = 1, hold = '', costume = '' } = {}) {
  const root = figure.firstElementChild;
  const top = look.top || P.tealMid;
  const skin = AVATAR_SKIN_PALETTES[look.skin] || AVATAR_SKIN_PALETTES[0];
  if (COSTUMES[costume]) {
    const firstArm = [...root.children].find((n) => n.getAttribute('d') === REST_ARMS.r);
    const extra = at(0, 0, 1, COSTUMES[costume].draw());
    if (costume === 'glitter') root.appendChild(extra);
    else firstArm?.before(extra);
  }
  const base = POSES[pose];
  const isBusy = Boolean(hold) || (look.prop && look.prop !== 'none');
  if (base) {
    let set = facing < 0 ? { l: mirror(base.r), r: mirror(base.l) } : base;
    if (isBusy) set = { l: { point: facing < 0 ? set.l : mirror(POSES.wag.r), hips: set.l, cross: mirror(POSES.hips.r), sorry: mirror(POSES.shrug.r) }[pose] || set.l || mirror(base.r) };
    if (set.l) bend(root, 'l', set.l, top, skin);
    if (set.r) bend(root, 'r', set.r, top, skin);
  }
  if (HOLDS[hold]) {
    const holder = HOLDS[hold]();
    root.append(holder, circle(76, 122, 5.6, skin[0]));
  }
  return figure;
}

// --- The neighbours who came to watch --------------------------------------

const popcorn = () => at(48, 113, 1, [f(C(-8, -12, 5) + C(0, -15, 5.6) + C(8, -12, 5) + C(-3, -10, 5) + C(4, -9, 5), '#FFF3C9'), f(C(-9, -13, 2) + C(1, -17, 2.2) + C(8, -13, 2), P.nightGold), paperShape('M-13-9H13L9 16H-9z', P.paperWhite, { shadow: 1 }), f('M-13-9h5.200l1.5 25h-2.700zM-2.6-9h5.200l-.8 25h-3.600zM7.8-9H13L9 16H6.300z', P.coral)]);
const phone = () => at(18, 72, 1, [paperShape(RR(-9, -17, 18, 32, 3), P.navyDeep, { shadow: 1 }), f(C(-4, -12, 2.4), P.tealSoft), f(C(4, -12, 1.6), P.coral), l('M-15-19l-5-4M0-23v-6M15-19l5-4', P.warmYellow, 2.2)]);
const chair = () => at(50, 0, 1, [paperShape('M-45 172L-40 92Q0 74 40 92L45 172z', P.coral, { shadow: 2 }), f('M-25 100h7v52h-7zM-4 97h8v55h-8zM18 100h7v52h-7z', P.coralDark, { opacity: 0.75 }), l('M-38 95Q0 78 38 95', '#fff', 1.8, { opacity: 0.45 })]);
const chairArms = () => at(50, 0, 1, [paperShape(`${RR(-49, 124, 17, 9, 4)}${RR(32, 124, 17, 9, 4)}`, P.coral, { shadow: 1 })]);
const WATCHERS = [
  { pose: 'popcorn', mood: 'happy', front: popcorn },
  { pose: 'film', facing: -1, mood: 'main', front: phone },
  { pose: 'cross', mood: 'happy', back: chair, front: chairArms },
  { pose: 'whisper', mood: 'happy' },
];
/** `build(look, mood)` draws the figure. The place in the row decides what the watcher brought along. */
export function buildWatcher(index, look, build) {
  const kind = WATCHERS[index % WATCHERS.length];
  const plain = { ...look, prop: 'none' };
  const figure = posePerson(build(plain, kind.mood), plain, { pose: kind.pose, facing: kind.facing });
  const root = figure.firstElementChild;
  if (kind.back) root.prepend(kind.back());
  if (kind.front) root.appendChild(kind.front());
  return figure;
}
