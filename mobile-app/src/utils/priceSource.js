// The one line under the Today spot grid that says where live prices came
// from and when the feed answered, such as "Front-month futures via Yahoo
// Finance. Updated 6:41 AM." It matches troystack.com's line (webapp #138).
//
// The time is the API's quotedAt, when the prices were last read from a live
// source. timestamp moves on every try, even a failed one, so it would make
// held prices look fresh. A reply with no quotedAt was never read live (the
// API's built-in prices), so it gets no line. A known feed is named. Prices
// the API held after every feed missed, or a feed this file doesn't know,
// say "Last read" with the time and name no feed. A weekend's Friday close
// says so with its date, read on New York's calendar. Times are in the phone's own time zone, like the
// rest of the app's spot notes.
// Nothing here imports React Native, so it runs under `node --test`.

import { savedWhen } from './spotNote.js';

const FEEDS = {
  yahoo_finance: 'Front-month futures via Yahoo Finance',
  metalpriceapi: 'Spot via MetalpriceAPI',
};

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

// The quote time as a Date, or null when it's missing or can't be read.
export const readQuotedAt = (quotedAt) => {
  if (typeof quotedAt !== 'string' || !quotedAt) return null;
  const date = new Date(quotedAt);
  return Number.isNaN(date.getTime()) ? null : date;
};

// The feed's name for a source string like "yahoo_finance" or
// "yahoo_finance (friday-close)", or null for a held or unknown source.
export const feedName = (source) => {
  if (typeof source !== 'string') return null;
  const primary = source.trim().split(/\s+/)[0];
  return Object.prototype.hasOwnProperty.call(FEEDS, primary) ? FEEDS[primary] : null;
};

export const isFridayClose = (source) => typeof source === 'string' && source.includes('(friday-close)');

// Built on first use, so an engine that can't read the time zone fails
// inside closeFriday's try and never when this file loads.
let etDay = null;
const etDayFormat = () => {
  if (!etDay) {
    etDay = new Intl.DateTimeFormat('en-US', {
      timeZone: 'America/New_York', year: 'numeric', month: 'numeric', day: 'numeric', weekday: 'short',
    });
  }
  return etDay;
};
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

// The Friday a close belongs to, read on New York's calendar so a phone far
// east of New York, or a quote the API stamped on Saturday, still names the
// Friday. A Saturday or Sunday quote steps back to that Friday. Returns
// { year, month (0-11), day, friday }, or null if it can't be read,
// and then the line is left off rather than guess the date.
export const closeFriday = (date) => {
  const parts = {};
  try {
    for (const { type, value } of etDayFormat().formatToParts(date)) parts[type] = value;
  } catch {
    return null;
  }
  const weekday = WEEKDAYS.indexOf(parts.weekday);
  const year = Number(parts.year);
  const month = Number(parts.month);
  const day = Number(parts.day);
  if (weekday < 0 || !year || !month || !day) return null;
  // Only a Saturday or Sunday quote steps back. A close read Monday to
  // Thursday (a Friday market holiday, say) keeps its own date and isn't
  // called Friday's.
  const back = weekday === 6 ? 1 : weekday === 0 ? 2 : 0;
  const close = new Date(Date.UTC(year, month - 1, day - back));
  return {
    year: close.getUTCFullYear(), month: close.getUTCMonth(), day: close.getUTCDate(), friday: weekday === 5 || back > 0,
  };
};

// "today at 6:41 AM" reads as "6:41 AM" after "Updated", other days keep the date.
const updatedWhen = (date, now) => {
  const when = savedWhen(date.toISOString(), now);
  if (!when) return null;
  return when.startsWith('today at ') ? when.slice('today at '.length) : when;
};

// The line, or null when there's nothing true to say. live is whether a
// reply landed this session and still counts as live; before that the
// screen's saved-prices note speaks for the prices.
export const priceSourceLine = ({ live, source, quotedAt, now = new Date() }) => {
  if (!live) return null;
  // Built-in prices were never read from a feed, whatever time comes with them.
  if (typeof source === 'string' && source.trim().startsWith('static-fallback')) return null;
  const date = readQuotedAt(quotedAt);
  if (!date) return null;
  const feed = feedName(source);
  if (isFridayClose(source)) {
    const friday = closeFriday(date);
    if (!friday) return null;
    const year = friday.year === now.getFullYear() ? '' : `, ${friday.year}`;
    const close = `${friday.friday ? "Friday's close" : 'Last close'}, ${MONTHS[friday.month]} ${friday.day}${year}.`;
    return feed ? `${feed}. ${close}` : close;
  }
  const when = updatedWhen(date, now);
  if (!when) return null;
  return feed ? `${feed}. Updated ${when}.` : `Last read ${when}.`;
};
