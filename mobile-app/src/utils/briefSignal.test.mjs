import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { briefSignal, needsSignalRefresh, signalLabel, signalFetchDue, parsePublished, FRESH_HOURS, SIGNAL_RETRY_MS } from './briefSignal.js';

const NOW = Date.UTC(2026, 11, 24, 12, 0, 0);
const HOUR = 60 * 60 * 1000;
const at = (msAgo) => new Date(NOW - msAgo).toISOString();
const signal = (over = {}) => ({
  id: 7,
  slug: 'gold-holds',
  title: 'Gold holds near record as silver steadies',
  troy_one_liner: 'Quiet tape, strong hands.',
  published_at: at(5 * HOUR),
  ...over,
});

test('a fresh Signal gives its label, title and Troy line', () => {
  assert.deepEqual(briefSignal(signal(), NOW), {
    label: 'The Stack Signal',
    title: 'Gold holds near record as silver steadies',
    line: 'Quiet tape, strong hands.',
  });
});

test('the fresh window ends at 36 hours', () => {
  assert.equal(FRESH_HOURS, 36);
  assert.ok(briefSignal(signal({ published_at: at(36 * HOUR) }), NOW));
  assert.equal(briefSignal(signal({ published_at: at(36 * HOUR + 1) }), NOW), null);
});

test('a time slightly ahead of the phone counts, far ahead does not', () => {
  assert.ok(briefSignal(signal({ published_at: at(-30 * 60 * 1000) }), NOW));
  assert.equal(briefSignal(signal({ published_at: at(-2 * HOUR) }), NOW), null);
});

test('missing or broken fields show nothing', () => {
  assert.equal(briefSignal(null, NOW), null);
  assert.equal(briefSignal('x', NOW), null);
  assert.equal(briefSignal(signal({ title: '' }), NOW), null);
  assert.equal(briefSignal(signal({ title: '   ' }), NOW), null);
  assert.equal(briefSignal(signal({ title: 42 }), NOW), null);
  assert.equal(briefSignal(signal({ published_at: undefined }), NOW), null);
  assert.equal(briefSignal(signal({ published_at: 'soon' }), NOW), null);
  assert.equal(briefSignal(signal(), NaN), null);
});

test('no Troy line gives an empty line, and whitespace is tidied', () => {
  assert.equal(briefSignal(signal({ troy_one_liner: null }), NOW).line, '');
  const s = briefSignal(signal({ title: '  Silver\n  jumps ', troy_one_liner: ' A  big\tday ' }), NOW);
  assert.equal(s.title, 'Silver jumps');
  assert.equal(s.line, 'A big day');
});

test('accepts a Date for now', () => {
  assert.ok(briefSignal(signal(), new Date(NOW)));
});

test('signalLabel names the kind of Signal', () => {
  assert.equal(signalLabel('Evening Signal: gold slips'), 'Evening Signal');
  assert.equal(signalLabel('The Weekly Recap'), 'Weekly Recap');
  assert.equal(signalLabel('The Week Ahead for metals'), 'The Week Ahead');
  assert.equal(signalLabel('Monthly Review, December'), 'Monthly Review');
  assert.equal(signalLabel('2026 Year in Review'), 'Year in Review');
  assert.equal(signalLabel('Gold climbs'), 'The Stack Signal');
  assert.equal(signalLabel(null), 'The Stack Signal');
  assert.equal(briefSignal(signal({ title: 'Evening Signal: gold slips' }), NOW).label, 'Evening Signal');
});

test('needsSignalRefresh is true for nothing held or a stale Signal', () => {
  assert.equal(needsSignalRefresh(null, NOW), true);
  assert.equal(needsSignalRefresh(signal({ published_at: at(40 * HOUR) }), NOW), true);
  assert.equal(needsSignalRefresh(signal(), NOW), false);
});

test('signalFetchDue waits 15 minutes between asks unless forced', () => {
  const stale = signal({ published_at: at(40 * HOUR) });
  assert.equal(SIGNAL_RETRY_MS, 15 * 60 * 1000);
  assert.equal(signalFetchDue(signal(), 0, NOW), false);
  assert.equal(signalFetchDue(signal(), 0, NOW, true), false);
  assert.equal(signalFetchDue(null, 0, NOW), true);
  assert.equal(signalFetchDue(stale, NOW - 60 * 1000, NOW), false);
  assert.equal(signalFetchDue(stale, NOW - 60 * 1000, NOW, true), true);
  assert.equal(signalFetchDue(stale, NOW - SIGNAL_RETRY_MS, NOW), true);
  assert.equal(signalFetchDue(stale, NOW + HOUR, NOW), true);
  assert.equal(signalFetchDue(stale, undefined, NOW), true);
});

test('a time with no zone reads as UTC on any phone, a number shows nothing', () => {
  assert.equal(parsePublished('2026-12-24T06:30:00'), Date.UTC(2026, 11, 24, 6, 30));
  assert.equal(parsePublished('2026-12-24 06:30:00.123'), Date.UTC(2026, 11, 24, 6, 30, 0, 123));
  assert.equal(parsePublished('2026-12-24T06:30:00+00:00'), Date.UTC(2026, 11, 24, 6, 30));
  assert.equal(parsePublished('2026-12-24T01:30:00-05:00'), Date.UTC(2026, 11, 24, 6, 30));
  assert.ok(Number.isNaN(parsePublished(NOW)));
  assert.ok(Number.isNaN(parsePublished(null)));
  // 12:30 UTC is half an hour ahead of NOW, inside the skew allowance, wherever the phone is
  assert.ok(briefSignal(signal({ published_at: '2026-12-24 12:30:00' }), NOW));
  assert.equal(briefSignal(signal({ published_at: NOW - HOUR }), NOW), null);
});

test('App.js puts the Signal in every brief card and steps the teaser aside', () => {
  const src = readFileSync(new URL('../../App.js', import.meta.url), 'utf8');
  assert.match(src, /from '\.\/src\/utils\/briefSignal'/);
  assert.match(src, /const todaySignal = briefSignal\(stackSignalDaily\)/);
  assert.equal(src.split('{briefSignalRow}').length - 1, 3);
  assert.match(src, /\{!todaySignal && \(\s*<TouchableOpacity\s*onPress=\{openSignalTab\}/);
  assert.match(src, /signalFetchDue\(stackSignalDaily, lastSignalAskRef\.current, now, force\)/);
  assert.match(src, /if \(currentScreen === 'Dashboard'\) refreshTodaySignal\(\);/);
  assert.match(src, /fetchDailyBrief\(\),\s*refreshTodaySignal\(true\),/);
  // In the free card with no brief the row sits after the paywall button closes,
  // never inside it, so VoiceOver can reach it.
  assert.match(src, /UPGRADE<\/Text>\s*<\/View>\s*<\/TouchableOpacity>\s*\{briefSignalRow\}\s*<\/View>/);
  assert.match(src, /Unlock your daily brief with Gold →<\/Text>\s*<\/TouchableOpacity>\s*\{briefSignalRow\}\s*<\/View>/);
  assert.match(src, /const getDigestType = signalLabel;/);
});
