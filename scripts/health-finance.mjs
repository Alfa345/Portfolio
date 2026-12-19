import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

// Inputs use one currency and consistent periods. Null means missing or inapplicable.
export function calculateFinance(inputs) {
  const n = k => {
    const value = inputs[k];
    if (value == null) return null;
    if (!Number.isFinite(value)) throw new TypeError(`${k} must be a finite number or null`);
    if (!['netBurn', 'cogs'].includes(k) && value < 0) throw new RangeError(`${k} must be nonnegative`);
    if (['reachableShare', 'captureShare', 'followOnDilution'].includes(k) && value > 1) throw new RangeError(`${k} must be between 0 and 1`);
    return value;
  };
  const derive = (fn, ...keys) => {
    const values = keys.map(n);
    return values.includes(null) ? null : fn(...values);
  };
  const divide = (a, b) => a != null && b != null && b > 0 ? a / b : null;
  const revenueGrowthRatio = divide(n('revenue'), n('priorRevenue'));
  const arr = derive(m => 12 * m, 'recurringMonthlyRevenue');
  const enterpriseValue = derive((equity, debt, cash) => equity + debt - cash, 'equityValue', 'debt', 'cash');
  const tam = derive((buyers, price) => buyers * price, 'eligibleBuyers', 'annualPrice');
  const sam = tam == null || n('reachableShare') == null ? null : tam * n('reachableShare');
  const som = sam == null || n('captureShare') == null ? null : sam * n('captureShare');
  const ownership = derive((pre, round, check, dilution) => {
    if (check > round) throw new RangeError('investorCheck cannot exceed newPrimaryEquity');
    const atEntry = divide(check, pre + round);
    return atEntry == null ? null : atEntry * (1 - dilution);
  }, 'preMoney', 'newPrimaryEquity', 'investorCheck', 'followOnDilution');
  const proceeds = ownership == null || n('exitEquityValue') == null || inputs.simplePariPassu !== true ? null : ownership * n('exitEquityValue');
  return {
    arr, revenueGrowth: revenueGrowthRatio == null ? null : revenueGrowthRatio - 1,
    grossMargin: derive((rev, cogs) => divide(rev - cogs, rev), 'revenue', 'cogs'),
    runwayMonths: divide(n('unrestrictedCash'), n('netBurn')),
    enterpriseValue, evToArr: divide(enterpriseValue, arr), evToRevenue: divide(enterpriseValue, n('revenue')),
    tam, sam, som, ownership, proceeds, moic: divide(proceeds, n('investorCheck')),
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  if (!process.argv[2]) throw new Error('Usage: node scripts/health-finance.mjs <inputs.json>');
  const { currency, asOf, scenario, inputs } = JSON.parse(await readFile(process.argv[2], 'utf8'));
  if (!/^[A-Z]{3}$/.test(currency ?? '') || !/^\d{4}-\d{2}-\d{2}$/.test(asOf ?? '') || !scenario || !inputs || Array.isArray(inputs) || typeof inputs !== 'object') {
    throw new Error('Supply currency, asOf, scenario label, and inputs object');
  }
  console.log(JSON.stringify({ currency, asOf, scenario, metrics: calculateFinance(inputs) }, null, 2));
}
