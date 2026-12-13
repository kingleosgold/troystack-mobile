// Run with: node --test mobile-app/src/utils/troyBubble.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parse } from '@babel/parser';
import { bubbleFrame, TROY_MARKDOWN_STYLE, BUBBLE_WIDTH } from './troyBubble.js';
import { plainDashes } from './troyChat.js';

// The reply that showed cut off on Jon's iPhone 12/13: two paragraphs, bold
// spans, near the 983 characters of the real one, with the Total Stack
// Value card under it.
const LONG_REPLY =
  "**Silver at $78 is a gift if you're stacking for the long haul.** Your stack is up on the year, and the gold to silver ratio " +
  'still sits near 58, which leans toward silver for new money. Dealers are quoting tight premiums on generic rounds this week, ' +
  'so the cost to add ounces is about as low as it gets. **Keep the core in physical** and let the dips do the work for you.\n\n' +
  'Watch the **COMEX vault numbers** too. Registered silver has drifted lower for three weeks while paper volume keeps climbing, ' +
  'and that gap tends to close in favor of the metal. If you were waiting for a cleaner entry, this is about as clean as the tape ' +
  'gets in a bull run. Mints are running behind on **American Eagles** again, and that kind of backlog usually shows up in premiums a few weeks later, so earlier beats later here. Spread buys across the month so one bad print does not set your average. The Signal flagged COMEX ' +
  'inventories declining just yesterday. Sounds like a sale to me.';
const STACK_CARD = {
  type: 'portfolio',
  data: { totalValue: 48210.55, totalGain: 9120.4, totalGainPercent: '23.3', metalTotals: { silver: { oz: 412.5, cost: 21000 }, gold: { oz: 4.25, cost: 14000 } }, silverPrice: 78, goldPrice: 4500 },
};
const MESSAGE = { id: 'fcb2cbad', role: 'assistant', content: LONG_REPLY, preview: STACK_CARD };

test('the long two paragraph reply with bold spans keeps every word through display', () => {
  assert.ok(LONG_REPLY.length > 950, String(LONG_REPLY.length));
  const shown = plainDashes(MESSAGE.content);
  assert.ok(shown.endsWith('declining just yesterday. Sounds like a sale to me.'));
  assert.equal(shown.split('\n\n').length, 2);
  assert.equal((shown.match(/\*\*/g) || []).length, 8);
});

test("Troy's bubble has a set width so the reply and the stack card lay out against the same edge", () => {
  const frame = bubbleFrame(MESSAGE.role);
  assert.equal(frame.width, BUBBLE_WIDTH);
  assert.equal(frame.maxWidth, undefined);
  assert.equal(frame.alignSelf, 'flex-start');
  assert.equal(frame.marginBottom, 12);
});

test("a short reply without a card gets the same set width, so the fix doesn't hang on the card", () => {
  assert.deepEqual(bubbleFrame('assistant'), bubbleFrame(MESSAGE.role));
});

test('the user bubble still hugs its text on the right, as before', () => {
  assert.deepEqual(bubbleFrame('user'), { alignSelf: 'flex-end', maxWidth: '85%', marginBottom: 12 });
});

test('a paragraph is a column, not the wrapping row that measured long text as one line', () => {
  const p = TROY_MARKDOWN_STYLE.paragraph;
  assert.equal(p.flexDirection, 'column');
  assert.equal(p.flexWrap, 'nowrap');
  assert.equal(p.alignItems, 'stretch');
  assert.equal(p.marginTop, 0);
  assert.equal(p.marginBottom, 4);
  assert.equal(TROY_MARKDOWN_STYLE.textgroup.flexShrink, 1);
});

test("the paragraph override wins over the library's wrapping row default", async () => {
  // The library merges our map over its defaults key by key, ours last.
  const src = readFileSync(new URL('../../node_modules/react-native-markdown-display/src/lib/styles.js', import.meta.url), 'utf8');
  assert.match(src, /paragraph:\s*{[^}]*flexWrap:\s*'wrap'[^}]*flexDirection:\s*'row'/);
  const merged = { marginTop: 10, marginBottom: 10, flexWrap: 'wrap', flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'flex-start', width: '100%', ...TROY_MARKDOWN_STYLE.paragraph };
  assert.equal(merged.flexDirection, 'column');
  assert.equal(merged.flexWrap, 'nowrap');
});

test("the text styles Troy's replies had before are kept", () => {
  assert.deepEqual(TROY_MARKDOWN_STYLE.body, { color: '#f5f5f5', fontSize: 15, lineHeight: 22 });
  assert.deepEqual(TROY_MARKDOWN_STYLE.strong, { fontWeight: '700' });
  assert.deepEqual(TROY_MARKDOWN_STYLE.em, { fontStyle: 'italic' });
});

test('App.js renders every chat message through bubbleFrame and TROY_MARKDOWN_STYLE', () => {
  const app = readFileSync(new URL('../../App.js', import.meta.url), 'utf8');
  parse(app, { sourceType: 'module', plugins: ['jsx', 'flow'] });
  assert.match(app, /<Animated\.View style={\[bubbleFrame\(item\.role\), animStyle\]}>/);
  assert.match(app, /<Markdown style={TROY_MARKDOWN_STYLE}>{plainDashes\(item\.content\)}<\/Markdown>/);
  // The card still renders inside the same bubble, after the reply.
  const md = app.indexOf('<Markdown style={TROY_MARKDOWN_STYLE}>');
  const card = app.indexOf("item.role === 'assistant' && item.preview && renderInlineCard(item.preview, openPreview)");
  assert.ok(md > 0 && card > md && card - md < 400);
  assert.doesNotMatch(app.slice(md - 2000, md), /maxWidth: '85%'/);
});

test("an image in a reply stretches without the width-only style that makes FitImage throw", () => {
  const img = TROY_MARKDOWN_STYLE.image;
  assert.equal(img.flex, 0);
  assert.equal(img.alignSelf, 'stretch');
  // react-native-fit-image throws unless width and height come together or not at all.
  assert.equal(img.width === undefined, img.height === undefined);
  const fit = readFileSync(new URL('../../node_modules/react-native-fit-image/dist/FitImage.js', import.meta.url), 'utf8');
  assert.match(fit, /size props must be present/);
});
