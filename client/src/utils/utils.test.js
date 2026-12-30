// Tests for browser-side helpers. Run: npm test (node:test, no browser needed).
import { test } from 'node:test';
import assert from 'node:assert/strict';

import { quickCheck } from './localStrength.js';
import { formatNumber, levelIndex, levelColor } from './format.js';

test('quickCheck reports length and character classes without any network call', () => {
  const r = quickCheck('aB3$ ');
  assert.equal(r.length, 5);
  assert.deepEqual(r.classes, { lowercase: true, uppercase: true, digits: true, symbols: true });
});

test('quickCheck counts Unicode code points, not UTF-16 units', () => {
  assert.equal(quickCheck('😀😀').length, 2);
  assert.equal(quickCheck('كلمة').length, 4);
});

test('quickCheck progress favours length (NIST) over character mix', () => {
  const shortMixed = quickCheck('aB3$aB3$');
  const longPlain = quickCheck('this is a long sentence');
  assert.ok(longPlain.progress > shortMixed.progress);
  assert.equal(quickCheck('').progress, 0);
  assert.ok(quickCheck('x'.repeat(40)).progress <= 1);
});

test('quickCheck flags lengths under the recommended minimum', () => {
  assert.equal(quickCheck('abc').belowMinimum, true);
  assert.equal(quickCheck('abcdefghijklmnopq').belowMinimum, false);
  assert.equal(quickCheck('abcdefghijkl', 12).belowMinimum, false);
});

test('level helpers', () => {
  assert.equal(levelIndex('Very Weak'), 0);
  assert.equal(levelIndex('Very Strong'), 4);
  assert.equal(levelIndex('nonsense'), 0);
  assert.match(levelColor('Strong'), /emerald|green|lime/);
});

test('formatNumber uses locale digits', () => {
  assert.equal(formatNumber(1234.5, 'en'), '1,234.5');
  assert.equal(formatNumber(12, 'ar'), '١٢');
});

test('durationParts picks the largest whole unit', async () => {
  const { durationParts } = await import('./format.js');
  assert.deepEqual(durationParts(0.2), { key: 'lessThanSecond' });
  assert.deepEqual(durationParts(90), { key: 'minute', n: 1 });
  assert.deepEqual(durationParts(3 * 31556952 + 5), { key: 'year', n: 3 });
  assert.deepEqual(durationParts(1e300), { key: 'centuries' });
  assert.deepEqual(durationParts(5, true), { key: 'instant' });
});
