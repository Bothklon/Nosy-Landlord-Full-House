/**
 * Bottom sheets of the Soi 9 page (land, shop, big projects, festivals).
 * Draws only: every button is handled by main.js through data-act.
 */
import { getSoi9Data, getSoi9DartsFriend } from './engine.js';
import {
  SOI9_MAX_LEVEL,
  SOI9_SHOP_IDS,
  getSoi9Plots,
  getShopMeta,
  getShopItem,
  getShopItems,
  getSlotReport,
  getSlotUnlocks,
  arrangeLayout,
  getNextLandCost,
  getPlotPrice,
  getShopLevelCost,
  getShopWeeklyIncome,
  getShopMonthlyUpkeep,
  getSoi9MonthlyUpkeep,
  getSoi9Effects,
  hasSoi9Project,
  describeShopEffects,
  getFestivalStatus,
  DART_BOARD,
  getPlay,
  getPlayMeta,
  getActivePairs,
  getThemeList,
  getShopWish,
} from './soi9.js';
import { getDartsRules, getToldPair } from './soi9-play.js';
import { createPlaySheets } from './soi9-play-ui.js';
import { createBustSvg } from './avatar.js';

const WEEKS_PER_MONTH = 4;
const baht = (v) => `${Math.round(v).toLocaleString()} บาท`;
const signed = (v) => `${v >= 0 ? '+' : ''}${baht(v)}`;

/** What the soi brings in and costs per month right now. */
export function getSoi9MonthlySummary(state, season) {
  const data = getSoi9Data();
  const income = getSoi9Effects(state, data, season).income * WEEKS_PER_MONTH;
  const upkeep = getSoi9MonthlyUpkeep(state, data);
  return { income, upkeep, net: income - upkeep };
}

/** The same numbers for one shop. */
export function getShopMonthlySummary(state, plot, season) {
  const data = getSoi9Data();
  const income = getShopWeeklyIncome(state, data, plot, season) * WEEKS_PER_MONTH;
  const upkeep = getShopMonthlyUpkeep(data, plot.shopId, plot.level);
  return { income, upkeep, net: income - upkeep };
}

const SEASON_NAMES = { summer: 'หน้าร้อน', rainy: 'หน้าฝน', cool: 'หน้าหนาว' };
const pctText = (v) => `${v > 0 ? 'ขายดีขึ้น' : 'ขายได้น้อยลง'} ${Math.abs(v)}%`;

/** Why a stall sells more or less right now, one line per reason. */
function describeSlot(data, shopId, report, season) {
  const out = report.links.map((x) => `ติด${getShopItem(data, shopId, x.itemId).name} ${pctText(x.pct)}`);
  if (report.seasonPct) out.push(`${SEASON_NAMES[season.id] || 'ช่วงนี้'} ${pctText(report.seasonPct)}`);
  return out;
}

const firstName = (person) => String(person.name).split(/\s+/)[0];
const NEED_TEXT = { finds: 'เจอคู่เด็ด', served: 'ทำให้ลูกบ้านสมใจ', dolls: 'สะสมตุ๊กตา', news: 'ฟังข่าวในตลาด', grill: 'ย่างหมูปิ้งรอบเดียวได้แต้ม', cards: 'สะสมไพ่หมอดู' };

const SVG = 'http://www.w3.org/2000/svg';
let stallArt = null;

/** An svg filled by an art file that is fetched on first use. Without the file the card stays text only. */
function lazyPicture(cls, viewBox, load, draw) {
  const svg = document.createElementNS(SVG, 'svg');
  for (const [name, value] of [['class', cls], ['viewBox', viewBox], ['aria-hidden', 'true']]) svg.setAttribute(name, value);
  load().then((art) => draw(svg, art), () => svg.remove());
  return svg;
}

/**
 * Picture of a stall for a card. The drawings belong to the market scene, which is loaded by the
 * time a stall can be tapped, so nothing is added to the start-up load. Without them the card
 * simply stays text only.
 */
function stallPicture(itemId) {
  return lazyPicture('soi9-stall-pic', '-66 -168 132 192', () => {
    stallArt ||= import('./theme/soi9-market-stalls.js');
    stallArt.catch(() => { stallArt = null; });
    return stallArt;
  }, (svg, art) => svg.append(...art.buildStall(itemId, true).filter(Boolean)));
}

const dollPicture = (id) => lazyPicture('soi9-doll', '-28 -36 56 58', () => import('./theme/soi9-dolls.js'), (svg, art) => svg.append(...art.buildDoll(id)));

