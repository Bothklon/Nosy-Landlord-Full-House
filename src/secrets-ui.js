/**
 * Sheets of "เรื่องลับในหอ": the fight stage, the case, what is left after a fight and the story book.
 * Draws only: every button is handled by main.js through data-act. Rules live in secrets.js.
 */
import { getSecretsData, getSecretCase, getSecretLeftovers, formatRoomNumber, VEHICLE_LABELS, WEEKS_PER_YEAR } from './engine.js';
import { SOOTHE_COST, findScene, getAdults, getFirstName, getSecrets, isKnownFlirt, isReformed, listEndings, roomOfPerson } from './secrets.js';
import { fillSoiText } from './soi.js';
import { createQuarrelStage } from './core/quarrel-stage.js';
import { el } from './core/scene-kit.js';
import { buildProp, buildShow } from './theme/quarrel-props.js';
import { buildBackdrop, buildFrame, buildHall, HALL_SPOTS } from './theme/quarrel-backdrops.js';
import { buildWatcher, dressFor, posePerson } from './theme/quarrel-poses.js';
import { createBustSvg, createPersonGroup } from './avatar.js';

const SOUNDS = { bell_ding: 'alert', stamp_thud: 'build', paper_rustle: 'knock', paper_flip: 'tap', ui_tap: 'tap', catch: 'coin', shoo: 'knock' };
const SHIFT_TEXT = { morning: 'ทำงานกะเช้า', evening: 'ทำงานกะเย็น', night: 'ทำงานกะดึก' };
const AGE_TEXT = { young: 'วัยรุ่น', mid: 'วัยทำงาน', old: 'รุ่นใหญ่' };
const WATCHERS = 4;
/** What the people of one story wear or hold, in the order a, b, c. Pictures only. */
const OUTFITS = {
  fight_flirt: [null, { hold: 'moo_ping_bag' }, { hold: 'moo_ping_bag' }],
  fight_affair: [null, null, { hold: 'fish_sauce' }],
  fight_birthday: [{ costume: 'glitter' }, { costume: 'glitter' }],
  fight_egg: [{ hold: 'pan' }],
  fight_laundry: [{ costume: 'pineapple' }, { costume: 'pineapple' }],
};
const WORDS = {
  next: 'ประโยคต่อไป',
  again: 'ขอดูอีกรอบ',
  hint: 'แตะของที่ลอยมาเพื่อรับ แตะคนแอบดูเพื่อไล่กลับห้อง',
  crowd: (n) => (n ? `คนแอบดู ${n}` : 'ยังไม่มีคนแอบดู'),
  caught: (n, all) => `รับของได้ ${n}/${all}`,
  catch: (name) => `รับ${name}`,
  got: (name) => `รับ${name}ไว้ทัน ไม่มีใครเจ็บ`,
  shoo: (name) => `ไล่ ${name} กลับห้อง`,
  gone: (name) => `${name} กลับห้องแล้ว แต่เดินช้ามาก`,
  watch: (name, text) => `${name}: "${text}"`,
};

let playSound = () => {};
export const setSecretSound = (fn) => { playSound = fn; };

let live = { key: '', stage: null };

/** What the player did on the stage while the fight played. */
export const getSecretStageResult = () => live.stage?.getResult() || null;

function castPeople(state, cast, isSolo) {
  return (isSolo ? [cast.aId] : [cast.aId, cast.bId, cast.cId]).map((id) => state.persons[id]).filter(Boolean);
}

function pickWatchers(state, cast, floor) {
  const involved = Object.values(cast);
  // Two people can share a first name: a watcher never carries the name of somebody on the stage
  const names = involved.map((id) => getFirstName(state, id));
  const near = (p) => Math.abs((roomOfPerson(state, p.id)?.floor || 99) - floor);
  return getAdults(state).filter((p) => !involved.includes(p.id) && !names.includes(getFirstName(state, p.id)) && roomOfPerson(state, p.id)).sort((x, y) => near(x) - near(y)).slice(0, WATCHERS);
}

