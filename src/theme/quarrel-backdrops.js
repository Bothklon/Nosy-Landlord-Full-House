/**
 * Backdrops of the secret stories, built like a paper box: wash, wall, furniture, light, and a cut frame in front.
 * Static art, no state. Gradient ids repeat between pictures on purpose: the same id always holds the same colours.
 */
import { el, f, l, at, C, R, RR, paperShape, shadeHex, SHADOWBOX_PALETTE as P } from '../core/scene-kit.js';
import { buildProp } from './quarrel-props.js';

const W = 360;
const H = 240;
const FLOOR = 176;
const card = (d, fill, shadow = 1) => paperShape(d, fill, { shadow });
const thick = (d, fill, shadow = 2) => paperShape(d, fill, { shadow, thickness: 2 });

// --- Watercolour helpers ---------------------------------------------------

const stopsOf = (grad, stops) => {
  stops.forEach(([color, opacity = 1], i) => grad.appendChild(el('stop', { offset: i / (stops.length - 1), 'stop-color': color, 'stop-opacity': opacity })));
  const defs = el('defs');
  defs.appendChild(grad);
  return defs;
};
/** A shape filled with a wash that runs from the top colour to the bottom colour. */
const wash = (id, d, y1, y2, ...colors) => [stopsOf(el('linearGradient', { id: `qb-${id}`, gradientUnits: 'userSpaceOnUse', x1: 0, x2: 0, y1, y2 }), colors.map((c) => [c])), f(d, `url(#qb-${id})`)];
const glow = (id, x, y, rx, ry, color, opacity = 0.7) => [stopsOf(el('radialGradient', { id: `qb-${id}` }), [[color, opacity], [color, opacity * 0.4], [color, 0]]), el('ellipse', { cx: x, cy: y, rx, ry, fill: `url(#qb-${id})` })];
/** Uneven stain of paint, the mark of a wet brush. */
const bloom = (x, y, s, color, opacity = 0.16) => at(x, y, s, [f('M-30-6Q-26-24-4-20T26-16Q38 0 24 13T-8 18Q-34 14-30-6z', color, { opacity }), f('M-20-3Q-14-15 3-12T17 3Q10 14-6 11T-20-3z', color, { opacity: opacity * 0.7 })]);
const text = (x, y, size, fill, words) => el('text', { x, y, 'text-anchor': 'middle', 'font-size': size, 'font-weight': 800, fill }, words);
const sideShade = () => [
  stopsOf(el('linearGradient', { id: 'qb-sides' }), [['#161B33', 0.36], ['#161B33', 0], ['#161B33', 0], ['#161B33', 0], ['#161B33', 0], ['#161B33', 0.36]]),
  f(R(0, 0, W, H), 'url(#qb-sides)'),
];

// --- Shared pieces ---------------------------------------------------------

