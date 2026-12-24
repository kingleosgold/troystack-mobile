// Today's Stack Signal inside Troy's brief card on Today. The brief says what
// it means for the stack and the Signal says what moved the market, so the
// card carries both in one place. A Signal only rides the card while it's
// fresh, so a stale one never reads as today's news. Nothing here imports
// React Native, so it runs under `node --test`.

const HOUR = 60 * 60 * 1000;
// The Signal goes out each morning and an evening one may follow. 36 hours
// keeps last night's Signal on the card until the next morning's lands late.
export const FRESH_HOURS = 36;
// A published time a little ahead of the phone's clock is the phone running
// slow, not a Signal from the future.
const SKEW_HOURS = 1;

// The kind of Signal, from its title, as the Signal tab names it.
export const signalLabel = (title) => {
  if (!title || typeof title !== 'string') return 'The Stack Signal';
  const lower = title.toLowerCase();
  if (lower.includes('evening')) return 'Evening Signal';
  if (lower.includes('weekly recap')) return 'Weekly Recap';
  if (lower.includes('week ahead')) return 'The Week Ahead';
  if (lower.includes('monthly review')) return 'Monthly Review';
  if (lower.includes('year in review')) return 'Year in Review';
  return 'The Stack Signal';
};

// The API's times are UTC. Text with no zone, or Postgres' space between date
// and time, reads as UTC here too, so a phone in any zone gets the same age.
const NO_ZONE = /^(\d{4}-\d{2}-\d{2})[T ](\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?)$/;
export const parsePublished = (value) => {
  if (typeof value !== 'string') return NaN;
  const text = value.trim();
  const m = NO_ZONE.exec(text);
  return Date.parse(m ? `${m[1]}T${m[2]}Z` : text);
};

const clean = (s) => (typeof s === 'string' ? s.replace(/\s+/g, ' ').trim() : '');

// What the brief card shows for a Signal, or null when there's nothing fresh
// to show. `daily` is the API's latest Signal, `now` a Date or ms.
export const briefSignal = (daily, now = Date.now()) => {
  if (!daily || typeof daily !== 'object') return null;
  const title = clean(daily.title);
  if (!title) return null;
  const published = parsePublished(daily.published_at);
  if (!Number.isFinite(published)) return null;
  const nowMs = now instanceof Date ? now.getTime() : Number(now);
  if (!Number.isFinite(nowMs)) return null;
  const age = nowMs - published;
  if (age > FRESH_HOURS * HOUR || age < -SKEW_HOURS * HOUR) return null;
  return {
    label: signalLabel(title),
    title,
    line: clean(daily.troy_one_liner),
  };
};

// Today asks for the Signal at most this often on a visit, so an evening
// Signal or the next morning's replaces a held one without asking every time.
export const SIGNAL_RETRY_MS = 15 * 60 * 1000;

// True when Today should ask for the Signal now. `lastAskMs` is when it last
// asked, 0 for never or after a failed ask. A pull to refresh passes force.
export const signalFetchDue = (lastAskMs, now = Date.now(), force = false) => {
  if (force) return true;
  const last = Number(lastAskMs);
  if (!Number.isFinite(last) || last <= 0) return true;
  return now - last >= SIGNAL_RETRY_MS || now < last;
};
