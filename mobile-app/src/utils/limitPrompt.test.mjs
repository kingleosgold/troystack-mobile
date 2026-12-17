// Run with: node --test mobile-app/src/utils/limitPrompt.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { FREE_HOLDINGS_LIMIT, holdingsLimitPrompt, resetDayLabel, scanLimitPrompt } from './limitPrompt.js';

const week = { count: 7, unit: 'day', cycle: 'yearly' };

test('a full free stack names the free week when it can be promised', () => {
  const p = holdingsLimitPrompt({ limit: 25, trial: week });
  assert.equal(p.title, 'Your free stack is full');
  assert.equal(p.message, 'A free stack holds 25 items. Gold holds as many as you own, and you can try it free for 7 days.');
  assert.equal(p.action, 'Try Gold free');
});

test('a full free stack without a trial says Gold plainly', () => {
  const p = holdingsLimitPrompt({ limit: 25, trial: null });
  assert.equal(p.message, 'A free stack holds 25 items. Gold holds as many as you own.');
  assert.equal(p.action, 'See Gold');
});

test('the stack limit falls back to the app limit on a bad number', () => {
  assert.equal(FREE_HOLDINGS_LIMIT, 25);
  assert.match(holdingsLimitPrompt({ limit: 'x' }).message, /holds 25 items/);
  assert.match(holdingsLimitPrompt().message, /holds 25 items/);
});

test('a used scan month names the count, the day they come back and the trial', () => {
  const resetsAt = new Date(2027, 0, 4, 12).toISOString();
  const p = scanLimitPrompt({ limit: 5, resetsAt, trial: { count: 1, unit: 'month', cycle: 'monthly' } });
  assert.equal(p.title, 'Scans used for the month');
  assert.equal(p.message, "That's this month's 5 free receipt scans. They come back January 4. Gold scans every receipt, and you can try it free for 1 month.");
  assert.equal(p.action, 'Try Gold free');
});

test('a scan month with no reset time or count still reads whole', () => {
  const p = scanLimitPrompt({ limit: 0, resetsAt: null, trial: null });
  assert.equal(p.message, "That's this month's free receipt scans. Gold scans every receipt.");
  assert.equal(p.action, 'See Gold');
});

test('a reset time that is not a date is left out', () => {
  assert.equal(resetDayLabel('soon'), null);
  assert.equal(resetDayLabel(undefined), null);
  assert.equal(resetDayLabel(''), null);
  assert.equal(resetDayLabel(null), null);
  assert.doesNotMatch(scanLimitPrompt({ limit: 5, resetsAt: 'soon' }).message, /come back/);
});

test('no prompt uses an em dash', () => {
  const all = [
    holdingsLimitPrompt({ trial: week }), holdingsLimitPrompt(),
    scanLimitPrompt({ limit: 5, resetsAt: new Date().toISOString(), trial: week }), scanLimitPrompt(),
  ];
  for (const p of all) for (const s of Object.values(p)) assert.doesNotMatch(String(s), /\u2014/);
});
