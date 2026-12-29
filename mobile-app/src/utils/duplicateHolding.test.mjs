import { test } from 'node:test';
import assert from 'node:assert/strict';
import { appAst, findAll, dotted, isCallTo, stringValue, isAssignment, declaratorsOf, statementIn, enclosingFunction, jsxAttr, returnedExpression, objectHasKey } from './appAst.mjs';
import { formAfterTodaysValueChange } from './todaysValue.js';
import { formAfterMetalChange, applyQuickPick } from './quickPicks.js';
import { formAfterPriceChange, formWithTypedPremium } from './spotSave.js';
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
  const ast = appAst();
  const imp = ast.program.body.find(s => s.type === 'ImportDeclaration' && s.source.value === './src/utils/duplicateHolding');
  assert.ok(imp, 'App.js imports the duplicate check');
  const names = imp.specifiers.map(s => s.imported?.name);
  for (const name of ['duplicateHoldings', 'duplicateNote', 'formHasEntries']) assert.ok(names.includes(name), name);

  // The notice reads the memo and draws only behind !editingItem
  const dups = declaratorsOf(ast, 'dup').filter(({ node }) => dotted(node.init) === 'addFormDup');
  assert.equal(dups.length, 1);
  const { parents } = dups[0];
  const iife = enclosingFunction(parents);
  const call = parents[parents.indexOf(iife) - 1];
  assert.equal(call.type, 'CallExpression');
  assert.equal(call.callee, iife);
  const gate = parents[parents.indexOf(call) - 1];
  assert.equal(gate.type, 'LogicalExpression');
  assert.equal(gate.operator, '&&');
  assert.equal(gate.right, call);
  assert.equal(gate.left.type, 'UnaryExpression');
  assert.equal(gate.left.operator, '!');
  assert.equal(dotted(gate.left.argument), 'editingItem');

  // Opening the holding clears and closes the form, then opens its detail view
  const opens = findAll(iife, n => isCallTo(n, 'viewItemDetail'));
  assert.equal(opens.length, 1);
  assert.deepEqual(opens[0].node.arguments.map(dotted), ['held', 'heldMetal']);
  const at = statementIn(opens[0].node, opens[0].parents);
  assert.ok(at && at.index >= 2);
  assert.ok(isCallTo(at.body[at.index - 2].expression, 'resetForm'));
  const close = at.body[at.index - 1].expression;
  assert.ok(isCallTo(close, 'setShowAddModal'));
  assert.equal(close.arguments[0].value, false);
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
  const ast = appAst();
  const memos = declaratorsOf(ast, 'addFormDup');
  assert.equal(memos.length, 1);
  const memo = memos[0].node.init;
  assert.ok(isCallTo(memo, 'useMemo'));
  const first = memo.arguments[0].body.body[0];
  assert.equal(first.type, 'IfStatement');
  assert.equal(first.test.type, 'LogicalExpression');
  assert.equal(first.test.operator, '||');
  assert.equal(first.test.left.operator, '!');
  assert.equal(dotted(first.test.left.argument), 'showAddModal');
  assert.equal(dotted(first.test.right), 'editingItem');
  const bail = first.consequent.type === 'BlockStatement' ? first.consequent.body[0] : first.consequent;
  assert.equal(bail.type, 'ReturnStatement');
  assert.equal(bail.argument.type, 'NullLiteral');
  const deps = memo.arguments[1].elements.map(dotted);
  for (const dep of ['showAddModal', 'editingItem', 'form.productName', 'form.ozt', 'metalTab', 'silverItems', 'goldItems', 'platinumItems', 'palladiumItems']) {
    assert.ok(deps.includes(dep), dep);
  }

  // The note is read a beat after it appears, and the wait is cleared on cleanup
  const notes = declaratorsOf(ast, 'note').filter(({ node }) => isCallTo(node.init, 'duplicateNote') && dotted(node.init.arguments[0]) === 'addFormDup');
  assert.equal(notes.length, 1);
  const at = statementIn(notes[0].node, notes[0].parents);
  const timer = at.body[at.index + 1].declarations[0];
  assert.ok(isCallTo(timer.init, 'setTimeout'));
  const speak = returnedExpression(timer.init.arguments[0]);
  assert.ok(isCallTo(speak, 'AccessibilityInfo.announceForAccessibility'));
  assert.equal(dotted(speak.arguments[0]), 'note');
  assert.equal(timer.init.arguments[1].value, 600);
  const cleanup = returnedExpression(at.body[at.index + 2].argument);
  assert.ok(isCallTo(cleanup, 'clearTimeout'));
  const effect = enclosingFunction(notes[0].parents);
  assert.ok(findAll(ast, n => isCallTo(n, 'useEffect') && n.arguments[0] === effect).length === 1);

  // Leaving a typed form asks first, and a spot the user typed counts
  const asks = findAll(ast, n => isCallTo(n, 'formHasEntries'));
  assert.equal(asks.length, 1);
  const [formArg, opts] = asks[0].node.arguments;
  assert.equal(dotted(formArg), 'form');
  const spotTyped = opts.properties.find(p => p.key.name === 'spotTyped');
  assert.equal(dotted(spotTyped.value), 'spotTypedRef.current');

  // A stack that changed under the sheet stops the open and says why
  const stale = findAll(ast, n => isCallTo(n, 'Alert.alert') && stringValue(n.arguments[0]) === 'Your stack just updated');
  assert.equal(stale.length, 1);
  const guard = stale[0].parents.findLast(p => p.type === 'IfStatement');
  assert.equal(guard.test.operator, '!==');
  assert.equal(dotted(guard.test.left), 'stackGenRef.current');
  assert.equal(dotted(guard.test.right), 'drawnGen');
  assert.ok(guard.consequent.body.some(s => s.type === 'ReturnStatement'));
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
  const ast = appAst();
  const refs = declaratorsOf(ast, 'spotTypedRef');
  assert.equal(refs.length, 1);
  assert.ok(isCallTo(refs[0].node.init, 'useRef'));
  assert.equal(refs[0].node.init.arguments[0].value, false);

  // Only the Spot at Purchase field marks the spot as typed, before it sets it
  const typed = findAll(ast, n => n.type === 'ExpressionStatement' && isAssignment(n, 'spotTypedRef.current', true));
  assert.equal(typed.length, 1);
  const field = typed[0].parents.findLast(p => p.type === 'JSXOpeningElement');
  assert.equal(field.name.name, 'FloatingInput');
  assert.equal(jsxAttr(field, 'label'), 'Spot at Purchase');
  const onChange = jsxAttr(field, 'onChangeText');
  assert.equal(enclosingFunction(typed[0].parents), onChange);
  const steps = onChange.body.body;
  const markAt = steps.indexOf(typed[0].node);
  const setAt = steps.findIndex(s => isCallTo(s.expression, 'setForm'));
  assert.ok(markAt >= 0 && setAt > markAt);
  // The typed value also holds off a spot lookup still in flight, ahead of the set
  const value = onChange.params[0].name;
  const keepAt = steps.findIndex(s => isCallTo(s.expression, 'spotLookupGate.current.keepSpot') && dotted(s.expression.arguments[0]) === value);
  assert.ok(keepAt >= 0 && keepAt < setAt, 'the field calls keepSpot with its value before setForm');

  // Every other write of the spot clears the typed flag just before it. That
  // covers a whole new form, a spread that sets spotPrice and a helper that
  // fills it. Every setForm must be one of the shapes read here, so a new
  // shape fails until this test learns it rather than slipping past.
  const keepsSpot = new Set(['formAfterPriceChange', 'formAfterTodaysValueChange', 'formAfterMetalChange', 'applyQuickPick', 'formWithTypedPremium']);
  const writesSpot = (arg, line) => {
    if (arg?.type === 'ObjectExpression') return true;
    const isFn = arg?.type === 'ArrowFunctionExpression' || arg?.type === 'FunctionExpression';
    assert.ok(isFn, `setForm at line ${line} takes an object or an updater`);
    // A block body reads only as a lone return, so a return inside an if can't hide
    if (arg.body.type === 'BlockStatement') {
      assert.ok(arg.body.body.length === 1 && arg.body.body[0].type === 'ReturnStatement', `setForm at line ${line} has a shape this test can't read`);
    }
    const out = returnedExpression(arg);
    if (out?.type === 'ObjectExpression') {
      const param = arg.params[0]?.type === 'Identifier' ? arg.params[0].name : null;
      for (const pr of out.properties) {
        assert.ok(!pr.computed, `setForm at line ${line} has no computed key`);
        // Only the previous form may be spread in, so a conditional spread can't slip a spot past
        if (pr.type === 'SpreadElement') assert.ok(param && dotted(pr.argument) === param, `setForm at line ${line} spreads only the previous form`);
      }
      return objectHasKey(out, 'spotPrice');
    }
    if (out?.type === 'CallExpression' && out.callee.type === 'Identifier') {
      if (out.callee.name === 'applyTodaysValue') return true;
      assert.ok(keepsSpot.has(out.callee.name), `setForm at line ${line} runs ${out.callee.name}, which the helper test below must check`);
      return false;
    }
    assert.fail(`setForm at line ${line} has a shape this test can't read`);
  };
  const fills = findAll(ast, n => isCallTo(n, 'setForm') && writesSpot(n.arguments[0], n.loc.start.line));
  assert.ok(fills.length >= 13, `found ${fills.length}`);
  let fromField = 0;
  for (const { node, parents } of fills) {
    const at = statementIn(node, parents);
    assert.ok(at && at.statement.expression === node, `setForm at line ${node.loc.start.line} is its own statement`);
    const before = at.body[at.index - 1];
    if (at.body === steps) { fromField += 1; continue; }
    assert.ok(isAssignment(before, 'spotTypedRef.current', false), `setForm at line ${node.loc.start.line} clears the typed flag first`);
  }
  assert.equal(fromField, 1);

  // The date handler leaves the flag alone, so clearing a date can't make a filled spot count as typed
  const dates = declaratorsOf(ast, 'handleDateChange');
  assert.equal(dates.length, 1);
  assert.equal(findAll(dates[0].node, n => n.type === 'AssignmentExpression' && dotted(n.left) === 'spotTypedRef.current'
    && !(n.operator === '=' && n.right.type === 'BooleanLiteral' && n.right.value === false)).length, 0);
});

