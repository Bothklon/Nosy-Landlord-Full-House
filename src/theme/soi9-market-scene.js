/**
 * Inside the night market: two rows of three stalls the player arranges, shoppers in the aisles.
 * Loaded only when the player walks in and fully destroyed on the way out.
 * Reads game state, never changes it, and never touches an RNG stream.
 */
import { el, f, l, at, C, R, RR, circle, paperShape, thaiLabel, SHADOWBOX_PALETTE as P } from '../core/scene-kit.js';
import { createDiorama } from '../core/diorama.js';
import { createStageWalkers } from '../core/stage-walkers.js';
import { burstPaper } from '../core/paper-burst.js';
import { createPersonGroup } from '../avatar.js';
import { bulbString, pennants } from './soi9-shops.js';
import { STALL_W, STALL_H, buildStall, buildFreeSlot, buildItemIcon, person, slotLabel } from './soi9-market-stalls.js';
import { buildSignText, buildThemeDecor, getThemeStyle } from './soi9-market-themes.js';
import { lightPool } from './soi9-street-art.js';
import { buildWaitingSlot, buildFarStalls, buildFloorArt, buildAisleProps, buildFrontProps, FLOOR_LIGHT } from './soi9-market-decor.js';
import { getNewsStatus, getNewsTeller } from '../soi9-play.js';
import { getSoi9Plots, getShopMeta, getShopWeeklyIncome, getShopWish, getSlotReport, getThemeId, hasSoi9Project } from '../soi9.js';

const VIEW_W = 390;
const VIEW_H = 560;
const FAR_L = -1600;
const FAR_W = 3600;
/** Slot order of the data file: 0-2 back row, 3-5 front row */
const SPOTS = [67, 195, 323, 67, 195, 323].map((x, i) => ({ x, base: i < 3 ? 236 : 458 }));
const SKY = {
  morning: ['#9BC4CB', '#C5DEDA', '#7FAFB8', '#CDB993', '#B8A27A'],
  evening: ['#DFA88B', '#F2CFAE', '#B97F78', '#C2A27F', '#A98863'],
  night: ['#0E1A2E', '#1B2D48', '#22395A', '#5D6C88', '#4B5A77'],
};
/** Shoppers walk here: aisle between the rows and the path in front */
const LANES = [{ y: 298, s: 0.36 }, { y: 512, s: 0.4 }, { y: 288, s: 0.35 }, { y: 536, s: 0.43 }];
/** The neighbour with a wish walks closest to the player, so the thought bubble stays clear of the plates */
const WISH_LANE = { y: 556, s: 0.42 };
/** The one with a story stays on the path, on top of everything, so a tap always lands */
const NEWS_WALK = { y: 552, s: 0.43, speed: 9, turnAt: 56 };
const MIN_SHOPPERS = 2;
const MAX_WALKERS = 8;
/** One more shopper for this much weekly income, so a good layout looks busy */
const INCOME_PER_SHOPPER = 1300;
const SHINE = { skewer: '#FFB07A', noodle: '#8FD6D2', shake: P.warmYellow, fruit: '#BFE3A8', clothes: '#A9B8EE', games: '#FFC08A', fortune: '#D9A6E6' };
const SHOPPERS = [
  person('f', 1, 'side', 'pony', '#6b442c', '#b86b82', { skirt: 1 }),
  person('m', 0, 'parted', 'none', '#2c221e', '#7b8f59', { glasses: 1 }),
  person('m', 2, 'spiky', 'none', '#2a3342', '#e5a93c'),
  person('f', 3, 'fringe', 'bob', '#8c6d46', '#356b6e'),
  person('f', 2, 'parted', 'bun', '#4b3428', '#d4844a', { skirt: 1 }),
  person('m', 1, 'short', 'none', '#7a3b2e', '#4d5d6b', { acc: 'cap' }),
  person('m', 3, 'side', 'none', '#4b3428', '#d95d47'),
  person('f', 0, 'side', 'long', '#2c221e', '#5b6fa6'),
];
const n1 = (v) => Number(v.toFixed(1));
const card = (d, fill, shadow = 1, thickness = 0) => paperShape(d, fill, { shadow, thickness });

