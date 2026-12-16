// Run with: node --test mobile-app/src/utils/updateNudge.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  UPDATE_NUDGE_KEY, storeLookupUrl, parseStoreLookup, fetchStoreVersion, showUpdateNudge, updateNudgeCopy,
} from './updateNudge.js';

const BUNDLE = 'com.stacktrackerpro.app';
const lookup = (over = {}) => ({
  resultCount: 1,
  results: [{
    bundleId: BUNDLE,
    version: '3.0.9',
    trackViewUrl: 'https://apps.apple.com/us/app/troystack-gold-silver-ai/id6757343766?uo=4',
    minimumOsVersion: '15.1',
    ...over,
  }],
});
const store = { version: '3.0.9', storeUrl: 'https://apps.apple.com/us/app/x/id1', minOs: '15.1' };
const base = {
  platform: 'ios', appVersion: '3.0.8', osVersion: '17.4', store, dismissedVersion: '',
  hiddenThisSession: false, forceUpdate: false, demo: false, startedStack: false, otherCard: false,
};

test('the lookup url names the bundle', () => {
  assert.equal(storeLookupUrl(BUNDLE), 'https://itunes.apple.com/lookup?bundleId=com.stacktrackerpro.app&country=us');
});

test('a clean lookup reads as version, link and minimum iOS', () => {
  assert.deepEqual(parseStoreLookup(lookup(), BUNDLE), {
    version: '3.0.9',
    storeUrl: 'https://apps.apple.com/us/app/troystack-gold-silver-ai/id6757343766?uo=4',
    minOs: '15.1',
  });
});

test('a lookup for another app, a bad version or a non App Store link reads as null', () => {
  assert.equal(parseStoreLookup(lookup({ bundleId: 'com.other.app' }), BUNDLE), null);
  assert.equal(parseStoreLookup(lookup({ version: '3.0.9 beta' }), BUNDLE), null);
  assert.equal(parseStoreLookup(lookup({ version: 309 }), BUNDLE), null);
  assert.equal(parseStoreLookup(lookup({ trackViewUrl: 'https://evil.example/apps.apple.com/' }), BUNDLE), null);
  assert.equal(parseStoreLookup(lookup({ trackViewUrl: 'http://apps.apple.com/us/app/x' }), BUNDLE), null);
  assert.equal(parseStoreLookup({ resultCount: 0, results: [] }, BUNDLE), null);
  assert.equal(parseStoreLookup(null, BUNDLE), null);
});

test('a missing or odd minimum iOS reads as unknown', () => {
  assert.equal(parseStoreLookup(lookup({ minimumOsVersion: undefined }), BUNDLE).minOs, null);
  assert.equal(parseStoreLookup(lookup({ minimumOsVersion: 'fifteen' }), BUNDLE).minOs, null);
});

test('fetchStoreVersion answers with the parsed lookup', async () => {
  let asked;
  const fetchFn = async (url) => { asked = url; return { ok: true, json: async () => lookup() }; };
  const got = await fetchStoreVersion({ fetchFn, bundleId: BUNDLE });
  assert.equal(asked, storeLookupUrl(BUNDLE));
  assert.equal(got.version, '3.0.9');
});

test('fetchStoreVersion fails quiet on errors, bad status, bad json and timeouts', async () => {
  assert.equal(await fetchStoreVersion({ fetchFn: async () => { throw new Error('offline'); }, bundleId: BUNDLE }), null);
  assert.equal(await fetchStoreVersion({ fetchFn: async () => ({ ok: false }), bundleId: BUNDLE }), null);
  assert.equal(await fetchStoreVersion({ fetchFn: async () => ({ ok: true, json: async () => { throw new Error('bad'); } }), bundleId: BUNDLE }), null);
  assert.equal(await fetchStoreVersion({ fetchFn: async () => ({ ok: true, json: async () => lookup() }), bundleId: '' }), null);
  const hang = (url, { signal }) => new Promise((_, reject) => signal.addEventListener('abort', () => reject(new Error('aborted'))));
  assert.equal(await fetchStoreVersion({ fetchFn: hang, bundleId: BUNDLE, timeoutMs: 10 }), null);
});

test('an older app on iOS with a newer store version shows the card', () => {
  assert.equal(showUpdateNudge(base), true);
});

test('a current or newer app shows nothing', () => {
  assert.equal(showUpdateNudge({ ...base, appVersion: '3.0.9' }), false);
  assert.equal(showUpdateNudge({ ...base, appVersion: '3.1.0' }), false);
  assert.equal(showUpdateNudge({ ...base, appVersion: '' }), false);
  assert.equal(showUpdateNudge({ ...base, appVersion: '0.0.0-dev' }), false);
  assert.equal(showUpdateNudge({ ...base, appVersion: '0.0.0' }), false);
});

test('Android and a failed lookup show nothing', () => {
  assert.equal(showUpdateNudge({ ...base, platform: 'android' }), false);
  assert.equal(showUpdateNudge({ ...base, store: null }), false);
});

test('Not now holds until the store has a newer version still', () => {
  assert.equal(showUpdateNudge({ ...base, dismissedVersion: '3.0.9' }), false);
  assert.equal(showUpdateNudge({ ...base, dismissedVersion: '3.1.0' }), false);
  assert.equal(showUpdateNudge({ ...base, dismissedVersion: '3.0.8' }), true);
  assert.equal(showUpdateNudge({ ...base, dismissedVersion: 'garbage' }), true);
});

test('nothing shows until the dismissal is read', () => {
  assert.equal(showUpdateNudge({ ...base, dismissedVersion: null }), false);
  assert.equal(showUpdateNudge({ ...base, dismissedVersion: undefined }), false);
});

test('an iOS too old for the new version shows nothing', () => {
  assert.equal(showUpdateNudge({ ...base, osVersion: '14.8', store: { ...store, minOs: '15.1' } }), false);
  assert.equal(showUpdateNudge({ ...base, osVersion: '15.1', store: { ...store, minOs: '15.1' } }), true);
  assert.equal(showUpdateNudge({ ...base, osVersion: undefined }), true);
  assert.equal(showUpdateNudge({ ...base, store: { ...store, minOs: null } }), true);
});

test('it steps aside for Update this session, the update screen, demo, a new stack and other cards', () => {
  assert.equal(showUpdateNudge({ ...base, hiddenThisSession: true }), false);
  assert.equal(showUpdateNudge({ ...base, forceUpdate: true }), false);
  assert.equal(showUpdateNudge({ ...base, demo: true }), false);
  assert.equal(showUpdateNudge({ ...base, startedStack: true }), false);
  assert.equal(showUpdateNudge({ ...base, otherCard: true }), false);
  assert.equal(showUpdateNudge(), false);
});

test('the copy names the version and carries no em dash', () => {
  const copy = updateNudgeCopy(store);
  assert.equal(copy.title, 'TroyStack 3.0.9 is out');
  for (const line of Object.values(copy)) assert.equal(/—/.test(line), false);
  assert.equal(/—/.test(readFileSync(new URL('./updateNudge.js', import.meta.url), 'utf8')), false);
});

test('the key is stable', () => {
  assert.equal(UPDATE_NUDGE_KEY, 'update_nudge_dismissed_version');
});
