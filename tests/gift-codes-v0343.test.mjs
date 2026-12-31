import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createInitialState, getGiftCodesCatalog, redeemGiftCode } from '../src/engine.js';
import { exportSaveCode, importSaveCode } from '../src/save.js';

const CODES = [['SAVE1M7K', 1000000], ['SAVE5M4R', 5000000], ['SAVE16M9T', 16000000]];
const read = (f) => readFileSync(new URL(f, import.meta.url), 'utf8');

test('v0.3.43: make-up codes add money once per dorm and stay out of the monthly income', () => {
  for (const [code, cash] of CODES) {
    const s = createInitialState(43);
    const res = redeemGiftCode(s, ` ${code.toLowerCase()} `);
    assert.equal(res.ok, true);
    assert.equal(res.state.cash, s.cash + cash);
    assert.equal(res.state.monthlyF1Income, s.monthlyF1Income);
    assert.equal(res.state.rngState, s.rngState);
    assert.equal(res.state.hrRngState, s.hrRngState);
    const back = importSaveCode(exportSaveCode(res.state)).state;
    assert.equal(back.cash, s.cash + cash);
    assert.equal(redeemGiftCode(back, code).error, 'ALREADY_REDEEMED');
  }
});

test('v0.3.43: data and built-in lists match, and no player text shows a code', () => {
  const data = JSON.parse(read('../data/catalog.json')).GIFT_CODES;
  assert.deepEqual(data, JSON.parse(JSON.stringify(getGiftCodesCatalog())));
  assert.deepEqual(data.slice(2).map((c) => [c.code, c.cash]), CODES);
  for (const f of ['../data/whatsNew.json', '../src/guide.js', '../src/ui.js', '../index.html']) {
    for (const [code] of CODES) assert.ok(!read(f).includes(code), f);
  }
});
