import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadDataInNode } from '../src/data-store.js';
import {
  initGameData, createInitialState, buildFloor, buildStairs, buildRoom, acceptApplicant, refreshApplicants, tickWeek, resolveBuildingEvent,
  buySoi9Plot, placeSoi9Item, upgradeSoi9Shop, buySoi9Project, holdSoi9Festival, getSoi9Visitors,
  finishSoi9Darts, setSoi9Theme, getSoi9DartsFriend, finishSoi9Grill, getSoi9FortuneOptions, drawSoi9Card, hearSoi9News,
  computeNetWorth, computeMonthlyPreview, getMilestonesStatus,
} from '../src/engine.js';
import {
  SOI9_PROJECT_IDS, SOI9_SHOP_IDS, getPlotPrice, getShopWeeklyIncome, getSlotReport, getSoi9Effects, getSoi9Shops, normalizeSoi9State, pickSoi9Event,
  DART_BOARD, getActivePairs, getDartsStatus, getShopWish, getThemeId, getThemeList,
} from '../src/soi9.js';
import { getDartsRules, getGrillRules, getNewsStatus, getToldPair } from '../src/soi9-play.js';
import { createCookSession, gradeOf, isCookDone, maxCookScore, takeOff } from '../src/core/timing-cook.js';
import { aimAt, createThrowSession, throwAt } from '../src/core/aim-throw.js';
import { normalizeState, serializeSaveJson, exportSaveCode, importSaveCode } from '../src/save.js';
import { getSheetViewKey } from '../src/ui.js';

const rootDir = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(resolve(rootDir, p), 'utf8');
const released = await loadDataInNode();
const data = JSON.parse(read('data/soi9.json'));
/** The rules of every shop are tested, also of the shops that are not for sale yet. */
const allOpen = structuredClone(released);
for (const shop of allOpen.soi9.shops) delete shop.comingSoon;
initGameData(allOpen);

function mustOk(res) {
  assert.ok(res.ok, `expected ok, got ${res.error || res.reason}`);
  return res.state;
}

function makeDorm(seed = 7) {
  let s = createInitialState(seed);
  s.cash = 20_000_000;
  s = mustOk(buildFloor(s));
  if (!s.floors.find((x) => x.floor === 2).hasStairs) s = mustOk(buildStairs(s, 2));
  for (const slot of [0, 1]) {
    if (!Object.values(s.rooms).some((r) => r.floor === 2 && r.slot === slot)) s = mustOk(buildRoom(s, 2, slot));
    const room = Object.values(s.rooms).find((r) => r.floor === 2 && r.slot === slot);
    if (room.householdId) continue;
    s.applicants = [];
    s = mustOk(refreshApplicants(s));
    s = mustOk(acceptApplicant(s, s.applicants[0].id, room.id));
  }
  assert.ok(Object.values(s.persons).some((p) => p.status === 'active'));
  return s;
}

const EMPTY_PLAY = {
  finds: [], served: 0, wish: null, playWeek: 0, dolls: [], theme: null, news: 0, newsWeek: 0, newsCount: 0, grillBest: 0, grillWeek: 0, cards: [], card: null,
};
const plotOf = (id) => SOI9_SHOP_IDS.indexOf(id);
const openShop = (s, id, level = 1) => {
  let out = mustOk(buySoi9Plot(s, plotOf(id)));
  for (let i = 1; i < level; i += 1) out = mustOk(upgradeSoi9Shop(out, plotOf(id)));
  return out;
};
const arrange = (s, ids) => ids.reduce((a, id, slot) => (id ? mustOk(placeSoi9Item(a, 0, slot, id)) : a), s);