function shell(id, [wallTop, wallLow], [panelTop, panelLow], [floorTop, floorLow], seam) {
  const panels = Array.from({ length: 8 }, (_, i) => RR(4 + i * 45, FLOOR - 40, 37, 30, 3)).join('');
  return [
    ...wash(`${id}-wall`, R(0, 0, W, FLOOR), 0, FLOOR, wallTop, wallLow),
    bloom(110, 74, 1.5, '#fff', 0.2), bloom(262, 60, 1.7, shadeHex(wallLow, 0.8), 0.13), bloom(24, 112, 1.2, shadeHex(wallLow, 0.8), 0.13),
    ...wash(`${id}-panel`, R(0, FLOOR - 48, W, 48), FLOOR - 48, FLOOR, panelTop, panelLow),
    f(panels, '#161B33', { opacity: 0.13, transform: 'translate(1.4 1.8)' }), f(panels, panelTop, { opacity: 0.75 }), l(`M0 ${FLOOR - 41}H${W}`, '#fff', 1, { opacity: 0.4 }),
    thick(R(-4, FLOOR - 52, W + 8, 6), P.woodLight, 1), card(R(-4, FLOOR - 7, W + 8, 8), shadeHex(panelLow, 0.72)),
    ...wash(`${id}-floor`, R(0, FLOOR, W, H - FLOOR), FLOOR, H, floorTop, floorLow),
    l([-150, -92, -40, 6, 48, 88, 130, 180].map((dx) => `M${180 + dx} ${FLOOR}L${180 + dx * 1.75} ${H}`).join('') + `M0 ${FLOOR + 14}H${W}M0 ${FLOOR + 36}H${W}`, seam, 1.4, { opacity: 0.7 }),
    f(R(0, FLOOR, W, 6), '#161B33', { opacity: 0.18 }), bloom(70, 214, 1.4, '#fff', 0.1), bloom(300, 206, 1.3, seam, 0.16),
  ];
}
const lamp = (x) => [
  ...glow('lamp', x, 34, 120, 92, P.warmYellow, 0.75), ...glow('lamp-floor', x, 204, 116, 30, P.warmYellow, 0.6),
  l(`M${x} 0V14`, P.navyDeep, 2.4), thick(`M${x - 17} 27Q${x} 3 ${x + 17} 27z`, P.mustard, 1), f(`M${x - 13} 24Q${x - 7} 12 ${x} 11Q${x - 6} 16 ${x - 8} 24z`, '#fff', { opacity: 0.4 }), f(`M${x - 7} 28a7 6 0 0 0 14 0z`, P.creamCore),
];
/** The eyes of somebody behind a door that is not quite closed. */
const peek = (x, y, skin) => at(x, y, 1, [f('M-9-16Q0-25 9-16V22H-9z', skin), f('M-10-10Q-8-27 9-21V-13Q-2-17-10-10z', '#2c221e'), f(`${C(-3.5, -3, 3.4)}${C(4, -3, 3.4)}`, P.paperWhite), f(`${C(-2.6, -2.6, 1.8)}${C(4.9, -2.6, 1.8)}`, P.navyDeep), l('M-7-9q3-3 6-1.5M1.5-10.5q4-1.5 6 1.5', P.navyDeep, 1.4), l('M-2 6h5', P.coralDark, 1.6)]);
function door(x, color, { ajar = 0, skin = '#eac09e' } = {}) {
  const dark = shadeHex(color, 0.7);
  const leaf = [thick(R(-32, -128, 64, 128), color), f('M-32-128h22L-32-40z', '#fff', { opacity: 0.1 }),
    f(RR(-24, -119, 48, 46, 3) + RR(-24, -64, 48, 54, 3), dark, { opacity: 0.55 }), f(RR(-22, -116, 46, 43, 3) + RR(-22, -61, 46, 51, 3), color), l('M-21-73V-116H23M-21-11V-61H23', '#fff', 1, { opacity: 0.3 }),
    card(C(0, -96, 3.4), P.mustard), f(C(0, -96, 1.7), P.navyDeep), card(RR(20, -74, 7, 17, 3), P.mustardDark), card(C(23.5, -68, 3.6), P.mustard)];
  const hinge = ajar > 0 ? -32 : 32;
  return at(x, FLOOR, 1, [
    thick(R(-40, -137, 80, 137), P.woodDark), l('M-37-134V0M37-134V0', P.woodLight, 1.6, { opacity: 0.6 }), f(R(-32, -128, 64, 128), P.navyNight),
    ...(ajar ? [f(R(-32, -128, 64, 128), '#8A5628', { opacity: 0.55 }), peek(ajar * 23, -102, skin), peek(ajar * 23, -52, '#c9936c'), el('g', { transform: `translate(${hinge} 0) scale(0.7 1) translate(${-hinge} 0)` })] : leaf),
  ].map((node) => {
    if (ajar && node.tagName === 'g' && !node.firstChild) for (const part of leaf) node.appendChild(part);
    return node;
  }));
}
const plate = (x, y, words) => at(x, y, 1, [thick(RR(-22, -11, 44, 22, 4), P.paperWhite, 1), text(0, 5, 15, P.navyDeep, words)]);
const plant = (x, y, s = 1) => at(x, y, s, [f('M-13 0a13 4 0 1 0 26 0a13 4 0 1 0-26 0z', '#161B33', { opacity: 0.22 }), card('M0-16q-19-3-19-24q12 3 17 13q-4-20 3-31q10 13 4 31q5-11 16-12q0 20-21 23z', P.leafDark), l('M-1-18q-9-6-13-16M2-20q0-16 2-28M4-18q6-6 11-13', P.leafLight, 1.6), thick('M-10-18H10L7 0H-7z', '#C9744A', 1), f('M-11-20H11V-15H-11z', '#DB8A5F')]);
const pair = (x, y, c, s = 0.5) => at(x, y, s, [[0, 0], [15, 5]].map(([dx, dy]) => at(dx, dy, 1, [card('M-13-9Q-6-13-1-8Q7-4 16-4Q18 3 13 5H-13z', c), f('M-13 2h28v4h-28z', P.creamCore)])));
const cable = (y, sag) => l(`M0 ${y}Q180 ${y + sag} 360 ${y}`, P.navyDeep, 1.8);
const bulbs = (y, sag, n = 9) => [cable(y, sag), ...Array.from({ length: n }, (_, i) => {
  const t = (i + 0.5) / n;
  const by = y + 2 * t * (1 - t) * sag;
  return at(t * W, by, 1, [f(C(0, 6, 9), P.warmYellow, { opacity: 0.24 }), f(R(-1.6, 0, 3.2, 3), P.navyDeep), f(C(0, 6, 3.6), i % 3 ? P.nightGold : '#FFF3C9')]);
})];
const stars = (list) => f(list.map(([x, y, r = 1]) => C(x, y, r)).join(''), P.creamCore, { opacity: 0.8 });
const moon = (x, y) => [...glow('moon', x, y, 46, 46, P.warmYellow, 0.55), card(C(x, y, 13), P.warmYellow), f(C(x + 4, y - 3, 2.4) + C(x - 4, y + 4, 3), P.mustard, { opacity: 0.35 })];
/** A block of flats at night. Some windows have a person who has nothing better to do. */
function block(x, y, w, color, lit, people = []) {
  const cols = Math.floor((w - 6) / 24);
  const parts = [thick(R(x, y, w, FLOOR - y), color), f(R(x - 3, y - 4, w + 6, 6), shadeHex(color, 1.35))];
  for (let row = 0; y + 14 + row * 30 < FLOOR - 24; row += 1) for (let c = 0; c < cols; c += 1) {
    const i = row * cols + c;
    const wx = x + 7 + c * 24;
    const wy = y + 12 + row * 30;
    parts.push(f(R(wx - 1.5, wy - 1.5, 20, 20), shadeHex(color, 0.6)), f(R(wx, wy, 17, 17), lit.includes(i) ? P.nightGold : '#33496A'));
    if (people.includes(i)) parts.push(f(`${C(wx + 8, wy + 8, 4)}M${wx + 1} ${wy + 17}q7-9 15 0z`, P.navyNight));
    parts.push(l(`M${wx + 8.5} ${wy}v17`, shadeHex(color, 0.6), 1.2), f(R(wx - 3, wy + 17, 23, 3), shadeHex(color, 1.5)));
  }
  return parts;
}
const washer = (x, inside) => at(x, FLOOR + 4, 1, [
  f('M-38 0a38 5 0 1 0 76 0a38 5 0 1 0-76 0z', '#161B33', { opacity: 0.22 }), thick(RR(-34, -86, 68, 86, 7), '#F4F1E8'), f('M-34-80q0-6 7-6h14l-20 60z', '#fff', { opacity: 0.8 }), f(R(-34, -69, 68, 2.4), P.tealSoft),
  card(C(-21, -77, 5), P.coral), l('M-21-77l2-3', P.paperWhite, 1.6), f(RR(-8, -82, 34, 9, 3), P.navyDeep), f(RR(-5, -80, 13, 5, 1), P.leafLight),
  thick(C(0, -33, 25), '#B9CBD0', 1), f(C(0, -33, 19.5), P.tealDark), f('M-19.5-32Q-9-42 1-34T19.5-36A19.5 19.5 0 0 1-19.5-32z', P.waterCyan), at(0, -28, 0.55, inside), f(C(-10, -25, 2.2) + C(8, -20, 1.6) + C(12, -29, 2.4), '#fff', { opacity: 0.8 }), f('M-14-42Q-9-50 0-51Q-7-45-10-38z', '#fff', { opacity: 0.5 }),
]);
const bike = (x, color, s = 1) => at(x, FLOOR + 8, s, [
  f('M-46 0a46 5 0 1 0 92 0a46 5 0 1 0-92 0z', '#0E1A2E', { opacity: 0.35 }), card(C(-29, -14, 14) + C(31, -14, 14), P.navyNight), f(C(-29, -14, 8.6) + C(31, -14, 8.6), '#8FA3AD'), f(C(-29, -14, 3) + C(31, -14, 3), P.navyDeep),
  thick('M-42-32Q-30-40-10-38L-2-24H12L22-52L30-50L34-24L18-12H-16L-20-28z', color), f('M-39-31Q-28-37-12-35L-15-31Q-28-33-39-31z', '#fff', { opacity: 0.35 }), card('M-40-39Q-24-47-6-40L-9-34H-36z', P.navyDeep),
  l('M22-52L13-60M24-52l11-5', P.navyDeep, 3.4), f(C(12, -63, 4.4), '#8FA3AD'), ...glow('beam', 32, -44, 15, 13, P.warmYellow, 0.8), f(C(30, -44, 4.6), P.warmYellow), f(R(-47, -30, 5, 6), P.coral),
]);

