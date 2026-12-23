// A second currency for the stack's value on Today. The app keeps every
// price, cost and gain in US dollars, since spot is quoted in dollars and
// costs were entered in dollars. A stacker who thinks in another currency can
// pick one in Settings, Display, and Today adds one line under the total,
// such as "About €41,200 at the ECB rate of Dec 22".
//
// The rate is the European Central Bank's daily reference rate, read from
// Frankfurter (api.frankfurter.dev), which needs no key. The app asks it only
// after a stacker picks a currency, and the ask carries the currency code and
// nothing from the stack, though Frankfurter sees the phone's IP address as
// any website would. Costs and gains aren't converted, since converting
// a past cost at today's rate would show a gain or loss that never happened.
// Nothing here imports React Native, so it runs under `node --test`.

export const CURRENCY_KEY = 'stack_display_currency';
export const RATE_KEY = 'stack_fx_rate';

// Currencies the ECB publishes against the dollar, with the sign each one
// shows. A sign that's only letters carries a space before the number.
export const CURRENCIES = [
  { code: 'EUR', sign: '€', name: 'Euro' },
  { code: 'GBP', sign: '£', name: 'British pound' },
  { code: 'CAD', sign: 'CA$', name: 'Canadian dollar' },
  { code: 'AUD', sign: 'A$', name: 'Australian dollar' },
  { code: 'NZD', sign: 'NZ$', name: 'New Zealand dollar' },
  { code: 'CHF', sign: 'CHF ', name: 'Swiss franc' },
  { code: 'JPY', sign: '¥', name: 'Japanese yen' },
  { code: 'INR', sign: '₹', name: 'Indian rupee' },
  { code: 'SGD', sign: 'S$', name: 'Singapore dollar' },
  { code: 'ZAR', sign: 'R ', name: 'South African rand' },
  { code: 'MXN', sign: 'MX$', name: 'Mexican peso' },
];

const BY_CODE = Object.fromEntries(CURRENCIES.map((c) => [c.code, c]));

// A saved choice, or null for none. Anything the list doesn't hold is none,
// so a choice dropped in a later version falls back to dollars only.
export const readCurrency = (saved) =>
  (typeof saved === 'string' && Object.prototype.hasOwnProperty.call(BY_CODE, saved) ? saved : null);

// Rates older than this aren't shown. The ECB skips weekends and its
// holidays, so a good rate can be four days old after a long weekend.
export const RATE_MAX_AGE_DAYS = 7;
// A held rate is asked for again after this long.
export const RATE_REFRESH_MS = 6 * 60 * 60 * 1000;

export const rateUrl = (code) => `https://api.frankfurter.dev/v1/latest?base=USD&symbols=${encodeURIComponent(code)}`;

const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

// The rate's own date as UTC midnight in ms, or null if it can't be read.
const dateMs = (date) => {
  const m = typeof date === 'string' ? DATE_RE.exec(date) : null;
  if (!m) return null;
  const ms = Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  const back = new Date(ms);
  // Date.UTC rolls Feb 30 into March, so a date that doesn't exist is refused.
  if (back.getUTCFullYear() !== Number(m[1]) || back.getUTCMonth() !== Number(m[2]) - 1 || back.getUTCDate() !== Number(m[3])) return null;
  return ms;
};

// Frankfurter's reply, { amount: 1, base: 'USD', date: '2026-12-22',
// rates: { EUR: 0.92 } }, as { code, rate, date, fetchedAt }, or null when
// it isn't a usable dollar rate for the code that was asked for.
export const readRateReply = (body, code, fetchedAt) => {
  if (!body || typeof body !== 'object' || !readCurrency(code)) return null;
  if (body.base !== 'USD') return null;
  if (body.amount !== undefined && Number(body.amount) !== 1) return null;
  const rate = body.rates && typeof body.rates === 'object' ? Number(body.rates[code]) : NaN;
  if (!Number.isFinite(rate) || rate <= 0) return null;
  if (dateMs(body.date) === null) return null;
  if (!Number.isFinite(fetchedAt)) return null;
  return { code, rate, date: body.date, fetchedAt };
};

// A held rate read back from storage, kept only if it's whole and for the
// currency now chosen.
export const readHeldRate = (saved, code) => {
  let held = saved;
  if (typeof saved === 'string') {
    try { held = JSON.parse(saved); } catch { return null; }
  }
  if (!held || typeof held !== 'object' || held.code !== code) return null;
  return readRateReply({ base: 'USD', date: held.date, rates: { [code]: held.rate } }, code, Number(held.fetchedAt));
};

// True when the held rate should be asked for again: none held, another
// currency's, or fetched long enough ago.
export const rateDue = (held, code, now) =>
  !held || held.code !== code || !(now - held.fetchedAt < RATE_REFRESH_MS) || held.fetchedAt > now;

// True when the rate is recent enough to show. A rate dated more than a day
// ahead of the phone's clock is refused too, since the phone's date is off.
export const rateFresh = (held, now) => {
  const ms = held ? dateMs(held.date) : null;
  if (ms === null || !Number.isFinite(now)) return false;
  const day = 24 * 60 * 60 * 1000;
  return now - ms <= RATE_MAX_AGE_DAYS * day && ms - now <= day;
};

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

// Whole units with commas, read the same on every phone so the line matches
// the dollar total above it.
const groupWhole = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');

// The amount in the chosen currency with its sign, such as "€41,200".
export const formatConverted = (usd, held) => {
  const cur = held ? BY_CODE[held.code] : null;
  if (!cur || !Number.isFinite(usd) || usd < 0) return null;
  const value = usd * held.rate;
  if (!Number.isFinite(value)) return null;
  return `${cur.sign}${groupWhole(value)}`;
};

// The line under Today's total, or null when there's nothing honest to show:
// no currency picked, no rate, a stale rate or a total of nothing.
export const convertedLine = (usd, held, now) => {
  if (!rateFresh(held, now) || !(usd > 0)) return null;
  const amount = formatConverted(usd, held);
  if (!amount) return null;
  const [, , m, d] = DATE_RE.exec(held.date);
  return `About ${amount} at the ECB rate of ${MONTHS[Number(m) - 1]} ${Number(d)}`;
};
