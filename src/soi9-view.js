/**
 * Soi 9 page shell: opens over the dorm, owns the page bars, the loading gate and the scene of
 * the current place (the street or the inside of one shop). Every place has its own gate picture
 * and its own scene file, fetched on the first visit. Only one scene exists at a time and the
 * whole page is thrown away on exit, so the dorm never carries its weight.
 */
import { createLoadingGate } from './core/loading-gate.js';
import { createSoi9GateArt } from './theme/soi9-gate-art.js';
import { createUiIcon } from './ui-icons.js';
import { getSoi9Data, getSoi9Visitors, getDormDisplayName } from './engine.js';
import { getSoi9MonthlySummary, getShopMonthlySummary } from './soi9-ui.js';
import { getSoi9Plots, getShopWish, SOI9_MAX_LEVEL, SOI9_SHOP_IDS } from './soi9.js';
import { createBustSvg } from './avatar.js';

const MAX_VISITORS = 8;
/** Finding the scene file is counted as the first part of the bar. */
const FETCH_SHARE = 0.25;
const signed = (v) => `${v >= 0 ? '+' : ''}${v.toLocaleString()}`;

/**
 * One entry per place. Some browsers remember a failed import, so a retry asks for a fresh
 * address. loadArt is fetched ahead of time from the street; without it the plain gate is used.
 */
const PLACES = {
  street: {
    title: 'ซอย 9',
    failText: 'โหลดซอยไม่สำเร็จ ลองเช็กเน็ตแล้วลองอีกครั้ง ของในหอยังอยู่ครบ',
    tips: [
      'ร้านเปิดหาเงินให้ต่อ ถึงจะกลับไปอยู่ที่หอแล้วก็ตาม',
      'หน้าฝนตลาดขายได้น้อยลง จนกว่าจะทำท่อระบายน้ำ',
      'จัดงานในซอยได้ปีละครั้ง อารมณ์ดีขึ้นทั้งหอ',
      'ป้ายเร็ว ๆ นี้ คือร้านที่กำลังจะมาเปิดในซอย',
    ],
    loadScene: (n) => (n === 0 ? import('./theme/soi9-scene.js') : import(`./theme/soi9-scene.js?retry=${n}`)),
    art: createSoi9GateArt,
  },
  night_market: {
    title: 'ตลาดนัดกลางคืน',
    failText: 'โหลดตลาดไม่สำเร็จ ลองเช็กเน็ตแล้วลองอีกครั้ง ร้านยังขายของตามปกติ',
    upgradeLabel: 'ขยาย',
    bookLabel: 'สมุดตลาด',
    tips: [
      'ลูกบ้านที่มีรูปลอยเหนือหัว อยากให้เอาแผงนั้นออกมาวาง',
      'วางแผงติดกันให้ถูกคู่ จะเจอคู่เด็ดลงสมุดตลาด',
      'วางแผงปาโป่งไว้ แล้วชวนลูกบ้านไปปาได้สัปดาห์ละรอบ',
      'คนที่มีฟองคำพูดรู้เรื่องคนในหอ แตะแล้วลองฟังดู',
      'ย่างหมูปิ้งเล่นกี่รอบก็ได้ ฝีมือดีมีแจกทั้งหอ',
      'ให้หมอดูเปิดไพ่ก่อน แล้วค่อยไปเล่นอย่างอื่น ไพ่ช่วยได้',
      'โต๊ะนั่งกินแทบไม่ได้เงินเอง แต่ทำให้ของกินที่อยู่ติดกันขายดี',
      'หมอดูไม่ชอบเสียงดัง วางให้ห่างจากเสื้อมือสองกับปาโป่ง',
      'เปลี่ยนฤดูแล้วลองย้ายแผงดู ย้ายกี่รอบก็ไม่เสียเงิน',
      'หน้าร้อนน้ำปั่นขายดี หน้าฝนกับหน้าหนาวก๋วยเตี๋ยวขายดี',
      'แผงที่ซื้อแล้วเก็บเข้าโกดังได้ ไม่หายไปไหน',
    ],
    loadScene: (n) => (n === 0 ? import('./theme/soi9-market-scene.js') : import(`./theme/soi9-market-scene.js?retry=${n}`)),
    loadArt: () => import('./theme/soi9-market-gate-art.js'),
  },
};

