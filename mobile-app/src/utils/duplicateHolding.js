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

// Characters that split words in a product name: ASCII and Latin-1
// punctuation, spaces and symbols, the other scripts' punctuation, general
// punctuation, currency signs, the arrow, math, box and shape blocks, and
// the CJK and half or full width punctuation NFKD leaves. \u0001 and
// \u0002 are skipped, since matchName holds a fraction slash and a decimal
// dot in them. Every character not listed here is part of a word, emoji
// and the symbols from \u2600 to \u27BF and \u2B50 included, so a name
// that is a symbol and a weight never matches the weight alone. The emoji
// that sit inside those blocks are left out of them for the same reason:
// \u203C \u2049, the arrows \u2194 to \u2199, \u21A9 and \u21AA, the
// squares and play buttons \u25AA \u25AB \u25B6 \u25C0 \u25FB to \u25FE,
// and \u3030 \u303D. NFKD would turn \u203C and \u2049 into !! and ?!, so
// matchName holds them in the private use characters \uE000 and \uE001
// first, which stay letters here. The copyright sign drops with the
// trademark signs in matchName instead.
const WORD_BREAKS = new RegExp('[' + [
  '\\u0000\\u0003-\\u002F\\u003A-\\u0040\\u005B-\\u0060\\u007B-\\u00BF\\u00D7\\u00F7',
  '\\u02BC\\u02C2-\\u02C5\\u02D2-\\u02DF\\u037E\\u0387',
  '\\u055A-\\u055F\\u0589\\u058A\\u05BE\\u05C0\\u05C3\\u05C6\\u05F3\\u05F4',
  '\\u0600-\\u060F\\u061B-\\u061F\\u066A-\\u066D\\u06D4\\u06DD\\u06DE\\u06E9',
  '\\u0964\\u0965\\u0970\\u0DF4\\u0E3F\\u0E4F\\u0E5A\\u0E5B\\u10FB\\u104A\\u104B',
  '\\u1360-\\u1368\\u166E\\u17D4-\\u17DB\\u1800-\\u180A',
  '\\u2000-\\u203B\\u203D-\\u2048\\u204A-\\u206F\\u20A0-\\u20CF',
  '\\u2190-\\u2193\\u219A-\\u21A8\\u21AB-\\u22FF',
  '\\u2500-\\u25A9\\u25AC-\\u25B5\\u25B7-\\u25BF\\u25C1-\\u25FA\\u25FF\\u2E00-\\u2E7F',
  '\\u3000-\\u3004\\u3008-\\u3020\\u303E\\u303F\\u30FB',
  '\\uFE10-\\uFE19\\uFE30-\\uFE6F\\uFF01-\\uFF0F\\uFF1A-\\uFF20\\uFF3B-\\uFF40\\uFF5B-\\uFF65\\uFFE0-\\uFFEE\\uFFF0-\\uFFFF',
].join('') + ']+', 'g');

// Characters that drop without a space: zero width spaces and joiners, the
// direction marks and embeds iOS adds around mixed scripts, the word joiner, the soft hyphen, the byte order mark, emoji variation
// selectors, Arabic's tatweel and vowel marks and Hebrew's points. Arabic's
// maddah and hamza (\u0653 to \u0655) stay, so \u0623 never folds into \u0627.
const SILENT = /[\u00AD\u200B-\u200F\u202A-\u202E\u2060\u2066-\u2069\u061C\uFEFF\uFE00-\uFE0F\u0610-\u061A\u0640\u064B-\u0652\u0656-\u065F\u0670\u06D6-\u06DC\u06DF-\u06E4\u06E7\u06E8\u06EA-\u06ED\u0591-\u05BD\u05BF\u05C1\u05C2\u05C4\u05C5\u05C7]/g;

/**
 * A product name reduced for matching: lower case, accents dropped and every
 * run of other characters one space, so "American  Silver-Eagle" matches
 * "american silver eagle", and "1oz" matches "1 oz". A slash or a dot
 * between digits stays, so "1/10 oz" never matches "1 10 oz" or "1 oz", and
 * "½ oz" reads as "1/2 oz". A whole number run into a fraction character
 * keeps its space, so "1½ oz" reads as "1 1/2 oz" and never "11/2 oz". A
 * letter run into a digit gets a space too, so "Eagle2024" matches "Eagle
 * 2024". Only punctuation, spaces and the everyday symbols (currency, math,
 * arrows, boxes, shapes) split words, and every other character stays, so
 * two names that differ in any script, or in an emoji, never reduce to the
 * same weight alone. Arabic's tatweel and vowel marks drop, as Hebrew's
 * points do, the way Latin accents drop. Joiners and emoji variation
 * selectors drop without a space, before and after NFKD, so one beside a
 * fraction slash, a decimal dot or a fraction character never splits the
 * number. The trademark, registered and copyright signs drop, so "Eagle™"
 * matches "Eagle". A middle dot or Arabic decimal separator between digits
 * reads as a decimal dot, so "1·5 g" and "1\u066B5 g" match "1.5 g". A middle
 * dot after four digits or more stays a word break, so "2024·1oz" reads as
 * "2024 1 oz", but one after a number grouped with thousands commas is a
 * decimal dot, so "1,000·5 g" reads as "1000.5 g". A thousands comma or
 * Arabic thousands sign in a number drops, so "1,000 oz" matches "1000 oz".
 * The copyright, registered and trademark
 * signs are the one exception to a symbol keeping a name apart, so "© 1oz"
 * still reads as "1 oz", since a name made only of a legal sign isn't a real
 * product.
 */
export function matchName(name) {
  return String(name ?? '')
    .replace(/[\u0001\u0002\uE000\uE001]/g, ' ')
    .replace(/[\u00A9\u00AE\u2122]/g, ' ')
    .replace(SILENT, '')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\u203C/g, '\uE000')
    .replace(/\u2049/g, '\uE001')
    .replace(/(\d)(?=[\u00BC-\u00BE\u2150-\u215E])/g, '$1 ')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(SILENT, '')
    .replace(/\u2044/g, '/')
    .toLowerCase()
    .replace(/(\d)(?=[a-z])/g, '$1 ')
    .replace(/([a-z])(?=\d)/g, '$1 ')
    .replace(/(^|\D)(\d{1,3}(?:[,\u066C]\d{3})*)\u00B7(?=\d)/g, '$1$2\u0002')
    .replace(/(\d)[,\u066C](?=\d{3}(?!\d))/g, '$1')
    .replace(/(\d)\/(?=\d)/g, '$1\u0001')
    .replace(/(\d)[.\u066B](?=\d)/g, '$1\u0002')
    .replace(WORD_BREAKS, ' ')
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