function buildStage(state, { sceneId, step = null, cast, targetRoomId, mood, isDark, enter, isCalm }) {
  const scene = findScene(getSecretsData(), sceneId);
  if (!scene) return null;
  const isFight = Boolean(scene.lines) && !step && !enter;
  const people = castPeople(state, cast, scene.back === 'office');
  const room = state.rooms[targetRoomId];
  const order = ['a', 'b', 'c'];
  const fill = (t) => fillSoiText(t, state, cast, formatRoomNumber);
  const props = getSecretsData().props;
  const actor = (p, i) => {
    const outfit = OUTFITS[sceneId]?.[i] || {};
    const look = dressFor(p.look, outfit);
    return { name: getFirstName(state, p.id), build: (m, pose) => posePerson(createPersonGroup(look, m, false), look, { ...outfit, ...pose }) };
  };
  return createQuarrelStage({
    backdrop: buildBackdrop(scene.back, room ? formatRoomNumber(room) : '', sceneId),
    frame: buildFrame(),
    actors: people.map(actor),
    lines: isFight ? scene.lines.map(({ by, text, juice = {} }) => ({ by: order.indexOf(by), text: fill(text), anim: juice.anim, fx: juice.fx, sound: juice.sfx })) : [],
    items: isFight ? scene.props.map((id) => ({ id, name: props[id] || '', build: () => buildProp(id) })) : [],
    watchers: isFight ? pickWatchers(state, cast, room?.floor || 2).map((p, i) => ({ name: getFirstName(state, p.id), text: scene.crowd[i] ? fill(scene.crowd[i]) : '', build: () => buildWatcher(i, p.look, (look, m) => createPersonGroup(look, m, false)) })) : [],
    show: scene.show && !isDark ? buildShow(scene.show) : null,
    mood: mood || (scene.lines ? 'angry' : 'main'),
    isDark,
    enter,
    isCalm,
    words: WORDS,
    onSound: (name) => playSound(SOUNDS[name] || 'tap'),
  });
}

/** The same element comes back while the same scene is open, so a redraw of the sheet never restarts a fight. */
function getStage(key, make) {
  if (live.key !== key) {
    live.stage?.destroy();
    live = { key, stage: make() };
  }
  return live.stage?.el || document.createDocumentFragment();
}

export function getSecretEventStage(state, ev, isCalm) {
  return getStage(`${state.seed}:${state.week}:${ev.sceneId}:${ev.step || ''}:${ev.cast.aId}`, () => buildStage(state, { ...ev, isCalm }));
}

/** Picture of how it ended. The people may have moved out by now, so the caller keeps the state from before. */
export function getSecretResultStage(modal, isCalm) {
  const { before, ev, result } = modal;
  const choice = findScene(getSecretsData(), result.sceneId)?.choices.find((c) => c.id === (ev.step || result.choiceId));
  const juice = choice?.juice || {};
  return getStage(`end:${before.seed}:${before.week}:${result.sceneId}.${result.choiceId}`, () => buildStage(before, {
    ...ev,
    isCalm,
    isDark: result.choiceId === 'breaker',
    mood: { shake: 'angry', squash: 'sleepy' }[juice.anim] || 'happy',
    enter: { anim: juice.anim || 'bounce', fx: juice.fx },
  }));
}

/** Word on the stage chip, or null when nothing waits for the landlord. */
export function getSecretChip(state) {
  const open = state && getSecretCase(state);
  if (open) return { icon: 'chat', label: open.looks > 0 ? `เรื่องลับ: สืบได้อีก ${open.looks} จุด` : 'เรื่องลับ: คิดออกหรือยัง' };
  if (!state) return null;
  const { feuds, pickup } = getSecretLeftovers(state);
  if (pickup) return { icon: 'chat', label: `มีของตกในโถง ${pickup.items.length} ชิ้น` };
  if (feuds.length > 0) return { icon: 'chat', label: 'มีสองห้องงอนกันอยู่' };
  return null;
}

export function getFlirtTag(state, person) {
  const data = getSecretsData();
  if (isReformed(state, person)) return data.flirt.reformedTag;
  return isKnownFlirt(state, person, data) ? data.flirt.tag : null;
}