function drawSky({ timeOfDay }) {
  const [sky, band, city] = SKY[timeOfDay];
  const isNight = timeOfDay === 'night';
  let skyline = `M${FAR_L} 170V90`;
  for (let i = 0, x = FAR_L; x < FAR_L + FAR_W; i += 1) {
    const w = 26 + ((i * 17) % 30);
    skyline += `V${58 + ((i * 41) % 52)}h${w}`;
    x += w;
  }
  let stars = '';
  for (let i = 0; i < 26; i += 1) stars += C(-60 + ((i * 97) % 520), -90 + ((i * 53) % 150), 1.3);
  return [
    f(R(FAR_L, -1600, FAR_W, 1800), sky), f(`M${FAR_L} 170V40Q-60 10 195 40T450 30H2000V170z`, band),
    isNight ? f(stars, P.creamCore, { opacity: 0.8 }) : null,
    circle(338, 14, 17, isNight ? P.creamCore : P.warmYellow), f(C(338, 14, 28), P.warmYellow, { opacity: isNight ? 0.1 : 0.28 }),
    f(`${skyline}V170z`, city, { opacity: 0.8 }),
  ];
}

function drawGround({ timeOfDay, isRainy, state }) {
  const [, , , sand, seam] = SKY[timeOfDay];
  let slabs = '';
  let tint = '';
  const rows = [166, 190, 216, 246, 280, 318, 360, 408, 462, 524, 600];
  for (let r = 0; r < rows.length - 1; r += 1) {
    slabs += `M${FAR_L} ${rows[r + 1]}H2000`;
    const step = 40 + r * 6;
    for (let c = -26; c <= 26; c += 1) {
      const x = 195 + (c + (r % 2) / 2) * step;
      slabs += `M${n1(x)} ${rows[r]}V${rows[r + 1]}`;
      if ((c * 5 + r * 3 + 260) % 7 === 0) tint += R(n1(x), rows[r], step, rows[r + 1] - rows[r]);
    }
  }
  const out = [
    f(R(FAR_L, 160, FAR_W, 1800), sand), f(tint, seam, { opacity: 0.24 }), l(slabs, seam, 1, { opacity: 0.6 }),
    ...buildFarStalls(timeOfDay),
    // Board fence behind the back row
    f(R(FAR_L, 128, FAR_W, 40), P.woodDark), f(R(FAR_L, 128, FAR_W, 5), P.woodLight), f(R(FAR_L, 168, FAR_W, 6), P.navyNight, { opacity: 0.18 }),
  ];
  if (isRainy && !hasSoi9Project(state, 'drainage')) {
    for (const [x, y, w] of [[130, 280, 34], [286, 306, 40], [40, 526, 38], [236, 534, 46]]) {
      out.push(el('ellipse', { cx: x, cy: y, rx: w, ry: w * 0.17, fill: P.waterDeep }), el('ellipse', { cx: x - 3, cy: y - 1, rx: w * 0.7, ry: w * 0.09, fill: P.waterCyan }));
    }
  }
  return out;
}

/** Colour each stall throws on a wet floor */
const drawFloor = ({ plot, isSelling, isRainy, report }) => buildFloorArt({
  level: plot.level, isSelling, isRainy,
  open: report.filter((r) => r.item).map((r) => [SPOTS[r.slot].x, SPOTS[r.slot].base, SHINE[r.item.id] || P.warmYellow]),
});

