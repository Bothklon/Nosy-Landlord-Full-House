import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describeSave, planPut, pickBootCopy, listRestorable, createWriteGuard, createSaveVault, VAULT_MAX } from '../src/save-vault.js';

const raw = (seed, week, rooms = 3) => JSON.stringify({ seed, week, cash: 5000, customDormName: `หอ ${seed}`, rooms: Object.fromEntries(Array.from({ length: rooms }, (_, i) => [`r${i}`, {}])) });
const apply = (all, rec) => {
  const { puts, dels } = planPut(all, rec);
  const m = new Map(all.map((r) => [r.key, r]));
  dels.forEach((k) => m.delete(k));
  puts.forEach((r) => m.set(r.key, r));
  return [...m.values()];
};

test('vault: broken saves and untouched starters are never kept', () => {
  for (const bad of [null, '', '{', '[]', '5', raw(1, 1, 0)]) assert.equal(describeSave(bad), null);
  assert.equal(describeSave(raw(7, 9), 5).week, 9);
});

test('vault: a new dorm keeps the old one, and a step back in time keeps the furthest copy', () => {
  let all = apply([], describeSave(raw(1, 40), 10));
  all = apply(all, describeSave(raw(2, 2), 20));
  assert.deepEqual(listRestorable(all, raw(2, 2)).map((r) => r.week), [40]);
  all = apply(all, describeSave(raw(1, 12), 30));
  all = apply(all, describeSave(raw(1, 13), 31));
  assert.equal(all.find((r) => r.key === '1:far').week, 40);
  assert.equal(all.find((r) => r.key === '1').week, 13);
});

test('vault: when full, the smallest dorms leave first and the open one stays', () => {
  let all = [];
  for (let i = 1; i <= VAULT_MAX + 3; i++) all = apply(all, describeSave(raw(i, 100 - i), i));
  all = apply(all, describeSave(raw(99, 2), 999));
  assert.equal(all.length, VAULT_MAX);
  assert.ok(all.some((r) => r.key === '99') && all.some((r) => r.key === '1'));
});

test('vault: start-up brings a copy back only for a lost save or the same dorm that fell behind', () => {
  const all = [describeSave(raw(1, 40), 10), describeSave(raw(2, 9), 20)];
  assert.equal(pickBootCopy(null, all).seed, '2');
  assert.equal(pickBootCopy(raw(1, 30), all).week, 40);
  assert.equal(pickBootCopy(raw(1, 41), all), null);
  assert.equal(pickBootCopy(raw(3, 5), all), null);
  assert.equal(pickBootCopy(raw(3, 1, 0), all), null, 'a fresh new game is respected');
});

test('write guard: sees a save from another tab, not its own', () => {
  let disk = raw(1, 1);
  const g = createWriteGuard(() => disk);
  assert.equal(g.isForeign(), false);
  g.note();
  assert.equal(g.isForeign(), false);
  disk = raw(1, 2);
  assert.equal(g.isForeign(), true);
  disk = null;
  assert.equal(g.isForeign(), false);
});

test('vault: a failing store never throws', async () => {
  const v = createSaveVault({ store: { all: async () => { throw new Error('x'); }, update: async () => { throw new Error('x'); } } });
  assert.deepEqual(await v.list(), []);
  assert.equal(await v.put(raw(1, 5)), false);
  assert.equal(await v.flush(), false);
});

test('main: automatic cloud uploads are tied to the dorm they belong to', () => {
  const src = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  assert.equal(src.split('cloudSyncCtrl.arm()').length - 1, 1, 'arming goes through armCloudForDorm');
  assert.match(src, /reason !== 'manual' && \(uiState\.cloud\.conflict \|\| !isCloudOfThisDorm\(\)\)/);
  assert.match(readFileSync(new URL('../sw.js', import.meta.url), 'utf8'), /save-vault\.js/);
});