// --- Scenes ----------------------------------------------------------------

/** Car of the neighbour, from the front, with somebody else's cone on the roof. */
const car = () => {
  const cone = at(0, -98, 0.92, [buildProp('traffic_cone')]);
  cone.setAttribute('data-thing', 'traffic_cone');
  return at(180, FLOOR + 16, 1, [
  f('M-60 1a60 7 0 1 0 120 0a60 7 0 1 0-120 0z', '#0E1A2E', { opacity: 0.4 }), card(RR(-47, -18, 18, 20, 4) + RR(29, -18, 18, 20, 4), P.navyNight),
  cone,
  thick('M-35-46L-25-74Q0-82 25-74L35-46z', '#E3EDEE'), f('M-28-48L-21-69Q0-75 21-69L28-48z', '#48708A'), f('M-24-50L-17-69L-6-71L-15-49z', '#fff', { opacity: 0.35 }), l('M-8-49q8-6 15 0', P.navyNight, 2),
  thick('M-52-38Q-50-49-35-49H35Q50-49 52-38V-12Q52-7 46-7H-46Q-52-7-52-12z', '#E3EDEE'), f('M-50-24H50V-14H-50z', '#B9CBD0'), f(RR(-20, -35, 40, 8, 3), P.navyDeep), l('M-17-31H17', '#8FA3AD', 1.2),
  ...glow('head', 0, 0, 0, 0, P.warmYellow), ...[-37, 37].map((x) => at(x, -31, 1, [el('ellipse', { cx: 0, cy: 0, rx: 17, ry: 14, fill: 'url(#qb-head)' }), card(C(0, 0, 6.5), P.warmYellow), f(C(-1.6, -1.8, 2), '#fff')])),
  thick(RR(-19, -22, 38, 12, 2), P.paperWhite, 0), text(0, -12.4, 10, P.navyDeep, 'หอ 9'), l('M-52-42l-7-4M52-42l7-4', '#E3EDEE', 4),
  ]);
};

