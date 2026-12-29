// Test helpers that read App.js as a syntax tree, so a wiring test checks
// what the code does rather than how it happens to be spaced or quoted.
// Only tests import this. It isn't a test file itself, so node --test
// doesn't run it.
import { readFileSync } from 'node:fs';
import { parse } from '@babel/parser';

let cached = null;

/** App.js parsed once per test process. */
export function appAst() {
  if (!cached) {
    const source = readFileSync(new URL('../../App.js', import.meta.url), 'utf8');
    cached = parse(source, { sourceType: 'module', plugins: ['jsx', 'flow'] });
  }
  return cached;
}

/**
 * Every node under root, depth first, each with the chain of nodes above it
 * (nearest last). Comments and position data are skipped.
 */
export function* walk(root, parents = []) {
  if (!root || typeof root.type !== 'string') return;
  yield { node: root, parents };
  const down = [...parents, root];
  for (const key of Object.keys(root)) {
    if (key === 'loc' || key === 'start' || key === 'end' || key === 'extra'
      || key === 'leadingComments' || key === 'trailingComments' || key === 'innerComments') continue;
    const value = root[key];
    if (Array.isArray(value)) {
      for (const child of value) yield* walk(child, down);
    } else if (value && typeof value.type === 'string') {
      yield* walk(value, down);
    }
  }
}

/** Every node under root that passes test. */
export function findAll(root, test) {
  const out = [];
  for (const hit of walk(root)) if (test(hit.node, hit.parents)) out.push(hit);
  return out;
}

/** The dotted name of an identifier or a plain member chain, else null. */
export function dotted(node) {
  if (!node) return null;
  if (node.type === 'Identifier') return node.name;
  if (node.type === 'ThisExpression') return 'this';
  if (node.type === 'MemberExpression' && !node.computed && node.property.type === 'Identifier') {
    const head = dotted(node.object);
    return head ? `${head}.${node.property.name}` : null;
  }
  return null;
}

/** Whether node is a call to the dotted name given. */
export function isCallTo(node, name) {
  return node?.type === 'CallExpression' && dotted(node.callee) === name;
}

/** The value of a string literal, or of a template literal with no ${}. */
export function stringValue(node) {
  if (node?.type === 'StringLiteral') return node.value;
  if (node?.type === 'TemplateLiteral' && node.expressions.length === 0) return node.quasis[0].value.cooked;
  return undefined;
}

/** Whether a statement is target = value, value being true, false or a name. */
export function isAssignment(stmt, target, value) {
  if (stmt?.type !== 'ExpressionStatement') return false;
  const e = stmt.expression;
  if (e.type !== 'AssignmentExpression' || e.operator !== '=' || dotted(e.left) !== target) return false;
  if (typeof value === 'boolean') return e.right.type === 'BooleanLiteral' && e.right.value === value;
  return dotted(e.right) === value;
}

/** The const, let or var declarator naming name, anywhere under root. */
export function declaratorsOf(root, name) {
  return findAll(root, n => n.type === 'VariableDeclarator' && n.id.type === 'Identifier' && n.id.name === name);
}

/**
 * The statement a node sits in and the block list holding it, so a test can
 * look at what runs just before it. Null when the node isn't in a block, as
 * in an arrow with an expression body.
 */
export function statementIn(node, parents) {
  const chain = [...parents, node];
  for (let i = chain.length - 1; i > 0; i -= 1) {
    const holder = chain[i - 1];
    const body = holder.type === 'BlockStatement' || holder.type === 'Program' ? holder.body
      : holder.type === 'SwitchCase' ? holder.consequent : null;
    if (body) {
      const index = body.indexOf(chain[i]);
      if (index >= 0) return { statement: chain[i], body, index };
    }
    // A function boundary ends the search, so a node in an arrow with an
    // expression body never borrows a statement from the code around it
    if (/Function/.test(holder.type)) return null;
  }
  return null;
}

/** The nearest function above a node, or null. */
export function enclosingFunction(parents) {
  for (let i = parents.length - 1; i >= 0; i -= 1) {
    const t = parents[i].type;
    if (t === 'ArrowFunctionExpression' || t === 'FunctionExpression' || t === 'FunctionDeclaration') return parents[i];
  }
  return null;
}

/** The value expression a JSX attribute carries, or a string for a plain one. */
export function jsxAttr(opening, name) {
  const attr = opening.attributes.find(a => a.type === 'JSXAttribute' && a.name.name === name);
  if (!attr) return undefined;
  if (!attr.value) return true;
  if (attr.value.type === 'StringLiteral') return attr.value.value;
  if (attr.value.type === 'JSXExpressionContainer') return attr.value.expression;
  return undefined;
}

/** The expression a function returns, from an expression body or its single return. */
export function returnedExpression(fn) {
  const t = fn?.type;
  if (t !== 'ArrowFunctionExpression' && t !== 'FunctionExpression' && t !== 'FunctionDeclaration') return null;
  if (fn.body.type !== 'BlockStatement') return fn.body;
  const rets = fn.body.body.filter(s => s.type === 'ReturnStatement');
  return rets.length === 1 ? rets[0].argument : null;
}

/** Whether an object literal sets the key given, spread entries ignored. */
export function objectHasKey(obj, key) {
  return obj?.type === 'ObjectExpression' && obj.properties.some(p => p.type === 'ObjectProperty'
    && !p.computed && ((p.key.type === 'Identifier' && p.key.name === key) || stringValue(p.key) === key));
}
