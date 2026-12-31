/**
 * Quarrel stage (reusable ES module): paper actors shout at each other in turns, throw soft things and draw a crowd.
 * It knows nothing about the game: the caller passes pictures, lines and sounds. Without lines it is a still picture.
 * Player: tap a flying thing to catch it, tap a watcher to send them home, tap the picture for the next line.
 */
import { el, f, l, at, C, SHADOWBOX_PALETTE as P } from './scene-kit.js';
import { burstPaper } from './paper-burst.js';

export const STAGE_W = 360;
export const STAGE_H = 240;
const FEET = 206;
const ACTOR_SCALE = 0.74;
const SEATS = [34, 326, 134, 234];
/** Where thrown things come to rest: between the seats, so both stay easy to tap. */
const LANDINGS = [184, 84, 284, 234];
const FLIGHT_MS = 1700;

const html = (tag, cls, text = null) => {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text !== null) node.textContent = text;
  return node;
};

/** Even places for one to three actors. */
export const getActorX = (index, count) => Math.round(STAGE_W * ((index + 1) / (count + 1)) + (count > 1 ? (index - (count - 1) / 2) * 26 : 0));

/** Which thing flies after which line: spread evenly, never on the opening line. */
export function planThrows(lineCount, itemCount) {
  const plan = new Map();
  for (let i = 0; i < itemCount && lineCount > 1; i += 1) {
    let at0 = Math.min(lineCount - 1, Math.max(1, Math.round(((i + 1) * lineCount) / (itemCount + 1))));
    while (plan.has(at0) && at0 < lineCount - 1) at0 += 1;
    if (!plan.has(at0)) plan.set(at0, i);
  }
  return plan;
}

/** Reading time of one line in ms. */
export const readingMs = (text) => Math.min(4200, 1500 + String(text).length * 42);

const ANIMS = {
  popup_open: [[0, 0, 0.94, 0.94], [0, -6, 1.05, 1.05], [0, 0, 1, 1]],
  bounce: [[0, 0, 1, 1], [0, -12, 0.98, 1.04], [0, 0, 1.04, 0.95], [0, -5, 1, 1.02], [0, 0, 1, 1]],
  shake: [[0, 0, 1, 1], [-5, 0, 1, 1], [5, 0, 1, 1], [-4, 0, 1, 1], [4, 0, 1, 1], [0, 0, 1, 1]],
  squash: [[0, 0, 1, 1], [0, 0, 1.12, 0.84], [0, 0, 0.96, 1.05], [0, 0, 1, 1]],
  sway: [[0, 0, 1, 1], [-6, 0, 1, 1], [6, 0, 1, 1], [0, 0, 1, 1]],
};

/** What the arms do: the speaker by the way the line is said, the others by how they feel. */
const SAY_POSES = { popup_open: ['point'], shake: ['point', 'fists', 'hips'], bounce: ['talk', 'shrug'], squash: ['sorry', 'scratch', 'shrug'], sway: ['shrug', 'scratch'] };
const END_POSES = { angry: 'cross', happy: 'cheer', sleepy: 'sorry', main: 'talk' };
export const getSpeakPose = (anim, index) => {
  const list = SAY_POSES[anim] || ['talk'];
  return list[index % list.length];
};
export const getListenPose = (mood, isShouted) => (mood === 'angry' ? 'hips' : isShouted ? 'shock' : '');

const spikes = (n, inner, outer) => `M${Array.from({ length: n * 2 }, (_, i) => {
  const r = i % 2 ? inner : outer * (i % 4 ? 0.82 : 1);
  const a = (Math.PI * i) / n;
  return `${(Math.sin(a) * r).toFixed(1)} ${(-Math.cos(a) * r).toFixed(1)}`;
}).join('L')}z`;
/** Rays of paper behind somebody who is shouting. */
const buildRays = () => at(0, 0, 1, [f(spikes(11, 34, 92), P.coral, { opacity: 0.34 }), f(spikes(11, 28, 70), P.mustard, { opacity: 0.4 })]);
/** The mark a soft thing leaves where it lands. */
const buildHit = () => at(0, 0, 1, [f(spikes(9, 11, 24), P.navyDeep, { opacity: 0.2, transform: 'translate(2 3)' }), f(spikes(9, 11, 24), P.paperWhite), f(spikes(9, 7, 15), P.mustard), f(`${C(-22, 9, 6)}${C(-13, 13, 5)}${C(22, 9, 6)}${C(13, 13, 5)}`, '#E7D8BC')]);

