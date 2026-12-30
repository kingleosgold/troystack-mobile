import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { matchName, duplicateHoldings, duplicateNote, formHasEntries } from './duplicateHolding.js';

const eagle = (over = {}) => ({ id: 1, productName: 'American Silver Eagle', ozt: 1, quantity: 20, datePurchased: '2025-03-01', ...over });

test('names match across case, spacing, punctuation and accents', () => {
  assert.equal(matchName('  American  Silver-Eagle '), 'american silver eagle');
  assert.equal(matchName('Libertad Plata México'), 'libertad plata mexico');
  assert.equal(matchName(null), '');
});

test('a fraction or a decimal in the name stays itself', () => {
  assert.equal(matchName('1/10 oz American Gold Eagle'), '1/10 oz american gold eagle');
  assert.notEqual(matchName('1/10 oz Eagle'), matchName('1 10 oz Eagle'));
  assert.notEqual(matchName('1/10 oz Eagle'), matchName('1 oz Eagle'));
  assert.equal(matchName('2.5 g Bar'), '2.5 g bar');
  assert.notEqual(matchName('2.5 g Bar'), matchName('2 5 g Bar'));
  assert.notEqual(matchName('2.5 g Bar'), matchName('2/5 g Bar'));
});

test('a matching name gives the count, the units and the holding', () => {
  const held = eagle();
  assert.deepEqual(duplicateHoldings({ productName: 'american silver eagle', ozt: '' }, [held]), { count: 1, units: 20, newest: held });
});

test('no name, a short name or no list gives nothing', () => {
  assert.equal(duplicateHoldings({ productName: '' }, [eagle()]), null);
  assert.equal(duplicateHoldings({ productName: 'Am' }, [eagle({ productName: 'Am' })]), null);
  assert.equal(duplicateHoldings({ productName: 'American Silver Eagle' }, undefined), null);
  assert.equal(duplicateHoldings({ productName: 'American Silver Eagle' }, []), null);
});

test('another product name gives nothing, even one that starts the same', () => {
  assert.equal(duplicateHoldings({ productName: 'American Silver' }, [eagle()]), null);
  assert.equal(duplicateHoldings({ productName: 'American Silver Eagle Proof' }, [eagle()]), null);
});

test('a typed weight must match too, and a blank or zero one is ignored', () => {
  const bar1 = { id: 1, productName: 'Silver Bar', ozt: 1, quantity: 5 };
  const bar10 = { id: 2, productName: 'Silver Bar', ozt: 10, quantity: 2 };
  assert.deepEqual(duplicateHoldings({ productName: 'Silver Bar', ozt: '10' }, [bar1, bar10]), { count: 1, units: 2, newest: bar10 });
  assert.equal(duplicateHoldings({ productName: 'Silver Bar', ozt: '5' }, [bar1, bar10]), null);
  assert.equal(duplicateHoldings({ productName: 'Silver Bar', ozt: '0' }, [bar1, bar10]).count, 2);
  assert.equal(duplicateHoldings({ productName: 'Silver Bar', ozt: 'abc' }, [bar1, bar10]).count, 2);
});

test('a kilo bar typed to four places matches the stored weight', () => {
  const kilo = { id: 3, productName: '1 Kilo Silver Bar', ozt: 32.1507, quantity: 1 };
  assert.ok(duplicateHoldings({ productName: '1 Kilo Silver Bar', ozt: '32.1507' }, [kilo]));
  assert.equal(duplicateHoldings({ productName: '1 Kilo Silver Bar', ozt: '32.15' }, [kilo]), null);
});

test('several purchases add their units and the newest by date is offered', () => {
  const a = eagle({ id: 1, quantity: 10, datePurchased: '2024-01-05' });
  const b = eagle({ id: 2, quantity: 5, datePurchased: '2025-06-01' });
  const c = eagle({ id: 3, quantity: 1, datePurchased: '' });
  const got = duplicateHoldings({ productName: 'American Silver Eagle', ozt: '1' }, [a, b, c]);
  assert.equal(got.count, 3);
  assert.equal(got.units, 16);
  assert.equal(got.newest, b);
});

