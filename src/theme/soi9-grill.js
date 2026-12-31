/** Charcoal grill of the pork skewer stall. Draws a cook session; the rules are in core/timing-cook.js. */
import { el, f, l, at, C, R, RR, paperShape, SHADOWBOX_PALETTE as P } from '../core/scene-kit.js';
import { burstPaper } from '../core/paper-burst.js';
import { createFrameLimiter } from '../core/frame-limiter.js';
import { donenessAt } from '../core/timing-cook.js';

export const GRILL_VIEW = { w: 320, h: 236 };
const RAW = [240, 164, 160];
const GOLD = [205, 118, 42];
const BURNT = [40, 32, 36];
const BAR = 60;
const slotX = (i) => 43 + i * 78;
const card = (d, fill, shadow = 1) => paperShape(d, fill, { shadow });
const n1 = (v) => Number(v.toFixed(1));
const mix = (a, b, r) => `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * r)).join()})`;

/** Pink, then golden for as long as it is right, then black. */
function meatColor(d, [from, to]) {
  if (d <= from) return mix(RAW, GOLD, from > 0 ? (d / from) ** 2 : 1);
  return d <= to ? mix(GOLD, BURNT, 0) : mix(GOLD, BURNT, Math.min(1, ((d - to) / (1 - to)) * 1.3));
}

function buildStick() {
  const meat = [40, 72, 104, 136].map((y, i) => f(`M${-15 + (i % 2) * 2} ${y}q-3-13 8-14q14-3 21 4q6 12-2 20q-13 7-24 2q-5-5-3-12z`, '#E9A0A0'));
  const steam = l('M-9 14q-6-8 0-14M9 14q6-8 0-14', P.paperWhite, 3, { opacity: 0 });
  return {
    node: [l('M0 18V176', '#7A5230', 7), l('M0 18V176', '#D9B27C', 4), ...meat, l('M-7 40l11 4M-7 74l11 4M-7 106l11 4M-7 138l11 4', P.navyNight, 2, { opacity: 0.28 }), steam],
    meat, steam,
  };
}

/** Draws the grill into an svg. It stops by itself when the sheet closes or is redrawn. */
export function mountGrill(svg, session) {
  const { w, h } = GRILL_VIEW;
  const { golden, near } = session.rules;
  let coals = '';
  let glow = '';
  for (let i = 0; i < 26; i += 1) {
    const c = C(18 + ((i * 47) % 286), 34 + ((i * 29) % 118), 9 + (i % 3) * 3);
    if (i % 3) coals += c; else glow += c;
  }
  let wires = '';
  for (let y = 34; y <= 160; y += 21) wires += `M10 ${y}H310`;
  svg.append(
    card(RR(0, 4, w, 176, 12), '#4A4F5C', 0), f(RR(8, 12, w - 16, 160, 8), '#1F1A20'),
    f(coals, '#5A2A24'), f(glow, '#E8743D', { opacity: 0.85 }), l(wires, '#8C93A3', 2.4),
    f(RR(0, 184, w, h - 184, 10), P.creamCore)
  );
  const sticks = session.slots.map((piece, i) => {
    const x = slotX(i);
    svg.append(
      f(R(x - BAR / 2, 200, BAR, 14), '#F0B4AE'),
      f(R(x - BAR / 2 + BAR * (golden[0] - near), 200, BAR * (golden[1] - golden[0] + near * 2), 14), P.mustard),
      f(R(x - BAR / 2 + BAR * golden[0], 200, BAR * (golden[1] - golden[0]), 14), P.leafDark),
      f(R(x - BAR / 2 + BAR * (golden[1] + near), 200, BAR * (1 - golden[1] - near), 14), '#3A3036'),
      l(R(x - BAR / 2, 200, BAR, 14), P.navyDeep, 2)
    );
    if (!piece) return null;
    const stick = buildStick();
    const pin = el('g', {});
    pin.append(f('M-7-14H7L0-3z', P.coralDark), l('M0-3V16', P.navyNight, 3));
    svg.append(at(x, 0, 1, stick.node), pin);
    return { piece, x, pin, ...stick };
  });
  if (session.last?.grade === 'golden' && !session.last.isShown) burstPaper(svg, slotX(session.last.slot), 92, { count: 14 });
  if (session.last) session.last.isShown = true;
  const limiter = createFrameLimiter();
  const step = (ts = performance.now()) => {
    if (!svg.isConnected || svg.checkVisibility?.() === false) return;
    if (!limiter.ready(ts)) {
      requestAnimationFrame(step);
      return;
    }
    const now = performance.now();
    for (const s of sticks) {
      if (!s) continue;
      const d = donenessAt(s.piece, now);
      const color = meatColor(d, golden);
      for (const m of s.meat) m.setAttribute('fill', color);
      s.steam.setAttribute('opacity', d >= golden[0] && d <= golden[1] ? 0.9 : 0);
      s.pin.setAttribute('transform', `translate(${n1(s.x - BAR / 2 + BAR * d)} 200)`);
    }
    requestAnimationFrame(step);
  };
  if (sticks.some(Boolean)) step();
}
