/**
 * TroyStack - Already in your stack, on the add form
 *
 * Someone adding a coin they already hold often wants to see that holding
 * rather than start a second one by mistake. When a new purchase's product
 * name (and its weight, once typed) matches holdings of the same metal, the
 * add form says how many units the stack already has and offers to open the
 * newest of them. It never merges anything: a save still adds its own
 * purchase, so each price and date stays exact and the cost basis never
 * blends two lots. Nothing here imports React Native, so it runs under
 * `node --test`.
 */

// Shorter names, like "1 o" mid-typing, match too much to be worth a notice.
const MIN_NAME_LENGTH = 3;

/**
 * A product name reduced for matching: lower case, accents dropped and every
 * run of other characters one space, so "American  Silver-Eagle" matches
 * "american silver eagle", and "1oz" matches "1 oz". A slash or a dot
 * between digits stays, so "1/10 oz" never matches "1 10 oz" or "1 oz", and
 * "½ oz" reads as "1/2 oz". A whole number run into a fraction character
 * keeps its space, so "1½ oz" reads as "1 1/2 oz" and never "11/2 oz". A
 * letter run into a digit gets a space too, so "Eagle2024" matches "Eagle
 * 2024". Letters of other scripts stay, so two names in Chinese or Russian
 * that differ never reduce to the same weight alone. The trademark and
 * registered signs drop, so "Eagle™" matches "Eagle". A thousands comma in
 * a number drops, so "1,000 oz" matches "1000 oz".
 */
export function matchName(name) {
  return String(name ?? '')
    .replace(/[\u00AE\u2122]/g, ' ')
    .replace(/(\d)(?=[\u00BC-\u00BE\u2150-\u215E])/g, '$1 ')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\u2044/g, '/')
    .toLowerCase()
    .replace(/(\d)(?=[a-z])/g, '$1 ')
    .replace(/([a-z])(?=\d)/g, '$1 ')
    .replace(/(\d),(?=\d{3}(?!\d))/g, '$1')
    .replace(/(\d)\/(?=\d)/g, '$1\u0001')
    .replace(/(\d)\.(?=\d)/g, '$1\u0002')
    .replace(/[^a-z0-9\u0001\u0002\u00DF-\u00F6\u00F8-\u024F\u0370-\u03FF\u0400-\u052F\u0590-\u06FF\u0900-\u097F\u0E00-\u0E7F\u1100-\u11FF\u3040-\u30FF\u3130-\u318F\u3400-\u4DBF\u4E00-\u9FFF\uAC00-\uD7AF]+/g, ' ')
    .replace(/([^ 0-9\u0001\u0002])(?=\d)/g, '$1 ')
    .replace(/(\d)(?=[^ 0-9\u0001\u0002])/g, '$1 ')
    .replace(/\u0001/g, '/')
    .replace(/\u0002/g, '.')
    .trim();
}

/** Whether two weights per unit are the same, to a ten thousandth of an ounce. */
function sameOzt(a, b) {
  return Math.abs(a - b) < 0.00005;
}

/**
 * A holding's units. Saves store a number, but an older import or a restore
 * can carry a string like "1,000", which counts as 1000 here and not as 0.
 */
function unitsOf(quantity) {
  const n = Number(String(quantity ?? '').replace(/,/g, '').trim());
  return Number.isFinite(n) && n > 0 ? n : 0;
}

/** When a holding was bought, for picking the newest, or -Infinity with none. */
function boughtAt(item) {
  const t = Date.parse(item?.datePurchased || '');
  return Number.isFinite(t) ? t : -Infinity;
}

/**
 * The holdings of one metal a new purchase matches, or null with none. It
 * matches on the product name, and on the weight per unit too once one is
 * typed, so a 10 oz bar and a 1 oz bar of the same name stay apart. The
 * answer gives how many holdings match, the units they hold together and the
 * newest of them, which the form offers to open. Ties on date go to the one
 * added later.
 */
export function duplicateHoldings(form, items) {
  const name = matchName(form?.productName);
  if (name.length < MIN_NAME_LENGTH || !Array.isArray(items)) return null;
  const typedOzt = parseFloat(form?.ozt);
  const ozt = Number.isFinite(typedOzt) && typedOzt > 0 ? typedOzt : null;
  const matches = items.filter(item => item
    && matchName(item.productName) === name
    && (ozt === null || sameOzt(Number(item.ozt) || 0, ozt)));
  if (matches.length === 0) return null;
  const units = matches.reduce((sum, item) => sum + unitsOf(item.quantity), 0);
  const newest = matches.reduce((best, item) => (boughtAt(item) >= boughtAt(best) ? item : best));
  return { count: matches.length, units, newest };
}

/** The notice's words for a match from duplicateHoldings. */
export function duplicateNote({ count, units }) {
  const held = units > 0
    ? `You already hold ${units.toLocaleString('en-US')} of these`
    : 'This is already in your stack';
  const across = count > 1 ? ` across ${count} purchases` : '';
  return `${held}${across}. Saving adds this as its own purchase, so each price and date stays exact.`;
}

/**
 * Whether the add form holds anything typed past the name and weight, which
 * leaving it would lose. A quick pick's quantity of 1 and the default premium
 * of 0 count as blank. The spot at purchase counts only when spotTyped says
 * someone typed it, since the form fills it itself on a metal or date change.
 */
export function formHasEntries(form, { spotTyped = false } = {}) {
  if (!form) return false;
  const filled = v => String(v ?? '').trim() !== '';
  if (spotTyped && filled(form.spotPrice) && Number(form.spotPrice) !== 0) return true;
  if (['source', 'datePurchased', 'timePurchased', 'unitPrice', 'taxes', 'shipping', 'costBasis'].some(k => filled(form[k]))) return true;
  if (filled(form.premium) && String(form.premium).trim() !== '0') return true;
  return filled(form.quantity) && String(form.quantity).trim() !== '1';
}