test('the form helpers setForm runs leave a typed spot as it was', () => {
  const ast = appAst();
  const helpers = new Set();
  for (const { node } of findAll(ast, n => isCallTo(n, 'setForm'))) {
    const out = returnedExpression(node.arguments[0]);
    if (out?.type === 'CallExpression' && out.callee.type === 'Identifier') helpers.add(out.callee.name);
  }
  helpers.delete('applyTodaysValue');
  const known = { formAfterPriceChange, formAfterTodaysValueChange, formAfterMetalChange, applyQuickPick, formWithTypedPremium };
  for (const name of helpers) assert.ok(known[name], `${name} is checked here`);
  const form = { productName: 'American Silver Eagle', ozt: '1', quantity: '2', unitPrice: '80', spotPrice: '76.12', premium: '3.88', costBasis: '' };
  assert.equal(formAfterPriceChange(form).spotPrice, '76.12');
  assert.equal(formAfterTodaysValueChange({ ...form, todaysValueFor: { metal: 'gold', ozt: '1', value: '80' } }, 'silver', '2026-12-29').spotPrice, '76.12');
  assert.equal(formAfterMetalChange(form, 'silver').spotPrice, '76.12');
  assert.equal(applyQuickPick(form, { productName: 'Canadian Silver Maple Leaf', ozt: 1 }).spotPrice, '76.12');
  assert.equal(formWithTypedPremium(form, '5').spotPrice, '76.12');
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