test('with no dates the one added last is offered', () => {
  const a = eagle({ id: 1, datePurchased: undefined });
  const b = eagle({ id: 2, datePurchased: undefined });
  assert.equal(duplicateHoldings({ productName: 'American Silver Eagle' }, [a, b]).newest, b);
});

test('string quantities and bad rows are tolerated', () => {
  const got = duplicateHoldings({ productName: 'American Silver Eagle' }, [null, eagle({ quantity: '3' }), eagle({ id: 2, quantity: undefined })]);
  assert.equal(got.count, 2);
  assert.equal(got.units, 3);
});

test('the note gives the units, the purchases and that nothing merges', () => {
  assert.equal(duplicateNote({ count: 1, units: 20 }), 'You already hold 20 of these. Saving adds this as its own purchase, so each price and date stays exact.');
  assert.equal(duplicateNote({ count: 3, units: 1500 }), 'You already hold 1,500 of these across 3 purchases. Saving adds this as its own purchase, so each price and date stays exact.');
  assert.equal(duplicateNote({ count: 1, units: 0 }), 'This is already in your stack. Saving adds this as its own purchase, so each price and date stays exact.');
  assert.ok(!/\u2014/.test(duplicateNote({ count: 2, units: 2 })));
});

test('the add form shows the notice only on a new add and opens the holding through its detail view', () => {
  const app = readFileSync(new URL('../../App.js', import.meta.url), 'utf8');
  assert.match(app, /import \{ duplicateHoldings, duplicateNote, formHasEntries \} from '\.\/src\/utils\/duplicateHolding';/);
  const at = app.indexOf('const dup = addFormDup;');
  assert.ok(at > 0);
  const before = app.slice(Math.max(0, at - 400), at);
  assert.match(before, /\{!editingItem && \(\(\) => \{/);
  const after = app.slice(at, at + 2500);
  assert.match(after, /viewItemDetail\(held, heldMetal\)/);
  assert.match(after, /resetForm\(\);\s*setShowAddModal\(false\);/);
});

test('a weight run into its unit and a fraction character still match', () => {
  assert.equal(matchName('1oz Silver Bar'), matchName('1 oz Silver Bar'));
  assert.equal(matchName('1/10oz Gold Eagle'), matchName('1/10 oz Gold Eagle'));
  assert.equal(matchName('\u00BD oz Gold Eagle'), matchName('1/2 oz Gold Eagle'));
  assert.equal(matchName('10OZ BAR'), '10 oz bar');
});

test('the form counts as typed in once anything past name and weight is entered', () => {
  const blank = { productName: 'American Silver Eagle', ozt: '1', source: '', datePurchased: '', timePurchased: '', quantity: '', unitPrice: '', taxes: '', shipping: '', spotPrice: '', premium: '0', costBasis: '' };
  assert.equal(formHasEntries(blank), false);
  assert.equal(formHasEntries({ ...blank, quantity: '1' }), false);
  assert.equal(formHasEntries({ ...blank, quantity: '50' }), true);
  assert.equal(formHasEntries({ ...blank, datePurchased: '2025-01-02' }), true);
  assert.equal(formHasEntries({ ...blank, premium: '3.5' }), true);
  assert.equal(formHasEntries({ ...blank, premium: '' }), false);
  assert.equal(formHasEntries({ ...blank, costBasis: '100' }), true);
  assert.equal(formHasEntries({ ...blank, spotPrice: '76.12' }), false);
  assert.equal(formHasEntries({ ...blank, spotPrice: '0' }), false);
  assert.equal(formHasEntries({ ...blank, source: 'APMEX' }), true);
  assert.equal(formHasEntries(null), false);
});

test('a letter run into a digit and a whole number before a fraction character still match', () => {
  assert.equal(matchName('Eagle2024'), matchName('Eagle 2024'));
  assert.equal(matchName('1\u00BD oz Gold Eagle'), matchName('1 1/2 oz Gold Eagle'));
  assert.notEqual(matchName('1\u00BD oz Gold Eagle'), matchName('11/2 oz Gold Eagle'));
  assert.equal(matchName('American Eagle\u2122'), matchName('American Eagle'));
  assert.equal(matchName('Maple\u00AE 1oz'), 'maple 1 oz');
});

test('names in other scripts keep their letters, so different ones never match on weight alone', () => {
  assert.notEqual(matchName('\u718A\u732B 1oz'), matchName('\u91D1\u6761 1oz'));
  assert.equal(matchName('\u718A\u732B 1oz'), matchName('\u718A\u732B 1 oz'));
  assert.notEqual(matchName('\u0421\u0435\u0440\u0435\u0431\u0440\u043E 1oz'), '1 oz');
  const panda = { id: 1, metal: 'gold', productName: '\u718A\u732B 1oz', ozt: 1, quantity: 2 };
  assert.equal(duplicateHoldings({ productName: '\u91D1\u6761 1oz' }, [panda]), null);
  assert.equal(duplicateHoldings({ productName: '\u718A\u732B 1 oz' }, [panda]).units, 2);
});

test('a quantity stored with commas still counts its units', () => {
  const got = duplicateHoldings({ productName: 'American Silver Eagle' }, [
    { id: 1, productName: 'American Silver Eagle', ozt: 1, quantity: '1,000' },
    { id: 2, productName: 'American Silver Eagle', ozt: 1, quantity: 5 },
    { id: 3, productName: 'American Silver Eagle', ozt: 1, quantity: 'abc' },
  ]);
  assert.equal(got.units, 1005);
});

test('a spot someone typed counts as an entry and the form\'s own fill does not', () => {
  const blank = { productName: 'American Silver Eagle', ozt: '1', source: '', datePurchased: '', timePurchased: '', quantity: '', unitPrice: '', taxes: '', shipping: '', spotPrice: '76.12', premium: '0', costBasis: '' };
  assert.equal(formHasEntries(blank), false);
  assert.equal(formHasEntries(blank, { spotTyped: false }), false);
  assert.equal(formHasEntries(blank, { spotTyped: true }), true);
  assert.equal(formHasEntries({ ...blank, spotPrice: '' }, { spotTyped: true }), false);
  assert.equal(formHasEntries({ ...blank, spotPrice: '0' }, { spotTyped: true }), false);
});

test('the add form works the match out once per name, weight, metal or stack change and reads it to a screen reader', () => {
  const app = readFileSync(new URL('../../App.js', import.meta.url), 'utf8');
  assert.match(app, /const addFormDup = useMemo\(\(\) => \{\s*if \(!showAddModal \|\| editingItem\) return null;/);
  assert.match(app, /const note = duplicateNote\(addFormDup\);\s*const t = setTimeout\(\(\) => AccessibilityInfo\.announceForAccessibility\(note\), 600\);/);
  assert.match(app, /formHasEntries\(form, \{ spotTyped: spotTypedRef\.current \}\)/);
  assert.match(app, /Alert\.alert\('Your stack just updated'/);
});

test('names in more scripts keep their letters and split from a weight run into them', () => {
  assert.notEqual(matchName('\uACE8\uB4DC 1oz'), matchName('\uC2E4\uBC84 1oz'));
  assert.notEqual(matchName('\u0938\u094B\u0928\u093E 1oz'), '1 oz');
  assert.equal(matchName('\u91D1\u67611oz'), matchName('\u91D1\u6761 1oz'));
  assert.equal(matchName('\u041F\u0430\u043D\u0434\u04301oz'), matchName('\u041F\u0430\u043D\u0434\u0430 1oz'));
  assert.equal(matchName('1,000 oz Silver Bar'), matchName('1000 oz Silver Bar'));
  assert.equal(matchName('1/10oz'), '1/10 oz');
  assert.equal(matchName('Maple 2.5g'), 'maple 2.5 g');
});

test('names in any script keep their letters, so different ones never match on weight alone', () => {
  // Tamil, Bengali, Georgian, Armenian, Ethiopic and Sinhala
  assert.notEqual(matchName('\u0BA4\u0B99\u0BCD\u0B95\u0BAE\u0BCD 1oz'), matchName('\u0BB5\u0BC6\u0BB3\u0BCD\u0BB3\u0BBF 1oz'));
  assert.notEqual(matchName('\u09B8\u09CB\u09A8\u09BE 1oz'), '1 oz');
  assert.notEqual(matchName('\u10DD\u10E5\u10E0\u10DD 1oz'), matchName('\u10D5\u10D4\u10E0\u10EA\u10EE\u10DA\u10D8 1oz'));
  assert.notEqual(matchName('\u0578\u057D\u056F\u056B 1oz'), '1 oz');
  assert.notEqual(matchName('\u12C8\u122D\u1245 1oz'), '1 oz');
  assert.notEqual(matchName('\u0DBB\u0DB1\u0DCA 1oz'), '1 oz');
  assert.equal(matchName('\u0BA4\u0B99\u0BCD\u0B95\u0BAE\u0BCD1oz'), matchName('\u0BA4\u0B99\u0BCD\u0B95\u0BAE\u0BCD 1 oz'));
  const tamil = { id: 1, productName: '\u0BA4\u0B99\u0BCD\u0B95\u0BAE\u0BCD 1oz', ozt: 1, quantity: 3 };
  assert.equal(duplicateHoldings({ productName: '\u0BB5\u0BC6\u0BB3\u0BCD\u0BB3\u0BBF 1oz' }, [tamil]), null);
});

test('different emoji keep names apart, and a joiner or variation selector changes nothing', () => {
  assert.notEqual(matchName('\u{1F985} 1oz'), matchName('\u{1F43B} 1oz'));
  assert.equal(matchName('\u{1F985}1oz'), matchName('\u{1F985} 1 oz'));
  assert.equal(matchName('\u2764\uFE0F Bar'), matchName('\u2764 Bar'));
  assert.equal(matchName('Silver\u200BEagle'), matchName('SilverEagle'));
  const eagleEmoji = { id: 1, productName: '\u{1F985} 1oz', ozt: 1, quantity: 2 };
  assert.equal(duplicateHoldings({ productName: '\u{1F43B} 1oz' }, [eagleEmoji]), null);
});

test('punctuation and everyday symbols in any script split words', () => {
  assert.equal(matchName('Silver\u2013Eagle \u25CF 1oz'), matchName('silver eagle 1 oz'));
  assert.equal(matchName('\u201CEagle\u201D \u00D7 20'), 'eagle 20');
  assert.equal(matchName('\u0630\u0647\u0628\u060C 1oz'), matchName('\u0630\u0647\u0628 1 oz'));
  assert.equal(matchName('\u91D1\u6761\u3001\u718A\u732B'), matchName('\u91D1\u6761 \u718A\u732B'));
  assert.equal(matchName('\u0938\u094B\u0928\u093E\u0964 1oz'), matchName('\u0938\u094B\u0928\u093E 1oz'));
  assert.equal(matchName('$50 Gold Eagle'), '50 gold eagle');
  assert.equal(matchName('1/10 oz'), '1/10 oz');
  assert.equal(matchName('2.5 g'), '2.5 g');
});

test('Arabic and Hebrew names match with or without their vowel marks and tatweel', () => {
  // \u0630\u0647\u0628 is dhahab, gold, written plain, with harakat and with a tatweel
  assert.equal(matchName('\u0630\u064E\u0647\u064E\u0628 1oz'), matchName('\u0630\u0647\u0628 1oz'));
  assert.equal(matchName('\u0630\u0647\u0640\u0640\u0628 1oz'), matchName('\u0630\u0647\u0628 1oz'));
  assert.notEqual(matchName('\u0630\u0647\u0628 1oz'), matchName('\u0641\u0636\u0629 1oz'));
  // zahav, gold, with and without niqqud
  assert.equal(matchName('\u05D6\u05B8\u05D4\u05B8\u05D1 1oz'), matchName('\u05D6\u05D4\u05D1 1oz'));
  // Devanagari vowel signs are letters, so sona and soni stay apart
  assert.notEqual(matchName('\u0938\u094B\u0928\u093E 1oz'), matchName('\u0938\u094B\u0928\u0940 1oz'));
});

test('a spot the form filled itself never counts as typed, even after the date clears', () => {
  const app = readFileSync(new URL('../../App.js', import.meta.url), 'utf8');
  assert.match(app, /const spotTypedRef = useRef\(false\);/);
  assert.match(app, /onChangeText=\{v => \{ spotLookupGate\.current\.keepSpot\(v\); spotTypedRef\.current = true;/);
  // Every write of the spot the form makes itself clears the typed flag first
  const fills = [...app.matchAll(/setForm\((?:prev|p) => (?:\(\{ \.\.\.(?:prev|p), spotPrice: (?!v \})|applyTodaysValue\()/g)];
  assert.ok(fills.length >= 8);
  for (const m of fills) {
    assert.match(app.slice(Math.max(0, m.index - 60), m.index), /spotTypedRef\.current = false;\s*$/);
  }
  // A whole new form clears it too
  for (const m of app.matchAll(/\n    setForm\(\{\n/g)) {
    assert.match(app.slice(m.index - 40, m.index), /spotTypedRef\.current = false;$/);
  }
  // The date handler leaves the flag alone, so clearing a date can't make a filled spot count as typed
  const date = app.slice(app.indexOf('const handleDateChange'), app.indexOf('const handleTimeChange'));
  assert.ok(!/spotTypedRef\.current = true/.test(date));
});

test('a name that is a symbol and a weight never matches the weight alone', () => {
  for (const sym of ['\u2B50', '\u2615', '\u26A1', '\u2609', '\u263D', '\u2605\u2605\u2605']) {
    assert.notEqual(matchName(`${sym} 1oz`), '1 oz');
    const held = { id: 1, productName: '1 oz', ozt: 1, quantity: 1 };
    assert.equal(duplicateHoldings({ productName: `${sym} 1oz` }, [held]), null);
  }
});

test('Arabic hamza forms stay apart, and a soft hyphen, a modifier apostrophe or a control character changes nothing', () => {
  assert.notEqual(matchName('\u0623\u0633\u062F 1oz'), matchName('\u0627\u0633\u062F 1oz'));
  assert.notEqual(matchName('\u0626 1oz'), matchName('\u064A 1oz'));
  assert.equal(matchName('Ea\u00ADgle'), 'eagle');
  assert.equal(matchName('Kookaburra\u02BCs'), matchName("Kookaburra's"));
  assert.equal(matchName('\u0001Eagle\u0002'), 'eagle');
});

test('emoji that sit inside the punctuation, arrow and shape blocks keep a name apart from its weight', () => {
  const held = { id: 1, productName: '1 oz', ozt: 1, quantity: 1 };
  const emoji = ['\u203C', '\u2049', '\u2194', '\u2195', '\u2196', '\u2197', '\u2198', '\u2199', '\u21A9', '\u21AA',
    '\u25AA', '\u25AB', '\u25B6', '\u25C0', '\u25FB', '\u25FC', '\u25FD', '\u25FE', '\u3030', '\u303D'];
  for (const e of emoji) {
    for (const name of [`${e} 1oz`, `${e}\uFE0F 1 oz`, `${e}1oz`]) {
      assert.notEqual(matchName(name), '1 oz', name);
      assert.equal(duplicateHoldings({ productName: name }, [held]), null, name);
    }
  }
  assert.equal(matchName('\u25B6\uFE0F 1oz'), matchName('\u25B6 1 oz'));
  // Their neighbors in the same blocks still split words
  assert.equal(matchName('Eagle\u2192 1oz'), 'eagle 1 oz');
  assert.equal(matchName('Eagle \u25A0 1oz'), 'eagle 1 oz');
  assert.equal(matchName('Eagle\u203B1oz'), 'eagle 1 oz');
  // The copyright sign drops like the trademark signs
  assert.equal(matchName('Eagle\u00A9 1oz'), matchName('Eagle 1oz'));
  assert.equal(matchName('Eagle\u00A9\u2122\u00AE'), 'eagle');
});

test('a zero width character beside a fraction or decimal never splits the number', () => {
  for (const z of ['\u200B', '\u200C', '\u200D', '\u2060', '\uFEFF', '\u00AD', '\uFE0F']) {
    assert.equal(matchName(`1${z}/10 oz`), '1/10 oz', JSON.stringify(z));
    assert.equal(matchName(`1/${z}10 oz`), '1/10 oz', JSON.stringify(z));
    assert.equal(matchName(`2${z}.5 g`), '2.5 g', JSON.stringify(z));
    assert.equal(matchName(`2.${z}5 g`), '2.5 g', JSON.stringify(z));
    assert.equal(matchName(`1${z}\u00BD oz`), '1 1/2 oz', JSON.stringify(z));
    assert.equal(matchName(`1${z}\u2044${z}10 oz`), '1/10 oz', JSON.stringify(z));
    assert.equal(matchName(`1${z},000 oz`), '1000 oz', JSON.stringify(z));
  }
  const tenth = { id: 1, productName: '1/10 oz Gold Eagle', ozt: 0.1, quantity: 1 };
  assert.ok(duplicateHoldings({ productName: '1/\u200B10 oz Gold Eagle' }, [tenth]));
  const one = { id: 2, productName: '1 10 oz Gold Eagle', ozt: 1, quantity: 1 };
  assert.equal(duplicateHoldings({ productName: '1/\u200B10 oz Gold Eagle' }, [one]), null);
});

test('a middle dot or an Arabic decimal separator between digits reads as a decimal dot', () => {
  assert.equal(matchName('1\u00B75 g Bar'), '1.5 g bar');
  assert.equal(matchName('1\u066B5 g Bar'), '1.5 g bar');
  assert.notEqual(matchName('1\u066B5 g Bar'), matchName('1 5 g Bar'));
  assert.notEqual(matchName('1\u00B75 g Bar'), matchName('15 g Bar'));
  // Away from digits they still split words
  assert.equal(matchName('Gold\u00B7Bar'), 'gold bar');
  assert.equal(matchName('Gold \u00B7 1oz'), 'gold 1 oz');
});

test('the double exclamation and exclamation question emoji stay apart from each other and from punctuation', () => {
  assert.notEqual(matchName('\u203C 1oz'), matchName('\u2049 1oz'));
  assert.notEqual(matchName('\u203C 1oz'), matchName('!! 1oz'));
  assert.equal(matchName('\u203C\uFE0F 1oz'), matchName('\u203C 1 oz'));
});

test('direction marks, a combining mark, a year before a middle dot and typed private use characters', () => {
  for (const m of ['\u200E', '\u200F', '\u061C', '\u202A', '\u202C', '\u2066', '\u2069']) {
    assert.equal(matchName(`1${m}/10 oz Gold Eagle`), '1/10 oz gold eagle', JSON.stringify(m));
  }
  assert.equal(matchName('1\u0301\u00BD oz'), '1 1/2 oz');
  assert.equal(matchName('2024\u00B71oz'), '2024 1 oz');
  assert.equal(matchName('1\u00B725 g'), '1.25 g');
  assert.equal(matchName('100\u00B75 g'), '100.5 g');
  assert.equal(matchName('1\u066C000 oz'), '1000 oz');
  assert.notEqual(matchName('\uE000 1oz'), matchName('\u203C 1oz'));
  assert.notEqual(matchName('\uE001 1oz'), matchName('\u2049 1oz'));
  // A legal sign alone is the one symbol that reads as nothing
  assert.equal(matchName('\u00A9 1oz'), '1 oz');
});

test('a middle dot after a number grouped with thousands commas reads as a decimal dot', () => {
  assert.equal(matchName('1,000\u00B75 g Bar'), '1000.5 g bar');
  assert.equal(matchName('1,000\u00B75 g Bar'), matchName('1000.5 g Bar'));
  assert.equal(matchName('1\u066C000\u00B75 g'), '1000.5 g');
  assert.equal(matchName('12,345,678\u00B79 g'), '12345678.9 g');
  assert.notEqual(matchName('1,000\u00B75 g Bar'), matchName('1000 5 g Bar'));
  // An ungrouped run of four digits or more still breaks, as before.
  assert.equal(matchName('2024\u00B71oz'), '2024 1 oz');
  assert.equal(matchName('1,0000\u00B75 g'), '1 0000 5 g');
  // A comma that isn't a thousands group leaves the dot to the last group.
  assert.equal(matchName('12,34\u00B75 g'), '12 34.5 g');
});