const make = (tag, attrs = {}, text = null) => {
  const node = document.createElement(tag);
  for (const [name, value] of Object.entries(attrs)) node.setAttribute(name, value);
  if (text !== null) node.textContent = text;
  return node;
};

export const hasSoi9Inside = (plotIndex) => Object.hasOwn(PLACES, SOI9_SHOP_IDS[plotIndex]);

export function createSoi9View({ appEl, hudEl }) {
  let root = null;
  let stageEl = null;
  let barEl = null;
  let titleEl = null;
  let summaryEl = null;
  let wishEl = null;
  let wishKey = '';
  let scene = null;
  let gate = null;
  let ready = false;
  let failed = false;
  let lastCtx = null;
  /** Shop plot the player is inside, or null on the street */
  let inside = null;
  /** Grows with every load and close, so a late answer from an older load is ignored */
  let ticket = 0;
  const visits = {};
  const failures = {};
  const arts = {};

  const placeId = () => (inside === null ? 'street' : SOI9_SHOP_IDS[inside]);

  const sceneContext = ({ state, timeOfDay, season }) => ({
    state,
    data: getSoi9Data(),
    timeOfDay,
    season,
    isRainy: Boolean(season.isRainy),
    visitors: getSoi9Visitors(state, timeOfDay, MAX_VISITORS),
    plotIndex: inside,
    canEnter: hasSoi9Inside,
  });

  function button(act, icon, label, cls, data = {}) {
    const b = make('button', { type: 'button', 'data-act': act, class: cls, ...data });
    b.append(createUiIcon(icon, 22), make('span', {}, label));
    return b;
  }

  function mount() {
    root = make('section', { id: 'soi9-view', 'aria-label': 'หน้าซอย 9' });
    const strip = make('div', { class: 'soi9-strip' });
    titleEl = make('strong', {});
    summaryEl = make('span', {});
    strip.append(titleEl, summaryEl);
    stageEl = make('div', { class: 'soi9-stage' });
    barEl = make('div', { class: 'soi9-bar' });
    wishEl = make('button', { type: 'button', class: 'soi9-wish', 'data-act': 'soi9Book' });
    wishKey = '';
    root.append(strip, wishEl, stageEl, barEl);
    appEl.appendChild(root);
    appEl.classList.add('is-soi9');
  }

  function buildBar() {
    barEl.classList.toggle('is-shop', inside !== null);
    barEl.replaceChildren(...(inside === null
      ? [button('closeSoi9', 'building', 'กลับหอ', 'btn-neutral'), button('soi9Projects', 'pha_pa', 'งานของซอย', 'btn-sage')]
      : [button('soi9Street', 'building', 'กลับซอย', 'btn-neutral'), button('soi9Book', 'book', PLACES[placeId()].bookLabel, 'btn-neutral', { 'data-plot': inside }), button('soi9Plot', 'alley_market', PLACES[placeId()].upgradeLabel, 'btn-sage', { 'data-plot': inside })]));
  }

  /** One line about the neighbour who longs for a stall. Rebuilt only when the wish changes. */
  function paintWish(state) {
    const wish = inside === null ? null : getShopWish(state, getSoi9Data(), getSoi9Plots(state)[inside]);
    const key = wish ? `${wish.person.id}${wish.item.id}` : '';
    wishEl.hidden = !wish;
    if (!wish || key === wishKey) return;
    wishKey = key;
    wishEl.dataset.plot = inside;
    const text = make('span', {});
    text.append(make('b', {}, String(wish.person.name).split(/\s+/)[0]), ` อยากให้มี${wish.item.name}`);
    wishEl.replaceChildren(createBustSvg(wish.person.look, 'main', wish.person.age < 15), text);
  }

  function paintBars({ state, season }) {
    paintWish(state);
    root.style.setProperty('--soi9-top', `${hudEl.offsetHeight}px`);
    if (inside !== null) {
      const plot = getSoi9Plots(state)[inside];
      titleEl.textContent = `${PLACES[placeId()].title} ขั้น ${plot.level}/${SOI9_MAX_LEVEL}`;
      summaryEl.textContent = `${signed(getShopMonthlySummary(state, plot, season).net)} ต่อเดือน`;
      return;
    }
    const sum = getSoi9MonthlySummary(state, season);
    titleEl.textContent = `ซอย 9 หน้า${getDormDisplayName(state)}`;
    summaryEl.textContent = sum.income || sum.upkeep ? `ร้านทั้งซอย ${signed(sum.net)} ต่อเดือน` : 'แตะป้ายขายที่ดินเพื่อเริ่ม';
  }

  /** Gate pictures of the shops the player owns are ready before the first tap. */
  function fetchArts(state) {
    for (const plot of getSoi9Plots(state)) {
      const id = plot?.shopId;
      if (!id || arts[id] || !PLACES[id]?.loadArt) continue;
      arts[id] = { make: null };
      PLACES[id].loadArt().then((mod) => { arts[id].make = mod.createGateArt; }, () => { delete arts[id]; });
    }
  }

  async function load() {
    const mine = (ticket += 1);
    const id = placeId();
    const place = PLACES[id];
    const makeArt = place.art || arts[id]?.make;
    scene?.destroy();
    scene = null;
    ready = false;
    failed = false;
    gate?.remove();
    gate = createLoadingGate(root, {
      title: place.title,
      tip: place.tips[(visits[id] || 0) % place.tips.length],
      art: makeArt ? makeArt() : null,
      minMs: 900,
    });
    visits[id] = (visits[id] || 0) + 1;
    buildBar();
    paintBars(lastCtx);
    try {
      const mod = await place.loadScene(failures[id] || 0);
      if (ticket !== mine) return;
      gate.setProgress(FETCH_SHARE);
      scene = mod.createScene(stageEl);
      const isBuilt = await scene.build(sceneContext(lastCtx), (r) => {
        if (ticket === mine) gate.setProgress(FETCH_SHARE + r * (1 - FETCH_SHARE));
      });
      if (!isBuilt || ticket !== mine) return;
      ready = true;
      update(lastCtx);
      await gate.open();
    } catch {
      failures[id] = (failures[id] || 0) + 1;
      if (ticket !== mine) return;
      scene?.destroy();
      scene = null;
      ready = false;
      failed = true;
      gate.fail(place.failText, [
        { label: 'ลองใหม่', act: 'soi9Retry' },
        inside === null ? { label: 'กลับหอ', act: 'closeSoi9' } : { label: 'กลับซอย', act: 'soi9Street' },
      ]);
    }
  }

  function update(ctx) {
    if (!root) return;
    lastCtx = ctx;
    // The shop is gone (another save was loaded): never stay inside it
    if (inside !== null && !getSoi9Plots(ctx.state)[inside]) {
      inside = null;
      load();
      return;
    }
    paintBars(ctx);
    if (!ready) return;
    scene.update(sceneContext(ctx));
    fetchArts(ctx.state);
  }

  return {
    isOpen: () => root !== null,
    isReady: () => ready,
    isInShop: () => inside !== null,
    open(ctx) {
      if (root) return;
      lastCtx = ctx;
      inside = null;
      mount();
      load();
    },
    /** Walk into a shop, or back out to the street with null. */
    go(plotIndex, ctx) {
      if (!root || !(ready || failed) || plotIndex === inside) return;
      if (plotIndex !== null && !(hasSoi9Inside(plotIndex) && getSoi9Plots(ctx.state)[plotIndex])) return;
      lastCtx = ctx;
      inside = plotIndex;
      load();
    },
    retry(ctx) {
      if (!root || !failed) return;
      lastCtx = ctx;
      load();
    },
    update,
    /** target = { plotIndex, slot }, both may be null */
    celebrate(target) {
      if (ready) scene.celebrate(target);
    },
    /** Called once per drawn frame. */
    step(dtMs, isMoving) {
      root?.classList.toggle('is-paused', !isMoving);
      if (ready && isMoving) scene.step(dtMs);
    },
    close() {
      if (!root) return;
      ticket += 1;
      scene?.destroy();
      root.remove();
      appEl.classList.remove('is-soi9');
      root = null;
      scene = null;
      gate = null;
      lastCtx = null;
      inside = null;
      ready = false;
      failed = false;
    },
  };
}
