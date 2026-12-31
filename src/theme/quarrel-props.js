/** Pictures of the secret stories: soft things that fly (52 x 52 around 0,0) and things to show. Static art, no state. */
import { el, f, l, at, C, R, RR, paperShape, SHADOWBOX_PALETTE as P } from '../core/scene-kit.js';

/** A sheet with a visible paper edge below it when it is a big piece. */
const card = (d, fill, shadow = 1) => paperShape(d, fill, { shadow, thickness: shadow > 1 ? 1.6 : 0 });
/** Light side of a wash, and a darker stain on the other side. */
const sheen = (d, opacity = 0.35) => f(d, '#fff', { opacity });
const shade = (d, opacity = 0.13) => f(d, '#161B33', { opacity });

const PROPS = {
  slipper: () => [card('M-9 21Q-15 6-10-9Q-8-22 2-21Q12-19 11-6Q8 3 10 13Q10 22 0 23Q-6 24-9 21z', P.coral, 2), f('M-6 17Q-11 5-7-8Q-5-17 2-17Q8-16 7-6Q4 3 6 12Q6 18 0 19z', '#F3A59B'), l('M-4 10h7M-4 14h7M-6-1h9', P.coral, 1.3, { opacity: 0.7 }), l('M1-10Q-8-5-10 3M1-10Q9-6 9 3', '#0E1A2E', 4.4, { opacity: 0.2, transform: 'translate(1 1.6)' }), l('M1-10Q-8-5-10 3M1-10Q9-6 9 3', P.navyDeep, 3.6), l('M0-10Q-7-6-9 1', '#8FB3BE', 1), f(C(1, -10, 2.4), P.mustard)],
  pillow: () => [el('g', { transform: 'rotate(-32)' })].map((g) => { g.append(card(RR(-24, -10, 48, 20, 9), '#EAF1F2', 2), f(R(-12, -10, 6, 20) + R(-3, -10, 6, 20) + R(6, -10, 6, 20), P.tealSoft, { opacity: 0.75 }), shade('M-23 3Q0 7 23 3Q23 10 15 10H-15Q-23 10-23 3z'), sheen(RR(-18, -7.5, 36, 4, 2), 0.6), l('M-18-9Q-14 0-18 9M18-9Q14 0 18 9', P.tealMid, 1.8), f('M-24 0l-4-4v8zM24 0l4-4v8z', P.tealMid)); return g; }),
  teddy: () => [card(`${C(-10, -15, 6)}${C(10, -15, 6)}`, P.woodWarm), f(C(-10, -15, 3) + C(10, -15, 3), P.peachSoft), card(`${C(-13, 7, 5)}${C(13, 7, 5)}${C(-8, 19, 5.5)}${C(8, 19, 5.5)}`, P.woodDark), card(`${C(0, -8, 13)}M-12 20Q-14 3 0 3Q14 3 12 20z`, P.woodWarm, 2), f('M-7 19Q-8 8 0 8T7 19z', '#D99B72'), sheen('M-10-13Q-6-20 0-20Q-6-16-8-10z'), f(C(0, -4, 6), P.peachSoft), f(C(-5, -10, 1.9) + C(5, -10, 1.9) + 'M-2.6-7h5.2L0-4z', P.navyDeep), l('M0-4v2q-2 2-4 0M0-2q2 2 4 0', P.navyDeep, 1), f('M0 6l-7-3.500v8l7-3.5 7 3.500v-8z', P.coral), f(C(0, 6, 2), P.coralDark)],
  moo_ping_bag: () => [l('M-7-22L-4 8M1-24V8M10-21L6 8', P.woodLight, 2.4), f(`${RR(-12, -19, 11, 6, 3)}${RR(-11, -12, 10, 6, 3)}${RR(-4, -21, 10, 6, 3)}${RR(-4, -14, 10, 6, 3)}${RR(6, -18, 10, 6, 3)}${RR(5, -11, 9, 6, 3)}`, '#8A4A2B'), l('M-10-17h6M-2-19h6M8-16h5M-9-10h5M-2-12h5', '#E59A5C', 1.4), card('M-15-6L15-6L12 22H-12z', '#F4E6C8', 2), f('M-15-6l4 4 4-4 4 4 4-4 4 4 4-4 4 4 2-4z', P.paperWhite), shade('M6-2L14-4L12 22H5z', 0.1), l('M-8 7h13M-7 13h10', P.mustardDark, 2), f('M2 20q5-6 7 0z', P.coral, { opacity: 0.4 })],
  blanket: () => [card('M-21-9Q-10-19 0-13T21-11Q18 3 21 15Q8 20 0 15T-20 16Q-18 2-21-9z', '#8A6FA8', 2), shade('M8-13Q3 2 9 18Q15 19 21 15Q18 3 21-11z'), sheen('M-18-9Q-10-16-3-13Q-12-8-15 4z', 0.25), l('M-17-3Q-6-11 4-6T18-3M-17 7Q-6 0 4 5T18 7', '#C9B4DE', 2.6), f(C(-9, -10, 1.6) + C(6, -9, 1.6) + C(-8, 1, 1.6) + C(8, 0, 1.6) + C(-10, 12, 1.6) + C(6, 12, 1.6), P.nightGold), l('M-20 17v4M-13 16v4M-6 15v4M1 16v4M8 18v4M15 17v4', '#C9B4DE', 1.8)],
  shirt: () => [card('M-9-19L-23-11L-18 0L-12-4V21H12V-4L18 0L23-11L9-19Q0-12-9-19z', P.tealMid, 2), shade('M4-15L9-19 12-17V21H5z', 0.12), l('M-9-19Q0-10 9-19', P.creamCore, 2.6), ...[[-6, -4], [6, -3], [0, 6], [-7, 14], [7, 14], [-17, -8], [17, -8]].map(([x, y]) => at(x, y, 0.72, [f('M0-5l-4-4 3 .5 1-3 1 3 3-.5z', P.leafLight), f('M0-5Q4.5-4 4.5 1T0 6T-4.5 1T0-5z', P.mustard), l('M-3-1l5 5M3-1l-5 5', P.mustardDark, 0.9)]))],
  traffic_cone: () => [card('M-20 15H20V21H-20z', P.coralDark), card('M-4-21H4L13 15H-13z', '#E8743D', 2), f('M-6.5-9H6.500L8.6-1H-8.600zM-10 5H10l1.6 6h-23.200z', P.paperWhite), shade('M1-21H4L13 15H5z', 0.16), sheen('M-3-18h2L-6 13h-3z', 0.3), f('M-4-21a4 1.5 0 1 0 8 0a4 1.5 0 1 0-8 0z', '#B5532A')],
  raincoat: () => [card('M-8-20Q0-25 8-20L21-6L15 3L10-2L13 21H-13L-10-2L-15 3L-21-6z', P.mustard, 2), shade('M3-14L8-20 21-6 15 3 10-2 13 21H4z', 0.1), sheen('M-9-17L-18-6L-14-2Q-12-11-6-16z'), l('M0-12V20', P.mustardDark, 2), f(C(3, -5, 1.8) + C(3, 3, 1.8) + C(3, 11, 1.8), P.navyDeep), f('M-7-17Q0-10 7-17Q0-22-7-17z', P.mustardDark), l('M-9 9h5M5 15h4', P.mustardDark, 1.8), f('M-15 9q3 4 0 6q-3-2 0-6zM17 9q3 4 0 6q-3-2 0-6z', P.waterCyan)],
  cushion: () => [card('M-19-15Q0-20 19-15Q15 0 19 17Q0 21-19 17Q-15 0-19-15z', P.coral, 2), sheen('M-15-12Q-4-15 8-14Q-10-9-13 6Q-13-4-15-12z', 0.28), l('M-12-9L12 11M12-9L-12 11', '#F3A59B', 2.4), f(C(0, 1, 3.8), P.mustard), l('M-19-15l-4-4M19-15l4-4M-19 17l-4 4M19 17l4 4', P.mustard, 3)],
  cake: () => [card('M-20-6H6L19 1V19H-20z', P.peachSoft, 2), f('M6-6L19 1V19L6 17z', '#E9A98E'), f('M6 4L19 10v3L6 8z', P.coral), l('M-20 8H6', P.coral, 2.6), f('M-20-7Q-4-13 6-7L19 1V6q-3 4-6 0q-4 3-7-3q-3 6-7 1q-4 6-8 0q-4 5-8 0q-3 5-9 1z', P.coral), sheen('M-17-6Q-6-10 3-6L-15-4z'), card(C(-13, -11, 3.6) + C(-1, -12, 3.6), P.coralDark), f(R(-9, -23, 3.6, 12), P.tealSoft), l('M-9-19l3.6-2M-9-15l3.6-2', P.paperWhite, 1), f('M-7-30q4.5 4 0 7.500q-4.5-3.5 0-7.500z', P.mustard)],
  party_hat: () => [card('M0-21L16 18Q0 25-16 18z', '#8A6FA8', 2), f('M-3.5-12L4.5-9L7 -3L-7-3zM-10 4L10 5L12.5 11L-13 11z', '#C9B4DE'), f(C(0, 0, 2.2) + C(-6, 14.5, 2) + C(6, 15, 2), P.mustard), sheen('M0-19L-4 18L-11 17z', 0.2), l('M-15 19q3 4 6 1t6 1 6-1 6 1 6-3', P.coral, 2.4), card(C(0, -21, 5), P.mustard), l('M0-26v-3M-5-22l-3-2M5-22l3-2', P.coral, 2)],
  balloon: () => [l('M0 12Q6 16 1 19T3 25', P.navyDeep, 1.4), card('M0 11Q-17 1-15-11Q-12-24 0-24Q12-24 15-11Q17 1 0 11zM-4 15h8l-4-5z', P.coral, 2), shade('M12-17Q15-3 0 10Q18 1 15-11z', 0.16), f('M-9-9Q-8-18 0-19Q-6-14-5-8z', '#fff', { opacity: 0.6 }), f(C(-6, -4, 1.4), '#fff', { opacity: 0.6 })],
  scarf: () => [card('M-20-12Q0-22 20-12L18-2Q8-7 4-5L10 20H-2L-5-4Q-12-4-18-1z', P.leafDark, 2), l('M-13-13l2 9M9-14l-2 8M0 6h8M1 12h8', P.creamCore, 2.6)],
  apron: () => [l('M-9-13Q0-27 9-13', P.coralDark, 2.6), card('M-9-14H9L11-4Q20 0 18 21H-18Q-20 0-11-4z', P.coral, 2), f(RR(-10, 4, 20, 11, 3), P.peachSoft), l('M-17-1h-5M17-1h5', P.coralDark, 2.6)],
  oven_mitt: () => [card('M-11 20V-8Q-10-22 1-21Q11-20 11-7Q14-13 19-10Q22-6 12 6L9 20z', P.mustard, 2), f(R(-12, 13, 22, 8), P.coral), f('M0-4q-5-5-7 0t7 9q8-4 7-9t-7 0z', P.coral)],
  sock: () => [card('M-8-21H7V1Q18 6 18 13Q17 21 6 20Q-9 17-9 6z', P.paperWhite, 2), f(R(-8, -21, 15, 5) + R(-8, -12, 15, 4), P.coral), f('M10 5Q19 9 17 15Q15 20 8 20Q8 12 10 5z', P.coral)],
  towel: () => [card('M-18-18H16Q21-12 17-4V19H-17V-6Q-22-12-18-18z', P.tealSoft, 2), f(R(-17, 7, 34, 4) + R(-17, 13, 34, 2), P.paperWhite), l('M-14-12H13', P.tealDark, 1.6)],
};