/** The market sign and everything that gets added as the market grows. */
function drawTop({ plot, themeId }) {
  const out = [];
  const [frame, board] = getThemeStyle(themeId).sign;
  if (plot.level >= 5) {
    let spokes = '';
    let cabins = '';
    for (let i = 0; i < 8; i += 1) {
      const a = (i * Math.PI) / 4;
      spokes += `M44 92L${n1(44 + Math.cos(a) * 40)} ${n1(92 + Math.sin(a) * 40)}`;
      cabins += C(n1(44 + Math.cos(a) * 40), n1(92 + Math.sin(a) * 40), 6);
    }
    out.push(l(C(44, 92, 40), P.coral, 4), l(spokes, P.creamCore, 1.6), f(cabins, P.mustard));
  }
  if (plot.level >= 3) out.push(...pennants(-60, 450, 74));
  out.push(
    f(R(92, 40, 6, 100) + R(292, 40, 6, 100), P.woodDark),
    card(RR(78, 26, 234, 44, 8), frame, 3, 3), card(RR(85, 32, 220, 32, 5), board, 1),
    buildSignText(themeId, 'ตลาดนัดกลางคืน')
  );
  if (plot.level >= 4) {
    for (const [x, c] of [[62, P.coral], [328, P.coral], [24, P.mustard], [366, P.tealMid]]) out.push(l(`M${x} 74v10`, P.navyDeep, 1.4), card(RR(x - 8, 84, 16, 20, 7), c, 1), f(R(x - 5, 82, 10, 3) + R(x - 5, 103, 10, 3), P.navyDeep));
  }
  return out;
}

function drawRow(front) {
  const mine = [0, 1, 2].map((i) => i + (front ? 3 : 0));
  return {
    key: ({ report, isSelling }) => `${isSelling}${mine.map((i) => (report[i].isOpen ? report[i].item?.id || 'free' : 'locked')).join()}`,
    draw: ({ report, isSelling }) => mine.map((i) => {
      const r = report[i];
      const { x, base } = SPOTS[i];
      const art = r.item ? buildStall(r.item.id, isSelling) : (r.isOpen ? buildFreeSlot() : buildWaitingSlot(i));
      return at(x, base, 1, [
        r.item && isSelling ? lightPool(FLOOR_LIGHT, 0, 12, 82, 24) : null,
        el('ellipse', { cx: 3, cy: 1, rx: 59, ry: 6, fill: P.navyNight, opacity: 0.24 }), ...art,
      ]);
    }),
  };
}

/** Bulbs hang over both rows and follow the level: more strings, more light. */
function drawBulbs({ plot, isSelling, themeId }) {
  const strings = [[-60, 450, 82, 7], ...(plot.level >= 2 ? [[-60, 450, 296, 8]] : [])];
  return strings.flatMap((s) => {
    const { base, glow } = bulbString(...s, getThemeStyle(themeId).bulb);
    return isSelling ? [...base, ...glow] : base;
  });
}

function drawPlates({ report, labelScale }) {
  const w = Math.min(120, 106 * labelScale);
  return report.map((r) => {
    const { x, base } = SPOTS[r.slot];
    if (!r.item) {
      const text = r.isOpen ? 'แตะวางแผง' : `เปิดที่ขั้น ${r.unlock}`;
      return at(x, base - (r.isOpen ? 28 : 18), 1, [r.isOpen ? null : card(RR(-w / 2, -15, w, 24, 5), P.creamCore, 1), at(0, 0, labelScale, [slotLabel(3, text, 15)])]);
    }
    return at(x, base, 1, [
      card(RR(-w / 2, -41, w, 38, 5), P.navyDeep, 1), f(RR(-w / 2 + 2.5, -38.5, w - 5, 33, 3), P.creamCore),
      at(0, -22, labelScale, [slotLabel(-1, r.item.name, 15)]),
      at(0, -8, labelScale, [slotLabel(0, `+${r.income.toLocaleString()}`, 14.5, P.leafDark)]),
    ]);
  });
}

