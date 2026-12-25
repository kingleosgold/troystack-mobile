import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { matchName, duplicateHoldings, duplicateNote, formHasEntries } from './duplicateHolding.js';

const eagle = (over = {}) => ({ id: 1, productName: 'American Silver Eagle', ozt: 1, quantity: 20, datePurchased: '2025-03-01', ...over });

test('names match across case, spacing, punctuation and accents', () => {
  assert.equal(matchName('  American  Silver-Eagle '), 'american silver eagle');
  assert.equal(matchName('Libertad Plata México'), 'libertad plata mexico');
  assert.equal(matchName(null), '');
});

test('a fraction or a decimal in the name stays itself', () => {
  assert.equal(matchName('1/10 oz American Gold Eagle'), '1/10 oz american gold eagle');
  assert.notEqual(matchName('1/10 oz Eagle'), matchName('1 10 oz Eagle'));
  assert.notEqual(matchName('1/10 oz Eagle'), matchName('1 oz Eagle'));
  assert.equal(matchName('2.5 g Bar'), '2.5 g bar');
  assert.notEqual(matchName('2.5 g Bar'), matchName('2 5 g Bar'));
  assert.notEqual(matchName('2.5 g Bar'), matchName('2/5 g Bar'));
});

test('a matching name gives the count, the units and the holding', () => {
  const held = eagle();
  assert.deepEqual(duplicateHoldings({ productName: 'american silver eagle', ozt: '' }, [held]), { count: 1, units: 20, newest: held });
});

test('no name, a short name or no list gives nothing', () => {
  assert.equal(duplicateHoldings({ productName: '' }, [eagle()]), null);
  assert.equal(duplicateHoldings({ productName: 'Am' }, [eagle({ productName: 'Am' })]), null);
  assert.equal(duplicateHoldings({ productName: 'American Silver Eagle' }, undefined), null);
  assert.equal(duplicateHoldings({ productName: 'American Silver Eagle' }, []), null);
});

test('another product name gives nothing, even one that starts the same', () => {
  assert.equal(duplicateHoldings({ productName: 'American Silver' }, [eagle()]), null);
  assert.equal(duplicateHoldings({ productName: 'American Silver Eagle Proof' }, [eagle()]), null);
});

test('a typed weight must match too, and a blank or zero one is ignored', () => {
  const bar1 = { id: 1, productName: 'Silver Bar', ozt: 1, quantity: 5 };
  const bar10 = { id: 2, productName: 'Silver Bar', ozt: 10, quantity: 2 };
  assert.deepEqual(duplicateHoldings({ productName: 'Silver Bar', ozt: '10' }, [bar1, bar10]), { count: 1, units: 2, newest: bar10 });
  assert.equal(duplicateHoldings({ productName: 'Silver Bar', ozt: '5' }, [bar1, bar10]), null);
  assert.equal(duplicateHoldings({ productName: 'Silver Bar', ozt: '0' }, [bar1, bar10]).count, 2);
  assert.equal(duplicateHoldings({ productName: 'Silver Bar', ozt: 'abc' }, [bar1, bar10]).count, 2);
});

test('a kilo bar typed to four places matches the stored weight', () => {
  const kilo = { id: 3, productName: '1 Kilo Silver Bar', ozt: 32.1507, quantity: 1 };
  assert.ok(duplicateHoldings({ productName: '1 Kilo Silver Bar', ozt: '32.1507' }, [kilo]));
  assert.equal(duplicateHoldings({ productName: '1 Kilo Silver Bar', ozt: '32.15' }, [kilo]), null);
});

test('several purchases add their units and the newest by date is offered', () => {
  const a = eagle({ id: 1, quantity: 10, datePurchased: '2024-01-05' });
  const b = eagle({ id: 2, quantity: 5, datePurchased: '2025-06-01' });
  const c = eagle({ id: 3, quantity: 1, datePurchased: '' });
  const got = duplicateHoldings({ productName: 'American Silver Eagle', ozt: '1' }, [a, b, c]);
  assert.equal(got.count, 3);
  assert.equal(got.units, 16);
  assert.equal(got.newest, b);
});

