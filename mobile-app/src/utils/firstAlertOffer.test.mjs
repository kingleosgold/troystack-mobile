// Run with: node --test mobile-app/src/utils/firstAlertOffer.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  FIRST_ALERT_OFFER_KEY,
  firstAlertOfferCopy,
  freeWeekOfferPending,
  showFirstAlertOffer,
  suggestedAlert,
  topMetal,
} from './firstAlertOffer.js';

const SPOT = { gold: 4530, silver: 77, platinum: 2100, palladium: 1740 };

test('the storage key is its own', () => {
  assert.equal(FIRST_ALERT_OFFER_KEY, 'stack_first_alert_offer_done');
});

test('topMetal picks the metal with the most value', () => {
  assert.equal(topMetal({ silver: 10, gold: 0 }, SPOT), 'silver');
  // 1 oz gold outweighs 10 oz silver
  assert.equal(topMetal({ silver: 10, gold: 1 }, SPOT), 'gold');
  assert.equal(topMetal({ palladium: 2 }, SPOT), 'palladium');
});

test('topMetal counts only metals the last fetch priced', () => {
  const live = { gold: true, silver: true, platinum: false, palladium: false };
  // Palladium's price is a placeholder, so a palladium-only stack gets nothing
  assert.equal(topMetal({ palladium: 2 }, SPOT, live), null);
  assert.equal(topMetal({ palladium: 2, silver: 1 }, SPOT, live), 'silver');
  assert.equal(topMetal({ silver: 1 }, SPOT, {}), null);
});

test('topMetal keeps the first of two metals worth the same', () => {
  assert.equal(topMetal({ gold: 1, silver: 1 }, { gold: 100, silver: 100 }), 'gold');
});

test('topMetal is null when nothing holds value', () => {
  assert.equal(topMetal({}, SPOT), null);
  assert.equal(topMetal({ silver: 5 }, { silver: 0 }), null);
  assert.equal(topMetal(null, null), null);
});

test('suggestedAlert rounds up to a round price at least 5% over spot', () => {
  assert.deepEqual(suggestedAlert('gold', 4530), { metal: 'gold', direction: 'above', targetPrice: '4800', label: '$4,800' });
  assert.deepEqual(suggestedAlert('silver', 77), { metal: 'silver', direction: 'above', targetPrice: '81', label: '$81' });
  assert.equal(suggestedAlert('platinum', 2100).targetPrice, '2250');
  assert.equal(suggestedAlert('palladium', 120).targetPrice, '130');
  assert.deepEqual(suggestedAlert('silver', 8.4), { metal: 'silver', direction: 'above', targetPrice: '8.90', label: '$8.90' });
});

test('the step follows the suggested price, not spot', () => {
  // 9.6 * 1.05 = 10.08, which rounds on the 1 dollar step
  assert.equal(suggestedAlert('silver', 9.6).targetPrice, '11');
  // 960 * 1.05 = 1008, on the 50 dollar step
  assert.deepEqual(suggestedAlert('gold', 960), { metal: 'gold', direction: 'above', targetPrice: '1050', label: '$1,050' });
  // 99 * 1.05 = 103.95, on the 5 dollar step
  assert.equal(suggestedAlert('platinum', 99).targetPrice, '105');
});

test('a spot that lands on a round price after the rise stays there', () => {
  // 80 * 1.05 = 84 exactly, which floating point reads as 84.00000000000001
  assert.equal(suggestedAlert('silver', 80).targetPrice, '84');
  // 4000 * 1.05 = 4200, already a multiple of 50
  assert.equal(suggestedAlert('gold', 4000).targetPrice, '4200');
});

test('the suggestion is always above spot', () => {
  for (const spot of [0.5, 9.99, 10, 33.33, 99.99, 100, 999.99, 1000, 4567.89]) {
    const s = suggestedAlert('silver', spot);
    assert.ok(Number(s.targetPrice) > spot, `${spot} -> ${s.targetPrice}`);
  }
});

test('suggestedAlert refuses a bad metal or spot', () => {
  assert.equal(suggestedAlert('copper', 4), null);
  assert.equal(suggestedAlert('gold', 0), null);
  assert.equal(suggestedAlert('gold', -1), null);
  assert.equal(suggestedAlert('gold', NaN), null);
  assert.equal(suggestedAlert('gold', undefined), null);
  assert.equal(suggestedAlert(null, 4500), null);
});

test('the free week offer counts as pending until it shows or settles', () => {
  assert.equal(freeWeekOfferPending({ firstHoldingAdded: true, block: null, sheetUp: false }), true);
  assert.equal(freeWeekOfferPending({ firstHoldingAdded: true, block: 'plan-unknown', sheetUp: false }), true);
  assert.equal(freeWeekOfferPending({ firstHoldingAdded: true, block: 'sheet:add', sheetUp: false }), true);
  assert.equal(freeWeekOfferPending({ firstHoldingAdded: false, block: 'no-moment', sheetUp: true }), true);
  for (const block of ['shown-before', 'gold-screen-seen', 'gold', 'demo']) {
    assert.equal(freeWeekOfferPending({ firstHoldingAdded: true, block, sheetUp: false }), false, block);
  }
  // Once the sheet has shown and gone, the flag is cleared
  assert.equal(freeWeekOfferPending({ firstHoldingAdded: false, block: 'shown-before', sheetUp: false }), false);
});

function ready(overrides = {}) {
  return {
    done: false,
    startedStack: true,
    platform: 'ios',
    alertCount: 0,
    alertsKnown: true,
    demo: false,
    livePrices: true,
    suggestion: suggestedAlert('silver', 77),
    freeWeekPending: false,
    ...overrides,
  };
}

test('no trial yet holds the card until the trial lookup has answered', () => {
  // A trial can still land and bring the sheet
  assert.equal(freeWeekOfferPending({ firstHoldingAdded: true, block: 'no-trial', sheetUp: false, trialLooked: false }), true);
  assert.equal(freeWeekOfferPending({ firstHoldingAdded: true, block: 'no-trial', sheetUp: false }), true);
  assert.equal(freeWeekOfferPending({ firstHoldingAdded: true, block: 'no-trial', sheetUp: false, trialLooked: true }), false);
});

test('the card shows right after a first holding on iOS', () => {
  assert.equal(showFirstAlertOffer(ready()), true);
});

test('the card stays away for every reason it should', () => {
  assert.equal(showFirstAlertOffer(ready({ done: true })), false);
  assert.equal(showFirstAlertOffer(ready({ done: null })), false);
  assert.equal(showFirstAlertOffer(ready({ startedStack: false })), false);
  assert.equal(showFirstAlertOffer(ready({ platform: 'android' })), false);
  assert.equal(showFirstAlertOffer(ready({ alertCount: 1 })), false);
  assert.equal(showFirstAlertOffer(ready({ alertsKnown: false })), false);
  assert.equal(showFirstAlertOffer(ready({ demo: true })), false);
  assert.equal(showFirstAlertOffer(ready({ livePrices: false })), false);
  assert.equal(showFirstAlertOffer(ready({ suggestion: null })), false);
  assert.equal(showFirstAlertOffer(ready({ freeWeekPending: true })), false);
  assert.equal(showFirstAlertOffer(), false);
});

test('the card names the metal and the price', () => {
  const copy = firstAlertOfferCopy(suggestedAlert('gold', 4530));
  assert.equal(copy.title, 'Know when gold hits $4,800');
  assert.equal(copy.set, 'Set this alert');
  assert.equal(copy.later, 'Not now');
  assert.ok(!/—/.test(Object.values(copy).join(' ')), 'no em dash');
});
