// Run with: node --test mobile-app/src/utils/stackReport.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  REPORT_FOOTER,
  mergeKnownSpots,
  pdfSafe,
  plColor,
  reportMoney,
  reportPct,
  reportPriceLines,
  reportReady,
  reportRow,
  reportRows,
  reportWaiting,
  savedSpotsKnown,
} from './stackReport.js';
import { PDFDocument, StandardFonts } from 'pdf-lib';

const now = new Date(2026, 11, 19, 9, 0);
const spots = { gold: 4530, silver: 77, platinum: 2100, palladium: 1740 };

test('a row counts quantity, tax and shipping like the old ledger', () => {
  const r = reportRow({ ozt: '1', quantity: '10', unitPrice: '80', taxes: '5', shipping: '15' }, 77);
  assert.equal(r.qty, 10);
  assert.equal(r.totalOz, 10);
  assert.equal(r.cost, 820);
  assert.equal(r.value, 770);
  assert.equal(r.pl, -50);
});

test('a missing quantity counts as one and junk numbers as zero', () => {
  const r = reportRow({ ozt: 'abc', unitPrice: undefined }, 77);
  assert.equal(r.qty, 1);
  assert.equal(r.cost, 0);
  assert.equal(r.value, 0);
});

test('rows run gold, silver, platinum, palladium and total up', () => {
  const out = reportRows({
    silver: [{ productName: 'Eagle', ozt: 1, quantity: 2, unitPrice: 50 }],
    gold: [{ productName: 'Buffalo', ozt: 1, quantity: 1, unitPrice: 4000 }],
  }, spots);
  assert.deepEqual(out.rows.map((r) => r.metal), ['Gold', 'Silver']);
  assert.equal(out.totalCost, 4100);
  assert.equal(out.totalValue, 4530 + 154);
  assert.equal(out.totalPL, 584);
  assert.ok(Math.abs(out.plPct - 14.2439) < 0.001);
});

test('an empty stack has no P/L percent', () => {
  const out = reportRows({}, spots);
  assert.equal(out.rows.length, 0);
  assert.equal(out.plPct, 0);
});

test('money has separators and a sign before the dollar', () => {
  assert.equal(reportMoney(45300), '$45,300');
  assert.equal(reportMoney(-1234.4), '-$1,234');
  assert.equal(reportMoney(1234.4, { signed: true }), '+$1,234');
  assert.equal(reportMoney(4530, { cents: true }), '$4,530.00');
  assert.equal(reportMoney(-0.3), '$0');
  assert.equal(reportMoney(-0.004, { cents: true, signed: true }), '$0.00');
  assert.equal(reportMoney(NaN), '$0');
});

test('the ledger waits while a held metal is still on its placeholder', () => {
  const items = { gold: [{}], palladium: [{}] };
  assert.equal(reportReady({ items, knownMetals: {} }), false);
  assert.equal(reportReady({ items, knownMetals: { gold: true } }), false);
  assert.equal(reportReady({ items, knownMetals: { gold: true, palladium: true } }), true);
  // A metal the stack doesn't hold doesn't hold it up
  assert.equal(reportReady({ items: { silver: [{}] }, knownMetals: { silver: true } }), true);
});

test('the wait names the held metals with no fetched price', () => {
  const items = { gold: [{}], platinum: [{}], palladium: [{}] };
  assert.equal(reportWaiting({ items, knownMetals: { gold: true, platinum: true } }),
    "The Palladium price hasn't loaded yet, so the ledger would show a placeholder value. Try again once prices load.");
  assert.equal(reportWaiting({ items, knownMetals: { gold: true } }),
    "The Platinum and Palladium prices haven't loaded yet, so the ledger would show a placeholder value. Try again once prices load.");
  assert.equal(reportWaiting({ items, knownMetals: { gold: true, platinum: true, palladium: true } }), null);
  assert.ok(!reportWaiting({ items, knownMetals: {} }).includes('\u2014'));
});

test('saved spots count as known only when they read as a price', () => {
  assert.deepEqual(savedSpotsKnown({ silver: '77.1', gold: null, platinum: 'abc', palladium: '0' }), { silver: true });
  assert.deepEqual(savedSpotsKnown(undefined), {});
});

test('a live reply adds its metals and never forgets one', () => {
  const k = mergeKnownSpots({ silver: true }, { gold: true, silver: false });
  assert.deepEqual(k, { silver: true, gold: true });
  assert.deepEqual(mergeKnownSpots(undefined, undefined), {});
});

