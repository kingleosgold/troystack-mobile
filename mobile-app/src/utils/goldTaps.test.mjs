// Run with: node --test mobile-app/src/utils/goldTaps.test.mjs
// Every Gold tap in App.js goes through openGold or openGoldScreen, so the
// Gold screen opens on the plan whose free trial the account can get. A tap
// that set showPaywallModal plainly opened on Yearly even when the trial was
// on Monthly.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const app = readFileSync(new URL('../../App.js', import.meta.url), 'utf8');

test('only openGoldScreen sets the Gold screen visible', () => {
  // Any call that doesn't close the screen counts as an open.
  const opens = app.split('\n').map((line, i) => [i + 1, line]).filter(([, line]) => /setShowPaywallModal\(\s*(?!false\s*\))/.test(line));
  assert.equal(opens.length, 1, opens.map(([n, l]) => `${n}: ${l.trim()}`).join('\n'));
  const start = app.indexOf('const openGoldScreen = (cycle) => {');
  assert.ok(start > 0);
  const body = app.slice(start, app.indexOf('};', start));
  assert.ok(body.includes('setShowPaywallModal(true)'));
});

test("openGold opens on the trial's plan", () => {
  assert.match(app, /const openGold = \(\) => openGoldScreen\(trialForPrompts\?\.cycle\);/);
  const declared = app.indexOf('const openGold = () =>');
  const firstUse = app.indexOf('openGold()');
  assert.ok(declared > 0 && firstUse > declared, 'openGold is declared before its first use');
});
