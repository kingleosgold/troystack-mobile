// Run with: node --test mobile-app/src/utils/purchasingPower.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ppNumber, ppSections, pp1971, ppCardRows, ppHasAny, RATIOS_1971, PP_1971_NOTE, PP_1971_SOURCE } from './purchasingPower.js';

// What the sheet got on an iPhone 12/13: oil first, blanks, no 1971 figures.
const SEEN = {
  stackBarrelsOfOil: 3713.0,
  stackMonthsOfRent: 170.6,
  stackHoursOfLabor: 10883.039,
  goldPerBarrelOfOil: 52.94,
  silverPerGallonOfGas: 23.4,
};

test('one number style: commas, whole from 100 up, at most one decimal, no trailing .0', () => {
  assert.equal(ppNumber(3713.0), '3,713');
  assert.equal(ppNumber(10883.039), '10,883');
  assert.equal(ppNumber(170.6), '171');
  assert.equal(ppNumber(52.94), '52.9');
  assert.equal(ppNumber(12.0), '12');
  assert.equal(ppNumber(99.96), '100');
  assert.equal(ppNumber('1,250.5'), '1,251');
});

test('a missing, zero, negative or bad value gives no number', () => {
  for (const v of [undefined, null, 0, -3, NaN, Infinity, '', 'abc', '~15', 0.01]) assert.equal(ppNumber(v), null, String(v));
});

test('Your Stack Buys drops oil and leads with rent and labor', () => {
  const stack = ppSections(SEEN).find((s) => s.key === 'stack');
  assert.deepEqual(stack.rows.map((r) => [r.label, r.value]), [
    ['Months of median US rent', '171'],
    ['Hours of median US labor', '10,883'],
  ]);
});

test('every row shows a number or is hidden, and the suit row is gone', () => {
  const secs = ppSections(SEEN);
  for (const s of secs) for (const r of s.rows) assert.ok(r.value, `${s.key} ${r.label}`);
  const gold = secs.find((s) => s.key === 'gold');
  assert.deepEqual(gold.rows.map((r) => r.label), ['Barrels of crude oil']);
  const silver = secs.find((s) => s.key === 'silver');
  assert.deepEqual(silver.rows.map((r) => r.label), ['Gallons of gasoline']);
  assert.ok(!JSON.stringify(secs).toLowerCase().includes('suit'));
});

test('a section with no numbers is hidden whole', () => {
  assert.deepEqual(ppSections({ stackMonthsOfRent: 12 }).map((s) => s.key), ['stack']);
  assert.deepEqual(ppSections({}), []);
  assert.deepEqual(ppSections(null), []);
});

test('the 1971 figures come from the table when the API sends none', () => {
  const lines = pp1971(SEEN);
  assert.deepEqual(lines.map((l) => [l.key, l.then, l.today]), [
    ['goldOil', '12', '52.9'],
    ['silverGas', '4.3', '23.4'],
  ]);
  assert.ok(Math.abs(RATIOS_1971.goldOil - 40.8 / 3.39) < 1e-9);
});

test("the API's own 1971 ratio wins when it sends a number", () => {
  assert.equal(pp1971({ ...SEEN, goldOilRatio1971: 15.2 })[0].then, '15.2');
  assert.equal(pp1971({ ...SEEN, goldOilRatio1971: '~' })[0].then, '12');
});

test('a 1971 line hides when today has no figure', () => {
  assert.deepEqual(pp1971({ silverPerGallonOfGas: 20 }).map((l) => l.key), ['silverGas']);
  assert.deepEqual(pp1971({}), []);
});

test("the card inside Troy's reply shows the stack rows with short labels and no oil", () => {
  assert.deepEqual(ppCardRows(SEEN).map((r) => [r.value, r.short]), [['171', 'months of rent'], ['10,883', 'hours of labor']]);
  assert.deepEqual(ppCardRows({}), []);
});

test('no long dashes in the copy', () => {
  const src = readFileSync(new URL('./purchasingPower.js', import.meta.url), 'utf8');
  assert.ok(!/[—–]/.test(src));
  assert.ok(!/[—–]/.test(PP_1971_NOTE + PP_1971_SOURCE));
});

test('App.js draws the sheet and card from these rules, with no hardcoded suit, oil price or dash', () => {
  const app = readFileSync(new URL('../../App.js', import.meta.url), 'utf8');
  const a = app.indexOf('function PreviewPurchasingPower(');
  const b = app.indexOf('// INLINE RICH CONTENT CARDS');
  const sheet = app.slice(a, b);
  assert.match(sheet, /ppSections\(data\)/);
  assert.match(sheet, /pp1971\(data\)/);
  const c = app.indexOf('function InlinePurchasingPowerCard(');
  const card = app.slice(c, app.indexOf('\n}\n', c));
  assert.match(card, /ppCardRows\(data\)/);
  for (const part of [sheet, card]) {
    assert.doesNotMatch(part, /suits|~\$85|\$1,850|~\$29|stackBarrelsOfOil|—/);
  }
});

test('rounding edges: a value that rounds to nothing hides, one that rounds up shows', () => {
  assert.equal(ppNumber(0.04), null);
  assert.equal(ppNumber(0.05), '0.1');
  assert.equal(pp1971({ ...SEEN, goldOilRatio1971: '15.2' })[0].then, '15.2');
});

test('the 1971 source line goes only with table figures', () => {
  assert.equal(pp1971(SEEN)[0].fromTable, true);
  assert.equal(pp1971({ ...SEEN, goldOilRatio1971: 15.2 })[0].fromTable, false);
});

test("the card stays, with its way into the sheet, when only the per ounce rows came", () => {
  const guest = { goldPerMedianRent: 2.4, silverPerHoursOfLabor: 2.6 };
  assert.equal(ppHasAny(guest), true);
  assert.deepEqual(ppCardRows(guest), []);
  assert.equal(ppHasAny({}), false);
  const app = readFileSync(new URL('../../App.js', import.meta.url), 'utf8');
  const c = app.indexOf('function InlinePurchasingPowerCard(');
  const card = app.slice(c, app.indexOf('\n}\n', c));
  assert.match(card, /if \(!ppHasAny\(data\)\) return null;/);
});