/** Round badge between two stalls that help (plus) or hurt (minus) each other. */
function drawLinks({ report }) {
  const seen = new Map();
  for (const r of report) {
    for (const x of r.links) {
      const key = [r.slot, x.slot].sort().join();
      seen.set(key, (seen.get(key) || 0) + x.pct);
    }
  }
  return [...seen].map(([key, pct]) => {
    const [a, b] = key.split(',').map((i) => SPOTS[i]);
    const x = (a.x + b.x) / 2;
    const y = a.base === b.base ? a.base - 76 : 272;
    const isGood = pct > 0;
    return at(x, y, 1, [
      card(C(0, 0, 13), P.paperWhite, 2), circle(0, 0, 10.5, isGood ? P.leafDark : P.coralDark),
      f(R(-6, -1.7, 12, 3.4) + (isGood ? R(-1.7, -6, 3.4, 12) : ''), P.paperWhite),
    ]);
  });
}

function drawNote({ isSelling, labelScale }) {
  if (isSelling) return [];
  return [at(195, 524, labelScale, [card(RR(-104, -17, 208, 30, 6), P.navyDeep, 2), thaiLabel(0, 3, 'ตลาดเปิดช่วงเย็นกับกลางคืน', { size: 15, weight: 900, fill: P.warmYellow })])];
}

function drawRain({ isRainy }) {
  if (!isRainy) return [];
  let d = '';
  for (let i = 0; i < 64; i += 1) d += `M${-60 + ((i * 83) % 520)} ${-40 + ((i * 137) % 600)}l-4 15`;
  const group = el('g', { class: 'soi9-rain' });
  group.appendChild(l(d, '#CFE6EC', 1.3, { opacity: 0.55 }));
  return group;
}

function drawHits({ report, plotIndex }) {
  return report.map((r) => {
    const { x, base } = SPOTS[r.slot];
    const label = r.item ? `ล็อก ${r.slot + 1} ${r.item.name} ได้ ${r.income} ต่อสัปดาห์` : (r.isOpen ? `ล็อก ${r.slot + 1} ว่าง` : `ล็อก ${r.slot + 1} เปิดเมื่อขยายตลาดถึงขั้น ${r.unlock}`);
    return el('rect', {
      class: 'soi9-hit', x: x - 62, y: base - STALL_H, width: STALL_W + 8, height: STALL_H + 14, rx: 8, fill: '#fff', 'fill-opacity': 0,
      'data-act': r.isOpen ? 'soi9Slot' : 'soi9Plot', 'data-plot': plotIndex, 'data-slot': r.slot, role: 'button', tabindex: 0, 'aria-label': label,
    });
  });
}

