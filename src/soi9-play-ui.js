/**
 * Sheets of the games inside the market: grilling, fortune cards and news, plus their part of the market book.
 * Draws only: every button is handled by main.js through data-act.
 */
import { getShopItem, getPlay, getPlayMeta, getDartsStatus } from './soi9.js';
import { getDartsRules, getFortuneStatus, getGrillStatus, getNewsStatus, getWeekCard, hasGameStall } from './soi9-play.js';
import { maxCookScore } from './core/timing-cook.js';
import { createBustSvg } from './avatar.js';

const GRADE_TEXT = { golden: 'สุกพอดี +2', near: 'เกือบพอดี +1', raw: 'ยังดิบอยู่เลย', burnt: 'ไหม้เป็นถ่านแล้ว' };
const LOCK_TEXT = {
  NO_GRILL: 'วางแผงหมูปิ้งในตลาดก่อน', NO_FORTUNE: 'วางแผงหมอดูในตลาดก่อน', NO_STALL: 'วางแผงปาโป่งในตลาดก่อน', PLAYED: 'สัปดาห์นี้ปาไปแล้ว สัปดาห์หน้ามาใหม่',
};

/** tools = { h, body, card, line, lazyPicture, data, state } */
export function createPlaySheets({ h, body, card, line, lazyPicture, data, state }) {
  const cardPicture = (id) => lazyPicture('soi9-fate', '-39 -55 82 114', () => import('./theme/soi9-cards.js'), (svg, art) => svg.append(...art.buildCard(id)));
  const button = (act, index, label, cls = 'btn-sage soi9-pay') => h('button', { type: 'button', class: `btn ${cls}`, 'data-act': act, 'data-plot': index }, label);
  const bookButton = (index) => button('soi9Book', index, 'ดูสมุดตลาด', 'btn-neutral soi9-pay');

  /** Button of the game that belongs to a stall, or null. */
  function stallGame(plot, index, itemId) {
    const meta = getPlayMeta(data, plot.shopId);
    if (!meta) return null;
    if (itemId === meta.darts.item && getDartsStatus(state, data, plot).ok) return button('soi9Darts', index, 'ไปปาโป่ง');
    if (itemId === meta.grill.item && getGrillStatus(state, data, plot).ok) return button('soi9Grill', index, 'ไปย่างหมูปิ้ง');
    if (itemId === meta.fortune.item && getFortuneStatus(state, data, plot).ok) return button('soi9Cards', index, 'ให้หมอดูเปิดไพ่');
    return null;
  }

  /** Everything there is to do in the market this week. */
  function renderGames(plot, index, friendName) {
    const meta = getPlayMeta(data, plot.shopId);
    const play = getPlay(plot);
    const list = card();
    const row = (title, text, act, label) => {
      const r = h('div', { class: 'soi9-look' });
      const side = h('div', {});
      side.append(h('b', {}, title), line(text));
      r.append(side);
      if (act) r.append(button(act, index, label, 'btn-sage'));
      list.appendChild(r);
    };
    const news = getNewsStatus(state, data, plot);
    row(`แอบฟังข่าว ${news.heard}/${news.max}`, news.left > 0 ? 'ช่วงเย็นกับกลางคืน แตะคนที่มีฟองคำพูดในตลาด' : 'สัปดาห์นี้ฟังหมดทุกปากแล้ว');

    const darts = getDartsStatus(state, data, plot);
    const { throws, dollAt } = getDartsRules(state, data, plot);
    row('ปาโป่ง', darts.ok && friendName ? `${friendName}ชวนไปปา ${throws} ดอก แตก ${dollAt} ลูกได้ตุ๊กตา` : LOCK_TEXT[darts.reason] || 'รอมีคนในหอมาชวนก่อน', darts.ok && 'soi9Darts', 'ไปปา');

    const grill = getGrillStatus(state, data, plot);
    const best = play.grillBest ? `ทำได้ดีสุด ${play.grillBest}/${maxCookScore(meta.grill)} แต้ม` : 'หยิบให้ทันตอนสุกพอดี เล่นกี่รอบก็ได้';
    row('ย่างหมูปิ้ง', grill.ok ? best : LOCK_TEXT[grill.reason], grill.ok && 'soi9Grill', 'ไปย่าง');

    const fortune = getFortuneStatus(state, data, plot);
    const now = getWeekCard(state, data, plot);
    const isAway = !hasGameStall(data, plot, 'fortune');
    row(now ? `ไพ่สัปดาห์นี้: ${now.name}` : 'ไพ่ประจำสัปดาห์', now?.use || (isAway ? LOCK_TEXT.NO_FORTUNE : 'เลือกหนึ่งใบจากสามใบ ไพ่ช่วยเกมอื่นในตลาดได้'), fortune.ok && 'soi9Cards', now ? 'อีกใบ' : 'เปิดไพ่');
    return list;
  }

  function renderCardShelf(plot) {
    const { cards } = getPlayMeta(data, plot.shopId).fortune;
    const mine = getPlay(plot).cards;
    const shelf = h('div', { class: 'soi9-shelf is-cards' });
    for (const c of cards) {
      const isMine = mine.includes(c.id);
      const cell = h('div', { class: isMine ? '' : 'is-missing' });
      cell.append(cardPicture(isMine ? c.id : null), h('span', {}, isMine ? c.name : 'ยังไม่เจอ'));
      shelf.appendChild(cell);
    }
    return card(h('span', { class: 'card-title' }, `ไพ่หมอดู ${mine.length}/${cards.length}`), shelf);
  }

  function renderGrill(plot, index, session) {
    const { grill } = getPlayMeta(data, plot.shopId);
    if (!session) return 'ย่างหมูปิ้ง';
    const { result, last, grades, score } = session;
    const top = maxCookScore(grill);
    body.appendChild(line(result ? `ได้ ${result.score} จาก ${top} แต้ม` : `หยิบแล้ว ${grades.length}/${grill.total} ไม้ · ${score} แต้ม${last ? ` · ${GRADE_TEXT[last.grade]}` : ''}`, 'soi9-darts-count'));
    const board = h('div', { class: 'soi9-grill' });
    board.appendChild(lazyPicture('', '0 0 320 236', () => import('./theme/soi9-grill.js'), (svg, art) => art.mountGrill(svg, session)));
    if (!result) {
      const taps = h('div', { class: 'soi9-grill-taps' });
      session.slots.forEach((piece, slot) => taps.appendChild(h('button', { type: 'button', 'data-act': 'soi9TakeOff', 'data-plot': index, 'data-slot': slot, disabled: !piece, 'aria-label': `หยิบไม้ที่ ${slot + 1}` })));
      board.appendChild(taps);
      body.append(board, line('แตะไม้ที่เข็มอยู่ในช่องเขียว สีเหลืองได้ครึ่งเดียว ปล่อยไว้นานจะไหม้'));
      return 'ย่างหมูปิ้ง';
    }
    body.append(
      card(
        h('span', { class: 'card-title' }, result.score === top ? 'สุกพอดีทุกไม้ เจ้าของแผงขอสมัครเป็นลูกศิษย์' : (result.score >= grill.shareAt ? 'กลิ่นหอมไปถึงดาดฟ้าหอ' : 'แมวหัวซอยขอรับส่วนที่ไหม้ไว้เอง')),
        result.isBest ? line(`สถิติใหม่ ${result.score} แต้ม`, 'soi9-star') : line(`ทำได้ดีสุด ${getPlay(plot).grillBest} แต้ม`),
        result.isShared ? line(`แจกหมูปิ้งทั้งหอ ทุกคนอารมณ์ +${grill.mood}`, 'soi9-pro') : null,
        getGrillStatus(state, data, plot).canShare ? line(`ได้ ${grill.shareAt} แต้มขึ้นไป จะมีพอแจกทั้งหอ`, 'note-line') : null
      ),
      button('soi9Grill', index, 'ย่างอีกรอบ'),
      bookButton(index)
    );
    return 'ย่างหมูปิ้ง';
  }

  function renderCards(plot, index, { options, drawn }) {
    if (!drawn) {
      body.appendChild(line('หมอดูวางไพ่สามใบ เลือกหนึ่งใบ ไพ่มีผลถึงสิ้นสัปดาห์'));
      const table = h('div', { class: 'soi9-fates' });
      options.forEach((_, spot) => {
        const pick = h('button', { type: 'button', 'data-act': 'soi9Draw', 'data-plot': index, 'data-slot': spot });
        pick.append(cardPicture(null), h('span', {}, `ใบที่ ${spot + 1}`));
        table.appendChild(pick);
      });
      body.appendChild(table);
      return 'ไพ่หมอดู';
    }
    const { card: mine, isNew } = drawn;
    const main = card(cardPicture(mine.id), h('span', { class: 'card-title' }, mine.name), line(`"${mine.line}"`), line(mine.use, 'soi9-pro'), isNew ? line('ใบใหม่ เก็บเข้าสมุดตลาดแล้ว', 'soi9-star') : null);
    main.classList.add('soi9-fate-main');
    body.appendChild(main);
    body.appendChild(line(`อีกสองใบคือ ${drawn.options.filter((c) => c.id !== mine.id).map((c) => c.name).join('กับ')}`, 'note-line'));
    if (getFortuneStatus(state, data, plot).ok) body.appendChild(button('soi9Cards', index, 'เปิดอีกใบ'));
    body.appendChild(bookButton(index));
    return 'ไพ่หมอดู';
  }

  function renderNews(plot, index, story) {
    const head = h('div', { class: 'card-row' });
    const bust = h('div', { class: 'bust-frame' });
    bust.appendChild(createBustSvg(story.teller.look, 'happy', false));
    const side = h('div', {});
    side.append(h('span', { class: 'card-title' }, `${story.teller.name}กระซิบว่า`), line(`"${story.text}"`));
    head.append(bust, side);
    body.appendChild(card(head, line(story.use, story.kind === 'talk' ? 'note-line' : 'soi9-star')));
    const { left } = getNewsStatus(state, data, plot);
    if (left > 0) body.appendChild(button('soi9News', index, `ฟังคนถัดไป (เหลือ ${left} เรื่อง)`));
    else body.appendChild(line('สัปดาห์นี้ฟังหมดทุกปากแล้ว สัปดาห์หน้ามีเรื่องใหม่', 'note-line'));
    body.appendChild(bookButton(index));
    return 'ข่าวในตลาด';
  }

  return { stallGame, renderGames, renderCardShelf, renderGrill, renderCards, renderNews, pairNames: (pair, shopId) => pair.items.map((id) => getShopItem(data, shopId, id).name).join(' + ') };
}