const itemPicture = (id) => {
  const svg = el('svg', { viewBox: '-28 -28 56 56', class: 'secret-item-pic', 'aria-hidden': 'true' });
  svg.appendChild(buildProp(id));
  return svg;
};

const yearText = (week) => `ปีที่ ${Math.floor((week - 1) / WEEKS_PER_YEAR) + 1}`;

/** tools = { h, hIcon, state, modal }. Fills the body and returns the title of the sheet. */
export function renderSecretSheet(body, { h, hIcon, state, modal, isCalm }) {
  const line = (text, cls = 'card-desc') => h('p', { class: cls }, text);
  const card = (cls = '') => h('div', { class: `card-item ${cls}`.trim() });
  const button = (act, label, attrs = {}, cls = 'btn-sage') => h('button', { type: 'button', class: `btn ${cls}`, 'data-act': act, ...attrs }, label);

  if (modal.kind === 'secretResult') {
    const { result } = modal;
    body.appendChild(getSecretResultStage(modal, isCalm));
    body.append(h('h3', { class: 'event-subtitle' }, result.label), line(result.text, 'event-story-body'));
    const chips = h('div', { class: 'impact-chip-row' });
    for (const part of result.summary.replace(/^\(|\)$/g, '').split(' · ')) chips.appendChild(h('span', { class: `impact-chip ${classifySecretEffect(part)}` }, part));
    if (result.bonus.moodCast > 0) chips.appendChild(h('span', { class: 'impact-chip is-good' }, `รับของทัน อารมณ์คนในเรื่อง +${result.bonus.moodCast}`));
    if (result.bonus.pageRisk > 0) chips.appendChild(h('span', { class: 'impact-chip is-cost' }, `มีคนแอบดู เพจแฉ +${result.bonus.pageRisk}%`));
    body.appendChild(chips);
    if (result.isNew) {
      const all = listEndings(getSecretsData());
      const seen = all.filter((e) => getSecrets(state).endings[e.key]).length;
      body.appendChild(hIcon('p', { class: 'note-line secret-new' }, 'star', `ตอนจบใหม่ จดลงสมุดเรื่องลับแล้ว ${seen}/${all.length}`, 16));
    }
    body.appendChild(button('closeModal', state.pendingEvent ? 'ไปดูต่อ' : 'รับทราบ', {}, 'btn-sage secret-wide'));
    return result.title;
  }

  const view = getSecretCase(state);
  const left = getSecretLeftovers(state);
  if (view) renderCase(view);
  renderLeftovers(left, Boolean(view));
  if (!view && !left.pickup && left.feuds.length === 0) body.appendChild(line('ตอนนี้หอเงียบดี เงียบจนน่าสงสัย', 'event-story-body'));
  body.appendChild(button('switchAlumniTab', 'เปิดสมุดเรื่องลับ', { 'data-tab': 'secrets' }, 'btn-neutral secret-wide'));
  return view ? view.title : 'เรื่องลับในหอ';

  function renderCase(v) {
    const weeks = v.weeksLeft > 0 ? `อีก ${v.weeksLeft} สัปดาห์เรื่องจะหลุดเอง` : 'เรื่องใกล้หลุดเต็มที';
    body.appendChild(line(v.rumor, 'event-story-body'));
    const chips = h('div', { class: 'impact-chip-row' });
    chips.append(h('span', { class: `impact-chip ${v.looks > 0 ? 'is-good' : 'is-info'}` }, v.looks > 0 ? `สัปดาห์นี้สืบได้อีก ${v.looks} จุด` : 'สัปดาห์นี้สืบครบแล้ว'), h('span', { class: 'impact-chip is-warn' }, weeks));
    body.appendChild(chips);

    const hall = h('div', { class: 'secret-hall' });
    const svg = el('svg', { viewBox: '0 0 360 240', 'aria-hidden': 'true' });
    const suspects = v.suspects.map((s) => s.person.id);
    const auntie = getAdults(state).filter((p) => !suspects.includes(p.id)).sort((x, y) => y.age - x.age)[0];
    svg.appendChild(buildHall(auntie ? createPersonGroup(auntie.look, 'main', false) : null));
    hall.appendChild(svg);
    for (const spot of v.spots) {
      const [x, y] = HALL_SPOTS[spot.id] || [180, 120];
      const b = h('button', {
        type: 'button', class: `secret-spot${spot.isFound ? ' is-found' : ''}`, 'data-act': 'secretLook', 'data-id': spot.id, disabled: spot.isFound || v.looks <= 0 || Boolean(state.pendingEvent),
      }, spot.name);
      b.style.left = `${(x / 360) * 100}%`;
      b.style.top = `${(y / 240) * 100}%`;
      hall.appendChild(b);
    }
    body.appendChild(hall);

    if (v.clues.length === 0) body.appendChild(line('แตะจุดในโถงเพื่อหาเบาะแส ห้าจุดบอกคนละเรื่องกัน'));
    else {
      const list = card('secret-clues');
      list.appendChild(h('div', { class: 'card-title' }, `เบาะแส ${v.clues.length}/${v.spots.length}`));
      for (const c of v.clues) {
        const row = h('p', { class: `secret-clue${modal.newClue === c.id ? ' is-new' : ''}` });
        row.append(h('b', {}, c.name), document.createTextNode(` ${c.text}`));
        list.appendChild(row);
      }
      body.appendChild(list);
    }

    body.appendChild(h('h3', { class: 'event-subtitle' }, v.ask));
    if (modal.wrongText) body.appendChild(line(modal.wrongText, 'note-line secret-wrong'));
    for (const s of v.suspects) {
      const box = card(`secret-suspect${s.isCleared ? ' is-cleared' : ''}`);
      const row = h('div', { class: 'card-row' });
      const bust = h('div', { class: 'bust-frame bust-sm' });
      bust.appendChild(createBustSvg(s.person.look, s.isCleared ? 'happy' : 'main', false));
      const info = h('div', {});
      const tags = h('div', { class: 'tag-row' });
      for (const t of [`ชั้น ${s.facts.floor}`, `${AGE_TEXT[s.facts.age]} ${s.person.age} ปี`, VEHICLE_LABELS[s.facts.vehicle] || 'ไม่มีรถ', SHIFT_TEXT[s.facts.shift] || '']) if (t) tags.appendChild(h('span', { class: 'tag' }, t));
      info.append(h('div', { class: 'card-title' }, `${s.person.name} ห้อง ${formatRoomNumber(s.room)}`), tags);
      row.append(bust, info);
      box.appendChild(row);
      if (s.isCleared) box.appendChild(line('ไม่ใช่คนนี้'));
      else if (modal.pick === s.person.id) {
        const sure = h('div', { class: 'secret-sure' });
        sure.append(button('secretAccuse', 'คนนี้แหละ', { 'data-id': s.person.id }), button('secretPick', 'ขอคิดก่อน', { 'data-id': '' }, 'btn-neutral'));
        box.append(line('ถ้าทักผิดคน เจ้าตัวจะงอน และเรื่องจะหลุดเร็วขึ้น 1 สัปดาห์'), sure);
      } else box.appendChild(button('secretPick', 'ทักคนนี้', { 'data-id': s.person.id }, 'btn-neutral secret-wide'));
      body.appendChild(box);
    }
  }

  function renderLeftovers({ feuds, pickup }, hasCase) {
    if (hasCase && (pickup || feuds.length > 0)) body.appendChild(h('h3', { class: 'event-subtitle' }, 'เรื่องที่ยังค้าง'));
    if (modal.note) body.appendChild(line(modal.note, 'note-line'));
    if (pickup) {
      const box = card();
      box.append(h('div', { class: 'card-title' }, `ของตกที่ชั้น ${pickup.floor}`), line(`เก็บคืนเจ้าของแล้วคนทั้งชั้นอารมณ์ดีขึ้น +1 ต่อชิ้น เหลืออีก ${pickup.weeksLeft} สัปดาห์`));
      const grid = h('div', { class: 'secret-items' });
      for (const id of pickup.items) {
        const b = h('button', { type: 'button', class: 'secret-item', 'data-act': 'secretPickUp', 'data-id': id });
        b.append(itemPicture(id), h('span', {}, `เก็บ${getSecretsData().props[id] || ''}`));
        grid.appendChild(b);
      }
      box.appendChild(grid);
      body.appendChild(box);
    }
    feuds.forEach((feud, i) => {
      const box = card();
      const row = h('div', { class: 'secret-feud' });
      for (const p of feud.people) {
        const bust = h('div', { class: 'bust-frame bust-sm' });
        bust.appendChild(createBustSvg(p.look, 'angry', false));
        row.appendChild(bust);
      }
      const info = h('div', {});
      info.append(h('div', { class: 'card-title' }, `ห้อง ${feud.rooms[0]} งอนห้อง ${feud.rooms[1]}`), line(`อารมณ์สองห้องลดทุกสัปดาห์ อีก ${feud.weeksLeft} สัปดาห์หายเอง`));
      row.appendChild(info);
      box.append(row, button('secretSoothe', `เลี้ยงหมูกระทะ ${SOOTHE_COST.toLocaleString()} บาท`, { 'data-idx': i, disabled: state.cash < SOOTHE_COST }, 'btn-sage secret-wide'));
      body.appendChild(box);
    });
  }
}

