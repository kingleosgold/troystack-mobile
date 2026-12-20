/**
 * TroyStack - Starter prompts in Troy's empty chat
 *
 * The empty chat used to show the same chips every visit, so after a day or
 * two a returning user stopped reading them. The chips now rotate once per
 * calendar day on the phone's own date, so a set stays put while someone is
 * looking at it and a new one is there tomorrow.
 *
 * A signed-in user with a stack keeps Today's Brief first and "How's my
 * stack?" second, then gets two questions from a pool about their own stack.
 * A question about one metal shows only when that metal is held. A signed-in
 * user with no holdings yet, and a guest, get market questions, since a
 * guest's stack and brief aren't on the server. Scan a receipt stays last for
 * everyone. While the market is closed for the weekend "today" questions give
 * way to ones about the week.
 *
 * Nothing here imports React Native, so it runs under `node --test`.
 */
import { closedAt, etClock } from './marketHours.js';

export const BRIEF_CHIP = { label: "Today's Brief", action: 'brief' };
export const SCAN_CHIP = { label: 'Scan a receipt', action: 'scan' };
export const STACK_CHIP = { label: "How's my stack?", action: 'send', text: "How's my stack performing?" };

const send = (label, text, extra = {}) => ({ label, action: 'send', text, ...extra });

// Questions about the user's own stack. `metal` limits one to stacks holding it.
export const STACK_POOL = [
  send('Gold/Silver Ratio', 'Analyze my gold-to-silver ratio'),
  send('Purchasing Power', 'What can my stack buy in real terms? Show me purchasing power.'),
  send('Paid vs spot', 'How does what I paid compare with today\'s spot prices?'),
  send('My biggest mover', 'Which of my holdings moved the most this week?'),
  send('My gold', 'How has the gold in my stack done this month?', { metal: 'gold' }),
  send('My silver', 'How has the silver in my stack done this month?', { metal: 'silver' }),
  send('My platinum', 'How has the platinum in my stack done this month?', { metal: 'platinum' }),
  send('My palladium', 'How has the palladium in my stack done this month?', { metal: 'palladium' }),
];

// Market questions for guests and empty stacks. `open` ones read "today" and
// `closed` ones stand in for them over the weekend.
export const MARKET_POOL = [
  send("What's moving gold today?", "What's moving gold today?", { open: true }),
  send('Metals this week', 'What happened in precious metals this week?', { closed: true }),
  send('Gold/Silver Ratio', 'What is the gold-to-silver ratio telling us right now?'),
  send('Silver this week', 'How has silver done this week?'),
  send('Coins or bars?', 'For a first buy, what are the trade-offs between coins and bars?'),
  send('Premiums over spot', 'What premium over spot is normal for a 1 oz Silver Eagle?'),
  send('Platinum and palladium', 'How are platinum and palladium doing lately?'),
  send('Gold vs its high', 'How far is gold from its all-time high?'),
];

/**
 * Days since 1970 on the phone's own calendar, so the rotation turns at local
 * midnight. A bad date counts as day 0 rather than throwing.
 */
export function localDay(now = new Date()) {
  const t = now instanceof Date ? now.getTime() : NaN;
  if (!Number.isFinite(t)) return 0;
  return Math.floor(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86400000);
}

/**
 * `count` items from `pool`, starting at the day's slot and wrapping. The
 * start moves `count` places a day, so tomorrow's set doesn't reuse today's
 * where the pool allows, and drifts one more place each week, so a pool of
 * seven isn't pinned to the weekday.
 */
export function rotate(pool, day, count) {
  if (!pool.length || count <= 0) return [];
  const n = Math.min(count, pool.length);
  const raw = day * n + Math.floor(day / 7);
  const start = ((raw % pool.length) + pool.length) % pool.length;
  return Array.from({ length: n }, (_, i) => pool[(start + i) % pool.length]);
}

const marketClosed = (now) => {
  const clock = etClock(now);
  return clock ? closedAt(clock) : false;
};

/**
 * The chips for Troy's empty chat.
 * @param {object} opts
 * @param {boolean} opts.signedIn  a Supabase account is signed in
 * @param {string[]} opts.heldMetals  metals with at least one holding
 * @param {Date} [opts.now]
 */
export function troyStarters({ signedIn, heldMetals = [], now = new Date() } = {}) {
  const day = localDay(now);
  const held = new Set(heldMetals);
  if (signedIn && held.size > 0) {
    const pool = STACK_POOL.filter(p => !p.metal || held.has(p.metal));
    return [BRIEF_CHIP, STACK_CHIP, ...rotate(pool, day, 2), SCAN_CHIP];
  }
  // A closed weekend leads with the week's questions, then rotates the rest.
  const closed = marketClosed(now);
  const lead = closed ? MARKET_POOL.filter(p => p.closed) : [];
  const rest = MARKET_POOL.filter(p => !p.open && !p.closed);
  const pool = closed ? rest : MARKET_POOL.filter(p => !p.closed);
  const market = [...lead, ...rotate(pool, day, 3 - lead.length)];
  return signedIn ? [BRIEF_CHIP, ...market, SCAN_CHIP] : [...market, SCAN_CHIP];
}

/** Metals with at least one holding, from the four holdings lists. */
export function heldMetalsOf({ gold = [], silver = [], platinum = [], palladium = [] } = {}) {
  return Object.entries({ gold, silver, platinum, palladium })
    .filter(([, items]) => Array.isArray(items) && items.length > 0)
    .map(([metal]) => metal);
}
