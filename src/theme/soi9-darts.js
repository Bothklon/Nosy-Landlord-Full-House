/** Balloon board of the darts stall. Draws a throw session and moves the aim; the rules are in core/aim-throw.js. */
import { el, f, l, at, C, R, RR, circle, paperShape, SHADOWBOX_PALETTE as P } from '../core/scene-kit.js';
import { burstPaper } from '../core/paper-burst.js';
import { createFrameLimiter } from '../core/frame-limiter.js';
import { aimAt } from '../core/aim-throw.js';
import { DART_BOARD } from '../soi9.js';

const COLORS = [[P.coral, '#A83F49'], [P.mustard, '#B98A2C'], [P.tealMid, '#1F5F66'], ['#A6638F', '#74406A']];
const card = (d, fill, shadow = 1, thickness = 0) => paperShape(d, fill, { shadow, thickness });
const n1 = (v) => Number(v.toFixed(1));

function balloon(t, i, isPopped) {
  if (isPopped) return at(t.x, t.y, 1, [f('M-9-6l5 3 4-7 3 7 6-2-3 6 4 5-7-1-3 6-3-6-7 1 4-5z', COLORS[i % 4][0], { opacity: 0.45 }), circle(0, 0, 1.6, P.navyDeep)]);
  const [fill, dark] = COLORS[(i * 3 + Math.floor(i / 4)) % 4];
  return at(t.x, t.y, 1, [card('M0-23Q20-23 20-2Q18 17 0 22Q-18 17-20-2Q-20-23 0-23z', fill, 2), f('M-4 21h8l-4-5z', dark), f('M-12-6q1-10 9-12q-5 6-5 13z', '#fff', { opacity: 0.5 })]);
}

const dart = ({ x, y }) => at(n1(x), n1(y), 1, [l('M0 0l13 11', P.navyNight, 5), l('M0 0l13 11', P.creamCore, 2.6), f('M11 6l10 2-3 3 1 6-9-7z', P.coral), circle(0, 0, 2.4, P.navyDeep)]);

/** Draws the board into an svg. The aim stops by itself when the sheet closes or is redrawn. */
export function mountDartBoard(svg, session) {
  const { w, h, targets } = DART_BOARD;
  svg.append(
    card(RR(0, 0, w, h, 10), P.woodDark, 0), f(RR(6, 6, w - 12, h - 12, 7), P.creamCore),
    f([0, 1, 2, 3].map((i) => R(6 + i * ((w - 12) / 4) + (w - 12) / 8, 6, (w - 12) / 8, h - 12)).join(''), '#F2DDB4'),
    ...targets.map((t, i) => balloon(t, i, session.popped.includes(i))),
    ...session.marks.map(dart)
  );
  const last = session.marks.at(-1);
  if (last?.isHit && !last.isShown) burstPaper(svg, last.x, last.y, { count: 14 });
  if (last) last.isShown = true;
  if (session.left <= 0) return;
  const aim = el('g', {});
  aim.append(l(`${C(0, 0, 17)}M-26 0h16M10 0h16M0-26v16M0 10v16`, P.paperWhite, 6), l(`${C(0, 0, 17)}M-26 0h16M10 0h16M0-26v16M0 10v16`, P.navyDeep, 2.8), circle(0, 0, 3, P.coralDark));
  svg.appendChild(aim);
  const limiter = createFrameLimiter();
  const move = (now) => {
    if (!svg.isConnected || svg.checkVisibility?.() === false) return;
    if (limiter.ready(now)) {
      const p = aimAt(now, DART_BOARD);
      aim.setAttribute('transform', `translate(${n1(p.x)} ${n1(p.y)})`);
    }
    requestAnimationFrame(move);
  };
  move(performance.now());
}