export function classifySecretEffect(text) {
  if (text.startsWith('เพจแฉ')) return text.includes('+') ? 'is-cost' : 'is-good';
  if (/งอนกัน|ย้ายออก/.test(text)) return 'is-warn';
  if (/ -\d|^-/.test(text)) return 'is-cost';
  return text.includes('+') || /เลิกเจ้าชู้|รู้นิสัย/.test(text) ? 'is-good' : 'is-info';
}

/** Story book: a tab of the tenant register. */
export function renderSecretBook(body, { h, hIcon, state }) {
  const data = getSecretsData();
  const secrets = getSecrets(state);
  const endings = listEndings(data);
  const isSeen = (e) => Boolean(secrets.endings[e.key]);
  const top = h('div', { class: 'card-top' });
  top.append(hIcon('span', { class: 'card-title' }, 'star', 'สมุดเรื่องลับ', 17), h('span', { class: 'impact-chip is-info' }, `ตอนจบ ${endings.filter(isSeen).length}/${endings.length}`));
  body.append(top, h('p', { class: 'card-desc' }, `จับถูกตัว ${secrets.solved} ครั้ง ทักผิดคน ${secrets.wrong} ครั้ง`));

  const ids = Object.keys(data.props);
  const box = h('div', { class: 'card-item' });
  box.append(h('div', { class: 'card-title' }, `ตู้ของตก ${ids.filter((id) => secrets.lost[id]).length}/${ids.length}`), h('p', { class: 'card-desc' }, 'ของที่ปลิวตอนทะเลาะกัน เก็บได้จากโถงหลังเรื่องจบ'));
  const shelf = h('div', { class: 'secret-shelf' });
  for (const id of ids) {
    const cell = h('div', { class: `secret-shelf-cell${secrets.lost[id] ? '' : ' is-missing'}` });
    cell.append(itemPicture(id), h('span', {}, secrets.lost[id] ? data.props[id] : 'ยังไม่เจอ'));
    shelf.appendChild(cell);
  }
  box.appendChild(shelf);
  body.appendChild(box);

  for (const scene of data.scenes) {
    const list = endings.filter((e) => e.sceneId === scene.id);
    const seen = list.filter(isSeen);
    const story = h('details', { class: 'card-item secret-story' });
    const head = h('summary', {});
    head.append(h('span', { class: 'card-title' }, seen.length > 0 ? scene.title : 'ยังไม่เกิดเรื่องนี้'), h('span', { class: `impact-chip ${seen.length === list.length ? 'is-good' : 'is-info'}` }, `${seen.length}/${list.length}`));
    story.appendChild(head);
    for (const e of list) {
      story.appendChild(h('p', { class: 'card-desc' }, isSeen(e) ? `${e.label.replace(/\{\w+\}/g, 'คนต้นเรื่อง')} (${yearText(secrets.endings[e.key])})` : '???'));
    }
    body.appendChild(story);
  }
}