/** Fills the sheet body and returns the sheet title. */
export function renderSoi9Sheet(body, { h, hIcon, state, modal, season, darts = null, grill = null }) {
  const data = getSoi9Data();
  const card = (...nodes) => {
    const c = h('div', { class: 'card-item soi9-card' });
    c.append(...nodes.filter(Boolean));
    return c;
  };
  const line = (text, cls = '') => h('p', { class: `card-desc ${cls}` }, text);
  /** Card top with the stall on the left and its text on the right. */
  const stallHead = (itemId, ...texts) => {
    const head = h('div', { class: 'soi9-stall-head' });
    const side = h('div', {});
    side.append(...texts.filter(Boolean));
    head.append(stallPicture(itemId), side);
    return head;
  };
  const row = (label, value, cls = '') => {
    const r = h('div', { class: 'kv-row' });
    r.append(h('span', { class: 'kv-label' }, label), h('span', { class: `kv-val ${cls ? `is-${cls}` : ''}` }, value));
    return r;
  };
  /** A price button that says how much is missing instead of just turning grey. */
  const payButton = (label, cost, attrs) => {
    const short = cost - Math.round(state.cash || 0);
    return h('button', { type: 'button', class: 'btn btn-sage soi9-pay', disabled: short > 0, ...attrs }, short > 0 ? `${label} ${baht(cost)} (ขาดอีก ${baht(short)})` : `${label} ${baht(cost)}`);
  };
  const money = (plot) => getShopMonthlySummary(state, plot, season);
  const wallet = () => line(`เงินหอตอนนี้ ${baht(state.cash || 0)}`, 'note-line');

  const games = createPlaySheets({ h, body, card, line, lazyPicture, data, state });

  /** The book of a shop: who wants what, the balloon game, looks, pairs and dolls. */
  const renderBook = (plot, index) => {
    const meta = getPlayMeta(data, plot.shopId);
    const play = getPlay(plot);
    const wish = getShopWish(state, data, plot);
    if (wish) {
      const head = h('div', { class: 'card-row' });
      const bust = h('div', { class: 'bust-frame' });
      bust.appendChild(createBustSvg(wish.person.look, 'main', wish.person.age < 15));
      const side = h('div', {});
      side.append(h('span', { class: 'card-title' }, `${firstName(wish.person)}อยากให้มี${wish.item.name}`), line(`"${wish.item.wish}"`));
      head.append(bust, side);
      body.appendChild(card(
        head,
        line(`แตะล็อกในตลาด แล้วเอา${wish.item.name}ออกมาวาง ${firstName(wish.person)}จะอารมณ์ +${meta.wishMood}`, 'soi9-pro'),
        plot.owned.includes(wish.item.id) ? line('มีอยู่ในโกดังแล้ว ไม่ต้องซื้อใหม่', 'note-line') : line('ยังไม่มีแผงนี้ จะซื้อหรือรอคนถัดไปก็ได้', 'note-line')
      ));
    } else {
      body.appendChild(card(h('span', { class: 'card-title' }, 'ตอนนี้ยังไม่มีใครอยากได้อะไร'), line('สัปดาห์หน้าจะมีลูกบ้านมาบอกว่าอยากเห็นแผงไหน')));
    }

    const friend = getSoi9DartsFriend(state);
    body.append(h('h3', {}, 'เล่นอะไรดีสัปดาห์นี้'), games.renderGames(plot, index, friend && firstName(friend)));

    const dolls = card(h('span', { class: 'card-title' }, `ตุ๊กตาจากแผงปาโป่ง ${play.dolls.length}/${meta.dolls.length}`));
    const shelf = h('div', { class: 'soi9-shelf' });
    for (const doll of meta.dolls) {
      const isMine = play.dolls.includes(doll.id);
      const cell = h('div', { class: isMine ? '' : 'is-missing' });
      cell.append(dollPicture(doll.id), h('span', {}, isMine ? doll.name : 'ยังไม่ได้'));
      shelf.appendChild(cell);
    }
    dolls.appendChild(shelf);

    body.appendChild(h('h3', {}, 'หน้าตาตลาด'));
    const looks = card();
    for (const t of getThemeList(data, plot)) {
      const r = h('div', { class: 'soi9-look' });
      const side = h('div', {});
      side.append(h('b', {}, t.name), line(t.isOpen ? 'เปิดแล้ว' : `${NEED_TEXT[t.key]} ${t.have}/${t.needCount}`));
      r.append(side, t.isOn
        ? hIcon('span', { class: 'soi9-done' }, 'check', 'ใช้อยู่', 16)
        : t.isOpen
          ? h('button', { type: 'button', class: 'btn btn-sage', 'data-act': 'soi9Theme', 'data-plot': index, 'data-id': t.id }, 'ใช้แบบนี้')
          : h('span', { class: 'note-line' }, 'ยังไม่เปิด'));
      looks.appendChild(r);
    }
    body.appendChild(looks);

    body.appendChild(h('h3', {}, `คู่เด็ด ${play.finds.length}/${meta.pairs.length}`));
    body.appendChild(line(`วางแผงติดกันให้ถูกคู่ เจอคู่ใหม่ทั้งหออารมณ์ +${meta.findMood}`, 'note-line'));
    const book = card();
    const told = getToldPair(state, data, plot);
    for (const pair of [...meta.pairs].sort((a, b) => play.finds.includes(b.id) - play.finds.includes(a.id))) {
      const isFound = play.finds.includes(pair.id);
      const r = h('div', { class: `soi9-pair ${isFound ? 'is-found' : ''}` });
      r.append(
        h('b', {}, isFound ? pair.name : 'ยังไม่เจอ'),
        line(isFound ? `${games.pairNames(pair, plot.shopId)} · ${pair.line}` : (pair === told ? `ไพ่เฉลย: ${games.pairNames(pair, plot.shopId)}` : `ใบ้: ${pair.hint}`), pair === told ? 'soi9-star' : '')
      );
      book.appendChild(r);
    }
    body.append(book, dolls, games.renderCardShelf(plot));
    return 'สมุดตลาด';
  };

  const renderDarts = (plot, index) => {
    const meta = getPlayMeta(data, plot.shopId);
    if (!darts) return 'ปาโป่ง';
    const { dollAt } = getDartsRules(state, data, plot);
    const { result } = darts;
    body.appendChild(line(result ? `แตก ${result.score} จาก ${darts.throws} ลูก` : `เหลือ ${darts.left} ดอก · แตกแล้ว ${darts.popped.length} ลูก · แตก ${dollAt} ลูกได้ตุ๊กตา`, 'soi9-darts-count'));
    const board = h('button', { type: 'button', class: 'soi9-darts-board', 'data-act': 'soi9Throw', 'data-plot': index, disabled: Boolean(result), 'aria-label': 'กระดานลูกโป่ง แตะเพื่อปา' });
    board.appendChild(lazyPicture('', `0 0 ${DART_BOARD.w} ${DART_BOARD.h}`, () => import('./theme/soi9-darts.js'), (svg, art) => art.mountDartBoard(svg, darts)));
    body.appendChild(board);
    if (!result) {
      body.appendChild(line('เป้าขยับเอง แตะตอนเป้าทับลูกโป่ง'));
      body.appendChild(h('button', { type: 'button', class: 'btn btn-sage soi9-pay', 'data-act': 'soi9Throw', 'data-plot': index }, 'ปาเลย'));
      return 'ปาโป่ง';
    }
    const prize = card(h('span', { class: 'card-title' }, result.doll ? `ได้ตุ๊กตา${result.doll.name}` : (result.score >= dollAt ? 'ตุ๊กตาครบแล้ว คนขายปรบมือให้' : 'คนขายยิ้มกว้างกว่าคนปา')));
    if (result.doll) prize.appendChild(dollPicture(result.doll.id));
    if (result.friendName) prize.appendChild(line(`${result.friendName}สนุกมาก อารมณ์ +${meta.darts.mood}`, 'soi9-pro'));
    if (result.score === darts.throws) prize.appendChild(line(`ปาแตกทุกดอก ดังไปทั้งหอ ทุกคนอารมณ์ +${meta.darts.perfectMood}`, 'soi9-pro'));
    body.append(prize, h('button', { type: 'button', class: 'btn btn-neutral soi9-pay', 'data-act': 'soi9Book', 'data-plot': index }, 'ดูสมุดตลาด'));
    return 'ปาโป่ง';
  };

  /** One slot inside a shop: what stands here now, and what every other item would do here. */
  const renderSlot = (plot, index, slot) => {
    const reports = getSlotReport(data, plot, season);
    const here = reports[slot];
    const before = money(plot).income;
    const wish = getShopWish(state, data, plot);
    const { finds } = getPlay(plot);
    if (here.item) {
      const why = describeSlot(data, plot.shopId, here, season);
      body.appendChild(card(
        stallHead(
          here.item.id,
          h('span', { class: 'card-title' }, `ตอนนี้: ${here.item.name}`),
          ...(why.length ? why : ['ยังไม่มีอะไรช่วยให้ขายดีขึ้น ลองดูแผงที่อยู่ติดกัน']).map((t) => line(t))
        ),
        row('รายได้ต่อสัปดาห์', `+${baht(here.income)}`, 'pos'),
        games.stallGame(plot, index, here.item.id),
        h('button', { type: 'button', class: 'btn-neutral soi9-pay', 'data-act': 'soi9Place', 'data-plot': index, 'data-slot': slot }, 'เก็บเข้าโกดัง (วางใหม่ได้ฟรี)')
      ));
    }
    body.appendChild(h('h3', {}, here.item ? 'เปลี่ยนเป็น' : 'เลือกแผงมาวาง'));
    body.appendChild(line('ซื้อครั้งเดียวเป็นของตลาดตลอดไป ย้ายล็อกกี่รอบก็ไม่เสียเงิน', 'note-line'));
    const isWished = (item) => item.id === wish?.item.id;
    for (const item of [...getShopItems(data, plot.shopId)].sort((a, b) => isWished(b) - isWished(a))) {
      if (item.id === here.item?.id) continue;
      const layout = arrangeLayout(data, plot, slot, item.id);
      const test = { ...plot, layout };
      const why = describeSlot(data, plot.shopId, getSlotReport(data, test, season)[slot], season);
      const diff = money(test).income - before;
      const from = plot.layout.indexOf(item.id);
      const attrs = { 'data-act': 'soi9Place', 'data-plot': index, 'data-slot': slot, 'data-id': item.id };
      const free = from < 0 ? 'วางตรงนี้ (มีอยู่ในโกดัง)' : (here.item ? `สลับกับล็อก ${from + 1} ฟรี` : `ย้ายมาจากล็อก ${from + 1} ฟรี`);
      body.appendChild(card(
        stallHead(
          item.id,
          h('span', { class: 'card-title' }, item.name),
          line(item.tip),
          isWished(item) ? line(`${firstName(wish.person)}อยากได้แผงนี้`, 'soi9-star') : null,
          getActivePairs(data, test).some((x) => !finds.includes(x.id) && x.items.includes(item.id)) ? line('วางตรงนี้จะเจอคู่เด็ดใหม่', 'soi9-star') : null,
          ...why.map((t) => line(t, t.includes('น้อยลง') ? 'soi9-con' : 'soi9-pro'))
        ),
        row('รายได้ทั้งตลาดต่อเดือน', signed(diff), diff >= 0 ? 'pos' : 'neg'),
        plot.owned.includes(item.id)
          ? h('button', { type: 'button', class: 'btn btn-sage soi9-pay', ...attrs }, free)
          : payButton('ซื้อมาวาง', item.cost, attrs)
      ));
    }
    return `ล็อก ${slot + 1}`;
  };

  if (modal.kind === 'soi9Projects') {
    const sum = getSoi9MonthlySummary(state, season);
    const totals = card(
      h('span', { class: 'card-title' }, 'ร้านทั้งซอยต่อเดือน'),
      row('รายได้', `+${baht(sum.income)}`, 'pos'),
      row('ค่าดูแล', `-${baht(sum.upkeep)}`, 'neg'),
      row('คงเหลือ', signed(sum.net), sum.net >= 0 ? 'pos' : 'neg')
    );
    body.append(wallet(), totals, h('h3', {}, 'จัดงานในซอย'));

    const fest = getFestivalStatus(state, WEEKS_PER_MONTH);
    if (!fest.ready) body.appendChild(line(fest.isOn ? 'สัปดาห์นี้มีงานอยู่ ออกไปดูในซอยได้เลย' : `เพิ่งจัดไป คนในซอยขอพักก่อน จัดได้อีกใน ${fest.weeksLeft} สัปดาห์`, 'note-line'));
    for (const item of data.festivals) {
      body.appendChild(card(
        hIcon('span', { class: 'card-title' }, 'ticket', item.name, 18),
        line(item.effect),
        fest.ready ? payButton('จัดงาน', item.cost, { 'data-act': 'soi9Festival', 'data-id': item.id }) : null
      ));
    }

    body.appendChild(h('h3', {}, 'งานใหญ่ของซอย ทำครั้งเดียวอยู่ตลอดไป'));
    for (const item of data.projects) {
      const done = hasSoi9Project(state, item.id);
      body.appendChild(card(
        hIcon('span', { class: 'card-title' }, item.icon, item.name, 18),
        line(item.effect),
        done ? hIcon('span', { class: 'soi9-done' }, 'check', 'ทำเสร็จแล้ว', 16) : payButton('ลงมือทำ', item.cost, { 'data-act': 'soi9BuyProject', 'data-id': item.id })
      ));
    }
    return 'งานของซอย 9';
  }

  const index = Number(modal.plotIndex);
  const plot = getSoi9Plots(state)[index];
  if (plot && modal.kind === 'soi9Book') return renderBook(plot, index);
  if (plot && modal.kind === 'soi9Darts') return renderDarts(plot, index);
  if (plot && modal.kind === 'soi9Grill') return games.renderGrill(plot, index, grill);
  if (plot && modal.kind === 'soi9Cards') return games.renderCards(plot, index, modal);
  if (plot && modal.kind === 'soi9News') return games.renderNews(plot, index, modal.story);

  if (!plot && getShopMeta(data, SOI9_SHOP_IDS[index]).comingSoon) {
    const meta = getShopMeta(data, SOI9_SHOP_IDS[index]);
    body.appendChild(card(
      hIcon('span', { class: 'card-title' }, meta.icon, `${meta.name} เร็ว ๆ นี้`, 20),
      line('แปลงนี้ยังไม่เปิดขาย ร้านจะทยอยมาเปิดทีละร้านในอัปเดตต่อ ๆ ไป')
    ));
    return `แปลง${meta.name}`;
  }
  body.appendChild(wallet());

  if (!plot) {
    const meta = getShopMeta(data, SOI9_SHOP_IDS[index]);
    body.appendChild(card(
      hIcon('span', { class: 'card-title' }, meta.icon, meta.name, 20),
      line(`ข้อดี: ${meta.pros}`, 'soi9-pro'),
      line(`ข้อเสีย: ${meta.cons}`, 'soi9-con'),
      row('ที่ดิน', baht(getNextLandCost(state, data))),
      row('เปิดร้านขั้น 1', baht(getShopLevelCost(data, meta.id, 1))),
      line('ซื้อแล้วร้านเปิดทันที ที่ดินแปลงถัดไปจะแพงขึ้น', 'note-line'),
      payButton('ซื้อที่ดินและเปิดร้าน', getPlotPrice(state, data, index), { 'data-act': 'soi9Buy', 'data-plot': index })
    ));
    return `แปลง${meta.name}`;
  }

  if (modal.kind === 'soi9Slot') return renderSlot(plot, index, Number(modal.slot));

  const shop = getShopMeta(data, plot.shopId);
  const now = money(plot);
  const status = card(
    hIcon('span', { class: 'card-title' }, shop.icon, `ขั้น ${plot.level} จาก ${SOI9_MAX_LEVEL}`, 20),
    ...describeShopEffects(state, data, shop.id, plot.level).map((t) => line(t)),
    row('รายได้ต่อเดือน', `+${baht(now.income)}`, 'pos'),
    row('ค่าดูแลต่อเดือน', `-${baht(now.upkeep)}`, 'neg')
  );
  if (shop.rainHurts && season.isRainy && !hasSoi9Project(state, 'drainage')) status.appendChild(line('หน้าฝน น้ำขังหน้าร้าน รายได้ลดลงหนึ่งในสี่', 'note-line'));
  body.appendChild(status);

  if (plot.level < SOI9_MAX_LEVEL) {
    const next = money({ ...plot, level: plot.level + 1 });
    const opened = getSlotUnlocks(data, shop.id).filter((lv) => lv === plot.level + 1).length;
    body.appendChild(card(
      h('span', { class: 'card-title' }, `ขยายเป็นขั้น ${plot.level + 1}`),
      opened ? line(`ได้ที่วางแผงเพิ่ม ${opened} ล็อก และทุกแผงขายดีขึ้น`, 'soi9-pro') : null,
      ...describeShopEffects(state, data, shop.id, plot.level + 1).map((t) => line(t)),
      row('คงเหลือต่อเดือน', `${signed(now.net)} เป็น ${signed(next.net)}`, next.net >= now.net ? 'pos' : 'neg'),
      payButton('ขยายร้าน', getShopLevelCost(data, shop.id, plot.level + 1), { 'data-act': 'soi9Upgrade', 'data-plot': index })
    ));
  } else {
    body.appendChild(card(hIcon('span', { class: 'soi9-done' }, 'star', 'ร้านนี้ขยายสุดแล้ว เป็นหน้าเป็นตาของซอย', 16)));
  }

  return shop.name;
}
