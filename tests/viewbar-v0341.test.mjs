import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { rect } from '../src/core/scene-kit.js';

test('v0.3.41: rect() keeps the colour and opacity of an attribute object (dark rooms are not black)', () => {
  const had = globalThis.document;
  globalThis.document = {
    createElementNS: () => ({ attrs: {}, setAttribute(k, v) { this.attrs[k] = String(v); }, append() {}, appendChild() {} }),
  };
  try {
    const veil = rect(1, 2, 3, 4, { fill: '#16253E', opacity: '0.88', rx: 2 }).attrs;
    assert.equal(veil.fill, '#16253E');
    assert.equal(veil.opacity, '0.88');
    assert.equal(veil.rx, '2');
    assert.equal(veil.stroke, undefined);
    const plain = rect(1, 2, 3, 4, '#FFFFFF').attrs;
    assert.equal(plain.fill, '#FFFFFF');
    assert.equal(plain['stroke-width'], '1.8');
  } finally {
    globalThis.document = had;
  }
});

test('v0.3.41: the view strip sits at the top and moves below the guide card', () => {
  const css = readFileSync(new URL('../src/paper.css', import.meta.url), 'utf8');
  const block = css.slice(css.indexOf('v0.3.41 View bar'));
  assert.ok(/#zoom \{\s*top: calc\(116px/.test(block));
  assert.ok(block.includes('flex-direction: row-reverse'));
  assert.ok(/:has\(~ \.guide-coach-card:not\(\[hidden\]\)\) #zoom \{\s*top: calc\(194px/.test(block));
});
