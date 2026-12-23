import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  CURRENCIES, readCurrency, readRateReply, readHeldRate, rateDue, rateFresh,
  formatConverted, convertedLine, rateUrl, RATE_REFRESH_MS,
} from './currency.js';

const NOW = Date.UTC(2026, 11, 23, 12, 0, 0);
const reply = (over = {}) => ({ amount: 1, base: 'USD', date: '2026-12-22', rates: { EUR: 0.9213 }, ...over });

test('readCurrency keeps only listed codes', () => {
  assert.equal(readCurrency('EUR'), 'EUR');
  assert.equal(readCurrency('USD'), null);
  assert.equal(readCurrency('eur'), null);
  assert.equal(readCurrency('toString'), null);
  assert.equal(readCurrency(null), null);
  assert.equal(new Set(CURRENCIES.map((c) => c.code)).size, CURRENCIES.length);
});

test('readRateReply reads a dollar rate for the code asked', () => {
  assert.deepEqual(readRateReply(reply(), 'EUR', NOW), { code: 'EUR', rate: 0.9213, date: '2026-12-22', fetchedAt: NOW });
});

test('readRateReply refuses anything that is not a usable dollar rate', () => {
  assert.equal(readRateReply(reply({ base: 'EUR' }), 'EUR', NOW), null);
  assert.equal(readRateReply(reply({ amount: 10 }), 'EUR', NOW), null);
  assert.equal(readRateReply(reply({ rates: { GBP: 0.79 } }), 'EUR', NOW), null);
  assert.equal(readRateReply(reply({ rates: { EUR: 0 } }), 'EUR', NOW), null);
  assert.equal(readRateReply(reply({ rates: { EUR: -1 } }), 'EUR', NOW), null);
  assert.equal(readRateReply(reply({ rates: { EUR: 'abc' } }), 'EUR', NOW), null);
  assert.equal(readRateReply(reply({ rates: { EUR: null } }), 'EUR', NOW), null);
  assert.equal(readRateReply(reply({ date: '2026-02-30' }), 'EUR', NOW), null);
  assert.equal(readRateReply(reply({ date: 'yesterday' }), 'EUR', NOW), null);
  assert.equal(readRateReply(reply(), 'USD', NOW), null);
  assert.equal(readRateReply(null, 'EUR', NOW), null);
  assert.equal(readRateReply(reply(), 'EUR', NaN), null);
});

test('readHeldRate reads a stored rate only for the chosen currency', () => {
  const held = { code: 'EUR', rate: 0.92, date: '2026-12-22', fetchedAt: NOW };
  assert.deepEqual(readHeldRate(JSON.stringify(held), 'EUR'), held);
  assert.equal(readHeldRate(JSON.stringify(held), 'GBP'), null);
  assert.equal(readHeldRate('{not json', 'EUR'), null);
  assert.equal(readHeldRate(null, 'EUR'), null);
  assert.equal(readHeldRate(JSON.stringify({ ...held, rate: 'x' }), 'EUR'), null);
});

test('rateDue asks when nothing is held, the code changed or the rate is old', () => {
  const held = { code: 'EUR', rate: 0.92, date: '2026-12-22', fetchedAt: NOW };
  assert.equal(rateDue(null, 'EUR', NOW), true);
  assert.equal(rateDue(held, 'GBP', NOW), true);
  assert.equal(rateDue(held, 'EUR', NOW + 1000), false);
  assert.equal(rateDue(held, 'EUR', NOW + RATE_REFRESH_MS), true);
  // A fetch time ahead of the clock means the clock moved back, so ask again
  assert.equal(rateDue(held, 'EUR', NOW - 60000), true);
});

test('rateFresh hides a rate more than a week old or dated ahead of the phone', () => {
  const at = (date) => ({ code: 'EUR', rate: 0.92, date, fetchedAt: NOW });
  assert.equal(rateFresh(at('2026-12-22'), NOW), true);
  assert.equal(rateFresh(at('2026-12-17'), NOW), true);
  assert.equal(rateFresh(at('2026-12-15'), NOW), false);
  assert.equal(rateFresh(at('2026-12-24'), NOW), true);
  assert.equal(rateFresh(at('2026-12-26'), NOW), false);
  assert.equal(rateFresh(null, NOW), false);
});

test('formatConverted multiplies and groups whole units', () => {
  const eur = { code: 'EUR', rate: 0.9213, date: '2026-12-22', fetchedAt: NOW };
  assert.equal(formatConverted(44718.6, eur), '€41,199');
  assert.equal(formatConverted(999.4, { ...eur, rate: 1 }), '€999');
  assert.equal(formatConverted(1234567, { ...eur, code: 'JPY', rate: 150 }), '¥185,185,050');
  assert.equal(formatConverted(1000, { ...eur, code: 'CHF', rate: 0.8 }), 'CHF 800');
  assert.equal(formatConverted(NaN, eur), null);
  assert.equal(formatConverted(-5, eur), null);
  assert.equal(formatConverted(5, null), null);
});

test('convertedLine names the rate day, and shows nothing it cannot back', () => {
  const eur = { code: 'EUR', rate: 0.9213, date: '2026-12-22', fetchedAt: NOW };
  assert.equal(convertedLine(44718.6, eur, NOW), 'About €41,199 at the ECB rate of Dec 22');
  assert.equal(convertedLine(44718.6, { ...eur, date: '2026-01-05' }, Date.UTC(2026, 0, 6)), 'About €41,199 at the ECB rate of Jan 5');
  assert.equal(convertedLine(0, eur, NOW), null);
  assert.equal(convertedLine(44718.6, null, NOW), null);
  assert.equal(convertedLine(44718.6, { ...eur, date: '2026-12-01' }, NOW), null);
  assert.ok(!convertedLine(44718.6, eur, NOW).includes('\u2014'));
});

test('rateUrl asks for one code against the dollar', () => {
  assert.equal(rateUrl('EUR'), 'https://api.frankfurter.dev/v1/latest?base=USD&symbols=EUR');
});

test('App.js wires the choice, the fetch and the Today line', () => {
  const src = readFileSync(new URL('../../App.js', import.meta.url), 'utf8');
  assert.match(src, /from '\.\/src\/utils\/currency'/);
  assert.match(src, /AsyncStorage\.getItem\(CURRENCY_KEY\)/);
  assert.match(src, /fetch\(rateUrl\(code\)/);
  assert.match(src, /convertedLine\(effTotalMeltValue, fxRate, Date\.now\(\)\)/);
  assert.match(src, /changeDisplayCurrency\(option\.code\)/);
  // Clear All Data forgets the choice
  assert.match(src, /setDisplayCurrency\(null\);\n\s+setFxRate\(null\);/);
});