const pineapples = () => at(0, 0, 1, [buildProp('shirt')]);
const pinned = (x, y, w, h, tilt, fill = P.paperWhite) => el('g', { transform: `rotate(${tilt} ${x + w / 2} ${y})` });
function note(x, y, w, h, tilt, fill, lines = 2) {
  const g = pinned(x, y, w, h, tilt);
  g.append(card(R(x, y, w, h), fill), l(Array.from({ length: lines }, (_, i) => `M${x + 3} ${y + 7 + i * 4}h${w - 6 - (i % 2) * 4}`).join(''), P.navyDeep, 1.1, { opacity: 0.55 }), f(C(x + w / 2, y + 1.5, 1.8), P.coral));
  return g;
}

const BACKS = {
  door: (room) => [
    ...shell('door', ['#F8E7C8', '#E9C79C'], ['#9CC9BE', '#6FA59E'], ['#D39A6E', '#A9683F'], '#8E5534'), ...lamp(180),
    door(180, P.tealMid), plate(180, 27, room), door(22, P.coral, { ajar: 1 }), door(338, P.mustardDark, { ajar: -1, skin: '#f7d9c4' }),
    thick(RR(93, 58, 42, 58, 3), P.woodWarm), f(R(97, 62, 34, 50), '#D9A877'), thick(RR(95, 53, 38, 16, 3), P.coral, 1), text(114, 65.5, 12, P.paperWhite, 'เงียบ'), note(98, 74, 14, 17, -4, P.paperWhite, 3), note(115, 73, 14, 14, 5, '#FFE4A0'), note(102, 94, 20, 14, 2, '#F9D6C8'),
    f(RR(228, 60, 30, 34, 3), '#161B33', { opacity: 0.2, transform: 'translate(2 3)' }), card(RR(228, 60, 30, 34, 3), '#DCE4E0'), f(C(243, 73, 8), P.paperWhite), l('M243 73l4-5M235 85h16M235 89h16', P.coralDark, 1.6), l('M243 60V0', '#8FA3AD', 2.4),
    thick(RR(236, 103, 15, 34, 6), P.coral, 1), f(RR(238, 107, 3.4, 24, 1.6), '#fff', { opacity: 0.4 }), f(R(238, 114, 11, 9), P.creamCore), l('M243 103v-5h9v13', P.navyDeep, 2.6),
    f(`M146 ${FLOOR + 5}H214L222 ${FLOOR + 18}H138z`, '#161B33', { opacity: 0.22, transform: 'translate(1 2)' }), f(`M146 ${FLOOR + 4}H214L222 ${FLOOR + 16}H138z`, P.coralDark), l(`M147 ${FLOOR + 7}H213M143 ${FLOOR + 13}H217`, P.peach, 1.6, { opacity: 0.8 }),
    pair(118, FLOOR + 6, P.mustard), pair(230, FLOOR + 6, P.leafDark), plant(270, FLOOR + 6, 0.8), ...sideShade(),
  ],
  parking: () => [
    ...wash('night', R(0, 0, W, FLOOR), 0, FLOOR, '#14233C', '#2E4A6E', '#7A6C86'), stars([[24, 20], [92, 12, 1.3], [138, 44], [222, 16], [250, 52, 1.3], [342, 14]]), ...moon(306, 40),
    ...block(-6, 58, 84, '#22344F', [0, 4, 5, 7], [4]), ...block(284, 74, 84, '#2A3D5C', [1, 3, 5, 8], [3]), bloom(180, 120, 2.2, '#D8A7A0', 0.12),
    thick(R(74, 112, 212, FLOOR - 112), '#7D8CA0'), l('M74 126H286M74 142H286M74 158H286M104 112V126M150 112V126M202 112V126M250 112V126M88 126V142M128 126V142M228 126V142M270 126V142M104 142V158M250 142V158', '#5F6E84', 1.8), card(R(70, 107, 220, 7), '#A3B1C0'), bloom(116, 142, 1, '#fff', 0.12), bloom(246, 134, 1, P.navyDeep, 0.18),
    ...wash('asphalt', R(0, FLOOR, W, H - FLOOR), FLOOR, H, '#6A6E7C', '#3E4354'), f(R(0, FLOOR, W, 6), '#0E1A2E', { opacity: 0.3 }), bloom(40, 222, 1.4, '#fff', 0.07), ...glow('lot', 180, 206, 130, 32, P.warmYellow, 0.4),
    f(`M104 ${FLOOR}h6L88 ${H}H77zM250 ${FLOOR}h6L283 ${H}H272z`, P.mustard), text(180, 222, 17, P.mustard, 'ที่ประจำของ'),
    l(`M22 0V${FLOOR}M338 0V${FLOOR}`, '#A3B1C0', 5), l(`M20.5 0V${FLOOR}M336.5 0V${FLOOR}`, '#DCE4E8', 1.4), ...Array.from({ length: 18 }, (_, i) => f(`M${i * 20} 0h20v${i % 2 ? 9 : 12}h-20z`, i % 2 ? '#3A647A' : '#2A5268')), ...bulbs(13, 16),
    bike(38, P.coral, 0.86), bike(326, P.tealMid, 0.86), at(180, 70, 0.72, [thick(RR(-20, -20, 40, 36, 6), P.tealMid), text(0, 8, 27, P.paperWhite, 'P')]), car(), ...sideShade(),
  ],
  kitchen: () => [
    ...shell('kitchen', ['#5D6C8C', '#8C8AA0'], ['#C98F78', '#9C6354'], ['#8E9DA6', '#5C6D7C'], '#4C5B6B'),
    f(Array.from({ length: 26 }, (_, i) => RR((i % 13) * 28 - 1, 82 + Math.floor(i / 13) * 21, 26, 19, 2)).join(''), '#C8CBD2', { opacity: 0.3 }), f(RR(27, 82, 26, 19, 2) + RR(251, 103, 26, 19, 2) + RR(111, 103, 26, 19, 2), P.mustard, { opacity: 0.35 }),
    thick(RR(246, 32, 62, 48, 4), P.woodDark), ...wash('kwin', R(251, 37, 52, 38), 37, 75, '#14233C', '#3A5578'), f(C(290, 48, 6), P.warmYellow), stars([[260, 46], [272, 56], [264, 64]]), l('M277 37V75', P.woodDark, 3),
    at(62, 60, 1, [thick(C(0, 0, 13), P.paperWhite, 1), l('M0 0V-8M0 0L7 4', P.navyDeep, 2.2), f(C(0, 0, 2), P.coral)]),
    thick(R(-6, 126, 136, 52), P.woodWarm), f(R(-6, 126, 136, 4), '#161B33', { opacity: 0.22 }), thick(R(-8, 119, 140, 7), P.paperWhite, 1), ...[4, 48, 92].map((x) => at(x, 134, 1, [f(RR(0, 0, 36, 38, 2), P.woodDark, { opacity: 0.45 }), f(RR(1.5, 2, 34, 36, 2), '#C47C56'), f(C(30, 18, 2.4), P.mustard)])),
    thick(RR(16, 109, 66, 10, 3), P.navyDeep, 1), f('M24 109q6-9 12 0zM56 109q6-9 12 0z', P.waterCyan), card(RR(44, 91, 32, 17, 3), '#8FA3AD'), l('M44 97h-7M76 97h7', P.navyDeep, 3.4), f('M42 91h36l-3-5h-30z', '#C9D6DA'), f(C(60, 84, 2.6), P.coral),
    thick(R(224, 126, 146, 52), P.woodWarm), thick(R(220, 119, 152, 7), P.paperWhite, 1), ...[230, 274, 318].map((x) => at(x, 134, 1, [f(RR(0, 0, 36, 38, 2), P.woodDark, { opacity: 0.45 }), f(RR(1.5, 2, 34, 36, 2), '#C47C56'), f(C(6, 18, 2.4), P.mustard)])), card(RR(300, 96, 28, 23, 7), P.paperWhite), f(RR(304, 100, 20, 5, 2), P.tealSoft), f(C(314, 112, 3.4), P.coral), card('M334 119V100h4v-7h6v7h4v19z', P.leafDark), f(R(334, 106, 14, 8), P.creamCore),
    // The fridge stands open in the middle: this is the light of the whole scene, and the egg tray is empty
    ...glow('fridge', 180, 128, 150, 118, '#FFF0B8', 0.95), thick(RR(142, 42, 76, 140, 7), '#C9D6DA'), ...wash('cold', RR(148, 48, 64, 128, 4), 48, 176, '#FFFDF0', '#FFE9A8'),
    f(R(148, 84, 64, 3) + R(148, 116, 64, 3) + R(148, 146, 64, 3), '#A9BEC6'), card(RR(152, 62, 12, 22, 3), P.leafLight), card(RR(167, 68, 16, 16, 2), P.coral), card('M190 84V66h3v-6h6v6h3v18z', P.woodDark), f(R(190, 71, 12, 7), P.mustard),
    card(RR(153, 104, 54, 12, 3), '#B9A58C'), f(Array.from({ length: 6 }, (_, i) => C(159 + i * 8.4, 105, 3.2)).join(''), '#7E6C58'), card(RR(154, 128, 22, 18, 4), P.tealSoft), card('M184 146q-2-14 10-14t10 14z', P.leafDark), card(RR(152, 156, 56, 18, 2), '#DCE9EE'),
    thick(`M218 42L246 52V188L218 182z`, '#E7EFF1'), f('M223 54L240 60V84L223 80zM223 96L240 99V122L223 121zM223 136L240 138V164L223 160z', '#A9BEC6', { opacity: 0.7 }), card(RR(226, 104, 6, 15, 2), P.coral), f(C(235, 73, 3.4), P.mustard), ...glow('spill', 180, 206, 110, 28, '#FFF0B8', 0.75), ...sideShade(),
  ],
  laundry: () => [
    ...shell('laundry', ['#E4F1EC', '#B5D3CD'], ['#7FB9BC', '#4F8E96'], ['#E3D2AF', '#B9A077'], '#A58C62'), ...lamp(180),
    thick(RR(8, 56, 62, 38, 4), P.tealMid, 1), text(39, 72, 14, P.paperWhite, 'ซัก'), text(39, 88, 14, P.nightGold, '20 บาท'), thick(R(290, 88, 70, 5), P.woodDark, 1), card(RR(298, 62, 17, 26, 3), P.coral), f(R(298, 70, 17, 8), P.creamCore), card(RR(319, 68, 14, 20, 3), P.mustard), card('M338 88V72h5v-7h7v7h4v16z', P.leafDark),
    cable(57, 16), ...[[102, 'towel'], [146, 'sock'], [214, 'sock'], [258, 'towel']].map(([x, id]) => at(x, 78, 0.8, [f(R(-11, -24, 3, 9) + R(8, -24, 3, 9), P.woodWarm), buildProp(id)])),
    washer(36, [buildProp('towel')]), washer(324, [buildProp('sock')]), washer(180, [pineapples()]),
    f(C(214, 180, 5) + C(222, 172, 3.4) + C(140, 184, 4) + C(148, 175, 2.6), '#fff', { opacity: 0.55 }),
    at(180, 0, 1, [f('M-42 216a42 5 0 1 0 84 0a42 5 0 1 0-84 0z', '#161B33', { opacity: 0.25 }), card('M-34 192q8-22 24-9q12-16 26-2q12-8 18 11z', P.coral), card('M-12 192q4-15 17-10q12 0 12 10z', P.paperWhite, 0), thick('M-38 190H38L30 216H-30z', P.woodLight), l('M-36 197H36M-34 204H34M-32 211H32M-22 191l4 25M0 191v25M22 191l-4 25', P.woodDark, 1.7)]), ...sideShade(),
  ],
  street: () => [
    ...wash('dusk', R(0, 0, W, FLOOR), 0, FLOOR, '#1A2B4A', '#41557F', '#C98A86'), stars([[20, 26], [84, 16, 1.3], [134, 30], [240, 14], [270, 34, 1.3], [348, 24]]), ...moon(318, 38), bloom(180, 40, 2.4, '#F0A58E', 0.1),
    ...block(-6, 74, 92, '#24375A', [0, 2, 4, 7, 8], [2, 7]), ...block(276, 60, 92, '#2E4467', [1, 3, 5, 6, 10], [5, 6]),
    thick(R(98, 48, 164, FLOOR - 48), '#F3DFBF'), bloom(132, 92, 1, '#B86E4B', 0.14), bloom(236, 118, 1.1, '#B86E4B', 0.14), ...wash('lobby', R(114, 100, 58, 76), 100, FLOOR, '#FFF0B8', '#F2B95E'), f('M122 176V140h12v36zM146 128h18v3h-18zM148 118h4v10h-4zM156 114h5v14h-5z', P.woodWarm), l('M143 100V176', P.woodDark, 2.6), l('M114 100H172V176M114 100V176', P.woodDark, 3),
    thick(R(190, 100, 52, 76), P.tealMid), f(RR(196, 107, 40, 28, 2) + RR(196, 142, 40, 30, 2), P.tealDark, { opacity: 0.45 }), card(C(236, 138, 3), P.mustard),
    ...Array.from({ length: 9 }, (_, i) => card(`M${95 + i * 19} 74h19v15q-9.5 11-19 0z`, i % 2 ? P.paperWhite : P.coral)), thick(RR(118, 40, 124, 29, 5), P.coralDark), l('M122 44H238', '#fff', 1.2, { opacity: 0.4 }), text(180, 60, 17, P.paperWhite, 'หอนี้มีเรื่อง'),
    ...wash('road', R(0, FLOOR, W, H - FLOOR), FLOOR, H, '#666B7C', '#3A4054'), thick(R(-4, FLOOR, W + 8, 11), '#CDB893', 1), l('M34 176v11M88 176v11M142 176v11M196 176v11M250 176v11M304 176v11', '#A58C62', 1.4), ...glow('lobby-light', 146, 196, 92, 24, P.warmYellow, 0.6), f(R(20, 224, 50, 5) + R(110, 224, 50, 5) + R(200, 224, 50, 5) + R(290, 224, 50, 5), P.mustard, { opacity: 0.85 }),
    plant(106, FLOOR + 3, 0.72), plant(254, FLOOR + 3, 0.72), l(`M16 ${FLOOR + 4}V52Q16 38 32 38`, '#55677C', 5), ...glow('post', 40, 58, 50, 60, P.warmYellow, 0.6), thick('M26 32H48L44 42H30z', P.mustard, 1), ...bulbs(16, 20), ...sideShade(),
  ],
  office: () => [
    ...shell('office', ['#F2E1BF', '#D9B98A'], ['#B98059', '#8A5539'], ['#99684A', '#673F2C'], '#4F2F20'), ...lamp(180),
    thick(RR(18, 36, 90, 74, 4), P.woodDark), ...wash('sky', R(25, 43, 76, 60), 43, 103, '#7DBBD0', '#F9D6C8'), f('M25 92Q44 72 60 86T101 78V103H25z', P.leafLight), f(R(66, 66, 14, 37) + R(82, 74, 12, 29), P.eveningPeach), f(R(69, 71, 3, 4) + R(74, 71, 3, 4) + R(69, 79, 3, 4) + R(85, 80, 3, 4), P.tealMid), l('M63 43V103M25 72H101', P.woodDark, 3), card('M16 36q26 28 6 80H12V36zM110 36q-26 28-6 80h10V36z', P.coral), l('M22 46q8 24 0 62M104 46q-8 24 0 62', P.coralDark, 1.6), l('M8 35H118', P.mustardDark, 3.4),
    thick(RR(256, 40, 90, 66, 4), P.woodWarm), f(R(261, 45, 80, 56), '#8A5539'), ...Array.from({ length: 8 }, (_, i) => at(271 + (i % 4) * 20, 53 + Math.floor(i / 4) * 27, 1, [f(R(-6, -5, 12, 4), P.creamCore), ...(i === 5 ? [] : [l('M0 1v4', P.creamCore, 1.2), card(C(0, 8, 3.8), P.mustard), l('M0 11v8M0 16h4', P.mustard, 2.2)])])),
    thick(RR(122, 60, 34, 42, 3), P.paperWhite, 1), f(R(122, 60, 34, 11), P.coral), f(Array.from({ length: 12 }, (_, i) => R(126 + (i % 4) * 7, 76 + Math.floor(i / 4) * 8, 4, 4)).join(''), P.tealSoft), l('M138 82l9 9M147 82l-9 9', P.coralDark, 2),
    thick(RR(8, 122, 62, 60, 3), '#6E8B94'), f(RR(13, 127, 52, 23, 2) + RR(13, 154, 52, 23, 2), '#8FA9B0'), l('M32 139h14M32 166h14', P.navyDeep, 3), plant(38, 122, 0.82),
    f('M222 188a68 6 0 1 0 136 0a68 6 0 1 0-136 0z', '#161B33', { opacity: 0.25 }), thick(R(226, 140, 124, 46), P.woodLight), f(RR(232, 148, 34, 32, 2) + RR(310, 148, 34, 32, 2), P.woodWarm, { opacity: 0.55 }), f(C(249, 156, 2.4) + C(327, 156, 2.4), P.mustard), thick(R(220, 133, 136, 8), P.woodDark, 1),
    card(RR(318, 104, 26, 29, 3), P.tealMid), l('M323 111h16M323 117h12', P.creamCore, 1.6), card('M228 133v-6h28v6zM230 127v-5h26v5zM229 122v-5h24v5z', P.paperWhite), l('M230 130h20M233 124.500h18M231 119.500h17', P.coral, 1.2), card('M296 133V121h12v12z', P.coral), l('M308 124q6 1 0 6', P.coral, 2.2),
    f(`M100 ${FLOOR + 12}H260L282 ${FLOOR + 48}H78z`, P.coralDark, { opacity: 0.8 }), l(`M106 ${FLOOR + 17}H254L271 ${FLOOR + 43}H89z`, P.peach, 1.8, { opacity: 0.8 }), ...sideShade(),
  ],
};