/** Small symbols above a head or at the feet. A few shapes at most, removed after they fade. */
function buildSymbol(kind) {
  if (kind === 'alert_pop') return at(0, 0, 1, [f(spikes(10, 15, 24), P.navyDeep, { opacity: 0.22, transform: 'translate(2 3)' }), f(spikes(10, 15, 24), P.paperWhite), f('M-4.5-14h9L2.5 3h-5z', P.coral), f(C(0, 9, 3.8), P.coral)]);
  if (kind === 'steam') return at(0, 0, 1, [f('M-22 4q-9-2-6-10t10-7q9 2 7 9t-11 8zM16 4q-8 0-7-9t11-7q8 3 6 10t-10 6z', P.paperWhite), l('M-19-2q4-5 7 0M12-3q4-5 7 0', P.tealSoft, 1.8), l('M-9-16q1 7-7 8M9-16q-1 7 7 8M-9 4q1-7-7-8M9 4q-1-7 7-8', P.paperWhite, 6.4), l('M-9-16q1 7-7 8M9-16q-1 7 7 8M-9 4q1-7-7-8M9 4q-1-7 7-8', P.coral, 3.6)]);
  if (kind === 'dust_mote') return at(0, 0, 1, [f(`${C(-26, 0, 7)}${C(-15, -5, 9)}${C(20, -4, 9)}${C(31, 1, 6)}`, '#E7D8BC')]);
  return null;
}

/**
 * options: { backdrop: SVGElement, frame?: SVGElement, actors: [{ name, build(mood, { pose, facing }) }], lines: [{ by, text, anim, fx, sound }],
 *   items: [{ id?, name, build() }], watchers: [{ build(), name, text }], show?: SVGElement, isDark?, enter?: { anim, fx }, mood?,
 *   isCalm?: no movement, onSound?(name), words: { next, again, crowd(n), caught(n), catch(name), shoo(name), watch(name, text) } }
 */
