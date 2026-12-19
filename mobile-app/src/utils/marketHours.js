// When the metals market is open, and what the Live Spot card says about it.
// Spot trades from Sunday 6 PM to Friday 5 PM New York time, so the card can
// tell a new user why the prices sit still on a weekend and when they move
// again. Nothing here imports React Native, so it runs under `node --test`.

const OPEN_DAY = 0; // Sunday
const OPEN_HOUR = 18; // 6 PM ET
const CLOSE_DAY = 5; // Friday
const CLOSE_HOUR = 17; // 5 PM ET
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const DAY_INDEX = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
const MINUTE = 60 * 1000;
const WEEK_MINUTES = 7 * 24 * 60;

let etFormat = null;
const etFormatter = () => {
  if (!etFormat) {
    etFormat = new Intl.DateTimeFormat('en-US', {
      timeZone: 'America/New_York',
      hour12: false,
      weekday: 'short',
      hour: 'numeric',
      minute: 'numeric',
    });
  }
  return etFormat;
};

// New York's weekday, hour and minute at a moment. Null when the phone can't
// read the time zone.
export const etClock = (date) => {
  try {
    const parts = {};
    etFormatter().formatToParts(date).forEach((p) => { parts[p.type] = p.value; });
    const day = DAY_INDEX[parts.weekday];
    // Some engines print midnight as 24 with hour12 off
    const hour = parseInt(parts.hour, 10) % 24;
    const minute = parseInt(parts.minute, 10);
    if (day === undefined || !Number.isFinite(hour) || !Number.isFinite(minute)) return null;
    return { day, hour, minute };
  } catch (e) {
    return null;
  }
};

// Minutes into the New York week, Sunday midnight being 0.
const weekMinute = ({ day, hour, minute }) => (day * 24 + hour) * 60 + minute;

// Whether the market is closed at a New York clock reading.
export const closedAt = ({ day, hour }) =>
  day === 6 || (day === OPEN_DAY && hour < OPEN_HOUR) || (day === CLOSE_DAY && hour >= CLOSE_HOUR);

// Whether the market is open now and when that next changes. `next` is null
// when the time zone can't be read, and then the market reads as open, as
// the app has always done.
export const marketStatus = (now = new Date()) => {
  const et = etClock(now);
  if (!et) return { open: true, next: null };
  const open = !closedAt(et);
  const target = open ? (CLOSE_DAY * 24 + CLOSE_HOUR) * 60 : (OPEN_DAY * 24 + OPEN_HOUR) * 60;
  let ahead = (target - weekMinute(et) + WEEK_MINUTES) % WEEK_MINUTES;
  if (ahead === 0) ahead = WEEK_MINUTES;
  const base = Math.floor(now.getTime() / MINUTE) * MINUTE;
  let next = new Date(base + ahead * MINUTE);
  // A clock change between now and then moves New York's wall time by an
  // hour, so check the reading at `next` and correct it once.
  const at = etClock(next);
  if (at) {
    const drift = (weekMinute(at) - target + WEEK_MINUTES + WEEK_MINUTES / 2) % WEEK_MINUTES - WEEK_MINUTES / 2;
    if (drift !== 0) next = new Date(next.getTime() - drift * MINUTE);
  }
  return { open, next };
};

// A time as "5:00 PM" in the phone's own time zone.
const clock = (date) => {
  const hours = date.getHours();
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${hours % 12 === 0 ? 12 : hours % 12}:${minutes} ${hours < 12 ? 'AM' : 'PM'}`;
};

// When the next change happens, in the phone's own time: "in 45 min" or
// "in 3h 20m" inside six hours, else "Fri 5:00 PM".
export const whenNext = (next, now = new Date()) => {
  const mins = Math.max(1, Math.round((next.getTime() - now.getTime()) / MINUTE));
  if (mins < 60) return `in ${mins} min`;
  if (mins < 6 * 60) {
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    return m === 0 ? `in ${h}h` : `in ${h}h ${m}m`;
  }
  return `${DAYS[next.getDay()]} ${clock(next)}`;
};

// The line beside the Live Spot header, as "Markets open, close Fri 5:00 PM"
// or "Markets closed, open in 3h 20m". Null when the time zone can't be read.
export const marketLine = (now = new Date()) => {
  const { open, next } = marketStatus(now);
  if (!next) return null;
  return open ? `Markets open, close ${whenNext(next, now)}` : `Markets closed, open ${whenNext(next, now)}`;
};
