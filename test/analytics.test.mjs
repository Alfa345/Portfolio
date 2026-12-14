// test/analytics.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';

import Normalizer from '../js/services/normalizer.js';
import AnalyticsEngine from '../js/services/analyticsEngine.js';

const Analytics = typeof AnalyticsEngine === 'function' ? AnalyticsEngine(Normalizer) : AnalyticsEngine;

test('Normalizer: parses amounts, currencies, and stages accurately', () => {
  assert.equal(Normalizer.parseNumericAmount('€12.5M'), 12.5);
  assert.equal(Normalizer.parseNumericAmount('2,500K'), 2.5);
  assert.equal(Normalizer.parseNumericAmount('$1.2B'), 1200);
  assert.equal(Normalizer.parseNumericAmount(''), null);

  const fxEur = Normalizer.normalizeCurrencyToEur(10, 'EUR');
  assert.equal(fxEur.amountEurM, 10);
  assert.equal(fxEur.fxType, 'actual');

  const fxUsd = Normalizer.normalizeCurrencyToEur(10, 'USD', { USD: 0.93 });
  assert.equal(fxUsd.amountEurM, 9.3);
  assert.equal(fxUsd.fxType, 'actual');

  const fxUsdFallback = Normalizer.normalizeCurrencyToEur(10, 'USD', null);
  assert.equal(fxUsdFallback.amountEurM, 9.2);
  assert.equal(fxUsdFallback.fxType, 'estimate');

  assert.equal(Normalizer.normalizeCountry('France'), 'FR');
  assert.equal(Normalizer.normalizeCountry('Deutschland'), 'DE');
  assert.equal(Normalizer.normalizeStage('Series A round'), 'Series A');
  assert.equal(Normalizer.normalizeStage('seed'), 'Seed');
});

test('Normalizer: deduplicates deals by company, stage, month, and amount', () => {
  const rawCsv = `company,country,stage,amount,currency,date,subsector,investors,leadInvestor
BioGen,France,Series A,10,EUR,2026-02-15,Biotech,Fund 1,Fund 1
BioGen,France,Series A,10,EUR,2026-02-15,Biotech,Fund 1,Fund 1
OtherMed,Germany,Seed,3,EUR,2026-01-10,MedTech,Fund 2,Fund 2`;

  const res = Normalizer.validateAndNormalizeDeals(rawCsv);
  assert.equal(res.validDeals.length, 2);
  assert.equal(res.duplicates.length, 1);
  assert.equal(res.duplicates[0].company, 'BioGen');
});

test('AnalyticsEngine: median and mean calculate correctly with odd/even cohorts', () => {
  assert.equal(Analytics.median([10, 20, 30]), 20);
  assert.equal(Analytics.median([10, 20, 30, 40]), 25);
  assert.equal(Analytics.median([]), null);

  assert.equal(Analytics.mean([10, 20, 30]), 20);
  assert.equal(Analytics.mean([]), null);

  assert.equal(Analytics.pctChange(120, 100), 20.0);
  assert.equal(Analytics.pctChange(80, 100), -20.0);
  assert.equal(Analytics.pctChange(50, 0), null);
  assert.equal(Analytics.pctChange(null, 10), null);
});

test('AnalyticsEngine: capital concentration and skew detection', () => {
  const dummyDeals = [
    { financingType: 'Equity', isExit: false, amountEurM: 100, stageBucket: 'Late & Growth', company: 'Mega1', investors: ['Inv1'] },
    { financingType: 'Equity', isExit: false, amountEurM: 5, stageBucket: 'Early-Stage', company: 'Small1', investors: ['Inv2'] },
    { financingType: 'Equity', isExit: false, amountEurM: 5, stageBucket: 'Early-Stage', company: 'Small2', investors: ['Inv3'] },
    { financingType: 'Equity', isExit: false, amountEurM: 5, stageBucket: 'Early-Stage', company: 'Small3', investors: ['Inv4'] }
  ];

  const summary = Analytics.summarizeCohort(dummyDeals);
  assert.equal(summary.totalVolume, 115);
  assert.equal(summary.dealCount, 4);
  assert.equal(summary.medianRound, 5);
  assert.equal(summary.avgRound, 28.75);
  assert.ok(summary.topDecileShare >= 80, 'Top deal captures majority of capital');
});

test('AnalyticsEngine: transparent opportunity scoring handles missing private factors cleanly', () => {
  const thesis = {
    title: 'Hospital AI',
    sector: 'Hospital Technology',
    structuralFactors: {
      marketGrowth: 8.0,
      customerDemand: 9.0,
      regulatoryEnvironment: 7.0,
      competitiveIntensity: 6.0,
      commercialAdoption: 7.0
    }
  };

  const scoredWithoutDeals = Analytics.computeOpportunityScores([thesis], [], { period: '1y' }, null)[0];
  assert.ok(scoredWithoutDeals.compositeScore > 0);
  assert.equal(scoredWithoutDeals.dataCoveragePct, 65, 'Excludes missing private funding weights (0.35)');

  const mockDeals = [
    { financingType: 'Equity', subsector: 'Hospital Technology', amountEurM: 15, date: '2026-03-01', investors: ['A', 'B'] }
  ];
  const scoredWithDeals = Analytics.computeOpportunityScores([thesis], mockDeals, { period: '1y' }, null)[0];
  assert.ok(scoredWithDeals.dataCoveragePct >= 90, 'Includes private funding factors');
});

test('AnalyticsEngine: portfolio exposure links competitors and headwinds without inferring company burn', () => {
  const mockPortfolio = [
    {
      id: 'pf-1',
      name: 'OncoTest',
      sector: 'Healthcare',
      subsector: 'Diagnostics',
      geography: 'FR',
      stage: 'Series A',
      isHealthcare: true,
      trends: ['Precision Medicine'],
      competitors: ['CompBio']
    }
  ];

  const mockDeals = [
    { company: 'CompBio', subsector: 'Diagnostics', financingType: 'Equity', amountEurM: 12, date: '2026-02-01', isExit: false }
  ];

  const exposure = Analytics.computePortfolioExposure(mockPortfolio, mockDeals, { period: '1y' }, [], { macro: { dfr: { current: 3.25 } } });
  assert.equal(exposure.hasPortfolio, true);
  assert.equal(exposure.companies[0].comparableDeals.length, 1);
  assert.equal(exposure.companies[0].comparableDeals[0].company, 'CompBio');
  assert.ok(exposure.companies[0].performanceDisclaimer.includes('Market exposure only'));
});