/**
 * TroyStack - what the Purchasing Power sheet and card show
 *
 * Troy's API sends the figures (the purchasing_power preview). This file
 * decides which rows show and how their numbers read, so every row shows a
 * number or is hidden, and every number reads the same way. Nothing here
 * imports React Native, so it runs under `node --test`.
 */

/**
 * 1971 annual averages, for the vs. 1971 card when the API sends no ratio.
 * Gold, London PM fix 1971 average, $40.80/oz. Silver, Handy & Harman 1971
 * average, $1.55/oz. Crude, EIA U.S. crude oil first purchase price 1971,
 * $3.39/barrel. Gasoline, EIA U.S. average retail regular 1971, $0.36/gallon.
 */
export const PRICES_1971 = Object.freeze({ gold: 40.8, silver: 1.55, oilBarrel: 3.39, gasGallon: 0.36 });
export const RATIOS_1971 = Object.freeze({
  goldOil: PRICES_1971.gold / PRICES_1971.oilBarrel,
  silverGas: PRICES_1971.silver / PRICES_1971.gasGallon,
});

function num(v) {
  const n = typeof v === 'string' ? Number(v.replace(/,/g, '')) : v;
  return typeof n === 'number' && Number.isFinite(n) && n > 0 ? n : null;
}

/**
 * One number style: commas, whole numbers from 100 up, at most one decimal
 * under that and no trailing .0. A missing, zero or bad value gives null.
 */
export function ppNumber(v) {
  const n = num(v);
  if (n == null) return null;
  const digits = n >= 100 ? 0 : 1;
  const s = n.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: digits });
  return s === '0' ? null : s;
}

function rows(list) {
  return list.map((r) => ({ ...r, value: ppNumber(r.raw) })).filter((r) => r.value != null).map(({ raw, ...r }) => r);
}

/** The sheet's sections, each with only the rows that have a number. */
export function ppSections(data) {
  if (!data) return [];
  const sections = [
    {
      key: 'stack',
      title: 'Your Stack Buys',
      subtitle: 'What your stack can actually purchase today',
      rows: rows([
        { icon: '🏠', label: 'Months of median US rent', short: 'months of rent', raw: data.stackMonthsOfRent },
        { icon: '⏱', label: 'Hours of median US labor', short: 'hours of labor', raw: data.stackHoursOfLabor },
      ]),
    },
    {
      key: 'gold',
      title: 'Per Ounce of Gold',
      rows: rows([
        { icon: '🏠', label: 'Months of median US rent', raw: data.goldPerMedianRent },
        { icon: '🛢', label: 'Barrels of crude oil', raw: data.goldPerBarrelOfOil },
      ]),
    },
    {
      key: 'silver',
      title: 'Per Ounce of Silver',
      rows: rows([
        { icon: '⛽', label: 'Gallons of gasoline', raw: data.silverPerGallonOfGas },
        { icon: '⏱', label: 'Hours of median US labor', raw: data.silverPerHoursOfLabor },
      ]),
    },
  ];
  return sections.filter((s) => s.rows.length > 0);
}

/**
 * The vs. 1971 lines. Each shows only when today's figure is there, and the
 * 1971 figure comes from the API or else the table above.
 */
export function pp1971(data) {
  if (!data) return [];
  const out = [];
  const goldToday = ppNumber(data.goldPerBarrelOfOil);
  if (goldToday) {
    out.push({
      key: 'goldOil',
      title: 'Gold vs. Oil',
      then: ppNumber(data.goldOilRatio1971) || ppNumber(RATIOS_1971.goldOil),
      fromTable: !ppNumber(data.goldOilRatio1971),
      today: goldToday,
      metal: 'gold',
      unit: 'barrels of oil',
    });
  }
  const silverToday = ppNumber(data.silverPerGallonOfGas);
  if (silverToday) {
    out.push({
      key: 'silverGas',
      title: 'Silver vs. Gasoline',
      then: ppNumber(data.silverGasRatio1971) || ppNumber(RATIOS_1971.silverGas),
      fromTable: !ppNumber(data.silverGasRatio1971),
      today: silverToday,
      metal: 'silver',
      unit: 'gallons of gas',
    });
  }
  return out;
}

export const PP_1971_NOTE = "Gold and silver didn't just keep up. They outperformed real goods since 1971.";
export const PP_1971_SOURCE = '1971 figures are annual averages: LBMA gold, Handy & Harman silver, EIA crude and gasoline.';

/** Whether the sheet has anything to show. */
export function ppHasAny(data) {
  return ppSections(data).length > 0 || pp1971(data).length > 0;
}

/** The rows for the small card inside Troy's reply. */
export function ppCardRows(data) {
  const stack = ppSections(data).find((s) => s.key === 'stack');
  return stack ? stack.rows : [];
}
