import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { priceSourceLine, feedName, isFridayClose, readQuotedAt, closeFriday } from './priceSource.js';
import { runSpotFetch } from './spotFetch.js';
import { createLatestOnly } from './latestOnly.js';

// Local times, so the test reads the same in any time zone.
const NOW = new Date(2026, 11, 21, 9, 30);
const at = (y, mo, d, h, mi) => new Date(y, mo, d, h, mi).toISOString();

test('Yahoo Finance names the futures and the time it answered today', () => {
  assert.equal(
    priceSourceLine({ live: true, source: 'yahoo_finance', quotedAt: at(2026, 11, 21, 6, 41), now: NOW }),
    'Front-month futures via Yahoo Finance. Updated 6:41 AM.',
  );
});

test('MetalpriceAPI is named as spot', () => {
  assert.equal(
    priceSourceLine({ live: true, source: 'metalpriceapi', quotedAt: at(2026, 11, 21, 13, 5), now: NOW }),
    'Spot via MetalpriceAPI. Updated 1:05 PM.',
  );
});

test('a quote from another day keeps its date', () => {
  assert.equal(
    priceSourceLine({ live: true, source: 'yahoo_finance', quotedAt: at(2026, 11, 19, 16, 0), now: NOW }),
    'Front-month futures via Yahoo Finance. Updated Dec 19 at 4:00 PM.',
  );
});

test('held or unknown sources say Last read and name no feed', () => {
  for (const source of ['cached-fallback', 'something_new', '', null, undefined]) {
    assert.equal(
      priceSourceLine({ live: true, source, quotedAt: at(2026, 11, 21, 8, 2), now: NOW }),
      'Last read 8:02 AM.',
    );
  }
});

test("a Friday close says so with its date", () => {
  assert.equal(
    priceSourceLine({ live: true, source: 'yahoo_finance (friday-close)', quotedAt: at(2026, 11, 18, 16, 59), now: NOW }),
    "Front-month futures via Yahoo Finance. Friday's close, Dec 18.",
  );
  assert.equal(
    priceSourceLine({ live: true, source: 'cached-fallback (friday-close)', quotedAt: at(2026, 11, 18, 16, 59), now: NOW }),
    "Friday's close, Dec 18.",
  );
  assert.equal(
    priceSourceLine({ live: true, source: 'yahoo_finance (friday-close)', quotedAt: at(2025, 11, 19, 16, 59), now: NOW }),
    "Front-month futures via Yahoo Finance. Friday's close, Dec 19, 2025.",
  );
});

test('no line without a readable quote time, or before prices are live', () => {
  assert.equal(priceSourceLine({ live: true, source: 'static-fallback', quotedAt: null, now: NOW }), null);
  assert.equal(priceSourceLine({ live: true, source: 'yahoo_finance', quotedAt: 'not a date', now: NOW }), null);
  assert.equal(priceSourceLine({ live: true, source: 'yahoo_finance', quotedAt: 1766300000000, now: NOW }), null);
  assert.equal(priceSourceLine({ live: false, source: 'yahoo_finance', quotedAt: at(2026, 11, 21, 6, 41), now: NOW }), null);
});

test('helpers read sources and times strictly', () => {
  assert.equal(feedName('yahoo_finance (friday-close)'), 'Front-month futures via Yahoo Finance');
  assert.equal(feedName('toString'), null);
  assert.equal(feedName('__proto__'), null);
  assert.equal(isFridayClose('yahoo_finance'), false);
  assert.equal(readQuotedAt(''), null);
});

test('runSpotFetch hands apply the reply quotedAt, or null when it has none', async () => {
  const prices = { gold: { price: 4500 }, silver: { price: 75 } };
  const seen = [];
  const run = (raw) => runSpotFetch({
    gate: createLatestOnly(),
    fetchRaw: async () => raw,
    save: async () => {},
    getSource: () => 'cached',
    setSource: () => {},
    apply: (payload) => seen.push(payload),
  });
  await run({ prices, source: 'yahoo_finance', timestamp: '2026-12-21T14:00:00Z', quotedAt: '2026-12-21T13:59:00Z' });
  await run({ prices, source: 'static-fallback', timestamp: '2026-12-21T14:00:00Z', quotedAt: null });
  await run({ prices, source: 'yahoo_finance', timestamp: '2026-12-21T14:00:00Z', quotedAt: 5 });
  assert.equal(seen[0].quotedAt, '2026-12-21T13:59:00Z');
  assert.equal(seen[0].source, 'yahoo_finance');
  assert.equal(seen[1].quotedAt, null);
  assert.equal(seen[2].quotedAt, null);
});

test('App.js shows the line under the spot grid from the reply, not the loading source', () => {
  const src = readFileSync(new URL('../../App.js', import.meta.url), 'utf8');
  assert.match(src, /setPriceQuote\(\{ source, quotedAt: quotedAt \|\| null \}\)/);
  assert.match(src, /priceSourceLine\(\{ live: effSpotLive, source: priceQuote\.source, quotedAt: priceQuote\.quotedAt, now: todayDate \}\)/);
  assert.match(src, /\{effSourceLine && \(/);
});

test("the Friday close date is read in New York, so it never names a Saturday", () => {
  // Friday Dec 18, 4:59 PM ET is Saturday Dec 19 in Sydney or Tokyo.
  assert.deepEqual(closeFriday(new Date('2026-12-18T21:59:00Z')), { year: 2026, month: 11, day: 18, friday: true });
  // A close the API stamped on Saturday or Sunday steps back to Friday.
  assert.deepEqual(closeFriday(new Date('2026-12-19T15:00:00Z')), { year: 2026, month: 11, day: 18, friday: true });
  assert.deepEqual(closeFriday(new Date('2026-12-21T03:00:00Z')), { year: 2026, month: 11, day: 18, friday: true });
  // Across a month and a year.
  assert.deepEqual(closeFriday(new Date('2027-01-02T15:00:00Z')), { year: 2027, month: 0, day: 1, friday: true });
  assert.deepEqual(closeFriday(new Date('2026-01-03T15:00:00Z')), { year: 2026, month: 0, day: 2, friday: true });
  assert.equal(
    priceSourceLine({ live: true, source: 'yahoo_finance (friday-close)', quotedAt: '2026-12-19T15:00:00Z', now: NOW }),
    "Front-month futures via Yahoo Finance. Friday's close, Dec 18.",
  );
});

test('a close quoted Monday to Thursday keeps its own date and is not called Friday', () => {
  // Christmas 2026 is a Friday, so the last close may be Thursday Dec 24.
  assert.equal(
    priceSourceLine({ live: true, source: 'yahoo_finance (friday-close)', quotedAt: '2026-12-24T18:15:00Z', now: NOW }),
    'Front-month futures via Yahoo Finance. Last close, Dec 24.',
  );
  assert.deepEqual(closeFriday(new Date('2026-12-24T18:15:00Z')), { year: 2026, month: 11, day: 24, friday: false });
});

test('built-in prices get no line even with a quote time', () => {
  assert.equal(priceSourceLine({ live: true, source: 'static-fallback', quotedAt: '2026-12-21T13:00:00Z', now: NOW }), null);
  assert.equal(priceSourceLine({ live: true, source: 'static-fallback (friday-close)', quotedAt: '2026-12-18T21:00:00Z', now: NOW }), null);
});