// --- What is on the floor in one story only --------------------------------

const cooker = () => [thick(RR(-19, -26, 38, 26, 9), P.paperWhite, 1), f(R(-19, -17, 38, 4), P.coral), card('M-17-27Q0-39 17-27z', P.tealSoft), f(C(0, -33, 2.6), P.navyDeep), f(RR(-6, -11, 12, 7, 2), P.navyDeep), f(C(0, -7.5, 1.8), P.mustard)];
const EXTRAS = {
  fight_affair: () => [pair(144, 196, P.coral, 0.56), pair(172, 200, P.tealMid, 0.56), pair(200, 196, P.mustard, 0.56), pair(150, 210, P.paperWhite, 0.56),
    at(238, 196, 1, [f('M-30 0a30 4 0 1 0 60 0a30 4 0 1 0-60 0z', '#161B33', { opacity: 0.25 }), ...[-18, -6, 6, 18].map((x) => at(x, -8, 0.62, [card('M-3-38H3V-27Q8-24 8-18V2H-8V-18Q-8-24-3-27z', P.woodDark), f(R(-8, -18, 16, 11), P.mustard), f(R(-3.5, -42, 7, 5), P.coral)])), thick(R(-26, -17, 52, 17), P.leafDark), l('M-26-9H26M-9-17V0M9-17V0', P.leafLight, 1.6)])],
  fight_birthday: () => [f([[92, 226], [104, 218], [118, 222], [128, 208], [140, 214], [150, 200], [164, 206], [216, 202], [228, 212], [242, 204], [252, 220], [268, 214]].map(([x, y], i) => `M${x} ${y - 3.4}l1.3 2.2 2.5 1-2.5 1.2-1.3 2.4-1.3-2.4-2.5-1.2 2.5-1z${i % 3 ? '' : C(x + 7, y + 2, 1.4)}`).join(''), P.mustard), f(C(98, 212, 1.8) + C(134, 220, 1.8) + C(158, 214, 1.8) + C(236, 220, 1.8) + C(260, 206, 1.8), P.coral)],
  fight_ex: () => [at(238, 198, 1, [f('M-32 0a32 5 0 1 0 64 0a32 5 0 1 0-64 0z', '#161B33', { opacity: 0.25 }), at(0, -22, 0.9, cooker()), thick('M-28-24H28V0H-28z', P.woodLight), card('M-28-24L-38-14L-34-10L-28-16zM28-24L38-14L34-10L28-16z', '#E6B48E'), f(R(-4, -24, 8, 24), '#E9D9A8'), l('M12-14l6 4M18-14l-6 4', P.coralDark, 1.8)])],
};
const FLAVOURED = { fight_affair: 1, fight_birthday: 1, fight_ex: 1 };

