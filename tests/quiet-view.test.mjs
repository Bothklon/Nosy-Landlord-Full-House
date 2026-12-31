import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createQuietView } from '../src/core/quiet-view.js';
import { clampCamera, getWorldBounds, floorBaseY, zoomAroundPoint } from '../src/art.js';
import { createInitialState } from '../src/engine.js';
import { B1_GROUND_GAP, B1_HEIGHT, BASEMENT_FLOOR_STEP } from '../src/theme/dorm-scenes.js';

test('v0.3.40: the eye button hides until pressed again, and works with the timer off', () => {
  const seen = [];
  const q = createQuietView({ onChange: (m) => seen.push(m) });
  q.tick(0); q.tick(60000);
  assert.equal(q.getMode(), '', 'the timer is off at first');
  q.toggle(60000);
  assert.equal(q.touch(60100), false, 'dragging and tapping rooms still work');
  q.tick(60200, { busy: true });
  assert.equal(q.getMode(), 'manual');
  q.toggle(60300);
  assert.deepEqual(seen, ['manual', '']);
});

test('v0.3.40: idle hiding waits 10 seconds and the first touch only wakes', () => {
  const q = createQuietView({ autoHide: true });
  q.tick(1000); q.tick(10999);
  assert.equal(q.getMode(), '');
  q.touch(10999);
  q.tick(20998);
  assert.equal(q.getMode(), '', 'a touch starts the wait again');
  q.tick(20999);
  assert.equal(q.getMode(), 'idle');
  assert.equal(q.touch(21000), true);
  assert.equal(q.touch(21001), false);
  q.tick(26000, { busy: true });
  q.tick(35999);
  assert.equal(q.getMode(), '', 'an open sheet starts the wait again');
  q.tick(36000);
  assert.equal(q.getMode(), 'idle');
  q.setAutoHide(false, 36001);
  assert.equal(q.getMode(), '');
});

test('v0.3.40: a decision brings the controls back once, other screens always do', () => {
  const q = createQuietView();
  q.tick(0); q.toggle(1);
  q.tick(2, { urgent: 'debt' });
  assert.equal(q.getMode(), '');
  q.toggle(3);
  q.tick(4, { urgent: 'debt' });
  assert.equal(q.getMode(), 'manual', 'long debt must not take the button away');
  q.tick(4.5, { urgent: 'event' });
  assert.equal(q.getMode(), '', 'a decision during debt still shows them');
  q.toggle(4.6);
  q.tick(5, { blocked: true });
  assert.equal(q.getMode(), '');
});

test('v0.3.40: lowest basement and last room can be pulled clear of the controls at every zoom', () => {
  const pads = { padTop: 126, padRight: 62, padBottom: 78 };
  for (const depth of [1, 2, 3]) for (const floors of [2, 8, 30]) {
    const s = createInitialState(7);
    const base = s.floors[1];
    s.floors = Array.from({ length: floors }, (_, i) => s.floors[i] || { ...base, floor: i + 1 });
    s.communal.B1 = [{ id: 'parking', slot: 0, depth: 1 }];
    s.communal.basementDepth = depth;
    const b = getWorldBounds(s);
    assert.equal(b.basementDepth, depth);
    const bottom = floorBaseY(s, 1) + B1_GROUND_GAP + B1_HEIGHT + (depth - 1) * BASEMENT_FLOOR_STEP;
    for (const [w, h] of [[390, 844], [360, 640], [320, 568]]) for (const k of [0.1, 0.2, 0.3, 0.42, 0.6, 1, 1.8]) {
      const c = clampCamera({ x: -1e6, y: -1e6, k, minK: 0.1, maxK: 1.8, ...pads }, w, h, b);
      assert.ok(c.y + bottom * k <= h - 78 + 0.01, `basement ${depth}/${floors} at ${k} on ${h}: ${c.y + bottom * k}`);
      assert.ok(c.x + (b.width - 30) * k <= w - 62 + 0.01, `last room at ${k} on ${w}`);
      assert.equal(zoomAroundPoint(c, k, 10, 10, w, h, b).padBottom, 78, 'pinching keeps the edges');
    }
  }
});

test('v0.3.40: the new module works offline and old saves are untouched by it', () => {
  const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
  assert.ok(read('sw.js').includes('./src/core/quiet-view.js'));
  assert.ok(!/Math\.random|document|localStorage/.test(read('src/core/quiet-view.js')));
  assert.ok(!read('src/save.js').includes('nlfh_view_prefs_v1'));
});
