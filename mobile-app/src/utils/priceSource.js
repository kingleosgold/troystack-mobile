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
// says so with its date. Times are in the phone's own time zone, like the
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
  const date = readQuotedAt(quotedAt);
  if (!date) return null;
  const feed = feedName(source);
  if (isFridayClose(source)) {
    const year = date.getFullYear() === now.getFullYear() ? '' : `, ${date.getFullYear()}`;
    const close = `Friday's close, ${MONTHS[date.getMonth()]} ${date.getDate()}${year}.`;
    return feed ? `${feed}. ${close}` : close;
  }
  const when = updatedWhen(date, now);
  if (!when) return null;
  return feed ? `${feed}. Updated ${when}.` : `Last read ${when}.`;
};