/** Backdrop for a scene. `room` is written on the door plate, `story` adds the things of that story. */
export const buildBackdrop = (id, room = '', story = '') => at(0, 0, 1, [...(BACKS[id] || BACKS.door)(room), ...(FLAVOURED[story] ? EXTRAS[story]() : [])]);

/** Cut paper around the opening of the box. Watchers stand in front of it. */
export const buildFrame = () => {
  const cut = (x) => `M0 0H${W}V${H}H0zM${x + 5} ${x}Q${W / 2} ${x - 5} ${W - x - 5} ${x}Q${W - x + 2} ${H * 0.3} ${W - x - 1} ${H * 0.56}T${W - x} ${H - x + 3}Q${W * 0.6} ${H - x + 6} ${W * 0.35} ${H - x + 3}T${x} ${H - x + 4}Q${x - 3} ${H * 0.66} ${x + 1} ${H * 0.4}T${x + 5} ${x}z`;
  const sheet = (x, fill, rim) => [f(cut(x), '#161B33', { 'fill-rule': 'evenodd', opacity: 0.26, transform: 'translate(2 2.5)' }), f(cut(x), fill, { 'fill-rule': 'evenodd', stroke: rim, 'stroke-width': 1.2 })];
  return at(0, 0, 1, [...sheet(9, '#3A647A', '#8FB3BE'), ...sheet(5, P.navyDeep, '#FFF8EE')]);
};

