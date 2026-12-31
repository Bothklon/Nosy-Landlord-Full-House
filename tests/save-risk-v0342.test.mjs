import test from 'node:test';
import assert from 'node:assert/strict';
import { getSaveRisk, detectSafariPrivate } from '../src/notices.js';
import { buildMoveUrl, readMoveCode } from '../src/save-vault.js';

test('v0.3.42: warns only where a phone may forget the dorm', () => {
  assert.equal(getSaveRisk(), null);
  assert.equal(getSaveRisk({ isIos: true }), null);
  assert.equal(getSaveRisk({ isFramed: true }), null);
  assert.equal(getSaveRisk({ isIos: true, isFramed: true, inApp: 'Facebook' }).kind, 'framed');
  assert.equal(getSaveRisk({ isIos: true, isPrivate: true }).kind, 'private');
  assert.equal(getSaveRisk({ inApp: 'LINE' }).kind, 'inApp');
});

test('v0.3.42: only the Safari private-tab error counts as private', async () => {
  const failing = (m) => ({ getDirectory: async () => { throw new Error(m); } });
  assert.equal(await detectSafariPrivate(failing('The operation failed for an unknown transient reason (e.g. out of memory).')), true);
  assert.equal(await detectSafariPrivate(failing('Security error')), false);
  assert.equal(await detectSafariPrivate({ getDirectory: async () => ({}) }), false);
  assert.equal(await detectSafariPrivate(null), false);
});

test('v0.3.42: a dorm code survives the trip in the link, a huge one is left out', () => {
  const code = 'NLFH2.ab12.x+/=%#&y';
  const move = buildMoveUrl('https://a.test/g/?x=1#old', code);
  assert.ok(move.hasDorm && move.url.startsWith('https://a.test/g/?x=1#dorm='));
  assert.equal(readMoveCode(new URL(move.url).hash), code);
  assert.deepEqual(buildMoveUrl('https://a.test/', 'x'.repeat(70000)), { url: 'https://a.test/', hasDorm: false });
  assert.equal(readMoveCode('#dorm=%E0%A4%A'), null);
  assert.equal(readMoveCode('#access_token=1'), null);
});
