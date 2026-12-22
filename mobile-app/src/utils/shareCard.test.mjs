// Run with: node --test mobile-app/src/utils/shareCard.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  SHARE_MODE_KEY,
  shareModeFrom,
  shareOunces,
  sharePct,
  shareCardRows,
  shareCardTotal,
  shareHeadline,
  shareRowRight,
  shareRowSub,
  shareSpotLabel,
  shareCardDate,
  shareCardTexts,
} from './shareCard.js';
import { reportWaiting } from './stackReport.js';

const spots = { gold: 4512.4, silver: 72.456, platinum: 1980, palladium: 1100 };

test('a stored mode reads back, anything else is values', () => {
  assert.equal(SHARE_MODE_KEY, 'stack_share_card_mode');
  assert.equal(shareModeFrom('ounces'), 'ounces');
  assert.equal(shareModeFrom('values'), 'values');
  assert.equal(shareModeFrom(null), 'values');
  assert.equal(shareModeFrom('junk'), 'values');
});

test('ounces read with separators and no trailing zeros', () => {
  assert.equal(shareOunces(1250, 2), '1,250');
  assert.equal(shareOunces(12.5, 3), '12.5');
  assert.equal(shareOunces(0.1234, 3), '0.123');
  assert.equal(shareOunces('junk', 2), '0');
});

test('a sliver of the stack reads <1%, not 0%', () => {
  assert.equal(sharePct(50, 100), '50%');
  assert.equal(sharePct(0.4, 100), '<1%');
  assert.equal(sharePct(0, 100), '0%');
  assert.equal(sharePct(10, 0), '0%');
});

test('rows keep the held metals in order with value and share', () => {
  const rows = shareCardRows({ ozt: { gold: 1, silver: 100, platinum: 0, palladium: 0 }, spots });
  assert.deepEqual(rows.map((r) => r.metal), ['gold', 'silver']);
  assert.equal(rows[0].value, 4512.4);
  assert.ok(Math.abs(rows[1].value - 7245.6) < 1e-9);
  assert.equal(rows[0].pct, '38%');
  assert.equal(rows[1].pct, '62%');
  assert.ok(Math.abs(shareCardTotal(rows) - 11758) < 1e-9);
  assert.deepEqual(shareCardRows({ ozt: {}, spots }), []);
  assert.equal(shareCardTotal(undefined), 0);
});

test('values mode shows dollars, ounces mode leaves every dollar off', () => {
  const rows = shareCardRows({ ozt: { gold: 1.5, silver: 1000 }, spots });
  assert.equal(shareHeadline({ mode: 'values', rows }), '$79,225');
  assert.equal(shareHeadline({ mode: 'ounces', rows }), null);
  assert.equal(shareRowRight({ mode: 'values', row: rows[1] }), '$72,456');
  assert.equal(shareRowSub({ mode: 'values', row: rows[1] }), '1,000 oz \u00B7 91%');
  assert.equal(shareRowRight({ mode: 'ounces', row: rows[0] }), '1.5 oz');
  assert.equal(shareRowSub({ mode: 'ounces', row: rows[0] }), '9% of value');
  rows.forEach((row) => {
    assert.ok(!shareRowRight({ mode: 'ounces', row }).includes('$'));
    assert.ok(!shareRowSub({ mode: 'ounces', row }).includes('$'));
  });
});

test('spot labels keep cents only for silver', () => {
  const rows = shareCardRows({ ozt: { gold: 1, silver: 1 }, spots });
  assert.equal(shareSpotLabel({ mode: 'values', row: rows[0] }), 'Au $4,512');
  assert.equal(shareSpotLabel({ mode: 'values', row: rows[1] }), 'Ag $72.46');
  assert.equal(shareSpotLabel({ mode: 'ounces', row: rows[0] }), null);
});

test('nothing on the Ounces only card carries a dollar figure', () => {
  const rows = shareCardRows({ ozt: { gold: 1.5, silver: 1000, platinum: 2, palladium: 0.5 }, spots });
  const ounces = shareCardTexts({ mode: 'ounces', rows, date: 'Dec 22, 2026' });
  assert.ok(ounces.length > 8);
  ounces.forEach((t) => assert.ok(!t.includes('$'), t));
  const values = shareCardTexts({ mode: 'values', rows, date: 'Dec 22, 2026' });
  assert.ok(values.includes('Au $4,512'));
  assert.ok(values.includes('Dec 22, 2026'));
});

test('the card is dated on the phone calendar', () => {
  assert.equal(shareCardDate(new Date(2026, 11, 22, 23, 59)), 'Dec 22, 2026');
  assert.equal(shareCardDate(new Date(2027, 0, 1, 0, 0)), 'Jan 1, 2027');
  assert.equal(shareCardDate('not a date'), '');
});

test('the price wait names the card when the card asks', () => {
  const items = { gold: [{}], silver: [], platinum: [{}], palladium: [] };
  assert.equal(reportWaiting({ items, knownMetals: { gold: true }, subject: 'the card' }),
    "The Platinum price hasn't loaded yet, so the card would show a placeholder value. Try again once prices load.");
  assert.ok(reportWaiting({ items, knownMetals: { gold: true } }).includes('so the ledger would'));
});

test('App.js gates the share on fetched prices and wires the mode', () => {
  const src = readFileSync(new URL('../../App.js', import.meta.url), 'utf8');
  const body = src.slice(src.indexOf('const shareMyStack = async'), src.indexOf('const shareMyStack = async') + 1500);
  assert.ok(body.includes("reportReady({ items: shareItems, knownMetals: knownSpotMetals })"));
  assert.ok(body.includes("subject: 'the card'"));
  assert.ok(body.includes('shareBusyRef.current'));
  assert.ok(src.includes('shareHeadline({ mode: shareMode, rows: shareRows })'));
  assert.ok(src.includes('AsyncStorage.setItem(SHARE_MODE_KEY, next)'));
  assert.ok(src.includes("{shareMode !== 'ounces' ? ("));
  assert.ok(body.includes('setShareDate(new Date())'));
});
