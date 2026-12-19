import assert from 'node:assert/strict';
import test from 'node:test';
import { calculateFinance } from '../scripts/health-finance.mjs';

test('finance preserves unknowns and never treats fundraising as cash', () => {
  const r = calculateFinance({ capitalRaised: 304.1e6, recurringMonthlyRevenue: 0, netBurn: -1 });
  assert.equal(r.arr, 0);
  assert.equal(r.runwayMonths, null);
  assert.equal(r.enterpriseValue, null);
  assert.equal(r.evToArr, null);
  assert.equal(r.som, null);
});

test('finance applies underwriting formulas with explicit scenario inputs', () => {
  const r = calculateFinance({ revenue: 200, priorRevenue: 160, cogs: 50, recurringMonthlyRevenue: 20,
    unrestrictedCash: 120, netBurn: 12, equityValue: 980, debt: 100, cash: 120, eligibleBuyers: 1000,
    annualPrice: 100, reachableShare: 0.5, captureShare: 0.2, preMoney: 800, newPrimaryEquity: 200,
    investorCheck: 100, followOnDilution: 0.5, exitEquityValue: 4000, simplePariPassu: true });
  assert.deepEqual(r, { arr: 240, revenueGrowth: 0.25, grossMargin: 0.75, runwayMonths: 10,
    enterpriseValue: 960, evToArr: 4, evToRevenue: 4.8, tam: 100000, sam: 50000, som: 10000,
    ownership: 0.05, proceeds: 200, moic: 2 });
});

test('finance blocks unsupported waterfalls and invalid input', () => {
  assert.equal(calculateFinance({ preMoney: 80, newPrimaryEquity: 20, investorCheck: 10,
    followOnDilution: 0, exitEquityValue: 400 }).proceeds, null);
  assert.throws(() => calculateFinance({ eligibleBuyers: 1, annualPrice: 1, reachableShare: 1.1 }), RangeError);
  assert.throws(() => calculateFinance({ revenue: '100' }), TypeError);
});
