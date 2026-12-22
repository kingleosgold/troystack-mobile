// The Share My Stack card's words and numbers, kept apart from React Native so
// they run under `node --test`. The card is an image a stacker posts, so it
// says what day it was made, never prices a metal at the placeholder the app
// opens on, and can leave the dollars off for someone who'd rather not post
// what their stack is worth.

import { reportMoney } from './stackReport.js';

export const SHARE_MODE_KEY = 'stack_share_card_mode';

// 'values' shows dollars, 'ounces' shows only ounces and each metal's share.
// Anything else stored reads as the default, values.
export const shareModeFrom = (stored) => (stored === 'ounces' ? 'ounces' : 'values');

const METALS = [
  { metal: 'gold', label: 'Gold', symbol: 'Au', color: '#D4A843', decimals: 3 },
  { metal: 'silver', label: 'Silver', symbol: 'Ag', color: '#9ca3af', decimals: 2 },
  { metal: 'platinum', label: 'Platinum', symbol: 'Pt', color: '#7BB3D4', decimals: 3 },
  { metal: 'palladium', label: 'Palladium', symbol: 'Pd', color: '#6BBF8A', decimals: 3 },
];

const num = (v) => {
  const n = typeof v === 'number' ? v : parseFloat(v);
  return Number.isFinite(n) ? n : 0;
};

// Ounces with separators and no trailing zeros, as "1,250" or "12.5".
export const shareOunces = (n, maxDecimals = 2) => {
  const p = 10 ** maxDecimals;
  const r = Math.round(num(n) * p) / p;
  return r.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: maxDecimals });
};

// A metal's share of the stack's value. A sliver reads "<1%" rather than 0%.
export const sharePct = (value, total) => {
  const t = num(total);
  const v = num(value);
  if (t <= 0 || v <= 0) return '0%';
  const pct = (v / t) * 100;
  if (pct < 1) return '<1%';
  return `${Math.round(pct)}%`;
};

// The held metals in the card's order. `ozt` and `spots` map metal to the
// stack's ounces and the spot price.
export const shareCardRows = ({ ozt, spots }) => {
  const rows = METALS
    .map((m) => {
      const oz = num(ozt?.[m.metal]);
      const spot = num(spots?.[m.metal]);
      return { ...m, ozt: oz, spot, value: oz * spot };
    })
    .filter((r) => r.ozt > 0);
  const total = rows.reduce((s, r) => s + r.value, 0);
  return rows.map((r) => ({ ...r, pct: sharePct(r.value, total) }));
};

export const shareCardTotal = (rows) => (rows || []).reduce((s, r) => s + r.value, 0);

// The big line under My Stack. Ounces only has none, since ounces of
// different metals don't add up to anything a reader can use.
export const shareHeadline = ({ mode, rows }) =>
  (mode === 'ounces' ? null : reportMoney(shareCardTotal(rows)));

// The right side of a metal's row and the small line under its name.
export const shareRowRight = ({ mode, row }) =>
  (mode === 'ounces' ? `${shareOunces(row.ozt, row.decimals)} oz` : reportMoney(row.value));

export const shareRowSub = ({ mode, row }) =>
  (mode === 'ounces' ? `${row.pct} of value` : `${shareOunces(row.ozt, row.decimals)} oz \u00B7 ${row.pct}`);

// The spot line at the foot of the card, as "Au $4,512" or "Ag $72.45".
// Ounces only has none, since ounces times spot gives the stack's worth.
export const shareSpotLabel = ({ mode, row }) =>
  (mode === 'ounces' ? null : `${row.symbol} ${reportMoney(row.spot, { cents: row.metal === 'silver' })}`);

// Every word the card shows, top to bottom, so a test can read the whole
// image's text in either mode.
export const shareCardTexts = ({ mode, rows, date }) => [
  'My Stack',
  date,
  shareHeadline({ mode, rows }),
  ...rows.flatMap((row) => [row.label, shareRowRight({ mode, row }), shareRowSub({ mode, row })]),
  ...rows.map((row) => shareSpotLabel({ mode, row })),
  'troystack.com',
  'Tracked with TroyStack',
].filter((t) => t != null && t !== '');

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

// The day the card was made on the phone's calendar, as "Dec 22, 2026".
export const shareCardDate = (now = new Date()) => {
  const d = now instanceof Date ? now : new Date(now);
  if (Number.isNaN(d.getTime())) return '';
  return `${MONTHS[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`;
};
