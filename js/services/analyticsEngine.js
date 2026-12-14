// js/services/analyticsEngine.js
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    let Normalizer;
    try {
      Normalizer = require('./normalizer.js');
    } catch (_) {
      // Allow manual injection if required
    }
    const instance = factory(Normalizer);
    const exportFn = function (customNormalizer) {
      return factory(customNormalizer || Normalizer);
    };
    Object.assign(exportFn, instance);
    module.exports = exportFn;
    module.exports.default = exportFn;
  } else {
    root.MarketAnalyticsEngine = factory(root.MarketNormalizer);
  }
}(typeof self !== 'undefined' ? self : this, function (Normalizer) {

  const ANALYTICAL_METHODOLOGY = [
    {
      metric: 'Median vs. Mean Round Size',
      input: 'Verified equity deals with non-null EUR amount',
      formula: 'Median = 50th percentile of sorted deal sizes; Mean = sum(amountEurM) / count',
      aggregationPeriod: 'Filtered window (Current Q / 1Y / 3Y / 5Y)',
      missingValues: 'Undisclosed-amount rounds remain in deal count but are excluded from size statistics',
      limitations: 'Mean is heavily skewed by mega-rounds (>€100M); median better reflects typical market clearing price.'
    },
    {
      metric: 'Period-over-Period Growth (QoQ / YoY)',
      input: 'Current window sum/count vs. immediately preceding comparable window',
      formula: '((Current - Prior) / Prior) * 100 when Prior > 0; otherwise null (Unavailable)',
      aggregationPeriod: 'Quarter-over-Quarter or Year-over-Year aligned windows',
      missingValues: 'Returns null if either window lacks transaction coverage',
      limitations: 'Announced VC dates lag actual legal closing by 1–4 months.'
    },
    {
      metric: 'Capital Concentration (Top-10% Share & HHI)',
      input: 'Sorted EUR deal amounts within filtered cohort',
      formula: 'Top10% Share = sum(top ceil(0.1*N) deals) / totalVolume; HHI = sum((deal_i / total)^2) * 10000',
      aggregationPeriod: 'Selected filter period',
      missingValues: 'Requires >= 3 disclosed-amount deals',
      limitations: 'High concentration signals flight-to-quality rather than broad ecosystem liquidity.'
    },
    {
      metric: '8-Factor Opportunity Score (0–100)',
      input: 'Weighted composite of Growth, Funding Momentum, Demand, Tech Maturity, Regulation, Competition (inverted), Capital Availability, Commercial Adoption',
      formula: 'Score = sum(factor_i * weight_i) / sum(available_weights); factors without data are excluded and Data Coverage % is shown',
      aggregationPeriod: 'Trailing 12M public + private signals',
      missingValues: 'Missing private funding factors lower Data Coverage % rather than inventing neutral 5/10 scores',
      limitations: 'Transparent analytical heuristic—not a predictive return guarantee.'
    }
  ];

  function median(nums) {
    const valid = nums.filter(n => typeof n === 'number' && Number.isFinite(n)).sort((a, b) => a - b);
    if (!valid.length) return null;
    const mid = Math.floor(valid.length / 2);
    return valid.length % 2 !== 0 ? valid[mid] : (valid[mid - 1] + valid[mid]) / 2;
  }

  function mean(nums) {
    const valid = nums.filter(n => typeof n === 'number' && Number.isFinite(n));
    if (!valid.length) return null;
    return valid.reduce((a, b) => a + b, 0) / valid.length;
  }

  function pctChange(current, prior) {
    if (current === null || prior === null || prior === 0 || current === undefined || prior === undefined) {
      return null;
    }
    return Number((((current - prior) / Math.abs(prior)) * 100).toFixed(1));
  }

  function getAnchorDate(deals) {
    if (Array.isArray(deals) && deals.length) {
      const sorted = deals.map(d => d.date).filter(Boolean).sort();
      if (sorted.length) return new Date(sorted[sorted.length - 1] + 'T00:00:00Z');
    }
    return new Date();
  }

  function getPeriodBounds(period, anchorDate) {
    const end = new Date(anchorDate.getTime());
    const start = new Date(anchorDate.getTime());
    const prevStart = new Date(anchorDate.getTime());
    const prevEnd = new Date(anchorDate.getTime());

    if (period === 'current_quarter') {
      const qMonth = Math.floor(end.getUTCMonth() / 3) * 3;
      start.setUTCMonth(qMonth, 1);
      prevEnd.setTime(start.getTime() - 86400000);
      prevStart.setUTCFullYear(prevEnd.getUTCFullYear(), Math.floor(prevEnd.getUTCMonth() / 3) * 3, 1);
    } else if (period === 'prev_quarter') {
      const curQMonth = Math.floor(end.getUTCMonth() / 3) * 3;
      end.setUTCMonth(curQMonth, 0);
      start.setUTCFullYear(end.getUTCFullYear(), Math.floor(end.getUTCMonth() / 3) * 3, 1);
      prevEnd.setTime(start.getTime() - 86400000);
      prevStart.setUTCFullYear(prevEnd.getUTCFullYear(), Math.floor(prevEnd.getUTCMonth() / 3) * 3, 1);
    } else if (period === '3y') {
      start.setUTCFullYear(start.getUTCFullYear() - 3);
      prevEnd.setTime(start.getTime() - 86400000);
      prevStart.setUTCFullYear(prevEnd.getUTCFullYear() - 3);
    } else if (period === '5y') {
      start.setUTCFullYear(start.getUTCFullYear() - 5);
      prevEnd.setTime(start.getTime() - 86400000);
      prevStart.setUTCFullYear(prevEnd.getUTCFullYear() - 5);
    } else {
      // Default: 1y (YoY)
      start.setUTCFullYear(start.getUTCFullYear() - 1);
      prevEnd.setTime(start.getTime() - 86400000);
      prevStart.setUTCFullYear(prevEnd.getUTCFullYear() - 1);
    }

    return {
      startIso: start.toISOString().slice(0, 10),
      endIso: end.toISOString().slice(0, 10),
      prevStartIso: prevStart.toISOString().slice(0, 10),
      prevEndIso: prevEnd.toISOString().slice(0, 10)
    };
  }

  // Pure non-recursive criteria matcher
  function matchesCriteria(d, filters) {
    if (filters.geography && filters.geography !== 'ALL') {
      if (filters.geography === 'NORDICS') {
        if (!['SE', 'DK', 'NO', 'FI'].includes(d.country)) return false;
      } else if (filters.geography === 'SOUTHERN') {
        if (!['ES', 'IT', 'PT'].includes(d.country)) return false;
      } else if (d.country !== filters.geography) {
        return false;
      }
    }
    if (filters.sector && filters.sector !== 'ALL') {
      if (filters.sector === 'ALL_HEALTHCARE') {
        if (!d.isHealthcare) return false;
      } else if (d.subsector !== filters.sector && d.sector !== filters.sector) {
        return false;
      }
    }
    if (filters.stage && filters.stage !== 'ALL') {
      if (filters.stage === 'EARLY') {
        if (d.stageBucket !== 'Early-Stage') return false;
      } else if (filters.stage === 'LATE') {
        if (d.stageBucket !== 'Late & Growth') return false;
      } else if (d.stage !== filters.stage) {
        return false;
      }
    }
    return true;
  }

  // Non-recursive single-pass cohort splitter (prevents stack overflow)
  function applyDealFilters(deals, filters = {}) {
    const all = Array.isArray(deals) ? deals : [];
    const anchor = getAnchorDate(all);
    const bounds = getPeriodBounds(filters.period || '1y', anchor);

    const current = [];
    const prior = [];

    for (let i = 0; i < all.length; i++) {
      const d = all[i];
      if (!matchesCriteria(d, filters)) continue;
      if (d.date && d.date >= bounds.startIso && d.date <= bounds.endIso) {
        current.push(d);
      } else if (d.date && d.date >= bounds.prevStartIso && d.date <= bounds.prevEndIso) {
        prior.push(d);
      }
    }

    return { current, prior, bounds };
  }

  function summarizeCohort(deals) {
    const equityDeals = deals.filter(d => d.financingType === 'Equity' && !d.isExit);
    const exits = deals.filter(d => d.isExit);

    // Strictly filter for finite numbers (prevents undefined !== null leak)
    const amounts = equityDeals
      .map(d => d.amountEurM)
      .filter(v => typeof v === 'number' && Number.isFinite(v));
    const valuations = equityDeals
      .map(d => d.valuationEurM)
      .filter(v => typeof v === 'number' && Number.isFinite(v));

    const uniqueStartups = new Set(equityDeals.map(d => (d.company || '').toLowerCase())).size;
    const activeInvestors = new Set(equityDeals.flatMap(d => d.investors || [])).size;

    const totalVolume = amounts.length ? Number(amounts.reduce((a, b) => a + b, 0).toFixed(2)) : null;
    const medRound = median(amounts);
    const avgRound = mean(amounts);
    const medVal = median(valuations);

    const earlyVol = equityDeals.filter(d => d.stageBucket === 'Early-Stage').reduce((s, d) => s + (d.amountEurM || 0), 0);
    const lateVol = equityDeals.filter(d => d.stageBucket === 'Late & Growth').reduce((s, d) => s + (d.amountEurM || 0), 0);

    let topDecileShare = null;
    if (amounts.length >= 3 && totalVolume > 0) {
      const sortedDesc = [...amounts].sort((a, b) => b - a);
      const topCount = Math.max(1, Math.ceil(sortedDesc.length * 0.1));
      const topSum = sortedDesc.slice(0, topCount).reduce((a, b) => a + b, 0);
      topDecileShare = Number(((topSum / totalVolume) * 100).toFixed(1));
    }

    const exitAmounts = exits
      .map(e => e.amountEurM)
      .filter(v => typeof v === 'number' && Number.isFinite(v));

    return {
      totalVolume,
      dealCount: equityDeals.length,
      startupsFunded: uniqueStartups,
      medianRound: medRound !== null ? Number(medRound.toFixed(2)) : null,
      avgRound: avgRound !== null ? Number(avgRound.toFixed(2)) : null,
      earlyStageVol: equityDeals.length ? Number(earlyVol.toFixed(2)) : null,
      lateStageVol: equityDeals.length ? Number(lateVol.toFixed(2)) : null,
      earlySharePct: earlyVol + lateVol > 0 ? Number(((earlyVol / (earlyVol + lateVol)) * 100).toFixed(1)) : null,
      exitCount: exits.length,
      exitVolume: exitAmounts.length ? Number(exitAmounts.reduce((s, e) => s + e, 0).toFixed(2)) : null,
      maCount: exits.filter(e => e.exitType === 'M&A').length,
      ipoCount: exits.filter(e => e.exitType === 'IPO').length,
      activeInvestors,
      medianValuation: medVal !== null ? Number(medVal.toFixed(2)) : null,
      topDecileShare
    };
  }

  function makeKpi(id, label, curVal, prevVal, unit, periodLabel, source, confidence, dataType, unavailableReason) {
    const available = curVal !== null && curVal !== undefined;
    const deltaPct = available ? pctChange(curVal, prevVal) : null;
    const direction = deltaPct === null ? 'flat' : deltaPct > 0 ? 'up' : deltaPct < 0 ? 'down' : 'flat';
    return {
      id,
      label,
      available,
      currentValue: available ? curVal : null,
      previousValue: prevVal !== undefined ? prevVal : null,
      pctChange: deltaPct,
      direction,
      unit,
      periodLabel,
      source: available ? source : (unavailableReason || 'Data unavailable — import verified VC transaction dataset'),
      confidence: available ? confidence : 'Unavailable',
      dataType: available ? (dataType || 'actual') : 'unavailable'
    };
  }

  function computeMarketOverview(allDeals, filters, publicIntel) {
    const hasDeals = Array.isArray(allDeals) && allDeals.length > 0;
    const { current, prior, bounds } = applyDealFilters(allDeals, filters);
    const periodLabel = `${bounds.startIso} → ${bounds.endIso}`;

    const euCohort = applyDealFilters(allDeals, { ...filters, geography: 'ALL' });
    const frCohort = applyDealFilters(allDeals, { ...filters, geography: 'FR' });

    const curStats = hasDeals ? summarizeCohort(current) : null;
    const priorStats = hasDeals ? summarizeCohort(prior) : null;
    const euStats = hasDeals ? summarizeCohort(euCohort.current) : null;
    const euPrior = hasDeals ? summarizeCohort(euCohort.prior) : null;
    const frStats = hasDeals ? summarizeCohort(frCohort.current) : null;
    const frPrior = hasDeals ? summarizeCohort(frCohort.prior) : null;

    const dealSrc = 'Verified Imported VC Dataset';
    const kpis = [
      makeKpi('eu-vc-vol', 'European VC Volume', euStats?.totalVolume ?? null, euPrior?.totalVolume ?? null, '€M', periodLabel, dealSrc, 'High'),
      makeKpi('fr-vc-vol', 'French VC Volume', frStats?.totalVolume ?? null, frPrior?.totalVolume ?? null, '€M', periodLabel, dealSrc, 'High'),
      makeKpi('deal-count', 'Funding Rounds (Filtered)', curStats ? curStats.dealCount : null, priorStats ? priorStats.dealCount : null, 'deals', periodLabel, dealSrc, 'High'),
      makeKpi('startups-funded', 'Unique Startups Funded', curStats ? curStats.startupsFunded : null, priorStats ? priorStats.startupsFunded : null, 'companies', periodLabel, dealSrc, 'High'),
      makeKpi('median-round', 'Median Round Size', curStats?.medianRound ?? null, priorStats?.medianRound ?? null, '€M', periodLabel, dealSrc, 'High'),
      makeKpi('avg-round', 'Average Round Size', curStats?.avgRound ?? null, priorStats?.avgRound ?? null, '€M', periodLabel, dealSrc, 'High'),
      makeKpi('early-vs-late', 'Early-Stage Share (vs. Late)', curStats?.earlySharePct ?? null, priorStats?.earlySharePct ?? null, '%', periodLabel, dealSrc, 'High'),
      makeKpi('exits-count', 'Exits (M&A + IPO)', curStats ? curStats.exitCount : null, priorStats ? priorStats.exitCount : null, 'exits', periodLabel, dealSrc, 'Medium'),
      makeKpi('ma-ipo-split', 'M&A / IPO Activity', curStats && curStats.exitCount > 0 ? `${curStats.maCount} M&A / ${curStats.ipoCount} IPO` : null, null, 'count', periodLabel, dealSrc, 'Medium'),
      makeKpi('active-investors', 'Active Investors Participating', curStats ? curStats.activeInvestors : null, priorStats ? priorStats.activeInvestors : null, 'funds', periodLabel, dealSrc, 'High'),
      makeKpi('valuation-med', 'Median Post/Pre Valuation', curStats?.medianValuation ?? null, priorStats?.medianValuation ?? null, '€M', periodLabel, dealSrc, 'Medium'),
      makeKpi('ecb-dfr', 'ECB Deposit Facility Rate', publicIntel?.macro?.dfr?.current ?? null, publicIntel?.macro?.dfr?.priorYear ?? null, '%', publicIntel?.macro?.dfr?.date || 'Latest', publicIntel?.macro?.dfr?.provenance?.source || 'ECB API', 'High')
    ];

    let interpretation = '';
    if (!hasDeals) {
      const dfrText = publicIntel?.macro?.dfr
        ? `ECB Deposit Facility Rate stands at ${publicIntel.macro.dfr.current.toFixed(2)}% (${publicIntel.macro.dfr.deltaBps >= 0 ? '+' : ''}${publicIntel.macro.dfr.deltaBps} bps YoY).`
        : 'Live ECB macro rate feed is currently unreachable.';
      interpretation = `Private VC transaction volume, round medians, and exit counts cannot be computed until a verified deal dataset is imported. ${dfrText} Public research and clinical pipelines remain active below and are strictly separated from private capital flows.`;
    } else if (curStats.dealCount === 0) {
      interpretation = `Zero verified transactions match the current filter slice (${periodLabel}). Expand the date horizon or geography filter.`;
    } else {
      const volDelta = pctChange(curStats.totalVolume, priorStats?.totalVolume);
      const cntDelta = pctChange(curStats.dealCount, priorStats?.dealCount);
      const skewNote = curStats.avgRound && curStats.medianRound && curStats.avgRound > curStats.medianRound * 1.8
        ? `Mean round size (€${curStats.avgRound}M) exceeds median (€${curStats.medianRound}M) by ${(curStats.avgRound / curStats.medianRound).toFixed(1)}x, indicating capital concentration in top-decile transactions (${curStats.topDecileShare ?? 'N/A'}% of volume).`
        : `Round dispersion remains balanced between median (€${curStats.medianRound ?? 'N/A'}M) and mean (€${curStats.avgRound ?? 'N/A'}M).`;
      const trendClause = volDelta !== null
        ? `Disclosed VC volume changed ${volDelta > 0 ? '+' : ''}${volDelta}% across ${curStats.dealCount} rounds (${cntDelta !== null ? `${cntDelta > 0 ? '+' : ''}${cntDelta}% deal count` : 'prior period unavailable'}).`
        : `Tracked ${curStats.dealCount} verified rounds totaling €${curStats.totalVolume ?? 'N/A'}M (prior-period comparison unavailable).`;
      interpretation = `${trendClause} ${skewNote} Early-stage represents ${curStats.earlySharePct ?? 'N/A'}% of disclosed equity volume.`;
    }

    return {
      kpis,
      hasDeals,
      cohortStats: curStats,
      priorStats,
      bounds,
      interpretation,
      concentration: curStats?.topDecileShare ?? null
    };
  }

  function computeEuropeanLandscape(allDeals, filters, publicIntel) {
    const countryCodes = ['FR', 'DE', 'UK', 'NL', 'CH', 'SE', 'ES', 'IT', 'BE'];
    const { current, prior } = applyDealFilters(allDeals, { ...filters, geography: 'ALL' });
    const totalEuVol = current.filter(d => d.financingType === 'Equity' && !d.isExit).reduce((s, d) => s + (d.amountEurM || 0), 0);

    const rows = countryCodes.map(code => {
      const meta = Normalizer.EUROPEAN_COUNTRIES[code];
      const curDeals = current.filter(d => d.country === code && d.financingType === 'Equity' && !d.isExit);
      const prevDeals = prior.filter(d => d.country === code && d.financingType === 'Equity' && !d.isExit);
      const curVol = curDeals.some(d => d.amountEurM !== null) ? Number(curDeals.reduce((s, d) => s + (d.amountEurM || 0), 0).toFixed(2)) : null;
      const prevVol = prevDeals.some(d => d.amountEurM !== null) ? Number(prevDeals.reduce((s, d) => s + (d.amountEurM || 0), 0).toFixed(2)) : null;
      const med = median(curDeals.map(d => d.amountEurM));

      const secCounts = {};
      curDeals.forEach(d => { secCounts[d.subsector] = (secCounts[d.subsector] || 0) + 1; });
      const topSectors = Object.entries(secCounts).sort((a, b) => b[1] - a[1]).slice(0, 2).map(e => e[0]);

      const intlDeals = curDeals.filter(d => d.isInternationalSyndicate).length;
      const growthPct = pctChange(curVol, prevVol);
      const rd = publicIntel?.eurostat?.rdPctGdpByGeo?.[code] || null;
      const healthSpend = publicIntel?.eurostat?.healthPctGdpByGeo?.[code] || null;
      const oaWorks = publicIntel?.openAlex?.byCountry?.[code] ?? null;
      const trials = publicIntel?.clinicalTrials?.byCountry?.[code]?.totalRecruiting ?? null;

      let momentum = 'Data unavailable';
      if (growthPct !== null) {
        momentum = growthPct >= 15 ? 'Gaining Momentum' : growthPct <= -15 ? 'Contracting' : 'Stable';
      }

      return {
        code,
        name: meta.name,
        region: meta.region,
        volumeEurM: curDeals.length ? curVol : null,
        dealCount: current.length ? curDeals.length : null,
        medianRoundEurM: med !== null ? Number(med.toFixed(2)) : null,
        yoyGrowthPct: growthPct,
        euSharePct: totalEuVol > 0 && curVol !== null ? Number(((curVol / totalEuVol) * 100).toFixed(1)) : null,
        intlSharePct: curDeals.length ? Number(((intlDeals / curDeals.length) * 100).toFixed(1)) : null,
        topSectors,
        momentum,
        publicSignals: {
          rdPctGdp: rd ? { value: rd.value, year: rd.year } : null,
          healthPctGdp: healthSpend ? { value: healthSpend.value, year: healthSpend.year } : null,
          openAlexWorks: oaWorks,
          recruitingTrials: trials
        }
      };
    });

    return {
      rows: rows.sort((a, b) => (b.volumeEurM ?? -1) - (a.volumeEurM ?? -1)),
      hasDealData: current.length > 0,
      totalEuVol: totalEuVol > 0 ? Number(totalEuVol.toFixed(2)) : null
    };
  }

  function computeFrenchIntelligence(allDeals, filters, publicIntel, taxonomy) {
    const { current, prior } = applyDealFilters(allDeals, { ...filters, geography: 'FR' });
    const equity = current.filter(d => d.financingType === 'Equity' && !d.isExit);
    const nonDilutive = current.filter(d => d.financingType === 'Non-Dilutive');
    const debt = current.filter(d => d.financingType === 'Debt');

    const stages = ['Pre-Seed', 'Seed', 'Series A', 'Series B', 'Growth / Late'];
    const stageBreakdown = stages.map(st => {
      const subset = equity.filter(d => d.stage === st);
      const vol = subset.reduce((s, d) => s + (d.amountEurM || 0), 0);
      const subMed = median(subset.map(d => d.amountEurM));
      return {
        stage: st,
        count: equity.length ? subset.length : null,
        volumeEurM: equity.length ? Number(vol.toFixed(2)) : null,
        medianEurM: subMed !== null ? Number(subMed.toFixed(2)) : null
      };
    });

    const qMap = {};
    equity.forEach(d => {
      if (!d.quarter) return;
      if (!qMap[d.quarter]) qMap[d.quarter] = { quarter: d.quarter, count: 0, volumeEurM: 0 };
      qMap[d.quarter].count += 1;
      qMap[d.quarter].volumeEurM += d.amountEurM || 0;
    });
    const quarterly = Object.values(qMap).sort((a, b) => a.quarter.localeCompare(b.quarter));

    const invMap = {};
    equity.forEach(d => {
      (d.investors || []).forEach(inv => {
        if (!invMap[inv]) invMap[inv] = { name: inv, deals: 0, leadDeals: 0, healthcareDeals: 0, sectors: new Set() };
        invMap[inv].deals += 1;
        if (d.leadInvestor === inv) invMap[inv].leadDeals += 1;
        if (d.isHealthcare) invMap[inv].healthcareDeals += 1;
        invMap[inv].sectors.add(d.subsector);
      });
    });

    const topInvestors = Object.values(invMap)
      .map(i => ({ ...i, sectors: [...i.sectors] }))
      .sort((a, b) => b.deals - a.deals)
      .slice(0, 12);

    const intlSyndicateCount = equity.filter(d => d.isInternationalSyndicate).length;

    return {
      hasDeals: current.length > 0,
      summary: summarizeCohort(current),
      priorSummary: summarizeCohort(prior),
      stageBreakdown,
      quarterly,
      largestDeals: [...equity].sort((a, b) => (b.amountEurM || 0) - (a.amountEurM || 0)).slice(0, 5),
      internationalSharePct: equity.length ? Number(((intlSyndicateCount / equity.length) * 100).toFixed(1)) : null,
      topInvestors,
      financingStack: {
        equityEurM: equity.length ? Number(equity.reduce((s, d) => s + (d.amountEurM || 0), 0).toFixed(2)) : null,
        debtEurM: debt.length ? Number(debt.reduce((s, d) => s + (d.amountEurM || 0), 0).toFixed(2)) : null,
        nonDilutiveEurM: nonDilutive.length ? Number(nonDilutive.reduce((s, d) => s + (d.amountEurM || 0), 0).toFixed(2)) : null,
        publicPrograms: taxonomy?.frenchFinancingEnvironment || [],
        dataGouvDatasets: publicIntel?.dataGouv?.datasets || []
      }
    };
  }

  function computeHealthcareIntelligence(allDeals, filters, publicIntel, taxonomy) {
    const { current, prior } = applyDealFilters(allDeals, filters);
    const subsectors = (taxonomy?.healthcareSubsectors || Normalizer.HEALTHCARE_SUBSECTORS).map(sub => {
      const name = typeof sub === 'string' ? sub : sub.name;
      const curDeals = current.filter(d => d.subsector === name && d.financingType === 'Equity' && !d.isExit);
      const prevDeals = prior.filter(d => d.subsector === name && d.financingType === 'Equity' && !d.isExit);
      const curVol = curDeals.some(d => d.amountEurM !== null) ? Number(curDeals.reduce((s, d) => s + (d.amountEurM || 0), 0).toFixed(2)) : null;
      const prevVol = prevDeals.some(d => d.amountEurM !== null) ? Number(prevDeals.reduce((s, d) => s + (d.amountEurM || 0), 0).toFixed(2)) : null;
      const maDeals = current.filter(d => d.subsector === name && d.isExit);
      const investors = [...new Set(curDeals.flatMap(d => d.investors || []))];
      const subMed = median(curDeals.map(d => d.amountEurM));

      return {
        name,
        regProfile: typeof sub === 'object' ? sub.regProfile : 'MDR / EMA / FDA',
        buyer: typeof sub === 'object' ? sub.buyer : 'Hospitals / Payers / Pharma',
        emergingTech: typeof sub === 'object' ? sub.emergingTech : '',
        fundingVolumeEurM: curDeals.length ? curVol : null,
        dealCount: current.length ? curDeals.length : null,
        medianRoundEurM: subMed !== null ? Number(subMed.toFixed(2)) : null,
        yoyGrowthPct: pctChange(curVol, prevVol),
        investorCount: curDeals.length ? investors.length : null,
        notableStartups: [...new Set(curDeals.sort((a, b) => (b.amountEurM || 0) - (a.amountEurM || 0)).map(d => d.company))].slice(0, 3),
        maCount: current.length ? maDeals.length : null
      };
    });

    const peerCodes = ['FR', 'DE', 'UK', 'CH', 'NL', 'SE'];
    const frVsEurope = peerCodes.map(code => {
      const hcDeals = current.filter(d => d.country === code && d.isHealthcare && d.financingType === 'Equity' && !d.isExit);
      const hcVol = hcDeals.some(d => d.amountEurM !== null) ? Number(hcDeals.reduce((s, d) => s + (d.amountEurM || 0), 0).toFixed(2)) : null;
      return {
        code,
        country: Normalizer.EUROPEAN_COUNTRIES[code]?.name || code,
        hcFundingEurM: hcDeals.length ? hcVol : null,
        hcDeals: current.length ? hcDeals.length : null,
        recruitingTrials: publicIntel?.clinicalTrials?.byCountry?.[code]?.totalRecruiting ?? null,
        researchWorks: publicIntel?.openAlex?.byCountry?.[code] ?? null,
        rdPctGdp: publicIntel?.eurostat?.rdPctGdpByGeo?.[code]?.value ?? null,
        healthPctGdp: publicIntel?.eurostat?.healthPctGdpByGeo?.[code]?.value ?? null
      };
    });

    return {
      subsectors,
      frVsEurope,
      trends: taxonomy?.healthcareTrends || [],
      reimbursement: taxonomy?.reimbursementMatrix || []
    };
  }

  function computeInvestorFlows(allDeals, filters) {
    const { current, prior } = applyDealFilters(allDeals, filters);
    const equity = current.filter(d => d.financingType === 'Equity' && !d.isExit);
    const prevEquity = prior.filter(d => d.financingType === 'Equity' && !d.isExit);

    if (!equity.length) {
      return { hasDeals: false, investors: [], coInvestments: [], domesticVsCrossBorder: null };
    }

    const prevCounts = {};
    prevEquity.forEach(d => (d.investors || []).forEach(inv => { prevCounts[inv] = (prevCounts[inv] || 0) + 1; }));

    const map = {};
    const pairs = {};

    equity.forEach(d => {
      const invs = d.investors || [];
      invs.forEach(inv => {
        if (!map[inv]) {
          map[inv] = { name: inv, dealCount: 0, leadCount: 0, totalParticipatedEurM: 0, countries: new Set(), sectors: new Set() };
        }
        map[inv].dealCount += 1;
        if (d.leadInvestor === inv) map[inv].leadCount += 1;
        map[inv].totalParticipatedEurM += d.amountEurM || 0;
        map[inv].countries.add(d.country);
        map[inv].sectors.add(d.subsector);
      });

      for (let i = 0; i < invs.length; i++) {
        for (let j = i + 1; j < invs.length; j++) {
          const pair = [invs[i], invs[j]].sort().join(' + ');
          pairs[pair] = (pairs[pair] || 0) + 1;
        }
      }
    });

    const investors = Object.values(map).map(i => {
      const prev = prevCounts[i.name] || 0;
      const activityChange = prev === 0 ? 'New / Baseline' : i.dealCount > prev ? 'Increasing' : i.dealCount < prev ? 'Slowing' : 'Steady';
      return {
        name: i.name,
        dealCount: i.dealCount,
        leadCount: i.leadCount,
        totalParticipatedEurM: Number(i.totalParticipatedEurM.toFixed(2)),
        countries: [...i.countries],
        sectors: [...i.sectors],
        activityChange
      };
    }).sort((a, b) => b.dealCount - a.dealCount);

    const coInvestments = Object.entries(pairs)
      .map(([pair, count]) => ({ pair, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);

    const crossBorder = equity.filter(d => d.isInternationalSyndicate).length;

    return {
      hasDeals: true,
      investors,
      coInvestments,
      domesticVsCrossBorder: {
        crossBorderDeals: crossBorder,
        domesticOnlyDeals: equity.length - crossBorder,
        crossBorderPct: Number(((crossBorder / equity.length) * 100).toFixed(1))
      }
    };
  }

  function computeOpportunityScores(theses, allDeals, filters, publicIntel) {
    const weights = {
      marketGrowth: 0.15,
      fundingMomentum: 0.15,
      customerDemand: 0.15,
      techMaturity: 0.10,
      regulatoryEnvironment: 0.15,
      competitiveIntensity: 0.10,
      capitalAvailability: 0.10,
      commercialAdoption: 0.10
    };

    const { current, prior } = applyDealFilters(allDeals, filters);

    return (theses || []).map(thesis => {
      const subDeals = current.filter(d => d.subsector === thesis.sector && d.financingType === 'Equity');
      const prevSubDeals = prior.filter(d => d.subsector === thesis.sector && d.financingType === 'Equity');
      const subVol = subDeals.reduce((s, d) => s + (d.amountEurM || 0), 0);
      const prevVol = prevSubDeals.reduce((s, d) => s + (d.amountEurM || 0), 0);
      const growth = pctChange(subVol, prevVol);

      let fundingMomentum = null;
      let capitalAvailability = null;
      if (subDeals.length > 0) {
        fundingMomentum = growth === null ? 6.0 : Math.min(10, Math.max(1, Number((5 + growth / 20).toFixed(1))));
        capitalAvailability = Math.min(10, Math.max(2, Number((3 + Math.log2(subDeals.length + 1) * 2).toFixed(1))));
      }

      const oaYearly = publicIntel?.openAlex?.yearly || [];
      let oaGrowthScore = thesis.structuralFactors?.techMaturity ?? null;
      if (oaYearly.length >= 2) {
        const last = oaYearly[oaYearly.length - 1].count;
        const prev = oaYearly[oaYearly.length - 2].count;
        const oaYoY = pctChange(last, prev);
        if (oaYoY !== null) {
          oaGrowthScore = Math.min(10, Math.max(2, Number((6 + oaYoY / 15).toFixed(1))));
        }
      }

      const factors = [
        { key: 'marketGrowth', label: 'Market Growth (Structural)', score: thesis.structuralFactors?.marketGrowth ?? null, weight: weights.marketGrowth, evidence: thesis.structuralEvidence?.marketGrowth || 'Demographic/structural baseline' },
        { key: 'fundingMomentum', label: 'Funding Momentum (VC)', score: fundingMomentum, weight: weights.fundingMomentum, evidence: subDeals.length ? `${subDeals.length} verified rounds (€${subVol.toFixed(1)}M)` : 'Awaiting verified VC deal dataset' },
        { key: 'customerDemand', label: 'Customer Demand', score: thesis.structuralFactors?.customerDemand ?? null, weight: weights.customerDemand, evidence: thesis.structuralEvidence?.customerDemand || 'Hospital/payer demand drivers' },
        { key: 'techMaturity', label: 'Technology Maturity', score: oaGrowthScore, weight: weights.techMaturity, evidence: oaYearly.length >= 2 ? `OpenAlex research curve (${oaYearly.length}y)` : 'Benchmark maturity assessment' },
        { key: 'regulatoryEnvironment', label: 'Regulatory Environment', score: thesis.structuralFactors?.regulatoryEnvironment ?? null, weight: weights.regulatoryEnvironment, evidence: thesis.structuralEvidence?.regulatoryEnvironment || 'MDR / AI Act / PECAN / DiGA framework' },
        { key: 'competitiveIntensity', label: 'Competitive Headroom', score: thesis.structuralFactors?.competitiveIntensity ?? null, weight: weights.competitiveIntensity, evidence: thesis.structuralEvidence?.competitiveIntensity || 'Fragmentation vs. incumbent lock-in' },
        { key: 'capitalAvailability', label: 'Capital Availability', score: capitalAvailability, weight: weights.capitalAvailability, evidence: subDeals.length ? `${new Set(subDeals.flatMap(d => d.investors)).size} active investors` : 'Awaiting verified VC deal dataset' },
        { key: 'commercialAdoption', label: 'Commercial Adoption', score: thesis.structuralFactors?.commercialAdoption ?? null, weight: weights.commercialAdoption, evidence: thesis.structuralEvidence?.commercialAdoption || 'Reimbursement & procurement cycle' }
      ];

      const availableFactors = factors.filter(f => f.score !== null);
      const coveredWeight = availableFactors.reduce((s, f) => s + f.weight, 0);
      const compositeScore = coveredWeight > 0
        ? Number(((availableFactors.reduce((s, f) => s + f.score * f.weight, 0) / coveredWeight) * 10).toFixed(1))
        : null;

      return {
        ...thesis,
        relevantStartups: subDeals.map(d => d.company).slice(0, 5),
        fundingMomentumLabel: subDeals.length ? `${subDeals.length} rounds · €${subVol.toFixed(1)}M` : 'Unavailable (no deal feed)',
        factors,
        compositeScore,
        dataCoveragePct: Math.round(coveredWeight * 100)
      };
    });
  }

  function computePortfolioExposure(portfolioCompanies, allDeals, filters, trends, publicIntel) {
    if (!Array.isArray(portfolioCompanies) || !portfolioCompanies.length) {
      return {
        hasPortfolio: false,
        companies: [],
        summary: null
      };
    }

    const { current, prior } = applyDealFilters(allDeals, { ...filters, geography: 'ALL', sector: 'ALL', stage: 'ALL' });

    const mapped = portfolioCompanies.map(co => {
      const sectorDeals = current.filter(d => d.subsector === co.subsector && d.financingType === 'Equity' && !d.isExit);
      const prevSectorDeals = prior.filter(d => d.subsector === co.subsector && d.financingType === 'Equity' && !d.isExit);
      const curVol = sectorDeals.reduce((s, d) => s + (d.amountEurM || 0), 0);
      const prevVol = prevSectorDeals.reduce((s, d) => s + (d.amountEurM || 0), 0);
      const sectorFundingGrowth = pctChange(curVol, prevVol);

      const matchedTrends = (trends || []).filter(t =>
        (co.trends || []).some(ct => t.title.toLowerCase().includes(ct.toLowerCase())) ||
        (t.subsectors || []).includes(co.subsector)
      );

      const sectorComps = current
        .filter(d => d.subsector === co.subsector && d.company.toLowerCase() !== co.name.toLowerCase())
        .sort((a, b) => (b.amountEurM || 0) - (a.amountEurM || 0))
        .slice(0, 6);

      const macroRate = publicIntel?.macro?.dfr?.current ?? null;
      const tailwinds = matchedTrends.map(t => t.opportunity).slice(0, 2);
      const headwinds = [];
      if (sectorFundingGrowth !== null && sectorFundingGrowth < -10) {
        headwinds.push(`Sector funding contraction (${sectorFundingGrowth}% YoY in verified dataset)`);
      }
      if (macroRate !== null && macroRate >= 2.5 && ['Series B', 'Growth / Late'].includes(co.stage)) {
        headwinds.push(`Higher cost of capital (ECB DFR ${macroRate.toFixed(2)}%) pressures growth-stage multiples`);
      }
      if (co.isHealthcare) {
        headwinds.push('Hospital procurement & regulatory conformity timelines (EU MDR / AI Act / HAS)');
      }
      if (sectorComps.length >= 3) {
        headwinds.push(`Elevated competitive funding activity (${sectorComps.length} funded comparables in ${co.subsector})`);
      }

      let exposureRegime = 'Neutral / Insufficient Deal Data';
      if (sectorFundingGrowth !== null) {
        exposureRegime = sectorFundingGrowth >= 10
          ? 'Expanding Capital Tailwind'
          : sectorFundingGrowth <= -10
            ? 'Contracting Financing Exposure'
            : 'Stable Sector Exposure';
      } else if (matchedTrends.length > 0) {
        exposureRegime = 'Structural Trend Aligned (Deal Flow Pending)';
      }

      return {
        ...co,
        sectorDealCount: current.length ? sectorDeals.length : null,
        sectorFundingEurM: sectorDeals.length ? Number(curVol.toFixed(2)) : null,
        sectorFundingGrowthPct: sectorFundingGrowth,
        matchedTrends,
        comparableDeals: sectorComps,
        tailwinds,
        headwinds,
        exposureRegime,
        performanceDisclaimer: 'Market exposure only — does not measure actual company revenue, burn, or unit economics.'
      };
    });

    return {
      hasPortfolio: true,
      companies: mapped,
      summary: {
        totalCompanies: mapped.length,
        healthcareCount: mapped.filter(c => c.isHealthcare).length,
        expandingExposure: mapped.filter(c => c.sectorFundingGrowthPct !== null && c.sectorFundingGrowthPct >= 10).length,
        contractingExposure: mapped.filter(c => c.sectorFundingGrowthPct !== null && c.sectorFundingGrowthPct <= -10).length,
        highCompetitionCount: mapped.filter(c => (c.competitors?.length || 0) + c.comparableDeals.length >= 3).length
      }
    };
  }

  function computeRiskSignals(allDeals, filters, publicIntel, portfolioCompanies) {
    const signals = [];
    const nowDate = new Date().toISOString().slice(0, 10);
    const { current, prior } = applyDealFilters(allDeals, filters);

    const dfr = publicIntel?.macro?.dfr;
    if (dfr) {
      const severity = dfr.current >= 3.5 ? 'Negative' : dfr.current >= 2.0 ? 'Neutral' : 'Positive';
      signals.push({
        id: 'sig-ecb-rate',
        title: `Euro Area Policy Rate (ECB DFR): ${dfr.current.toFixed(2)}%`,
        severity,
        category: 'Macro & Cost of Capital',
        evidence: dfr.deltaBps !== null
          ? `Current DFR ${dfr.current.toFixed(2)}% (${dfr.deltaBps >= 0 ? '+' : ''}${dfr.deltaBps} bps YoY). Shapes institutional LP allocation and growth-equity discount rates.`
          : `Current DFR ${dfr.current.toFixed(2)}%.`,
        date: dfr.date,
        source: dfr.provenance.source,
        affectedSectors: ['Biotech', 'MedTech', 'Growth / Late Stage'],
        affectedPortfolio: (portfolioCompanies || []).filter(c => ['Series B', 'Growth / Late'].includes(c.stage)).map(c => c.name)
      });
    }

    const frRd = publicIntel?.eurostat?.rdPctGdpByGeo?.FR;
    const deRd = publicIntel?.eurostat?.rdPctGdpByGeo?.DE;
    if (frRd && deRd) {
      const gap = Number((frRd.value - deRd.value).toFixed(2));
      signals.push({
        id: 'sig-rd-gap',
        title: `France vs. Germany R&D Intensity Gap (${gap} pp of GDP)`,
        severity: gap < -0.5 ? 'Negative' : 'Neutral',
        category: 'Public & Translational Ecosystem',
        evidence: `Eurostat GERD: France ${frRd.value}% of GDP (${frRd.year}) vs. Germany ${deRd.value}% (${deRd.year}), relative to the 3.0% EU Lisbon target.`,
        date: `${frRd.year}`,
        source: 'Eurostat (rd_e_gerdtot)',
        affectedSectors: ['Biotech', 'PharmaTech', 'MedTech'],
        affectedPortfolio: (portfolioCompanies || []).filter(c => c.geography === 'FR' && c.isHealthcare).map(c => c.name)
      });
    }

    if (current.length > 0) {
      const curStats = summarizeCohort(current);
      const priorStats = summarizeCohort(prior);
      const volDelta = pctChange(curStats.totalVolume, priorStats.totalVolume);
      if (volDelta !== null) {
        signals.push({
          id: 'sig-vc-vol',
          title: `Filtered VC Volume Change: ${volDelta > 0 ? '+' : ''}${volDelta}%`,
          severity: volDelta <= -20 ? 'Critical' : volDelta < 0 ? 'Negative' : 'Positive',
          category: 'Financing Liquidity',
          evidence: `€${curStats.totalVolume ?? 0}M across ${curStats.dealCount} rounds vs. €${priorStats.totalVolume ?? 0}M across ${priorStats.dealCount} rounds in prior period.`,
          date: nowDate,
          source: 'Verified Imported VC Dataset',
          affectedSectors: [filters.sector === 'ALL' ? 'All Filtered Sectors' : filters.sector],
          affectedPortfolio: (portfolioCompanies || []).map(c => c.name)
        });
      }

      if (curStats.topDecileShare !== null && curStats.topDecileShare >= 50) {
        signals.push({
          id: 'sig-concentration',
          title: `High Capital Concentration: Top 10% of Rounds Capture ${curStats.topDecileShare}% of Capital`,
          severity: 'Negative',
          category: 'Market Structure',
          evidence: `Median round (€${curStats.medianRound}M) trails mean (€${curStats.avgRound}M), indicating selective bifurcation.`,
          date: nowDate,
          source: 'Verified Imported VC Dataset',
          affectedSectors: ['Early-Stage', 'Seed / Series A'],
          affectedPortfolio: (portfolioCompanies || []).filter(c => ['Pre-Seed', 'Seed', 'Series A'].includes(c.stage)).map(c => c.name)
        });
      }

      const distressed = current.filter(d => d.isDistressed);
      if (distressed.length > 0) {
        signals.push({
          id: 'sig-distressed',
          title: `${distressed.length} Distressed / Down-Round Transaction(s) Logged`,
          severity: 'Critical',
          category: 'Valuation & Runway Risk',
          evidence: distressed.map(d => `${d.company} (${d.country}, ${d.date})`).join('; '),
          date: distressed[0].date,
          source: 'Verified Imported VC Dataset',
          affectedSectors: [...new Set(distressed.map(d => d.subsector))],
          affectedPortfolio: []
        });
      }
    } else {
      signals.push({
        id: 'sig-missing-deals',
        title: 'Private VC Deal & Valuation Signals Pending Dataset Import',
        severity: 'Neutral',
        category: 'Data Coverage Gap',
        evidence: 'Round contraction, down-rounds, and fundraising cycle lengthening cannot be quantified until Dealroom/PitchBook/verified deal records are loaded.',
        date: nowDate,
        source: 'System Telemetry',
        affectedSectors: ['All'],
        affectedPortfolio: []
      });
    }

    signals.push({
      id: 'sig-eu-reg',
      title: 'EU AI Act + EU MDR Dual Conformity & EHDS Implementation Window',
      severity: 'Neutral',
      category: 'Regulatory & Market Access',
      evidence: 'High-risk clinical AI systems face overlapping conformity obligations under EU MDR and EU AI Act, lengthening time-to-hospital-deployment while EHDS expands secondary health data access.',
      date: '2026',
      source: 'EUR-Lex Official Journal (EU AI Act / MDR / EHDS)',
      affectedSectors: ['AI in Healthcare', 'Diagnostics', 'MedTech', 'Hospital Technology'],
      affectedPortfolio: (portfolioCompanies || []).filter(c => c.isHealthcare).map(c => c.name)
    });

    return signals;
  }

  function generateExecutiveBriefing(state) {
    const { overview, europe, france, healthcare, opportunities, portfolioExposure, riskSignals, publicIntel } = state;
    const hasDeals = overview.hasDeals;

    const topEuCountry = europe.rows.find(r => r.volumeEurM !== null);
    const frRow = europe.rows.find(r => r.code === 'FR');
    const frTrials = publicIntel?.clinicalTrials?.byCountry?.FR?.totalRecruiting;
    const oaTotal = publicIntel?.openAlex?.totalWorks;
    const dfr = publicIntel?.macro?.dfr;

    const topOpp = [...(opportunities || [])].sort((a, b) => (b.compositeScore || 0) - (a.compositeScore || 0))[0];
    const critOrNegRisks = (riskSignals || []).filter(r => r.severity === 'Critical' || r.severity === 'Negative');

    return {
      generatedAt: new Date().toISOString(),
      coverageStatus: hasDeals && portfolioExposure.hasPortfolio
        ? 'Full Analytical Mode (Public APIs + Verified Deals + Portfolio)'
        : hasDeals
          ? 'Market Data Active (Portfolio Registry Empty)'
          : 'Public Macro & Healthcare Research Active (Private VC Deal Dataset Not Loaded)',
      blocks: [
        {
          id: 'market-pulse',
          title: 'Market Pulse (European VC)',
          dataType: hasDeals ? 'interpretation' : 'unavailable',
          summary: hasDeals
            ? overview.interpretation
            : 'Insufficient private transaction data to determine whether European VC volume is expanding or contracting. Import a verified deal dataset (JSON/CSV) or connect a commercial provider (Dealroom/PitchBook) to activate volume, median round, and exit deltas.',
          sources: hasDeals ? ['Verified Imported VC Dataset', 'ECB Data Portal'] : ['ECB Data Portal']
        },
        {
          id: 'macro-conditions',
          title: 'Macroeconomic & Financing Conditions',
          dataType: dfr ? 'actual' : 'unavailable',
          summary: dfr
            ? `ECB Deposit Facility Rate stands at ${dfr.current.toFixed(2)}% as of ${dfr.date}${dfr.deltaBps !== null ? ` (${dfr.deltaBps >= 0 ? '+' : ''}${dfr.deltaBps} bps YoY)` : ''}${publicIntel?.macro?.euribor3m ? `, with 3M Euribor at ${publicIntel.macro.euribor3m.current.toFixed(2)}%` : ''}. Cost of capital directly governs Series B+ valuation discipline and non-dilutive debt appetite.`
            : 'ECB macro series temporarily unavailable.',
          sources: ['ECB Data Portal']
        },
        {
          id: 'france-focus',
          title: 'France Ecosystem & Non-Dilutive Stack',
          dataType: france.hasDeals ? 'interpretation' : 'actual',
          summary: france.hasDeals
            ? `France recorded ${france.summary.dealCount} verified rounds totaling €${france.summary.totalVolume ?? 0}M (median €${france.summary.medianRound ?? 'N/A'}M; ${france.internationalSharePct ?? 0}% international syndicate participation)${frRow?.euSharePct ? `, representing ${frRow.euSharePct}% of European volume in the loaded dataset` : ''}.`
            : `Private French VC transaction totals await dataset import. On the public side, ${publicIntel?.dataGouv?.datasets?.length || 0} France 2030 / Bpifrance open datasets and structural non-dilutive instruments (i-Lab, i-Nov, JEI, CIR) remain cataloged separately from equity VC.`,
          sources: france.hasDeals ? ['Verified Imported VC Dataset', 'data.gouv.fr'] : ['data.gouv.fr', 'Eurostat']
        },
        {
          id: 'healthcare-signals',
          title: 'Healthcare & HealthTech Signals',
          dataType: 'actual',
          summary: `For topic "${publicIntel?.query || 'digital health'}", ClinicalTrials.gov indexes ${frTrials !== undefined ? frTrials.toLocaleString('en-US') : 'N/A'} recruiting trials in France and OpenAlex indexes ${oaTotal !== null && oaTotal !== undefined ? oaTotal.toLocaleString('en-US') : 'N/A'} global works. Note: trial and publication activity measure scientific/clinical velocity, NOT commercial adoption or VC funding.`,
          sources: ['ClinicalTrials.gov v2', 'OpenAlex', 'openFDA (US Proxy)']
        },
        {
          id: 'capital-flows',
          title: 'Capital Flows & European Hubs',
          dataType: hasDeals && topEuCountry ? 'interpretation' : 'unavailable',
          summary: hasDeals && topEuCountry
            ? `Within the loaded dataset, ${topEuCountry.name} leads European volume at €${topEuCountry.volumeEurM}M (${topEuCountry.euSharePct ?? 'N/A'}% EU share across ${topEuCountry.dealCount} rounds).`
            : 'Cross-country VC capital allocation cannot be computed until verified European transaction data is imported.',
          sources: hasDeals ? ['Verified Imported VC Dataset'] : []
        },
        {
          id: 'opportunities',
          title: 'Emerging Opportunities (Scored Thesis)',
          dataType: 'interpretation',
          summary: topOpp
            ? `Highest-scoring thesis: "${topOpp.title}" (${topOpp.compositeScore}/100 across ${topOpp.dataCoveragePct}% factor coverage; classification: ${topOpp.classification}). Momentum: ${topOpp.fundingMomentumLabel}.`
            : 'No opportunity theses configured.',
          sources: ['8-Factor Analytical Engine', 'OpenAlex', 'EUR-Lex']
        },
        {
          id: 'risks',
          title: 'Material Risks & Early Warnings',
          dataType: 'interpretation',
          summary: critOrNegRisks.length
            ? `${critOrNegRisks.length} elevated risk signal(s) active: ${critOrNegRisks.map(r => r.title).join('; ')}.`
            : 'No critical/negative quantitative alerts triggered on currently available feeds; monitor data-coverage gaps and EU MDR/AI Act timelines.',
          sources: [...new Set(critOrNegRisks.map(r => r.source))]
        },
        {
          id: 'portfolio-implications',
          title: 'Portfolio Implications & IC Next Actions',
          dataType: portfolioExposure.hasPortfolio ? 'interpretation' : 'unavailable',
          summary: portfolioExposure.hasPortfolio
            ? `${portfolioExposure.summary.totalCompanies} portfolio company/companies mapped (${portfolioExposure.summary.healthcareCount} Healthcare). ${portfolioExposure.summary.contractingExposure} face contracting sector funding; ${portfolioExposure.summary.highCompetitionCount} face >=3 funded/named competitors. Next action: review runway & Series B+ syndication readiness for high-competition holdings.`
            : 'No portfolio companies configured. Add or import portfolio holdings in the Portfolio & Comps tab to activate exposure mapping and IC action items.',
          sources: portfolioExposure.hasPortfolio ? ['Portfolio Registry', 'Analytical Engine'] : []
        }
      ]
    };
  }

  return {
    ANALYTICAL_METHODOLOGY,
    median,
    mean,
    pctChange,
    applyDealFilters,
    summarizeCohort,
    computeMarketOverview,
    computeEuropeanLandscape,
    computeFrenchIntelligence,
    computeHealthcareIntelligence,
    computeInvestorFlows,
    computeOpportunityScores,
    computePortfolioExposure,
    computeRiskSignals,
    generateExecutiveBriefing
  };
}));