test('soi9 data: stable ids, five levels and clean wording', () => {
  assert.deepEqual(data.shops.map((x) => x.id), [...SOI9_SHOP_IDS]);
  assert.deepEqual(data.projects.map((x) => x.id), [...SOI9_PROJECT_IDS]);
  assert.equal(data.landCosts.length, SOI9_SHOP_IDS.length);
  for (const shop of data.shops) {
    assert.equal(shop.income.length, 5);
    assert.equal(shop.upkeep.length, 5);
    assert.ok(shop.openAt.length > 0);
    const ids = (shop.items || []).map((x) => x.id);
    assert.equal(new Set(ids).size, ids.length);
    if (ids.length === 0) continue;
    assert.ok(ids.includes(shop.starterItem));
    assert.equal(shop.slotUnlock[0], 1);
    assert.ok(shop.slotUnlock.every((lv) => lv >= 1 && lv <= 5));
    assert.ok(ids.length > shop.slotUnlock.length, 'there must be something to choose between');
    for (const pair of shop.slotPairs) assert.ok(pair.every((n) => n >= 0 && n < shop.slotUnlock.length));
    for (const item of shop.items) for (const rule of item.near || []) assert.ok(rule.with.every((id) => ids.includes(id)));
  }
  assert.equal(new Set(data.events.map((e) => e.id)).size, data.events.length);
  for (const ev of data.events) {
    assert.ok(SOI9_SHOP_IDS.includes(ev.shop));
    assert.ok(ev.choices.length >= 2);
    assert.ok(ev.choices.some((c) => !(c.cash < 0)), `${ev.id} needs a free way out`);
  }
  const banned = /Heat|Risk|Clean|Dirty|Swap|Buff|Debuff|Cooldown|Synergy|ซองเทา|ครับ|ค่ะ|คะ(?![ก-๙])|โยม|\p{Extended_Pictographic}/u;
  const texts = [];
  const walk = (v, k) => {
    if (typeof v === 'string') { if (!['id', 'shop', 'icon'].includes(k)) texts.push(v); } else if (v && typeof v === 'object') Object.entries(v).forEach(([kk, x]) => walk(x, Array.isArray(v) ? k : kk));
  };
  walk(data);
  for (const file of ['src/soi9.js', 'src/soi9-ui.js', 'src/soi9-view.js', 'src/core/loading-gate.js', 'src/theme/soi9-scene.js', 'src/theme/soi9-market-scene.js', 'src/theme/soi9-market-gate-art.js',
    'src/core/aim-throw.js', 'src/core/timing-cook.js', 'src/soi9-play.js', 'src/soi9-play-ui.js', 'src/theme/soi9-cards.js', 'src/theme/soi9-grill.js', 'src/theme/soi9-darts.js', 'src/theme/soi9-dolls.js', 'src/theme/soi9-market-themes.js']) {
    texts.push(...(read(file).match(/(['`])(?:(?!\1).)*[ก-๙](?:(?!\1).)*\1/g) || []).map((t) => t.replace(/\$\{[^}]*\}/g, '')));
  }
  assert.ok(texts.length > 60);
  for (const t of texts) assert.doesNotMatch(t, banned, t);
});

test('soi9 purchases: exact costs, clear errors and the input state never changes', () => {
  const s0 = makeDorm();
  const frozen = JSON.stringify(s0);
  assert.equal(upgradeSoi9Shop(s0, 0).error, 'NO_SHOP');
  for (const bad of [9, -1, 1.5, undefined, 'length']) assert.equal(buySoi9Plot(s0, bad).error, 'INVALID_PLOT');
  assert.equal(buySoi9Plot({ ...s0, cash: 10 }, 0).error, 'INSUFFICIENT_CASH');
  let s = s0;
  for (const [n, plot] of [2, 0, 4, 3, 1].entries()) {
    const before = s.cash;
    const price = data.landCosts[n] + data.shops[plot].baseCost;
    assert.equal(getPlotPrice(s, data, plot), price);
    s = mustOk(buySoi9Plot(s, plot));
    assert.equal(before - s.cash, price, 'land price follows the number of plots, not the position');
    assert.equal(s.soi9.plots[plot].shopId, SOI9_SHOP_IDS[plot]);
    assert.equal(s.soi9.plots[plot].level, 1);
  }
  assert.equal(buySoi9Plot(s, 1).error, 'ALREADY_OWNED');
  let spent = 90000;
  for (let i = 1; i < 5; i += 1) {
    const r = upgradeSoi9Shop(s, 4);
    s = mustOk(r);
    spent += r.cost;
  }
  assert.equal(spent, 90000 * 15.5);
  assert.equal(upgradeSoi9Shop(s, 4).error, 'MAX_LEVEL');
  s = mustOk(buySoi9Project(s, 'arch'));
  assert.equal(buySoi9Project(s, 'arch').error, 'ALREADY_OWNED');
  assert.equal(JSON.stringify(s0), frozen);
});

test('soi9 market: a stall is paid once, moving is free, two stalls trade places', () => {
  let s = openShop(makeDorm(), 'night_market');
  const frozen = JSON.stringify(s);
  assert.deepEqual(s.soi9.plots[0].layout, ['skewer', null, null, null, null, null]);
  assert.equal(placeSoi9Item(s, 0, 3, 'seats').error, 'INVALID_SLOT', 'the slot opens at level 2');
  assert.equal(placeSoi9Item(s, 0, 9, 'seats').error, 'INVALID_SLOT');
  assert.equal(placeSoi9Item(s, 0, 1, 'casino').error, 'INVALID_SLOT');
  assert.equal(placeSoi9Item(s, 1, 0, 'seats').error, 'NOT_OWNED');
  assert.equal(placeSoi9Item({ ...s, cash: 5 }, 0, 1, 'seats').error, 'INSUFFICIENT_CASH');
  assert.equal(JSON.stringify(s), frozen);
  const before = s.cash;
  s = mustOk(placeSoi9Item(s, 0, 1, 'seats'));
  assert.equal(before - s.cash, 12000);
  const paid = s.cash;
  s = mustOk(placeSoi9Item(s, 0, 0, 'seats'));
  assert.deepEqual(s.soi9.plots[0].layout.slice(0, 2), ['seats', 'skewer']);
  s = mustOk(placeSoi9Item(s, 0, 1, null));
  assert.deepEqual(s.soi9.plots[0].layout.slice(0, 2), ['seats', null]);
  s = mustOk(placeSoi9Item(s, 0, 1, 'skewer'));
  assert.equal(s.cash, paid, 'storing and placing again costs nothing');
  assert.deepEqual([...s.soi9.plots[0].owned].sort(), ['seats', 'skewer']);
});

test('soi9 market: neighbours and seasons change the income, and no layout wins every season', () => {
  const s = arrange(openShop(makeDorm(), 'night_market'), ['skewer', 'seats']);
  const report = getSlotReport(data, s.soi9.plots[0], { id: 'summer' });
  assert.deepEqual(report.slice(0, 2).map((x) => x.income), [630, 60]);
  assert.deepEqual(report[0].links, [{ slot: 1, itemId: 'seats', pct: 50 }]);
  assert.equal(getShopWeeklyIncome(s, data, s.soi9.plots[0], { id: 'summer' }), 600 + 630 + 60);
  const noisy = arrange(openShop(makeDorm(), 'night_market'), ['fortune', 'games']);
  assert.equal(getSlotReport(data, noisy.soi9.plots[0])[0].income, 288);
  assert.equal(getSoi9Effects(noisy, data).moodAll, 0.25);
  assert.equal(getSoi9Effects(noisy, data).moodLow, 1);

  const ids = data.shops[0].items.map((x) => x.id);
  const best = (id) => {
    let top = { income: -1 };
    const walk = (layout) => {
      if (layout.length === 6) {
        const income = getSlotReport(data, { shopId: 'night_market', level: 5, layout }, { id }).reduce((a, x) => a + x.income, 0);
        if (income > top.income) top = { income, key: [...layout].sort().join() };
        return;
      }
      for (const x of ids) if (!layout.includes(x)) walk([...layout, x]);
    };
    walk([]);
    return top;
  };
  assert.ok(new Set(['summer', 'rainy', 'cool'].map((id) => best(id).key)).size > 1);
});

test('soi9 spending counts in the net worth, so it never blocks an ending', () => {
  const s = makeDorm();
  const after = mustOk(buySoi9Project(arrange(openShop(openShop(s, 'park', 3), 'night_market', 2), [null, 'seats', null, 'noodle']), 'drainage'));
  assert.equal(computeNetWorth(after), computeNetWorth(s));
});

test('soi9 old saves load empty, new ones survive save and transfer code, broken ones are repaired', () => {
  const s = makeDorm();
  const old = JSON.parse(serializeSaveJson(s));
  delete old.soi9;
  assert.deepEqual(normalizeState(old).soi9.plots, [null, null, null, null, null]);
  const rich = mustOk(holdSoi9Festival(mustOk(buySoi9Project(arrange(openShop(openShop(s, 'clinic', 4), 'night_market', 2), ['noodle', 'seats', null, 'skewer']), 'cables')), 'small'));
  assert.deepEqual(normalizeState(JSON.parse(serializeSaveJson(rich))).soi9, rich.soi9);
  const moved = importSaveCode(exportSaveCode(rich));
  assert.deepEqual((moved.state || moved).soi9, rich.soi9);
  const fixed = normalizeSoi9State({
    plots: [
      { shopId: 'bar', level: 99 }, { shopId: 'bar', level: 2 }, { shopId: '__proto__' }, 7, null,
      { shopId: 'night_market', level: -3, owned: ['seats', 'seats', 5, '<b>'], layout: ['skewer', 'skewer', { a: 1 }, 'new_item'] },
    ],
    projects: ['arch', 'moon'], festivalWeek: 'x', monthIncome: NaN,
  });
  const play = { ...EMPTY_PLAY };
  assert.deepEqual(fixed.plots, [
    { shopId: 'night_market', level: 1, owned: ['seats', 'skewer', 'new_item'], layout: ['skewer', null, null, 'new_item'], play },
    null, null, null,
    { shopId: 'bar', level: 5, owned: [], layout: [], play },
  ]);
  assert.ok(Number.isFinite(getSoi9Effects({ soi9: fixed }, data, { id: 'cool' }).income), 'an unknown stall earns nothing but breaks nothing');
  assert.deepEqual(fixed.projects, ['arch']);
  assert.equal(fixed.monthIncome, 0);
  assert.equal(fixed.festivalWeek, 0);
});

test('soi9 shops never touch a random stream, and an untouched soi changes no money', () => {
  let a = makeDorm(11);
  let b = structuredClone(a);
  delete b.soi9;
  for (let w = 0; w < 30; w += 1) {
    a = tickWeek(a).state || tickWeek(a);
    b = tickWeek(b).state || tickWeek(b);
    a.pendingEvent = null;
    b.pendingEvent = null;
    assert.equal(a.rngState, b.rngState);
    assert.equal(a.hrRngState, b.hrRngState);
    assert.equal(a.cash, b.cash);
  }
});

test('soi9 projects and rain change the numbers they promise', () => {
  const s = openShop(makeDorm(), 'bar', 5);
  const income = (st, rain) => getSoi9Effects(st, data, { isRainy: rain }).income;
  assert.equal(income(s, false), 14000);
  assert.equal(income(s, true), 10500);
  assert.equal(income(mustOk(buySoi9Project(s, 'drainage')), true), 14000);
  assert.equal(income(mustOk(buySoi9Project(s, 'arch')), false), 16100);
  assert.equal(getSoi9Effects(mustOk(buySoi9Project(s, 'street_lights')), data).moodQuiet, -0.5);
  assert.equal(getSoi9Effects(mustOk(buySoi9Project(s, 'cables')), data).applicants, 1);
  const p0 = computeMonthlyPreview(makeDorm());
  const p1 = computeMonthlyPreview(s);
  assert.equal(p1.upkeep.soi9Upkeep, 15000);
  assert.equal(p1.upkeep.total - p0.upkeep.total, 15000);
});

test('soi9 festival: once a year, cheers everybody up', () => {
  let s = makeDorm();
  for (const p of Object.values(s.persons)) p.mood = 40;
  const r = holdSoi9Festival(s, 'mid');
  s = mustOk(r);
  for (const p of Object.values(s.persons)) assert.equal(p.mood, p.status === 'active' ? 49 : 40);
  assert.equal(holdSoi9Festival(s, 'small').error, 'FESTIVAL_NOT_READY');
  assert.equal(holdSoi9Festival({ ...s, week: s.week + 3 }, 'small').error, 'FESTIVAL_NOT_READY');
  assert.ok(holdSoi9Festival({ ...s, week: s.week + 4 }, 'small').ok);
  assert.equal(holdSoi9Festival(s, 'nope').error, 'UNKNOWN_FESTIVAL');
});

test('soi9 stories: each one can appear, each choice resolves, gaps are kept', () => {
  const seen = new Set();
  for (const shop of SOI9_SHOP_IDS) {
    const base = openShop(makeDorm(), shop, 3);
    for (let h = 0; h < 3000; h += 3) {
      const ev = pickSoi9Event(base, data, h);
      if (!ev || seen.has(ev.eventId)) continue;
      seen.add(ev.eventId);
      assert.doesNotMatch(ev.text, /\{|undefined/);
      for (let c = 0; c < ev.choices.length; c += 1) {
        const st = structuredClone(base);
        st.pendingEvent = structuredClone(ev);
        const res = resolveBuildingEvent(st, ev.choices[c].id ?? c);
        const out = res.state || res;
        assert.ok(!out.pendingEvent, `${ev.eventId} choice ${c} must finish`);
        assert.equal(out.cash, base.cash + (ev.choices[c].cash || 0), `${ev.eventId} choice ${c} cost`);
      }
    }
    assert.equal(pickSoi9Event({ ...base, week: 20, soi9: { ...base.soi9, lastEventWeek: 16 } }, data, 0), null);
  }
  assert.equal(seen.size, data.events.length);
});

test('soi9 visitors: same people for the same time, no children at the bar, nothing is mutated', () => {
  const s = openShop(makeDorm(), 'bar', 2);
  const kid = structuredClone(Object.values(s.persons).find((p) => p.status === 'active'));
  s.persons.kid = { ...kid, id: 'kid', age: 9, shift: 'morning' };
  const before = JSON.stringify(s);
  for (const tod of ['morning', 'evening', 'night']) {
    const list = getSoi9Visitors(s, tod);
    assert.deepEqual(list, getSoi9Visitors(s, tod));
    assert.ok(list.length <= 6);
    for (const v of list) assert.ok(v.plotIndex === null || s.persons[v.personId].age >= 20);
  }
  assert.equal(JSON.stringify(s), before);
});

test('soi9 long play: 160 weeks with everything built stays finite', () => {
  let s = makeDorm(3);
  for (const id of SOI9_SHOP_IDS) s = openShop(s, id, 5);
  s = arrange(s, ['skewer', 'seats', 'noodle', 'clothes', 'shake', 'games']);
  for (const id of SOI9_PROJECT_IDS) s = mustOk(buySoi9Project(s, id));
  for (let w = 0; w < 160; w += 1) {
    const r = tickWeek(s);
    s = r.state || r;
    s.pendingEvent = null;
    assert.ok(Number.isFinite(s.cash) && Number.isFinite(s.pageRisk));
  }
  assert.equal(getSoi9Shops(s).length, 5);
  assert.ok(getMilestonesStatus(s));
});

test('soi9 page: lazy art, no unsafe calls, sheets have view keys, files are cached offline', () => {
  const main = read('src/main.js');
  const view = read('src/soi9-view.js');
  assert.doesNotMatch(main, /soi9-scene|soi9-shops|soi9-market/, 'the scene must stay out of the start-up load');
  for (const f of ['soi9-scene', 'soi9-market-scene', 'soi9-market-gate-art']) {
    assert.ok(view.includes(`import('./theme/${f}.js')`), f);
    assert.doesNotMatch(view, new RegExp(`from '\\./theme/${f}\\.js'`));
  }
  const files = ['src/soi9.js', 'src/soi9-ui.js', 'src/soi9-view.js', 'src/core/diorama.js', 'src/core/loading-gate.js', 'src/theme/soi9-gate-art.js', 'src/theme/soi9-shops.js', 'src/theme/soi9-scene.js',
    'src/core/stage-walkers.js', 'src/core/paper-burst.js', 'src/core/split-picture.js',
    'src/theme/soi9-market-gate-art.js', 'src/theme/soi9-market-stalls.js', 'src/theme/soi9-market-scene.js',
    'src/core/aim-throw.js', 'src/core/timing-cook.js', 'src/soi9-play.js', 'src/soi9-play-ui.js', 'src/theme/soi9-cards.js', 'src/theme/soi9-grill.js', 'src/theme/soi9-darts.js', 'src/theme/soi9-dolls.js', 'src/theme/soi9-market-themes.js'];
  const sw = read('sw.js');
  for (const f of [...files, 'data/soi9.json']) assert.ok(sw.includes(`'./${f}'`), f);
  for (const f of files) assert.doesNotMatch(read(f), /innerHTML|<filter|backdrop-filter|blur\(|Math\.random|\b(?:alert|confirm|prompt)\(/, f);
  const key = (modal) => getSheetViewKey(modal.kind, makeDorm(), { modal });
  assert.equal(main.match(/returnToDorm\(\);/g).length, 2, 'both room links leave the soi first');
  assert.notEqual(key({ kind: 'soi9Plot', plotIndex: 0 }), key({ kind: 'soi9Plot', plotIndex: 1 }));
  assert.equal(new Set(['soi9Plot', 'soi9Book', 'soi9Darts', 'soi9Grill', 'soi9Cards', 'soi9News'].map((kind) => key({ kind, plotIndex: 0 }))).size, 6);
  assert.notEqual(key({ kind: 'soi9Slot', plotIndex: 0, slot: 0 }), key({ kind: 'soi9Slot', plotIndex: 0, slot: 1 }));
});

const market = (s) => s.soi9.plots[0];
const moodSum = (s) => Object.values(s.persons).filter((p) => p.status === 'active').reduce((a, p) => a + p.mood, 0);
const calm = (s) => { for (const p of Object.values(s.persons)) p.mood = 40; return s; };

test('soi9 release: only the market is for sale, a shop bought earlier keeps working', () => {
  assert.deepEqual(data.shops.filter((x) => !x.comingSoon).map((x) => x.id), ['night_market']);
  const early = openShop(makeDorm(), 'bar', 2);
  initGameData(released);
  try {
    const s = makeDorm();
    for (const i of [1, 2, 3, 4]) {
      const r = buySoi9Plot(s, i);
      assert.equal(r.error, 'NOT_OPEN');
      assert.equal(r.state, s);
    }
    assert.ok(buySoi9Plot(s, 0).ok);
    assert.ok(upgradeSoi9Shop(early, 4).ok);
    assert.equal(normalizeState(JSON.parse(serializeSaveJson(early))).soi9.plots[4].level, 2);
  } finally {
    initGameData(allOpen);
  }
});

test('soi9 market wishes: a real neighbour, served once, replaced when too old', () => {
  let s = calm(openShop(makeDorm(), 'night_market', 2));
  const wish = getShopWish(s, data, market(s));
  assert.equal(wish.person.status, 'active');
  assert.ok(wish.item.wish.length > 5);
  assert.ok(!market(s).layout.includes(wish.item.id));
  const res = placeSoi9Item(s, 0, 3, wish.item.id);
  s = mustOk(res);
  assert.equal(res.served.person.id, wish.person.id);
  assert.equal(market(s).play.served, 1);
  assert.equal(getShopWish(s, data, market(s)), null);
  const again = mustOk(placeSoi9Item(mustOk(placeSoi9Item(s, 0, 3, null)), 0, 3, wish.item.id));
  assert.equal(market(again).play.served, 1, 'the same wish pays once');

  let old = openShop(makeDorm(), 'night_market');
  const first = market(old).play.wish;
  const weeks = [];
  for (let w = 0; w < 9; w += 1) {
    old = tickWeek(old).state || tickWeek(old);
    old.pendingEvent = null;
    if (market(old).play.wish) weeks.push(market(old).play.wish.week);
  }
  assert.ok(weeks.at(-1) > first.week);
  const gone = structuredClone(openShop(makeDorm(), 'night_market'));
  delete gone.persons[market(gone).play.wish.personId];
  assert.equal(getShopWish(gone, data, market(gone)), null, 'a person who left waits for nothing');
});

test('soi9 market pairs: every pair can be found, each cheers the dorm once and costs nothing extra', () => {
  const meta = data.shops[0].play;
  const ids = data.shops[0].items.map((x) => x.id);
  assert.equal(new Set(meta.pairs.map((x) => x.id)).size, meta.pairs.length);
  let s = openShop(makeDorm(), 'night_market');
  for (const pair of meta.pairs) {
    assert.ok(pair.items.every((id) => ids.includes(id)) && pair.name && pair.line && pair.hint);
    for (const slot of [0, 1]) s = mustOk(placeSoi9Item(s, 0, slot, null));
    s.soi9.plots[0].play.wish = null;
    s = mustOk(placeSoi9Item(s, 0, 0, pair.items[0]));
    calm(s);
    const res = placeSoi9Item(s, 0, 1, pair.items[1]);
    assert.deepEqual(res.found.map((x) => x.id), [pair.id]);
    assert.ok(moodSum(res.state) > moodSum(s));
    s = calm(res.state);
    assert.deepEqual(getActivePairs(data, market(s)).map((x) => x.id), [pair.id]);
    const cash = s.cash;
    const repeat = placeSoi9Item(mustOk(placeSoi9Item(s, 0, 1, null)), 0, 1, pair.items[1]);
    assert.equal(repeat.found.length, 0);
    assert.equal(moodSum(repeat.state), moodSum(s));
    assert.equal(repeat.state.cash, cash);
  }
  assert.equal(market(s).play.finds.length, meta.pairs.length);
});

test('soi9 market balloon game: once a week, prizes are mood and dolls, never cash', () => {
  let s = openShop(makeDorm(), 'night_market');
  assert.equal(finishSoi9Darts(s, 0, 5).error, 'NO_STALL');
  assert.equal(finishSoi9Darts(s, 3, 5).ok, false);
  s = calm(mustOk(placeSoi9Item(s, 0, 1, 'games')));
  const frozen = JSON.stringify(s);
  const miss = finishSoi9Darts(s, 0, 1);
  assert.equal(miss.doll, null);
  assert.equal(miss.state.persons[getSoi9DartsFriend(s).id].mood, 46);
  assert.equal(finishSoi9Darts(s, 0, 999).score, 5);
  assert.equal(finishSoi9Darts(s, 0, NaN).score, 0);
  assert.equal(JSON.stringify(s), frozen);
  const { cash, rngState, hrRngState } = s;
  for (let n = 1; n <= 7; n += 1) {
    const res = finishSoi9Darts(s, 0, 4);
    s = mustOk(res);
    assert.equal(Boolean(res.doll), n <= 6);
    assert.equal(getDartsStatus(s, data, market(s)).reason, 'PLAYED');
    assert.equal(finishSoi9Darts(s, 0, 4).error, 'PLAYED');
    s.week += 1;
  }
  assert.equal(market(s).play.dolls.length, 6);
  assert.deepEqual([s.cash, s.rngState, s.hrRngState], [cash, rngState, hrRngState]);
});

test('soi9 market looks: open by playing, the choice survives a save, unknown data is repaired', () => {
  let s = openShop(makeDorm(), 'night_market');
  assert.equal(getThemeId(data, market(s)), 'plain');
  assert.equal(setSoi9Theme(s, 0, 'lantern').error, 'THEME_LOCKED');
  assert.equal(setSoi9Theme(s, 0, 'nope').error, 'THEME_LOCKED');
  assert.equal(setSoi9Theme(s, 2, 'plain').ok, false);
  s.soi9.plots[0].play.finds = data.shops[0].play.pairs.slice(0, 3).map((x) => x.id);
  s = mustOk(setSoi9Theme(s, 0, 'lantern'));
  s = normalizeState(JSON.parse(serializeSaveJson(s)));
  assert.equal(getThemeId(data, market(s)), 'lantern');
  s.soi9.plots[0].play = { finds: 'x', served: -4, wish: { week: 1, personId: 'a', itemId: '<b>' }, playWeek: NaN, dolls: [5, 'bear', 'bear'], theme: {}, news: 'x', newsCount: -1, grillBest: null, cards: ['moon', {}, 'moon'], card: { week: 2, id: 7 } };
  assert.deepEqual(normalizeSoi9State(s.soi9).plots[0].play, { ...EMPTY_PLAY, dolls: ['bear'], cards: ['moon'] });
  delete s.soi9.plots[0].play;
  assert.equal(getThemeList(data, normalizeSoi9State(s.soi9).plots[0]).filter((t) => t.isOpen).length, 1, 'a market saved before the book existed');
});

test('aim-throw: the aim stays on the board, every balloon is reachable, a balloon pops once', () => {
  const reached = new Set();
  for (let ms = 0; ms < 120000; ms += 40) {
    const p = aimAt(ms, DART_BOARD);
    assert.ok(p.x > 0 && p.x < DART_BOARD.w && p.y > 0 && p.y < DART_BOARD.h);
    DART_BOARD.targets.forEach((t, i) => { if (Math.hypot(t.x - p.x, t.y - p.y) <= t.r) reached.add(i); });
  }
  assert.equal(reached.size, DART_BOARD.targets.length);
  for (const t of DART_BOARD.targets) assert.ok(t.x - t.r > 0 && t.x + t.r < DART_BOARD.w && t.y - t.r > 0 && t.y + t.r < DART_BOARD.h);
  const game = createThrowSession('k', 2);
  let ms = 0;
  while (!DART_BOARD.targets.some((t) => Math.hypot(t.x - aimAt(ms, DART_BOARD).x, t.y - aimAt(ms, DART_BOARD).y) <= t.r)) ms += 10;
  assert.equal(throwAt(game, DART_BOARD, ms).isHit, true);
  assert.equal(throwAt(game, DART_BOARD, ms).isHit, false);
  assert.equal(throwAt(game, DART_BOARD, ms), null);
  assert.deepEqual([game.left, game.popped.length, game.marks.length], [0, 1, 2]);
});

test('soi9 market news: true stories, habits are noted, three a week, no money and no random stream', () => {
  let s = openShop(makeDorm(), 'night_market');
  for (const p of Object.values(s.persons)) p.revealedTraits = [];
  const { cash, rngState, hrRngState } = s;
  const kinds = new Set();
  for (let week = 0; week < 6; week += 1) {
    for (let n = 0; n < 3; n += 1) {
      const frozen = JSON.stringify(s);
      const res = hearSoi9News(s, 0);
      assert.equal(JSON.stringify(s), frozen);
      s = mustOk(res);
      const { news } = res;
      kinds.add(news.kind);
      assert.ok(news.text && news.use && news.teller.name);
      assert.doesNotMatch(news.text + news.use, /undefined|null|NaN|\{n\}/);
      if (news.kind === 'trait') assert.ok(s.persons[news.personId].traits.includes(news.traitId) && s.persons[news.personId].revealedTraits.includes(news.traitId));
      // A secret never comes with the name of the person who hides it
      if (news.kind === 'secret') assert.equal(news.personId, null);
    }
    assert.equal(hearSoi9News(s, 0).error, 'NO_NEWS');
    s.week += 1;
  }
  assert.ok(kinds.has('trait') && kinds.has('pair'));
  for (const p of Object.values(s.persons)) assert.equal(new Set(p.revealedTraits).size, p.revealedTraits.length);
  assert.equal(market(s).play.news, 18);
  assert.ok(getThemeList(data, market(s)).find((t) => t.id === 'paper').isOpen);
  assert.deepEqual([s.cash, s.rngState, s.hrRngState], [cash, rngState, hrRngState]);
  assert.equal(hearSoi9News(s, 3).ok, false);
});

test('soi9 market news: a hidden secret gives the floor, everything known gives small talk', () => {
  let s = openShop(makeDorm(), 'night_market');
  const people = Object.values(s.persons).filter((p) => p.status === 'active');
  for (const p of people) { p.revealedTraits = [...p.traits]; p.secretTrait = null; p.mood = 80; }
  s.soi9.plots[0].play.finds = data.shops[0].play.pairs.map((x) => x.id);
  assert.equal(hearSoi9News(s, 0).news.kind, 'talk');
  Object.assign(people.find((p) => p.age >= 20), { secretTrait: 'secret_hoarder', hiddenRevealed: false });
  const { news, state } = hearSoi9News(s, 0);
  assert.equal(news.kind, 'secret');
  assert.match(news.use, /ชั้น 2/);
  assert.equal(Object.values(state.persons).some((p) => p.hiddenRevealed), false, 'hearing is not catching');
});

test('soi9 market fortune: one card a week, all eight can be found, each card helps as written', () => {
  let s = mustOk(placeSoi9Item(openShop(makeDorm(), 'night_market'), 0, 0, 'fortune'));
  const { cards } = data.shops[0].play.fortune;
  const { cash, rngState, hrRngState } = s;
  for (let week = 0; week < cards.length && market(s).play.cards.length < cards.length; week += 1) {
    const options = getSoi9FortuneOptions(s, 0);
    assert.equal(new Set(options.map((c) => c.id)).size, 3);
    const spot = options.findIndex((c) => !market(s).play.cards.includes(c.id));
    assert.ok(spot >= 0, 'a new card is always on the table');
    const res = drawSoi9Card(s, 0, spot);
    s = mustOk(res);
    if (res.card.effect.again) {
      assert.ok(!getSoi9FortuneOptions(s, 0).some((c) => c.effect.again));
      s = mustOk(drawSoi9Card(s, 0, 0));
    }
    assert.equal(drawSoi9Card(s, 0, 0).error, 'CARD_DRAWN');
    s = normalizeState(JSON.parse(serializeSaveJson(s)));
    s.week += 1;
  }
  assert.equal(market(s).play.cards.length, cards.length);
  assert.ok(getThemeList(data, market(s)).find((t) => t.id === 'fate').isOpen);
  assert.deepEqual([s.cash, s.rngState, s.hrRngState], [cash, rngState, hrRngState]);
  assert.equal(drawSoi9Card(s, 0, 9).error, 'INVALID_CARD');
  const holding = (id) => { const x = structuredClone(s); x.soi9.plots[0].play.card = { week: x.week, id }; return x; };
  const rules = (fn, id) => fn(holding(id), data, market(holding(id)));
  assert.equal(rules(getNewsStatus, 'ear').max, 5);
  assert.equal(rules(getDartsRules, 'hand').throws, 7);
  assert.equal(rules(getDartsRules, 'cat').dollAt, 1);
  assert.ok(rules(getGrillRules, 'flame').golden[0] < rules(getGrillRules, 'moon').golden[0]);
  assert.ok(rules(getToldPair, 'key'));
  assert.equal(rules(getToldPair, 'moon'), null);
  const old = holding('ear');
  old.week += 1;
  assert.equal(getNewsStatus(old, data, market(old)).max, 3, 'the help ends with the week');
  const heart = holding('heart');
  heart.soi9.plots[0].play.wish = { week: heart.week, personId: Object.values(heart.persons).find((p) => p.status === 'active').id, itemId: 'fruit' };
  const before = market(heart).play.served;
  assert.equal(market(mustOk(placeSoi9Item(heart, 0, 0, 'fruit'))).play.served, before + 2);
});

test('soi9 market grill: any number of rounds, the dorm gets a share once a week', () => {
  const s = calm(openShop(makeDorm(), 'night_market'));
  assert.equal(finishSoi9Grill(s, 0, 4).isShared, false);
  const good = finishSoi9Grill(s, 0, 999);
  assert.equal(good.score, 16);
  assert.ok(good.isBest && good.isShared);
  assert.ok(good.themes.some((t) => t.id === 'smoke'));
  const again = finishSoi9Grill(good.state, 0, 16);
  assert.equal(again.isBest || again.isShared, false);
  assert.equal(moodSum(again.state), moodSum(good.state));
  assert.equal(good.state.cash, s.cash);
  assert.equal(finishSoi9Grill(mustOk(placeSoi9Item(s, 0, 0, null)), 0, 5).error, 'NO_GRILL');
});

test('timing-cook: a perfect round is possible, raw and burnt give nothing, every piece is served once', () => {
  const rules = data.shops[0].play.grill;
  assert.deepEqual([0, 0.55, 0.7, 0.9, 1].map((d) => gradeOf(d, rules)), ['raw', 'near', 'golden', 'near', 'burnt']);
  const game = createCookSession('k', rules, 0);
  // One hand: at most one tap every 300 ms
  for (let ms = 0; ms < 60000 && !isCookDone(game); ms += 300) {
    const slot = game.slots.findIndex((p) => p && gradeOf((ms - p.start) / p.pace, rules) === 'golden');
    if (slot >= 0) takeOff(game, slot, ms);
  }
  assert.deepEqual([game.score, game.grades.length], [maxCookScore(rules), rules.total]);
  assert.equal(takeOff(game, 0, 99999), null);
  const bad = createCookSession('k', rules, 0);
  assert.equal(takeOff(bad, 0, 10), 'raw');
  assert.equal(takeOff(bad, 1, 60000), 'burnt');
  assert.equal(bad.score, 0);
});
