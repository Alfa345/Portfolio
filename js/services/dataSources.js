// js/services/dataSources.js
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MarketDataSources = factory();
  }
}(typeof self !== 'undefined' ? self : this, function () {
  // Paid Provider Adapter Interfaces (awaiting commercial credentials)
  const PAID_PROVIDER_ADAPTERS = [
    {
      id: 'dealroom',
      name: 'Dealroom API',
      status: 'awaiting_credentials',
      coverage: 'European & French VC rounds, investor profiles, valuations, exits',
      requiredEnv: 'DEALROOM_API_KEY',
      documentationNote: 'Attach server-side proxy in api/market.js using Dealroom REST v2 /companies & /rounds endpoints and map via MarketNormalizer.validateAndNormalizeDeals().'
    },
    {
      id: 'pitchbook',
      name: 'PitchBook Data Feed',
      status: 'awaiting_credentials',
      coverage: 'Institutional European VC/PE transactions, fund closings, multiples',
      requiredEnv: 'PITCHBOOK_API_TOKEN',
      documentationNote: 'Restricted institutional license; import authorized CSV/JSON exports via Deal Importer or server-side connector.'
    },
    {
      id: 'crunchbase',
      name: 'Crunchbase Enterprise API',
      status: 'awaiting_credentials',
      coverage: 'Global & European startup funding rounds and investor syndicates',
      requiredEnv: 'CRUNCHBASE_API_KEY',
      documentationNote: 'Integrate via /api/market proxy and normalize funding_round entities into the canonical deal schema.'
    }
  ];

  function parseSdmxSeries(json) {
    const seriesObj = json?.dataSets?.[0]?.series;
    const obsDims = json?.structure?.dimensions?.observation?.[0]?.values;
    if (!seriesObj || !Array.isArray(obsDims)) return [];
    const firstSeriesKey = Object.keys(seriesObj)[0];
    const observations = firstSeriesKey ? seriesObj[firstSeriesKey]?.observations : null;
    if (!observations) return [];

    return Object.keys(observations)
      .map(idx => ({
        date: obsDims[Number(idx)]?.id || '',
        value: observations[idx]?.[0]
      }))
      .filter(pt => pt.date && typeof pt.value === 'number' && Number.isFinite(pt.value))
      .sort((a, b) => a.date.localeCompare(b.date));
  }

  function parseEurostatJsonStat(ds) {
    if (!ds || !Array.isArray(ds.id) || !Array.isArray(ds.size) || !ds.dimension || !ds.value) {
      return [];
    }
    const dims = ds.id;
    const sizes = ds.size;
    const strides = new Array(dims.length).fill(1);
    for (let i = dims.length - 2; i >= 0; i--) {
      strides[i] = strides[i + 1] * sizes[i + 1];
    }

    const geoDim = ds.dimension.geo?.category;
    const timeDim = ds.dimension.time?.category;
    if (!geoDim?.index || !timeDim?.index) return [];

    const fixedOffsets = dims.map((dimName, dIdx) => {
      if (dimName === 'geo' || dimName === 'time') return 0;
      const catIndex = ds.dimension[dimName]?.category?.index || {};
      const firstPos = Object.values(catIndex)[0] || 0;
      return firstPos * strides[dIdx];
    });

    const baseOffset = fixedOffsets.reduce((a, b) => a + b, 0);
    const geoIdx = dims.indexOf('geo');
    const timeIdx = dims.indexOf('time');
    const rows = [];

    Object.entries(geoDim.index).forEach(([geoCode, gPos]) => {
      Object.entries(timeDim.index).forEach(([year, tPos]) => {
        const flatIdx = baseOffset + gPos * strides[geoIdx] + tPos * strides[timeIdx];
        const val = Array.isArray(ds.value) ? ds.value[flatIdx] : ds.value[String(flatIdx)];
        if (typeof val === 'number' && Number.isFinite(val)) {
          rows.push({
            geo: geoCode === 'EU27_2020' ? 'EU27' : geoCode,
            geoLabel: geoDim.label?.[geoCode] || geoCode,
            year: String(year),
            value: val
          });
        }
      });
    });

    return rows;
  }

  async function fetchWithProxyFallback(proxySource, directUrl, params = {}, cacheRepo = null, ttlMs = 30 * 60 * 1000) {
    const cacheKey = `${proxySource}:${JSON.stringify(params)}`;
    if (cacheRepo) {
      const cached = cacheRepo.get(cacheKey);
      if (cached) return { ok: true, data: cached, fromCache: true };
    }

    const qs = new URLSearchParams({ source: proxySource, ...params }).toString();
    const proxyUrl = `/api/market?${qs}`;

    async function tryFetch(url) {
      const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
      const timer = controller ? setTimeout(() => controller.abort(), 9000) : null;
      try {
        const res = await fetch(url, controller ? { signal: controller.signal } : undefined);
        if (timer) clearTimeout(timer);
        if (res.status === 404 && url.includes('api.fda.gov')) {
          return { ok: true, data: { meta: { results: { total: 0 } }, results: [] } };
        }
        if (!res.ok) return { ok: false, status: res.status };
        const json = await res.json();
        return { ok: true, data: json };
      } catch (err) {
        if (timer) clearTimeout(timer);
        return { ok: false, error: err.message || 'Network error' };
      }
    }

    // Try serverless proxy first (only when hosted on http/https with /api/market), else direct public API
    let result = { ok: false };
    if (typeof window !== 'undefined' && /^https?:$/.test(window.location.protocol)) {
      result = await tryFetch(proxyUrl);
    }
    if (!result.ok && directUrl) {
      result = await tryFetch(directUrl);
    }

    if (result.ok && cacheRepo) {
      cacheRepo.set(cacheKey, result.data, ttlMs);
    }
    return { ...result, fromCache: false };
  }

  async function fetchAllPublicIntelligence(query = 'digital health', cacheRepo = null) {
    const q = String(query || 'digital health').trim();
    const sanitizedWords = q.split(/\s+/).map(w => w.replace(/[^a-zA-Z0-9-]/g, '')).filter(Boolean);
    const fdaTerm = sanitizedWords.length ? sanitizedWords.map(w => `device_name:${w}`).join('+AND+') : 'device_name:diagnostic';
    const ctCountries = ['France', 'Germany', 'United Kingdom', 'Netherlands', 'Switzerland', 'Sweden'];
    const nowIso = new Date().toISOString();

    const [
      ecbDfrRes,
      ecbEuriborRes,
      ecbFxRes,
      eurostatRdRes,
      eurostatHealthRes,
      oaWorksRes,
      oaYearsRes,
      oaCountriesRes,
      epmcRes,
      fdaListRes,
      fdaCountRes,
      dataGouvRes,
      ...ctCountryRes
    ] = await Promise.all([
      fetchWithProxyFallback('ecb-dfr', 'https://data-api.ecb.europa.eu/service/data/FM/D.U2.EUR.4F.KR.DFR.LEV?lastNObservations=400&format=jsondata', {}, cacheRepo),
      fetchWithProxyFallback('ecb-euribor', 'https://data-api.ecb.europa.eu/service/data/FM/M.U2.EUR.RT.MM.EURIBOR3MD_.HSTA?lastNObservations=36&format=jsondata', {}, cacheRepo),
      fetchWithProxyFallback('ecb-fx', 'https://data-api.ecb.europa.eu/service/data/EXR/D.USD.EUR.SP00.A?lastNObservations=10&format=jsondata', {}, cacheRepo),
      fetchWithProxyFallback('eurostat-rd', 'https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/rd_e_gerdtot?format=JSON&lang=EN&sectperf=TOTAL&unit=PC_GDP&sinceTimePeriod=2019&geo=EU27_2020&geo=FR&geo=DE&geo=NL&geo=SE&geo=ES&geo=IT&geo=BE&geo=CH&geo=UK', {}, cacheRepo, 6 * 60 * 60 * 1000),
      fetchWithProxyFallback('eurostat-health', 'https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/hlth_sha11_hf?format=JSON&lang=EN&freq=A&unit=PC_GDP&icha11_hf=TOT_HF&sinceTimePeriod=2019&geo=EU27_2020&geo=FR&geo=DE&geo=NL&geo=SE&geo=ES&geo=IT&geo=BE&geo=CH', {}, cacheRepo, 6 * 60 * 60 * 1000),
      fetchWithProxyFallback('openalex-works', `https://api.openalex.org/works?search=${encodeURIComponent(q)}&sort=publication_date:desc&per-page=6`, { q }, cacheRepo),
      fetchWithProxyFallback('openalex-years', `https://api.openalex.org/works?search=${encodeURIComponent(q)}&group_by=publication_year`, { q }, cacheRepo),
      fetchWithProxyFallback('openalex-countries', `https://api.openalex.org/works?search=${encodeURIComponent(q)}&group_by=authorships.countries`, { q }, cacheRepo),
      fetchWithProxyFallback('europepmc', `https://www.ebi.ac.uk/europepmc/webservices/rest/search?query=${encodeURIComponent(q)}&format=json&pageSize=6&sort_date=y`, { q }, cacheRepo),
      fetchWithProxyFallback('openfda-list', `https://api.fda.gov/device/510k.json?search=${fdaTerm}&sort=decision_date:desc&limit=6`, { q }, cacheRepo),
      fetchWithProxyFallback('openfda-count', `https://api.fda.gov/device/510k.json?search=${fdaTerm}&count=decision_date`, { q }, cacheRepo),
      fetchWithProxyFallback('datagouv-france', 'https://www.data.gouv.fr/api/1/datasets/?q=france+2030+bpifrance&page_size=6', {}, cacheRepo, 6 * 60 * 60 * 1000),
      ...ctCountries.map((country, idx) =>
        fetchWithProxyFallback(
          'clinicaltrials',
          `https://clinicaltrials.gov/api/v2/studies?query.term=${encodeURIComponent(q)}&query.locn=${encodeURIComponent(country)}&filter.overallStatus=RECRUITING&pageSize=${idx === 0 ? 12 : 1}&countTotal=true&format=json`,
          { q, country, pageSize: idx === 0 ? 12 : 1 },
          cacheRepo
        )
      )
    ]);

    // 1. Macro (ECB)
    const dfrSeries = ecbDfrRes.ok ? parseSdmxSeries(ecbDfrRes.data) : [];
    const euriborSeries = ecbEuriborRes.ok ? parseSdmxSeries(ecbEuriborRes.data) : [];
    const fxSeries = ecbFxRes.ok ? parseSdmxSeries(ecbFxRes.data) : [];
    const latestDfr = dfrSeries.length ? dfrSeries[dfrSeries.length - 1] : null;
    const prevYrDfr = dfrSeries.length > 250 ? dfrSeries[Math.max(0, dfrSeries.length - 252)] : (dfrSeries.length > 1 ? dfrSeries[0] : null);
    const latestEuribor = euriborSeries.length ? euriborSeries[euriborSeries.length - 1] : null;
    const prevYrEuribor = euriborSeries.length > 12 ? euriborSeries[euriborSeries.length - 13] : null;
    const latestUsdPerEur = fxSeries.length ? fxSeries[fxSeries.length - 1] : null;

    const macro = {
      status: ecbDfrRes.ok || ecbEuriborRes.ok ? 'available' : 'unavailable',
      lastUpdated: nowIso,
      dfr: latestDfr ? {
        current: latestDfr.value,
        date: latestDfr.date,
        priorYear: prevYrDfr ? prevYrDfr.value : null,
        priorYearDate: prevYrDfr ? prevYrDfr.date : null,
        deltaBps: prevYrDfr ? Math.round((latestDfr.value - prevYrDfr.value) * 100) : null,
        provenance: {
          source: 'European Central Bank (ECB Data Portal — FM.D.U2.EUR.4F.KR.DFR.LEV)',
          publishedAt: latestDfr.date,
          dataPeriod: 'Daily Policy Rate',
          lastUpdated: nowIso,
          methodology: 'Official ECB Deposit Facility Rate',
          geography: 'Euro Area',
          confidence: 'High',
          dataType: 'actual'
        }
      } : null,
      euribor3m: latestEuribor ? {
        current: latestEuribor.value,
        date: latestEuribor.date,
        priorYear: prevYrEuribor ? prevYrEuribor.value : null,
        deltaBps: prevYrEuribor ? Math.round((latestEuribor.value - prevYrEuribor.value) * 100) : null,
        provenance: {
          source: 'European Central Bank (ECB Data Portal — Euribor 3M)',
          publishedAt: latestEuribor.date,
          dataPeriod: 'Monthly Average',
          lastUpdated: nowIso,
          methodology: 'Euro area 3-month money market rate',
          geography: 'Euro Area',
          confidence: 'High',
          dataType: 'actual'
        }
      } : null,
      liveFxToEur: latestUsdPerEur && latestUsdPerEur.value > 0
        ? { USD: Number((1 / latestUsdPerEur.value).toFixed(4)), date: latestUsdPerEur.date }
        : null
    };

    // 2. Eurostat (R&D + Health Spending)
    const rdRows = eurostatRdRes.ok ? parseEurostatJsonStat(eurostatRdRes.data) : [];
    const healthRows = eurostatHealthRes.ok ? parseEurostatJsonStat(eurostatHealthRes.data) : [];
    const latestByGeo = (rows) => {
      const map = {};
      rows.forEach(r => {
        if (!map[r.geo] || r.year > map[r.geo].year) map[r.geo] = r;
      });
      return map;
    };

    const eurostat = {
      status: rdRows.length || healthRows.length ? 'available' : 'unavailable',
      rdPctGdpByGeo: latestByGeo(rdRows),
      healthPctGdpByGeo: latestByGeo(healthRows),
      provenance: {
        source: 'Eurostat Official API (rd_e_gerdtot & hlth_sha11_hf)',
        publishedAt: eurostatRdRes.data?.updated || nowIso.slice(0, 10),
        dataPeriod: 'Latest Annual Series (1–2Y structural lag)',
        lastUpdated: nowIso,
        methodology: 'OECD Frascati Manual (GERD % GDP) & SHA 2011 Health Expenditure % GDP',
        geography: 'EU-27, CH, UK',
        confidence: 'High',
        dataType: 'actual'
      }
    };

    // 3. ClinicalTrials.gov v2 across FR & EU peers
    const ctCountryTotals = {};
    let franceStudies = [];
    ctCountries.forEach((country, idx) => {
      const res = ctCountryRes[idx];
      const codeMap = { France: 'FR', Germany: 'DE', 'United Kingdom': 'UK', Netherlands: 'NL', Switzerland: 'CH', Sweden: 'SE' };
      const code = codeMap[country];
      if (res && res.ok) {
        ctCountryTotals[code] = {
          country,
          totalRecruiting: typeof res.data.totalCount === 'number' ? res.data.totalCount : (res.data.studies || []).length
        };
        if (idx === 0) franceStudies = res.data.studies || [];
      }
    });

    // 4. OpenAlex (No fabricated fallback!)
    const oaWorks = oaWorksRes.ok ? (oaWorksRes.data.results || []) : [];
    const oaTotalWorks = oaWorksRes.ok ? (oaWorksRes.data.meta?.count ?? null) : null;
    const oaYearly = oaYearsRes.ok && Array.isArray(oaYearsRes.data.group_by)
      ? oaYearsRes.data.group_by
          .filter(g => Number(g.key) >= 2019 && Number(g.key) <= new Date().getFullYear())
          .sort((a, b) => Number(a.key) - Number(b.key))
          .map(g => ({ year: String(g.key), count: g.count }))
      : [];
    const oaCountries = {};
    if (oaCountriesRes.ok && Array.isArray(oaCountriesRes.data.group_by)) {
      oaCountriesRes.data.group_by.forEach(g => {
        const k = String(g.key || '').replace('https://openalex.org/countries/', '').toUpperCase();
        oaCountries[k === 'GB' ? 'UK' : k] = g.count;
      });
    }

    // 5. openFDA 510(k) (Accurate full-corpus yearly count + explicit US benchmark tag)
    const fdaTotal = fdaListRes.ok ? (fdaListRes.data.meta?.results?.total ?? (fdaListRes.data.results || []).length) : null;
    const fdaRecent = fdaListRes.ok ? (fdaListRes.data.results || []).slice(0, 6) : [];
    const fdaYearlyMap = {};
    if (fdaCountRes.ok && Array.isArray(fdaCountRes.data.results)) {
      fdaCountRes.data.results.forEach(item => {
        const rawDate = String(item.time || item.term || '');
        const yr = rawDate.slice(0, 4);
        if (yr >= '2019' && yr <= String(new Date().getFullYear())) {
          fdaYearlyMap[yr] = (fdaYearlyMap[yr] || 0) + (Number(item.count) || 0);
        }
      });
    }
    const fdaYearly = Object.keys(fdaYearlyMap).sort().map(year => ({ year, count: fdaYearlyMap[year] }));

    // 6. Europe PMC
    const epmcHits = epmcRes.ok ? (epmcRes.data.hitCount ?? null) : null;
    const epmcPapers = epmcRes.ok ? (epmcRes.data.resultList?.result || []).slice(0, 6) : [];

    // 7. data.gouv.fr
    const frenchDatasets = dataGouvRes.ok ? (dataGouvRes.data.data || []).slice(0, 6).map(d => ({
      id: d.id,
      title: d.title,
      organization: d.organization?.name || 'French Public Administration',
      lastModified: (d.last_modified || '').slice(0, 10),
      url: d.page || `https://www.data.gouv.fr/fr/datasets/${d.id}/`
    })) : [];

    return {
      query: q,
      lastUpdated: nowIso,
      macro,
      eurostat,
      clinicalTrials: {
        status: Object.keys(ctCountryTotals).length ? 'available' : 'unavailable',
        byCountry: ctCountryTotals,
        franceStudies,
        provenance: {
          source: 'ClinicalTrials.gov API v2',
          publishedAt: nowIso.slice(0, 10),
          dataPeriod: 'Live Recruiting Registry Snapshot',
          lastUpdated: nowIso,
          methodology: 'Sponsor-reported recruiting studies matching query & location; not proof of commercial adoption',
          geography: 'France & European Peer Hubs',
          confidence: 'High',
          dataType: 'actual'
        }
      },
      openAlex: {
        status: oaWorksRes.ok ? 'available' : 'unavailable',
        totalWorks: oaTotalWorks,
        works: oaWorks,
        yearly: oaYearly,
        byCountry: oaCountries,
        provenance: {
          source: 'OpenAlex Research Graph API',
          publishedAt: nowIso.slice(0, 10),
          dataPeriod: '2019–Present',
          lastUpdated: nowIso,
          methodology: 'Full-index publication & country affiliation count (research output ≠ funding or commercial revenue)',
          geography: 'Global & European Authorship',
          confidence: 'High',
          dataType: 'actual'
        }
      },
      europePmc: {
        status: epmcRes.ok ? 'available' : 'unavailable',
        hitCount: epmcHits,
        papers: epmcPapers,
        provenance: {
          source: 'EMBL-EBI Europe PMC REST API',
          publishedAt: nowIso.slice(0, 10),
          dataPeriod: 'Latest Indexed Literature',
          lastUpdated: nowIso,
          methodology: 'Peer-reviewed biomedical literature & preprints',
          geography: 'Global',
          confidence: 'High',
          dataType: 'actual'
        }
      },
      openFda: {
        status: fdaListRes.ok ? 'available' : 'unavailable',
        totalClearances: fdaTotal,
        recentDevices: fdaRecent,
        yearly: fdaYearly,
        provenance: {
          source: 'US openFDA Device 510(k) API',
          publishedAt: nowIso.slice(0, 10),
          dataPeriod: '2019–Present (decision_date aggregation)',
          lastUpdated: nowIso,
          methodology: 'US FDA 510(k) clearances used strictly as a US MedTech regulatory proxy; NOT equivalent to EU CE MDR approval',
          geography: 'United States (Benchmark)',
          confidence: 'High',
          dataType: 'actual'
        }
      },
      dataGouv: {
        status: dataGouvRes.ok ? 'available' : 'unavailable',
        datasets: frenchDatasets,
        provenance: {
          source: 'data.gouv.fr API v1 (France 2030 / Bpifrance Open Data)',
          publishedAt: nowIso.slice(0, 10),
          dataPeriod: 'Official Open Catalog',
          lastUpdated: nowIso,
          methodology: 'French public open data catalog metadata (non-dilutive & public program records)',
          geography: 'France',
          confidence: 'High',
          dataType: 'actual'
        }
      }
    };
  }

  return {
    PAID_PROVIDER_ADAPTERS,
    parseSdmxSeries,
    parseEurostatJsonStat,
    fetchAllPublicIntelligence
  };
}));