export function createQuarrelStage(options) {
  const { backdrop, actors, lines = [], items = [], watchers = [], words, onSound = () => {} } = options;
  const isCalm = Boolean(options.isCalm) || typeof Element.prototype.animate !== 'function' || matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isFight = lines.length > 0;
  const plan = planThrows(lines.length, items.length);
  const caught = new Set();
  const seated = new Set();
  let index = -1;
  let timer = 0;
  let isDone = !isFight;

  const root = html('div', `qs${isFight ? ' is-fight' : ''}`);
  const view = html('div', 'qs-view');
  const svg = el('svg', { class: 'qs-svg', viewBox: `0 0 ${STAGE_W} ${STAGE_H}`, 'aria-hidden': 'true' });
  svg.appendChild(backdrop);
  const behind = el('g', {});
  svg.appendChild(behind);

  const cast = actors.map((actor, i) => {
    const x = getActorX(i, actors.length);
    const body = el('g', { class: 'qs-body' });
    const facing = x > STAGE_W / 2 ? -1 : 1;
    const mood = options.mood || 'main';
    const pose = isFight ? getListenPose(mood, false) : mood === 'main' && i === 0 ? 'scratch' : END_POSES[mood] || '';
    body.appendChild(actor.build(mood, { pose, facing }));
    svg.append(f(`M${x - 32} ${FEET + 1}q32-9 64 0q-32 9-64 0z`, P.navyDeep, { opacity: 0.2 }), at(x, FEET, ACTOR_SCALE, body));
    return { ...actor, x, body, facing, mood, pose };
  });
  if (options.show) svg.appendChild(at(actors.length % 2 ? STAGE_W * 0.76 : STAGE_W / 2, FEET - 8, 1, options.show));
  const front = el('g', {});
  svg.appendChild(front);
  if (options.frame) svg.insertBefore(options.frame, front);
  if (options.isDark) {
    svg.appendChild(f(`M0 0h${STAGE_W}v${STAGE_H}h-${STAGE_W}z`, P.navyNight, { opacity: 0.93 }));
    for (const { x } of cast) svg.appendChild(at(x, FEET - 84, 1, [f(C(-8, 0, 6) + C(8, 0, 6), P.paperWhite), f(C(-6, 1, 2.6) + C(10, 1, 2.6), P.navyNight)]));
  }
  view.appendChild(svg);
  root.appendChild(view);

  const names = html('div', 'qs-names');
  for (const actor of cast) {
    const tag = html('span', 'qs-name', actor.name);
    tag.style.left = `${(actor.x / STAGE_W) * 100}%`;
    names.appendChild(tag);
  }
  root.appendChild(names);

  const bubble = html('p', 'qs-bubble');
  const caption = html('p', 'qs-caption');
  const next = html('button', 'btn btn-neutral qs-next', words.next);
  const counts = html('div', 'qs-counts');

  const act = (actor, mood, pose, facing = actor.facing) => {
    if (actor.mood === mood && actor.pose === pose && actor.facing === facing) return;
    Object.assign(actor, { mood, pose, facing });
    actor.body.replaceChildren(actor.build(mood, { pose, facing }));
  };
  /** A picture that shows up, fades and is gone. */
  const flash = (layer, x, y, picture, frames, duration) => {
    if (isCalm) return;
    const holder = at(x, y, 1, picture);
    layer.appendChild(holder);
    picture.animate(frames, { duration, easing: 'ease-out', fill: 'both' });
    setTimeout(() => holder.remove(), duration + 50);
  };
  const move = (actor, name) => {
    const frames = ANIMS[name];
    if (isCalm || !frames) return;
    actor.body.animate(frames.map(([x, y, sx, sy]) => ({ transform: `translate(${x}px, ${y}px) scale(${sx}, ${sy})` })), { duration: name === 'sway' ? 900 : 460, easing: 'ease-out' });
  };
  const symbol = (actor, kind) => {
    if (isCalm || !kind) return;
    if (kind === 'sparkle') return burstPaper(svg, actor.x, FEET - 100, { count: 12 });
    const picture = buildSymbol(kind);
    if (!picture) return;
    const y = kind === 'dust_mote' ? FEET - 4 : FEET - 142;
    const holder = at(actor.x, y, 1, picture);
    svg.appendChild(holder);
    picture.animate([{ transform: 'translateY(8px) scale(0.6)', opacity: 0 }, { transform: 'translateY(0) scale(1)', opacity: 1, offset: 0.25 }, { transform: 'translateY(-10px) scale(1.05)', opacity: 0 }], { duration: 1100, easing: 'ease-out', fill: 'both' });
    setTimeout(() => holder.remove(), 1150);
  };

  function showCounts() {
    counts.replaceChildren(html('span', `impact-chip ${seated.size > 1 ? 'is-cost' : 'is-info'}`, words.crowd(seated.size)), html('span', `impact-chip ${caught.size ? 'is-good' : 'is-info'}`, words.caught(caught.size, items.length)));
  }

  /** A real button over the picture: a big enough target even on a narrow phone. */
  function spotButton(cls, label, x, y, onTap) {
    const b = html('button', cls);
    b.type = 'button';
    b.setAttribute('aria-label', label);
    b.style.left = `${(x / STAGE_W) * 100}%`;
    b.style.top = `${(y / STAGE_H) * 100}%`;
    b.addEventListener('click', (ev) => { ev.stopPropagation(); onTap(b); });
    view.appendChild(b);
    return b;
  }

  function throwItem(i, from) {
    if (caught.has(i) || view.querySelector(`[data-item="${i}"]`)) return;
    const others = cast.filter((a) => a !== from);
    const to = others[i % others.length] || from;
    const isFree = (x) => ![...view.querySelectorAll('.qs-item')].some((b) => Number(b.dataset.x) === x);
    const landX = LANDINGS.filter(isFree).sort((p, q) => Math.abs(p - to.x) - Math.abs(q - to.x))[0] || LANDINGS[0];
    const button = spotButton('qs-item', words.catch(items[i].name), landX, FEET + 4, (b) => {
      caught.add(i);
      b.remove();
      caption.textContent = words.got(items[i].name);
      onSound('catch');
      showCounts();
    });
    button.dataset.item = i;
    button.dataset.x = landX;
    // The same thing drawn in the backdrop is the one that was thrown
    if (items[i].id) backdrop.querySelector(`[data-thing="${items[i].id}"]`)?.setAttribute('visibility', 'hidden');
    const picture = el('svg', { viewBox: '-26 -26 52 52', 'aria-hidden': 'true' });
    picture.appendChild(items[i].build());
    button.appendChild(picture);
    if (isCalm) return;
    const peak = 2 * 36 - (FEET - 60 + FEET) / 2;
    flash(front, 0, 0, l(`M${from.x} ${FEET - 60}Q${(from.x + landX) / 2} ${peak} ${landX} ${FEET - 4}`, P.paperWhite, 3.2, { 'stroke-dasharray': '3 9' }), [{ opacity: 0 }, { opacity: 0.85, offset: 0.35 }, { opacity: 0 }], FLIGHT_MS);
    const k = view.clientWidth / STAGE_W;
    const dx = (from.x - landX) * k;
    const top = -(FEET - 40) * k;
    button.animate([
      { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${-60 * k}px)) rotate(0deg)`, easing: 'cubic-bezier(.2,.7,.5,1)' },
      { transform: `translate(calc(-50% + ${dx * 0.5}px), calc(-50% + ${top}px)) rotate(160deg)`, offset: 0.5, easing: 'cubic-bezier(.5,0,.8,.4)' },
      { transform: 'translate(-50%, -50%) rotate(350deg)', offset: 0.92 },
      { transform: 'translate(-50%, -50%) rotate(360deg)' },
    ], { duration: FLIGHT_MS });
    setTimeout(() => {
      if (!button.isConnected) return;
      move(to, 'squash');
      flash(front, landX, FEET + 4, buildHit(), [{ transform: 'scale(0.4)', opacity: 0 }, { transform: 'scale(1.5)', opacity: 1, offset: 0.3 }, { transform: 'scale(1.8)', opacity: 0 }], 620);
    }, FLIGHT_MS - 120);
  }

  function seatWatcher(i) {
    if (seated.has(i) || !watchers[i]) return;
    seated.add(i);
    const who = watchers[i];
    const holder = at(SEATS[i], STAGE_H + 4, 0.62, who.build());
    front.appendChild(holder);
    const button = spotButton('qs-watcher', words.shoo(who.name), SEATS[i], STAGE_H - 26, (b) => {
      seated.delete(i);
      b.remove();
      holder.remove();
      caption.textContent = words.gone(who.name);
      onSound('shoo');
      showCounts();
    });
    if (!isCalm) holder.firstElementChild?.animate([{ translate: '0 90px' }, { translate: '0 0' }], { duration: 420, easing: 'ease-out' });
    button.dataset.watcher = i;
    if (who.text) caption.textContent = words.watch(who.name, who.text);
    showCounts();
  }

  function say(i) {
    const line = lines[i];
    const speaker = cast[line.by] || cast[0];
    const isShouted = line.anim === 'shake';
    // They turn to whoever spoke last; the opening line goes to the first person of the story
    const target = [cast[lines[i - 1]?.by], cast[0], cast[1]].find((a) => a && a !== speaker) || speaker;
    for (const a of cast) {
      if (a === speaker) act(a, isShouted ? 'angry' : 'main', plan.has(i) ? 'throw' : getSpeakPose(line.anim, i), target.x < a.x ? -1 : 1);
      else act(a, a.mood === 'angry' ? 'angry' : 'main', getListenPose(a.mood, isShouted), speaker.x < a.x ? -1 : 1);
    }
    bubble.hidden = false;
    bubble.replaceChildren(html('b', '', speaker.name), document.createTextNode(line.text));
    const x = (speaker.x / STAGE_W) * 100;
    bubble.style.setProperty('--tail', `${Math.min(88, Math.max(12, x))}%`);
    if (!isCalm) bubble.animate([{ transform: 'scale(0.9)', opacity: 0 }, { transform: 'scale(1)', opacity: 1 }], { duration: 180, easing: 'ease-out' });
    move(speaker, line.anim);
    symbol(speaker, line.fx);
    if (isShouted) flash(behind, speaker.x, FEET - 84, buildRays(), [{ transform: 'scale(0.5) rotate(-6deg)', opacity: 0 }, { transform: 'scale(1) rotate(0deg)', opacity: 1, offset: 0.2 }, { transform: 'scale(1.06) rotate(4deg)', opacity: 1, offset: 0.75 }, { transform: 'scale(1.1) rotate(6deg)', opacity: 0 }], 1500);
    onSound(line.sound);
    if (plan.has(i)) throwItem(plan.get(i), speaker);
    if (i % 2 === 1) seatWatcher((i - 1) / 2);
  }

  function step() {
    clearTimeout(timer);
    if (isDone) index = -1;
    index += 1;
    isDone = index >= lines.length - 1;
    say(index);
    next.textContent = isDone ? words.again : words.next;
    if (!isDone && !isCalm) timer = setTimeout(tick, readingMs(lines[index].text));
  }

  /** The sheet is rebuilt around this element; when it is really gone the show stops by itself. */
  function tick() {
    if (root.isConnected) step();
  }

  if (isFight) {
    bubble.setAttribute('aria-live', 'polite');
    bubble.hidden = true;
    view.appendChild(bubble);
    next.type = 'button';
    next.addEventListener('click', step);
    svg.addEventListener('click', () => { if (!isDone) step(); });
    const bar = html('div', 'qs-bar');
    showCounts();
    bar.append(counts, next);
    caption.textContent = words.hint;
    root.append(caption, bar);
    if (isCalm) step();
    else timer = setTimeout(tick, 700);
  } else if (options.enter && cast[0]) {
    timer = setTimeout(() => {
      for (const actor of cast) move(actor, options.enter.anim);
      symbol(cast[0], options.enter.fx);
    }, 260);
  }

  return {
    el: root,
    getResult: () => ({ watchers: seated.size, caught: caught.size }),
    destroy() {
      clearTimeout(timer);
      root.remove();
    },
  };
}
