// Run with: node --test mobile-app/src/utils/marketHours.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { closedAt, etClock, marketLine, marketStatus, whenNext } from './marketHours.js';

// The phone's own zone for the wording tests. UTC moments below are exact.
process.env.TZ = 'America/New_York';

const utc = (s) => new Date(s);

test('New York clock readings', () => {
  assert.deepEqual(etClock(utc('2026-12-19T17:00:00Z')), { day: 6, hour: 12, minute: 0 });
  assert.deepEqual(etClock(utc('2026-12-21T05:00:00Z')), { day: 1, hour: 0, minute: 0 });
  assert.equal(etClock(new Date(NaN)), null);
});

test('closed from Friday 5 PM to Sunday 6 PM New York time', () => {
  assert.equal(closedAt({ day: 5, hour: 16 }), false);
  assert.equal(closedAt({ day: 5, hour: 17 }), true);
  assert.equal(closedAt({ day: 6, hour: 9 }), true);
  assert.equal(closedAt({ day: 0, hour: 17 }), true);
  assert.equal(closedAt({ day: 0, hour: 18 }), false);
  assert.equal(closedAt({ day: 3, hour: 3 }), false);
});

test('a weekday is open until Friday 5 PM', () => {
  const s = marketStatus(utc('2026-12-16T15:00:00Z')); // Wed 10 AM EST
  assert.equal(s.open, true);
  assert.equal(s.next.toISOString(), '2026-12-18T22:00:00.000Z');
});

test('a Saturday is closed until Sunday 6 PM', () => {
  const s = marketStatus(utc('2026-12-19T17:00:00Z')); // Sat noon EST
  assert.equal(s.open, false);
  assert.equal(s.next.toISOString(), '2026-12-20T23:00:00.000Z');
});

test('the edges flip on the hour', () => {
  const close = marketStatus(utc('2026-12-18T22:00:00Z')); // Fri 5 PM EST
  assert.equal(close.open, false);
  assert.equal(close.next.toISOString(), '2026-12-20T23:00:00.000Z');
  const open = marketStatus(utc('2026-12-20T23:00:00Z')); // Sun 6 PM EST
  assert.equal(open.open, true);
  assert.equal(open.next.toISOString(), '2026-12-25T22:00:00.000Z');
});

test('a clock change over the weekend still opens at 6 PM New York time', () => {
  // Spring forward on Sunday March 14 2027: 6 PM is EDT, 22:00 UTC
  assert.equal(marketStatus(utc('2027-03-13T17:00:00Z')).next.toISOString(), '2027-03-14T22:00:00.000Z');
  // Fall back on Sunday November 7 2027: 6 PM is EST, 23:00 UTC
  assert.equal(marketStatus(utc('2027-11-06T16:00:00Z')).next.toISOString(), '2027-11-07T23:00:00.000Z');
});

test('whenNext counts down inside six hours and names the day after', () => {
  const now = utc('2026-12-18T21:15:00Z');
  assert.equal(whenNext(utc('2026-12-18T22:00:00Z'), now), 'in 45 min');
  assert.equal(whenNext(utc('2026-12-18T21:15:20Z'), now), 'in 1 min');
  assert.equal(whenNext(utc('2026-12-19T00:15:00Z'), now), 'in 3h');
  assert.equal(whenNext(utc('2026-12-19T00:35:00Z'), now), 'in 3h 20m');
  assert.equal(whenNext(utc('2026-12-20T23:00:00Z'), now), 'Sun 6:00 PM');
});

test('the card line', () => {
  assert.equal(marketLine(utc('2026-12-16T15:00:00Z')), 'Markets open, close Fri 5:00 PM');
  assert.equal(marketLine(utc('2026-12-18T21:15:00Z')), 'Markets open, close in 45 min');
  assert.equal(marketLine(utc('2026-12-19T17:00:00Z')), 'Markets closed, open Sun 6:00 PM');
  assert.equal(marketLine(utc('2026-12-20T20:40:00Z')), 'Markets closed, open in 2h 20m');
  assert.ok(!marketLine(utc('2026-12-19T17:00:00Z')).includes('\u2014'));
});

test('the line reads in the phone\'s own time zone', () => {
  const before = process.env.TZ;
  process.env.TZ = 'America/Los_Angeles';
  try {
    assert.equal(marketLine(utc('2026-12-16T15:00:00Z')), 'Markets open, close Fri 2:00 PM');
  } finally {
    process.env.TZ = before;
  }
});

test('the app reads closed from this file and shows the line on the spot card', () => {
  const app = readFileSync(new URL('../../App.js', import.meta.url), 'utf8');
  const fn = app.slice(app.indexOf('function isMarketClosedClientSide'), app.indexOf('// Swipeable alert row'));
  assert.ok(fn.includes('marketStatus('), 'the closed check uses marketStatus');
  assert.ok(app.includes('marketLine(todayDate)'), 'the spot card shows marketLine');
});