/** The hall the landlord snoops around in: five places, each at the point listed in HALL_SPOTS. */
export const HALL_SPOTS = Object.freeze({ camera: [62, 44], line: [284, 52], mail: [180, 104], shoes: [62, 166], auntie: [298, 166] });
export function buildHall(auntie) {
  const open = at(298, FLOOR + 6, 1, [thick(R(-45, -124, 90, 124), P.woodDark), ...wash('home', R(-37, -117, 74, 117), -117, 0, '#FFF3C9', '#F2B95E'), f(R(-10, -104, 26, 18), P.woodWarm), f(R(-7, -101, 20, 12), P.tealSoft), f('M20-60h16v60h-16z', P.woodWarm)]);
  if (auntie) open.appendChild(at(-4, 4, 0.56, auntie));
  open.append(thick('M37-117L14-109V10L37 0z', P.coral), f('M32-107L19-102V-62L32-65zM32-54L19-51V-6L32-10z', P.coralDark, { opacity: 0.5 }), f(C(18, -52, 2.6), P.mustard));
  return at(0, 0, 1, [
    ...shell('door', ['#F8E7C8', '#E9C79C'], ['#9CC9BE', '#6FA59E'], ['#D39A6E', '#A9683F'], '#8E5534'), ...lamp(180),
    thick('M34 25H54V35H34z', P.navyDeep, 1), thick('M50 20L88 30L84 50L46 40z', P.paperWhite), f('M50 20L88 30L87 35L49 25z', '#fff'), card('M84 30L95 33L92 50L81 48z', P.navyDeep), f(C(88.5, 41, 3.4), P.waterCyan), f(C(58, 33, 3), P.coral), f('M96 38L132 62L100 66z', P.warmYellow, { opacity: 0.25 }),
    l('M206 26Q284 42 360 24', P.navyDeep, 2.4), ...[[236, 54, 'shirt'], [272, 58, 'sock'], [300, 57, 'towel'], [338, 50, 'shirt']].map(([x, y, id]) => at(x, y, 0.95, [buildProp(id)])),
    thick(RR(140, 72, 80, 66, 4), P.tealDark), f([0, 1, 2, 3, 4, 5].map((i) => RR(147 + (i % 3) * 23, 80 + Math.floor(i / 3) * 28, 20, 23, 2)).join(''), P.navyNight, { opacity: 0.4 }), f([0, 1, 2, 3, 4, 5].map((i) => RR(148 + (i % 3) * 23, 81 + Math.floor(i / 3) * 28, 19, 22, 2)).join(''), P.tealSoft), l('M151 88h12M174 88h12M197 88h12M151 116h12M174 116h12M197 116h12', P.navyDeep, 2.4), f(C(157, 98, 1.6) + C(180, 98, 1.6) + C(203, 98, 1.6) + C(157, 126, 1.6) + C(180, 126, 1.6) + C(203, 126, 1.6), P.mustard), thick('M176 75l19-5 4 13-19 5z', P.paperWhite, 1), f(C(187, 79, 2), P.coral),
    thick(R(16, 126, 94, 64), P.woodWarm), f(R(23, 133, 80, 23) + R(23, 162, 80, 23), '#5E3220'), f(R(23, 133, 80, 5) + R(23, 162, 80, 5), '#161B33', { opacity: 0.35 }), ...[[40, 152, P.coral], [72, 152, P.mustard], [40, 181, P.tealSoft], [74, 181, P.paperWhite]].map(([x, y, c]) => pair(x, y, c, 0.78)), plant(124, FLOOR + 10, 0.8),
    f(`M148 ${FLOOR + 20}H214L226 ${FLOOR + 42}H134z`, P.coralDark, { opacity: 0.85 }), l(`M151 ${FLOOR + 24}H211L219 ${FLOOR + 38}H141z`, P.peach, 1.6), open, ...sideShade(),
  ]);
}
