/**
 * TroyStack - The update nudge
 *
 * When the App Store has a newer TroyStack than the one on this iPhone, the
 * dashboard shows one small card that says so, with a button to the App
 * Store. It's a card, never a sheet, and it never blocks anything. Not now
 * hides it until the store has a newer version still. It waits while the
 * first minute cards may show, so a new stack never sees it, and it stays
 * off when the phone's iOS is too old for the new version. The minimum
 * version screen (minVersion.js) is the hard stop and this is the soft one.
 * This file holds the rules and the words, and App.js holds the card.
 * Nothing here imports React Native, so it runs under `node --test`.
 */

import { isVersionBelow } from './minVersion.js';

// Holds the store version Not now was tapped for.
export const UPDATE_NUDGE_KEY = 'update_nudge_dismissed_version';

export const STORE_LOOKUP_TIMEOUT_MS = 5000;

export const storeLookupUrl = (bundleId) =>
  `https://itunes.apple.com/lookup?bundleId=${encodeURIComponent(bundleId)}&country=us`;

const VERSION = /^\d+(\.\d+){0,2}$/;
const OS_VERSION = /^\d+(\.\d+)*$/;

/**
 * The store's version and link from an App Store lookup answer, or null when
 * the answer isn't for this app or doesn't read cleanly. The link must be an
 * App Store page, since the card opens it.
 */
export function parseStoreLookup(json, bundleId) {
  const results = Array.isArray(json?.results) ? json.results : [];
  const app = results.find((r) => r && r.bundleId === bundleId);
  if (!app) return null;
  const version = typeof app.version === 'string' ? app.version.trim() : '';
  if (!VERSION.test(version)) return null;
  const storeUrl = typeof app.trackViewUrl === 'string' ? app.trackViewUrl : '';
  if (!storeUrl.startsWith('https://apps.apple.com/')) return null;
  const minOs = typeof app.minimumOsVersion === 'string' && OS_VERSION.test(app.minimumOsVersion.trim())
    ? app.minimumOsVersion.trim()
    : null;
  return { version, storeUrl, minOs };
}

/**
 * Looks the app up in the App Store. Fails quiet: any error, slow answer or
 * odd answer is null, and the card just doesn't show.
 */
export async function fetchStoreVersion({ fetchFn, bundleId, timeoutMs = STORE_LOOKUP_TIMEOUT_MS }) {
  if (!bundleId) return null;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetchFn(storeLookupUrl(bundleId), { signal: controller.signal });
    if (!res?.ok) return null;
    return parseStoreLookup(await res.json(), bundleId);
  } catch (e) {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

// Whether iOS osVersion can run an app that needs minOs. An unknown on
// either side can't be ruled out, so it counts as able.
function osCanRun(osVersion, minOs) {
  if (!minOs) return true;
  const os = String(osVersion ?? '').trim();
  if (!OS_VERSION.test(os)) return true;
  return !isVersionBelow(os, minOs);
}

/**
 * Whether the card shows. Takes:
 *   platform          'ios' or 'android'. Only the App Store is looked up.
 *   appVersion        this build's version
 *   osVersion         the phone's iOS version
 *   store             fetchStoreVersion's answer, or null
 *   dismissedVersion  the store version Not now was tapped for, '' when
 *                     never, null until read
 *   hiddenThisSession Update was tapped this session
 *   forceUpdate       the minimum version screen is up
 *   demo              screenshot mode
 *   startedStack      an add this session made the stack's first holding
 *   otherCard         another dashboard card in this spot is showing
 */
export function showUpdateNudge(s = {}) {
  if (s.platform !== 'ios') return false;
  if (!s.store?.version || !s.store?.storeUrl) return false;
  if (!s.appVersion || !VERSION.test(String(s.appVersion))) return false;
  // App.js falls back to 0.0.0 when it can't read its own version
  if (String(s.appVersion) === '0.0.0') return false;
  if (!isVersionBelow(s.appVersion, s.store.version)) return false;
  if (s.dismissedVersion == null) return false;
  if (s.dismissedVersion && VERSION.test(s.dismissedVersion) && !isVersionBelow(s.dismissedVersion, s.store.version)) return false;
  if (!osCanRun(s.osVersion, s.store.minOs)) return false;
  if (s.hiddenThisSession) return false;
  if (s.forceUpdate) return false;
  if (s.demo) return false;
  if (s.startedStack) return false;
  if (s.otherCard) return false;
  return true;
}

// The card's words for a store version.
export function updateNudgeCopy(store) {
  return {
    title: `TroyStack ${store?.version} is out`,
    body: "It has the latest fixes and features. Updating takes a minute and your stack stays as it is.",
    update: 'Update',
    later: 'Not now',
  };
}