export function createScene(host) {
  const svg = el('svg', { class: 'soi9-svg', viewBox: `0 0 ${VIEW_W} ${VIEW_H}`, preserveAspectRatio: 'xMidYMid meet', role: 'group', 'aria-label': 'ข้างในตลาดนัดกลางคืน' });
  host.appendChild(svg);
  const lanes = [0, 1, 2].map(() => createStageWalkers({ width: VIEW_W }));

  const shopperCount = ({ isSelling, weekly }) => (isSelling ? Math.min(SHOPPERS.length, MIN_SHOPPERS + Math.floor(weekly / INCOME_PER_SHOPPER)) : 0);
  /** People of the dorm come first, then as many strangers as the market can draw. */
  function getCast(ctx) {
    const mine = ctx.visitors.filter((v) => v.plotIndex === ctx.plotIndex && ctx.state.persons[v.personId] && v.personId !== ctx.wish?.person.id);
    const cast = mine.map((v) => {
      const p = ctx.state.persons[v.personId];
      return { id: v.personId, look: p.look, mood: p.mood >= 75 ? 'happy' : (p.mood <= 30 ? 'angry' : 'main'), isChild: p.age < 15 };
    });
    for (let i = 0; i < shopperCount(ctx); i += 1) cast.push({ id: `shopper${i}`, look: SHOPPERS[i], mood: i % 3 ? 'main' : 'happy', isChild: false });
    return cast.slice(0, MAX_WALKERS);
  }

  /** Thought bubble with the wished item. Drawn at 1 / walker scale, so it keeps its size. */
  const wishBubble = (itemId) => at(0, -212, 2.3, [
    f(C(1.5, 2, 16), P.navyNight, { opacity: 0.25 }), circle(0, 0, 16, P.navyDeep), circle(0, 0, 14, P.paperWhite), circle(-3, 19, 3, P.paperWhite), at(0, 0, 1.15, buildItemIcon(itemId)),
  ]);

  function walkerNode(who, i, bubble = null) {
    const body = el('g', { class: 'who', style: `--delay:-${(i * 0.37).toFixed(2)}s;--u:4px` });
    body.appendChild(createPersonGroup(who.look, who.mood, who.isChild));
    const node = el('g', { class: 'paper-actor soi9-person', 'data-pose': 'walk' });
    node.appendChild(body);
    if (bubble) node.appendChild(bubble);
    return node;
  }

  /** lane 0 = aisle behind the front row, lane 1 = path in front of everything */
  const drawPeople = (lane) => (ctx) => {
    const walkers = lanes[lane];
    walkers.begin();
    getCast(ctx).forEach((who, i) => {
      if (i % 2 !== lane) return;
      const track = LANES[i % LANES.length];
      walkers.add(who.id, walkerNode(who, i), { x: (i * 83 + 40) % VIEW_W, y: track.y, s: track.s, dir: i % 4 < 2 ? 1 : -1, speed: 14 + ((i * 5) % 9) });
    });
    if (lane === 1 && ctx.wish && ctx.isSelling) {
      const { person: who, item } = ctx.wish;
      walkers.add('wish', walkerNode({ look: who.look, mood: 'main', isChild: who.age < 15 }, 3, wishBubble(item.id)), { x: 250, ...WISH_LANE, dir: -1, speed: 11 });
    }
    return walkers.nodes();
  };
  const newsBubble = () => at(0, -208, 2.3, [
    f('M-19-12Q-19-17-13-17H13Q19-17 19-12V5Q19 10 13 10H5L0 18-5 10H-13Q-19 10-19 5z', P.navyDeep),
    f('M-16.6-11Q-16.6-14.6-12-14.6H12Q16.6-14.6 16.6-11V4Q16.6 7.6 12 7.6H4L0 13-4 7.6H-12Q-16.6 7.6-16.6 4z', P.warmYellow),
    f(C(-8.5, -3.4, 2.7) + C(0, -3.4, 2.7) + C(8.5, -3.4, 2.7), P.navyDeep),
  ]);

  /** Somebody with a story, as long as there is news left this week. */
  function drawNews({ teller, plotIndex }) {
    const walkers = lanes[2];
    walkers.begin();
    if (teller) {
      const node = walkerNode({ look: teller.look, mood: 'happy', isChild: false }, 5, newsBubble());
      node.appendChild(el('rect', {
        class: 'soi9-hit soi9-news-hit', x: -70, y: -250, width: 140, height: 258, rx: 20, fill: '#fff', 'fill-opacity': 0,
        'data-act': 'soi9News', 'data-plot': plotIndex, role: 'button', tabindex: 0, 'aria-label': `ฟังข่าวจาก${teller.name}`,
      }));
      walkers.add(teller.name, node, { x: 90, dir: 1, ...NEWS_WALK });
    }
    return walkers.nodes();
  }
  const peopleKey = (ctx) => `${getCast(ctx).map((c) => c.id + c.mood).join()}|${ctx.wish?.person.id}${ctx.wish?.item.id}${ctx.isSelling}`;
  const reportKey = ({ report }) => report.map((r) => `${r.isOpen}${r.item?.id}${r.income}`).join();

  const diorama = createDiorama({
    root: svg,
    makeGroup: (id) => el('g', { class: `soi9-part soi9-${id}` }),
    parts: [
      { id: 'sky', key: ({ timeOfDay }) => timeOfDay, draw: drawSky },
      { id: 'ground', key: ({ timeOfDay, isRainy, state }) => `${timeOfDay}${isRainy}${hasSoi9Project(state, 'drainage')}`, draw: drawGround },
      { id: 'floor', key: ({ plot, isSelling, isRainy, report }) => `${plot.level}${isSelling}${isRainy}${isRainy ? report.map((r) => r.item?.id).join() : ''}`, draw: drawFloor },
      { id: 'top', key: ({ plot, themeId }) => `${plot.level}${themeId}`, draw: drawTop },
      { id: 'row-back', ...drawRow(false) },
      { id: 'aisle', key: ({ plot }) => plot.level < 3, draw: ({ plot }) => buildAisleProps(plot) },
      { id: 'people-back', key: peopleKey, draw: drawPeople(0) },
      { id: 'row-front', ...drawRow(true) },
      { id: 'bulbs', key: ({ plot, isSelling, themeId }) => `${plot.level}${isSelling}${themeId}`, draw: drawBulbs },
      { id: 'decor', key: ({ themeId }) => themeId, draw: ({ themeId }) => buildThemeDecor(themeId) },
      { id: 'people-front', key: peopleKey, draw: drawPeople(1) },
      { id: 'front', key: ({ plot }) => plot.level >= 3, draw: ({ plot }) => buildFrontProps(plot) },
      { id: 'rain', key: ({ isRainy }) => isRainy, draw: drawRain },
      { id: 'plates', key: (ctx) => `${reportKey(ctx)}|${ctx.labelScale}`, draw: drawPlates },
      { id: 'links', key: reportKey, draw: drawLinks },
      { id: 'note', key: ({ isSelling, labelScale }) => `${isSelling}${labelScale}`, draw: drawNote },
      { id: 'hits', key: reportKey, draw: drawHits },
      { id: 'news', key: ({ teller }) => teller?.name, draw: drawNews },
    ],
  });

  function labelScale() {
    const box = svg.getBoundingClientRect();
    const scale = Math.min(box.width / VIEW_W, box.height / VIEW_H);
    return scale > 0 ? Number(Math.max(1, Math.min(1.3, 14.2 / (14.5 * scale))).toFixed(2)) : 1;
  }

  /** ctx = { state, data, timeOfDay, season, isRainy, visitors, plotIndex } */
  function complete(ctx) {
    const plot = getSoi9Plots(ctx.state)[ctx.plotIndex];
    const isSelling = getShopMeta(ctx.data, plot.shopId).openAt.includes(ctx.timeOfDay);
    return {
      ...ctx,
      plot,
      report: getSlotReport(ctx.data, plot, ctx.season),
      wish: getShopWish(ctx.state, ctx.data, plot),
      themeId: getThemeId(ctx.data, plot),
      weekly: getShopWeeklyIncome(ctx.state, ctx.data, plot, ctx.season),
      isSelling,
      teller: isSelling && getNewsStatus(ctx.state, ctx.data, plot).left > 0 ? getNewsTeller(ctx.data, plot) : null,
      labelScale: labelScale(),
    };
  }

  return {
    build: (ctx, onProgress) => diorama.build(complete(ctx), onProgress),
    update: (ctx) => diorama.update(complete(ctx)),
    /** Confetti over a stall, or over the whole market when slot is null. */
    celebrate({ slot }) {
      const spot = SPOTS[slot];
      burstPaper(svg, spot ? spot.x : 195, spot ? spot.base - 80 : 250);
    },
    step(dtMs) {
      for (const lane of lanes) lane.step(dtMs);
    },
    destroy() {
      for (const lane of lanes) lane.clear();
      diorama.destroy();
      svg.remove();
    },
  };
}
