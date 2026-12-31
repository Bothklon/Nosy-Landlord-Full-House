import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createFrameLimiter, GAME_FPS } from '../src/core/frame-limiter.js';
import { createPieceCache } from '../src/core/piece-cache.js';
import { createAnimPacer, pickAnimStride } from '../src/core/anim-pacer.js';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

test('30 FPS lock: every common screen draws about 30 frames and loses no time', () => {
  assert.equal(GAME_FPS, 30);
  for (const hz of [30, 50, 59.94, 60, 75, 90, 120, 144, 165, 240]) {
    for (const round of [(t) => t, Math.round]) {
      const lim = createFrameLimiter();
      let frames = 0; let first = null; let last = null; let total = 0;
      for (let i = 0; i <= hz * 20; i += 1) {
        const ts = round(1000 + (i * 1000) / hz);
        if (!lim.ready(ts)) continue;
        if (last !== null) total += ts - last;
        first ??= ts; last = ts; frames += 1;
      }
      const fps = (frames - 1) / ((last - first) / 1000);
      assert.ok(fps > 29 && fps < 30.6, `${hz} Hz gave ${fps.toFixed(2)}`);
      assert.equal(Math.round(total), Math.round(last - first));
    }
  }
});

test('30 FPS lock: a slow phone or a sleeping tab draws at once, without a catch-up burst', () => {
  const lim = createFrameLimiter();
  assert.equal(lim.ready(0), true);
  assert.equal(lim.ready(5000), true);
  assert.equal(lim.ready(5016), false);
  assert.equal(lim.ready(5033), true);
  for (let i = 1; i < 10; i += 1) assert.equal(lim.ready(5033 + i * 50), true, '20 Hz draws every refresh');
});

test('anim pacer: moves endless animations only, holds frozen ones, never revives cancelled ones', () => {
  const make = (iterations, target = 'a') => ({
    currentTime: 100, playState: 'running', writes: 0,
    effect: { target, getTiming: () => ({ iterations }) },
    pause() { this.playState = 'paused'; },
  });
  const rain = make(Infinity); const pop = make(1); const held = make(Infinity, 'frozen');
  const pacer = createAnimPacer({ list: () => [rain, pop, held], isFrozen: (t) => t === 'frozen', rescanMs: 1e9 });
  pacer.step(33);
  assert.equal(rain.currentTime, 133);
  assert.equal(pop.playState, 'running', 'one-shot animations stay with the browser');
  assert.equal(pop.currentTime, 100);
  assert.equal(held.currentTime, 100);
  rain.playState = 'idle';
  pacer.step(33);
  assert.equal(rain.currentTime, 133);
  assert.equal(pacer.size(), 1);
  createAnimPacer({ list: () => undefined }).step(33); // old browser: no crash
});

test('30 FPS lock is wired into the single game loop and cached offline', () => {
  const main = read('src/main.js');
  const loop = main.slice(main.indexOf('function loop(ts)'), main.indexOf('async function boot()'));
  assert.ok(loop.indexOf('frameLimiter.ready') < loop.indexOf('lastTs = nowTs'), 'skipped refreshes must not eat time');
  assert.ok(loop.includes('animPacer.step(safeDt)') && loop.includes('if (cameraDirty) applyCamera()'));
  const move = main.slice(main.indexOf("addEventListener('pointermove'"), main.indexOf('const STALE_DRAG_MS'));
  assert.equal(move.includes('applyCamera()'), false, 'dragging must paint through the locked loop');
  for (const f of ['frame-limiter', 'anim-pacer']) assert.ok(read('sw.js').includes(`./src/core/${f}.js`));
});

test('donate QR stays small enough for the offline bundle', () => {
  const jpg = readFileSync(new URL('../assets/donate-qr.jpg', import.meta.url));
  assert.ok(jpg.length < 80 * 1024, `donate-qr.jpg is ${jpg.length} bytes; resize it before shipping`);
});

test('30 FPS lock: every drawing loop in the game goes through the shared limiter', () => {
  for (const file of ['src/main.js', 'src/theme/soi9-darts.js', 'src/theme/soi9-grill.js']) {
    assert.match(read(file), /createFrameLimiter\(\)/, file);
  }
  assert.ok(read('sw.js').includes("'./src/core/piece-cache.js'"));
});

test('anim pacer: a slow device moves decorations less often and recovers', () => {
  assert.equal(pickAnimStride(33), 1);
  assert.equal(pickAnimStride(45), 2);
  assert.equal(pickAnimStride(40, 2), 2, 'does not flip back right at the limit');
  assert.equal(pickAnimStride(34, 2), 1);
  assert.equal(pickAnimStride(70), 3);
});

test('piece cache: unchanged pieces keep their nodes, only new ones are marked fresh', () => {
  const makeNode = (name) => {
    const attrs = new Map();
    return { name, setAttribute: (k, v) => attrs.set(k, v), removeAttribute: (k) => attrs.delete(k), hasAttribute: (k) => attrs.has(k) };
  };
  const cache = createPieceCache();
  let drawn = 0;
  const build = (list) => {
    const nodes = [];
    cache.begin();
    for (const [key, pos] of list) {
      cache.piece({ appendChild: (n) => nodes.push(n) }, key, pos, (layer) => { drawn += 1; layer.appendChild(makeNode(key)); });
    }
    return { nodes, keys: cache.end() };
  };
  const one = build([['room:a', 0], ['room:b', 1]]);
  assert.equal(drawn, 2);
  cache.setPlated(one.keys);

  const two = build([['room:a', 0], ['room:c', 1]]);
  assert.equal(drawn, 3);
  assert.equal(two.nodes[0], one.nodes[0]);
  assert.deepEqual(two.nodes.map((n) => n.hasAttribute('data-fresh')), [false, true]);

  const moved = build([['room:a', 9], ['room:c', 1]]);
  assert.equal(moved.nodes[0].hasAttribute('data-fresh'), false, 'moved but already in the picture');
  cache.setPlated(moved.keys);
  assert.equal(build([['room:a', 9], ['room:c', 1]]).nodes[1].hasAttribute('data-fresh'), false);
  assert.equal(cache.size(), 2, 'pieces that are gone are forgotten');
});