test('P/L color and percent follow the rounded value', () => {
  assert.equal(plColor(-0.3, 0), 'even');
  assert.equal(plColor(-0.6, 0), 'loss');
  assert.equal(plColor(0.004, 2), 'even');
  assert.equal(plColor(12, 2), 'gain');
  assert.equal(reportPct(-0.004), '0.00%');
  assert.equal(reportPct(1.254), '+1.25%');
  assert.equal(reportPct(-3), '-3.00%');
  assert.equal(reportPct(NaN), '0.00%');
});

test('price lines name the held metals and when the prices are live', () => {
  const lines = reportPriceLines({
    items: { gold: [{}], silver: [{}] },
    spots,
    live: true,
    liveMetals: { gold: true, silver: true },
    timestamp: new Date(2026, 11, 19, 8, 40).toISOString(),
    now,
  });
  assert.deepEqual(lines, ['Spot used: Gold $4,530.00/oz, Silver $77.00/oz', 'Live prices as of today at 8:40 AM']);
});

test('saved prices say so', () => {
  const lines = reportPriceLines({
    items: { platinum: [{}] }, spots, live: false, liveMetals: {}, timestamp: new Date(2026, 11, 17, 15, 5).toISOString(), now,
  });
  assert.deepEqual(lines, ['Spot used: Platinum $2,100.00/oz', 'Saved prices from Dec 17 at 3:05 PM, not live']);
});

test('a held metal the live fetch left out says it uses a saved price', () => {
  const lines = reportPriceLines({
    items: { gold: [{}], palladium: [{}] }, spots, live: true, liveMetals: { gold: true }, timestamp: null, now,
  });
  assert.deepEqual(lines, ['Spot used: Gold $4,530.00/oz, Palladium $1,740.00/oz', "Palladium price isn't live yet, so it uses a saved price"]);
});

test('two left-out metals read in the plural, after the live time', () => {
  const lines = reportPriceLines({
    items: { gold: [{}], platinum: [{}], palladium: [{}] }, spots, live: true, liveMetals: { gold: true },
    timestamp: new Date(2026, 11, 19, 8, 40).toISOString(), now,
  });
  assert.deepEqual(lines.slice(1), ['Live prices as of today at 8:40 AM', "Platinum and palladium prices aren't live yet, so they use saved prices"]);
});

test('a live reply with an unreadable time prints only the spot line', () => {
  const lines = reportPriceLines({ items: { gold: [{}] }, spots, live: true, liveMetals: { gold: true }, timestamp: 'nope', now });
  assert.deepEqual(lines, ['Spot used: Gold $4,530.00/oz']);
});

test('no holdings means no price lines', () => {
  assert.deepEqual(reportPriceLines({ items: {}, spots, live: true, now }), []);
});

test('pdfSafe keeps Latin-1 and swaps what the font cannot draw', () => {
  assert.equal(pdfSafe('Café Maple ½ oz'), 'Café Maple ½ oz');
  assert.equal(pdfSafe('Kangaroo \u2014 \u201C2024\u201D'), 'Kangaroo - "2024"');
  assert.equal(pdfSafe('Panda 熊猫 🐼'), 'Panda ?? ?');
  assert.equal(pdfSafe('a\nb'), 'a b');
  assert.equal(pdfSafe(null), '');
  assert.equal(pdfSafe('Britannia\u2122 \u20AC5'), 'Britannia\u2122 \u20AC5');
});

test('everything pdfSafe returns draws in the PDF font', async () => {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  let all = '';
  for (let cp = 0; cp <= 0x2FFFF; cp += 1) {
    if (cp >= 0xD800 && cp <= 0xDFFF) continue;
    all += String.fromCodePoint(cp);
  }
  const safe = pdfSafe(all);
  assert.doesNotThrow(() => font.encodeText(safe));
  assert.doesNotThrow(() => font.widthOfTextAtSize(safe, 8));
});

test('price lines say saved when no live price has landed and one is missing', () => {
  const lines = reportPriceLines({ items: { gold: [{}] }, spots, live: false, liveMetals: {}, timestamp: null, now });
  assert.deepEqual(lines, ['Spot used: Gold $4,530.00/oz', 'Saved prices, not live']);
});

test('the footer and the ledger code carry no em dash', () => {
  assert.ok(!REPORT_FOOTER.includes('\u2014'));
  const app = readFileSync(new URL('../../App.js', import.meta.url), 'utf8');
  const start = app.indexOf('const generateStackLedger');
  const end = app.indexOf('const exportCSV');
  assert.ok(start > 0 && end > start);
  const body = app.slice(start, end);
  assert.ok(!body.includes('\u2014'), 'ledger code has an em dash');
  assert.ok(body.includes('pdfSafe('), 'product names go through pdfSafe');
  assert.ok(body.includes('reportRows('), 'ledger math comes from reportRows');
});
