// Run with: node --test mobile-app/src/utils/troyStarters.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  BRIEF_CHIP, SCAN_CHIP, STACK_CHIP, STACK_POOL, MARKET_POOL,
  localDay, rotate, troyStarters, heldMetalsOf,
} from './troyStarters.js';

process.env.TZ = 'America/New_York';

// Wednesday 10 AM in New York, markets open.
const WED = new Date('2026-12-16T15:00:00Z');
// Saturday noon in New York, markets closed.
const SAT = new Date('2026-12-19T17:00:00Z');

const labels = (chips) => chips.map(c => c.label);

test('localDay turns at local midnight, not UTC midnight', () => {
  const lateEvening = new Date('2026-12-17T03:30:00Z'); // Wed 10:30 PM New York
  assert.equal(localDay(lateEvening), localDay(WED));
  const nextMorning = new Date('2026-12-17T12:00:00Z');
  assert.equal(localDay(nextMorning), localDay(WED) + 1);
  assert.equal(localDay(new Date(NaN)), 0);
  assert.equal(localDay('not a date'), 0);
});

test('rotate wraps and never repeats inside one set', () => {
  const pool = ['a', 'b', 'c', 'd'];
  assert.deepEqual(rotate(pool, 0, 3), ['a', 'b', 'c']);
  assert.deepEqual(rotate(pool, 1, 3), ['d', 'a', 'b']);
  assert.deepEqual(rotate(pool, 1, 2), ['c', 'd']);
  assert.equal(rotate(pool, -1, 2).length, 2);
  assert.deepEqual(rotate(['a'], 7, 3), ['a']);
  assert.deepEqual(rotate([], 7, 3), []);
});

test('a signed-in stack gets the brief, its stack, two stack questions and scan', () => {
  const chips = troyStarters({ signedIn: true, heldMetals: ['gold', 'silver'], now: WED });
  assert.equal(chips.length, 5);
  assert.equal(chips[0], BRIEF_CHIP);
  assert.equal(chips[1], STACK_CHIP);
  assert.equal(chips[4], SCAN_CHIP);
  for (const c of chips.slice(2, 4)) assert.ok(STACK_POOL.includes(c));
  assert.equal(new Set(labels(chips)).size, chips.length);
});

test('a metal question shows only when that metal is held', () => {
  for (let d = 0; d < 30; d++) {
    const now = new Date(WED.getTime() + d * 86400000);
    const chips = troyStarters({ signedIn: true, heldMetals: ['silver'], now });
    for (const c of chips) if (c.metal) assert.equal(c.metal, 'silver');
  }
});

test('the set changes from one day to the next and repeats within a day', () => {
  const morning = troyStarters({ signedIn: true, heldMetals: ['gold', 'silver'], now: WED });
  const evening = troyStarters({ signedIn: true, heldMetals: ['gold', 'silver'], now: new Date('2026-12-17T03:00:00Z') });
  const tomorrow = troyStarters({ signedIn: true, heldMetals: ['gold', 'silver'], now: new Date('2026-12-17T15:00:00Z') });
  assert.deepEqual(labels(morning), labels(evening));
  assert.notDeepEqual(labels(morning), labels(tomorrow));
});

test('every stack question shows within a week for a full stack', () => {
  const seen = new Set();
  for (let d = 0; d < 7; d++) {
    const now = new Date(WED.getTime() + d * 86400000);
    for (const c of troyStarters({ signedIn: true, heldMetals: ['gold', 'silver', 'platinum', 'palladium'], now })) seen.add(c.label);
  }
  for (const p of STACK_POOL) assert.ok(seen.has(p.label), p.label);
});

test('a guest gets three market questions and scan, never the brief or stack', () => {
  const chips = troyStarters({ signedIn: false, heldMetals: ['gold'], now: WED });
  assert.equal(chips.length, 4);
  assert.equal(chips[3], SCAN_CHIP);
  assert.ok(!chips.includes(BRIEF_CHIP));
  assert.ok(!chips.includes(STACK_CHIP));
  for (const c of chips.slice(0, 3)) assert.ok(MARKET_POOL.includes(c));
});

test('a signed-in empty stack gets the brief and market questions', () => {
  const chips = troyStarters({ signedIn: true, heldMetals: [], now: WED });
  assert.equal(chips[0], BRIEF_CHIP);
  assert.ok(!chips.includes(STACK_CHIP));
  assert.equal(chips.length, 5);
  for (const c of chips.slice(1, 4)) assert.ok(MARKET_POOL.includes(c));
});

test('a closed weekend leads with the week and the rest still rotate', () => {
  const sets = new Set();
  for (let w = 0; w < 8; w++) {
    const sat = new Date(SAT.getTime() + w * 7 * 86400000);
    const chips = troyStarters({ signedIn: false, now: sat });
    assert.equal(chips[0].label, 'Metals this week');
    assert.equal(chips.length, 4);
    assert.equal(new Set(labels(chips)).size, 4);
    sets.add(labels(chips).join('|'));
  }
  assert.ok(sets.size > 1, 'Saturdays should not all show the same set');
});

test('a guest pool of seven is not pinned to the weekday', () => {
  const mondays = new Set();
  for (let w = 0; w < 8; w++) {
    const mon = new Date(new Date('2026-12-21T15:00:00Z').getTime() + w * 7 * 86400000);
    mondays.add(labels(troyStarters({ signedIn: false, now: mon })).join('|'));
  }
  assert.ok(mondays.size > 1);
});

test('a closed market swaps today questions for the week', () => {
  for (let d = 0; d < 14; d++) {
    const sat = new Date(SAT.getTime() + d * 7 * 86400000);
    for (const c of troyStarters({ signedIn: false, now: sat })) assert.notEqual(c.open, true);
    const wed = new Date(WED.getTime() + d * 86400000);
    const open = !([0, 6].includes(wed.getDay()));
    if (open) for (const c of troyStarters({ signedIn: false, now: wed })) assert.notEqual(c.closed, true);
  }
});

test('no starter text carries an em dash and every chip can act', () => {
  for (const c of [...STACK_POOL, ...MARKET_POOL, BRIEF_CHIP, SCAN_CHIP, STACK_CHIP]) {
    assert.ok(!/\u2014/.test(c.label + (c.text || '')), c.label);
    assert.ok(['send', 'brief', 'scan'].includes(c.action));
    if (c.action === 'send') assert.ok(c.text && c.text.trim().length > 0);
  }
});

test('heldMetalsOf lists only metals with holdings', () => {
  assert.deepEqual(heldMetalsOf({ gold: [{}], silver: [], platinum: null, palladium: [{}, {}] }), ['gold', 'palladium']);
  assert.deepEqual(heldMetalsOf(), []);
});

test("App.js builds Troy's empty chat from troyStarters", () => {
  const src = readFileSync(new URL('../../App.js', import.meta.url), 'utf8');
  assert.match(src, /import \{ troyStarters, heldMetalsOf \} from '\.\/src\/utils\/troyStarters'/);
  assert.match(src, /troyStarters\(\{\s*signedIn: !!supabaseUser,/);
  assert.ok(!src.includes("{ label: \"What's moving gold today?\", action: 'send'"));
});