test('with no dates the one added last is offered', () => {
  const a = eagle({ id: 1, datePurchased: undefined });
  const b = eagle({ id: 2, datePurchased: undefined });
  assert.equal(duplicateHoldings({ productName: 'American Silver Eagle' }, [a, b]).newest, b);
});

test('string quantities and bad rows are tolerated', () => {
  const got = duplicateHoldings({ productName: 'American Silver Eagle' }, [null, eagle({ quantity: '3' }), eagle({ id: 2, quantity: undefined })]);
  assert.equal(got.count, 2);
  assert.equal(got.units, 3);
});

test('the note gives the units, the purchases and that nothing merges', () => {
  assert.equal(duplicateNote({ count: 1, units: 20 }), 'You already hold 20 of these. Saving adds this as its own purchase, so each price and date stays exact.');
  assert.equal(duplicateNote({ count: 3, units: 1500 }), 'You already hold 1,500 of these across 3 purchases. Saving adds this as its own purchase, so each price and date stays exact.');
  assert.equal(duplicateNote({ count: 1, units: 0 }), 'This is already in your stack. Saving adds this as its own purchase, so each price and date stays exact.');
  assert.ok(!/\u2014/.test(duplicateNote({ count: 2, units: 2 })));
});

test('the add form shows the notice only on a new add and opens the holding through its detail view', () => {
  const app = readFileSync(new URL('../../App.js', import.meta.url), 'utf8');
  assert.match(app, /import \{ duplicateHoldings, duplicateNote, formHasEntries \} from '\.\/src\/utils\/duplicateHolding';/);
  const at = app.indexOf('const dup = duplicateHoldings(form, metalItems);');
  assert.ok(at > 0);
  const before = app.slice(Math.max(0, at - 400), at);
  assert.match(before, /\{!editingItem && \(\(\) => \{/);
  const after = app.slice(at, at + 2500);
  assert.match(after, /viewItemDetail\(held, heldMetal\)/);
  assert.match(after, /resetForm\(\);\s*setShowAddModal\(false\);/);
});

test('a weight run into its unit and a fraction character still match', () => {
  assert.equal(matchName('1oz Silver Bar'), matchName('1 oz Silver Bar'));
  assert.equal(matchName('1/10oz Gold Eagle'), matchName('1/10 oz Gold Eagle'));
  assert.equal(matchName('\u00BD oz Gold Eagle'), matchName('1/2 oz Gold Eagle'));
  assert.equal(matchName('10OZ BAR'), '10 oz bar');
});

test('the form counts as typed in once anything past name and weight is entered', () => {
  const blank = { productName: 'American Silver Eagle', ozt: '1', source: '', datePurchased: '', timePurchased: '', quantity: '', unitPrice: '', taxes: '', shipping: '', spotPrice: '', premium: '0', costBasis: '' };
  assert.equal(formHasEntries(blank), false);
  assert.equal(formHasEntries({ ...blank, quantity: '1' }), false);
  assert.equal(formHasEntries({ ...blank, quantity: '50' }), true);
  assert.equal(formHasEntries({ ...blank, datePurchased: '2025-01-02' }), true);
  assert.equal(formHasEntries({ ...blank, premium: '3.5' }), true);
  assert.equal(formHasEntries({ ...blank, premium: '' }), false);
  assert.equal(formHasEntries({ ...blank, costBasis: '100' }), true);
  assert.equal(formHasEntries({ ...blank, spotPrice: '76.12' }), false);
  assert.equal(formHasEntries({ ...blank, spotPrice: '0' }), false);
  assert.equal(formHasEntries({ ...blank, source: 'APMEX' }), true);
  assert.equal(formHasEntries(null), false);
});