const SHOWS = {
  phone: () => [card(RR(-17, -58, 34, 60, 6), P.navyDeep, 2), f(RR(-14, -53, 28, 48, 3), '#DDF1E6'), f(RR(-11, -48, 17, 9, 4) + RR(-11, -24, 19, 9, 4), P.paperWhite), f(RR(-4, -36, 16, 9, 4), P.leafLight), f('M-2-9q-5-4-2-6 2-1 3 1 2-3 4-1 2 3-5 6z', P.coral)],
  moo_kata: () => [card('M-34-6H34L24 8H-24z', '#3A3F4A', 2), card('M-34-8Q0 2 34-8L20-12Q0-30-20-12z', '#59606E'), f(RR(-16, -17, 11, 5, 2) + RR(-2, -21, 11, 5, 2) + RR(8, -14, 9, 4, 2), P.coralDark), l('M-13-24q-4-6 0-11M3-28q-4-6 0-11M16-22q-4-6 0-11', P.paperWhite, 2.4, { opacity: 0.8 })],
  shoes: () => [[-24, P.coral], [2, P.tealMid]].map(([x, c]) => at(x, 0, 1, [card('M-10-12Q-4-15 0-10Q8-5 15-4Q18 4 12 5H-11z', c), l('M-1-9l-3 4M4-6l-3 4', P.paperWhite, 1.8), f(R(-11, 3, 26, 3), P.creamCore)])),
  fish_sauce: () => [-26, -13, 0, 13, 26].map((x, i) => at(x, i % 2 ? 4 : 0, 1, [card('M-3-38H3V-27Q8-24 8-18V2H-8V-18Q-8-24-3-27z', P.woodDark), f(R(-8, -18, 16, 11), P.mustard), f(R(-3.5, -42, 7, 5), P.coral)])),
  cake: () => [at(0, -20, 1.35, PROPS.cake())],
  box: () => [card('M-27-30H27V4H-27z', P.woodLight, 2), f('M-27-30L-36-40H-6L0-30z', '#E6B48E'), f('M27-30L36-40H8L0-30z', P.woodWarm), f(R(-4, -30, 8, 34), '#E9D9A8'), card('M-15-32q-2-14 8-13t8 13z', P.tealSoft)],
  fried_egg: () => [card('M22-9H46V-4H22z', P.navyDeep), card('M-25-14H25Q22 3 0 3T-25-14z', '#3A3F4A', 2), f('M-21-16Q-17-25-6-23Q3-30 12-23Q23-23 21-15Q0-9-21-16z', P.paperWhite), card(C(1, -19, 6), P.mustard)],
  moo_ping_bag: () => [at(0, -22, 1.4, PROPS.moo_ping_bag())],
  script: () => [card('M-21-46L18-50L23-2L-17 3z', P.paperWhite, 2), l('M-14-36L14-39M-13-29L15-32M-12-22L10-24M-11-14L16-17M-10-7L6-9', P.navyDeep, 2), f('M7-10q6-5 11 0q-1 5-5 6t-6-6z', P.tealSoft)],
  corn_head: () => [card('M-30-2Q-39-38-15-48Q-23-22-14 2zM30-2Q39-38 15-48Q23-22 14 2z', P.leafDark, 2), card('M0-62Q23-53 21-20Q19 3 0 4T-21-20Q-23-53 0-62z', P.mustard, 2), l('M-12-48V-6M-4-55V0M4-55V0M12-48V-6M-20-32H20M-20-18H20M-17-45H17', P.mustardDark, 1.5), f(C(-8, -28, 5) + C(8, -28, 5), P.paperWhite), f(C(-7, -27, 2.4) + C(9, -27, 2.4), P.navyDeep), l('M-8-14Q0-6 8-14', P.coralDark, 3)],
};

export const PROP_IDS = Object.freeze(Object.keys(PROPS));
export const SHOW_IDS = Object.freeze(Object.keys(SHOWS));
const picture = (bank, id) => at(0, 0, 1, bank[id] ? bank[id]() : [card(RR(-14, -14, 28, 28, 5), P.mustard)]);
export const buildProp = (id) => picture(PROPS, id);
export const buildShow = (id) => picture(SHOWS, id);
