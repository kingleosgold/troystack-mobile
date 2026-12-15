/**
 * TroyStack - The first price alert offer
 *
 * Once per device, right after someone starts their stack, the dashboard
 * shows a small card offering one price alert on the metal they hold most
 * of, at a round price a little above today's spot. A tap opens the alert
 * form already filled, so Create Alert is all that's left. The card is part
 * of the dashboard, never a sheet, and it waits while the free week offer
 * might still come up, so the two never sit on top of each other. This file
 * holds the rules and the words, and App.js holds the card. Nothing here
 * imports React Native, so it runs under `node --test`.
 */

// Set once the card is tapped either way, so it never comes back.
export const FIRST_ALERT_OFFER_KEY = 'stack_first_alert_offer_done';

// How far above spot the suggested price sits.
export const FIRST_ALERT_RISE = 0.05;

const METALS = ['gold', 'silver', 'platinum', 'palladium'];
const NAMES = { gold: 'gold', silver: 'silver', platinum: 'platinum', palladium: 'palladium' };

// The free week offer's reasons for not showing that hold for good this
// session. Any other reason, or none, means it may still come up.
const FREE_WEEK_SETTLED = new Set(['shown-before', 'gold-screen-seen', 'gold', 'demo']);

/**
 * Whether the free week offer may still come up for this first holding.
 * block is freeWeekOfferBlocker's answer, firstHoldingAdded is App.js's flag
 * that's cleared once the offer shows, and sheetUp says the offer is on
 * screen now. 'no-trial' holds only once trialLooked says the trial lookup
 * has answered, since until then a trial can still land and bring the sheet.
 */
export function freeWeekOfferPending({ firstHoldingAdded, block, sheetUp, trialLooked }) {
  if (sheetUp) return true;
  if (!firstHoldingAdded) return false;
  if (block === 'no-trial') return !trialLooked;
  return !FREE_WEEK_SETTLED.has(block);
}

/**
 * The metal with the most value in the stack, at the given spot prices.
 * ozt and spot are { gold, silver, platinum, palladium }, and live, when
 * given, says which of those prices came from the last fetch. Only live
 * metals count. Returns null when nothing live holds value.
 */
export function topMetal(ozt, spot, live) {
  let best = null;
  let bestValue = 0;
  for (const metal of METALS) {
    // A metal the last fetch left out has a placeholder or old price
    if (live && !live[metal]) continue;
    const value = (Number(ozt?.[metal]) || 0) * (Number(spot?.[metal]) || 0);
    if (value > bestValue) {
      best = metal;
      bestValue = value;
    }
  }
  return best;
}

// A round step for a price of this size, so $4,750 and $79 rather than
// $4,756.50 and $80.85.
function stepFor(price) {
  if (price >= 1000) return 50;
  if (price >= 100) return 5;
  if (price >= 10) return 1;
  return 0.1;
}

/**
 * The alert to suggest for a metal at a spot price: above, at the first round
 * price at least FIRST_ALERT_RISE over spot. Returns null for a spot that
 * isn't a positive number. targetPrice is a string, as the alert form keeps
 * it, and label is the price as the card shows it.
 */
export function suggestedAlert(metal, spot) {
  const price = Number(spot);
  if (!METALS.includes(metal) || !Number.isFinite(price) || price <= 0) return null;
  // Rounded in cents first, so float noise in price * 1.05 can't push a
  // price that's already round up a whole step.
  const floor = Math.round(price * (1 + FIRST_ALERT_RISE) * 100) / 100;
  const step = stepFor(floor);
  const target = Math.round(Math.ceil(floor / step - 1e-9) * step * 100) / 100;
  const whole = step >= 1;
  return {
    metal,
    direction: 'above',
    targetPrice: whole ? String(target) : target.toFixed(2),
    label: `$${withCommas(target, whole ? 0 : 2)}`,
  };
}

function withCommas(n, digits) {
  const [int, frac] = n.toFixed(digits).split('.');
  const grouped = int.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return frac ? `${grouped}.${frac}` : grouped;
}

/**
 * Whether the card shows. Takes:
 *   done              true once tapped on this device, null until known
 *   startedStack      an add this session made the stack's first holding
 *   platform          'ios' or 'android'. Alert notifications can't reach
 *                     Android phones yet, so it offers nothing there.
 *   alertCount        price alerts the account has now
 *   alertsKnown       the stored alerts have loaded, so alertCount is whole
 *   demo              screenshot mode
 *   livePrices        spot prices came from the API this session
 *   suggestion        suggestedAlert's answer, or null
 *   freeWeekPending   freeWeekOfferPending's answer
 */
export function showFirstAlertOffer(s = {}) {
  if (s.done !== false) return false;
  if (!s.startedStack) return false;
  if (s.platform !== 'ios') return false;
  if (!s.alertsKnown || s.alertCount > 0) return false;
  if (s.demo) return false;
  if (!s.livePrices) return false;
  if (!s.suggestion) return false;
  if (s.freeWeekPending) return false;
  return true;
}

// The card's words for a suggestion.
export function firstAlertOfferCopy(suggestion) {
  const name = NAMES[suggestion?.metal] || 'the price';
  return {
    title: `Know when ${name} hits ${suggestion?.label}`,
    body: "Price alerts are free. We'll send a notification when it gets there, and you can change the price first.",
    set: 'Set this alert',
    later: 'Not now',
  };
}
