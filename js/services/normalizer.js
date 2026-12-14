// js/services/normalizer.js
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MarketNormalizer = factory();
  }
}(typeof self !== 'undefined' ? self : this, function () {
  const EUROPEAN_COUNTRIES = {
    FR: { code: 'FR', name: 'France', region: 'France' },
    DE: { code: 'DE', name: 'Germany', region: 'DACH' },
    UK: { code: 'UK', name: 'United Kingdom', region: 'UK & Ireland' },
    NL: { code: 'NL', name: 'Netherlands', region: 'Benelux' },
    CH: { code: 'CH', name: 'Switzerland', region: 'DACH' },
    SE: { code: 'SE', name: 'Sweden', region: 'Nordics' },
    ES: { code: 'ES', name: 'Spain', region: 'Southern Europe' },
    IT: { code: 'IT', name: 'Italy', region: 'Southern Europe' },
    BE: { code: 'BE', name: 'Belgium', region: 'Benelux' },
    DK: { code: 'DK', name: 'Denmark', region: 'Nordics' },
    NO: { code: 'NO', name: 'Norway', region: 'Nordics' },
    FI: { code: 'FI', name: 'Finland', region: 'Nordics' },
    IE: { code: 'IE', name: 'Ireland', region: 'UK & Ireland' },
    AT: { code: 'AT', name: 'Austria', region: 'DACH' },
    PT: { code: 'PT', name: 'Portugal', region: 'Southern Europe' },
    PL: { code: 'PL', name: 'Poland', region: 'CEE' }
  };

  const COUNTRY_ALIASES = {
    fr: 'FR', fra: 'FR', france: 'FR',
    de: 'DE', deu: 'DE', germany: 'DE', deutschland: 'DE',
    uk: 'UK', gb: 'UK', gbr: 'UK', 'united kingdom': 'UK', britain: 'UK', england: 'UK',
    nl: 'NL', nld: 'NL', netherlands: 'NL', 'the netherlands': 'NL', holland: 'NL',
    ch: 'CH', che: 'CH', switzerland: 'CH', suisse: 'CH',
    se: 'SE', swe: 'SE', sweden: 'SE',
    es: 'ES', esp: 'ES', spain: 'ES',
    it: 'IT', ita: 'IT', italy: 'IT',
    be: 'BE', bel: 'BE', belgium: 'BE',
    dk: 'DK', dnk: 'DK', denmark: 'DK',
    no: 'NO', nor: 'NO', norway: 'NO',
    fi: 'FI', fin: 'FI', finland: 'FI',
    ie: 'IE', irl: 'IE', ireland: 'IE',
    at: 'AT', aut: 'AT', austria: 'AT',
    pt: 'PT', prt: 'PT', portugal: 'PT',
    pl: 'PL', pol: 'PL', poland: 'PL'
  };

  const HEALTHCARE_SUBSECTORS = [
    'Digital Health',
    'HealthTech',
    'MedTech',
    'Biotech',
    'PharmaTech',
    'Diagnostics',
    'AI in Healthcare',
    'Clinical Trials Technology',
    'Hospital Technology',
    'Remote Patient Monitoring',
    'Preventive Healthcare',
    'Personalized Medicine',
    'Medical Robotics',
    'Healthcare Infrastructure',
    'Care Delivery Innovation'
  ];

  // Fallback reference FX rates ONLY used if live ECB FX rate is unavailable, flagged as 'estimate'
  const FALLBACK_FX_TO_EUR = {
    EUR: 1,
    USD: 0.92,
    GBP: 1.17,
    CHF: 1.06,
    SEK: 0.088,
    DKK: 0.134,
    NOK: 0.086
  };

  function normalizeCountry(raw) {
    if (!raw) return 'UNKNOWN';
    const key = String(raw).trim().toLowerCase();
    return COUNTRY_ALIASES[key] || (EUROPEAN_COUNTRIES[key.toUpperCase()] ? key.toUpperCase() : 'OTHER');
  }

  function normalizeStage(raw) {
    if (!raw) return 'Unknown';
    const s = String(raw).trim().toLowerCase();
    if (/pre[\s-]?seed|angel/.test(s)) return 'Pre-Seed';
    if (/\bseed\b/.test(s)) return 'Seed';
    if (/series[\s-]?a|\ba\b/.test(s)) return 'Series A';
    if (/series[\s-]?b|\bb\b/.test(s)) return 'Series B';
    if (/series[\s-]?[c-g]|growth|late|pe|crossover/.test(s)) return 'Growth / Late';
    if (/debt|loan|venture debt/.test(s)) return 'Venture Debt';
    if (/grant|subsi|non[\s-]?dilutive|france 2030|bpifrance/.test(s)) return 'Grant / Non-Dilutive';
    if (/m&a|acqui|merger|ipo|exit/.test(s)) return 'Exit / M&A';
    return 'Other';
  }

  function normalizeStageBucket(stage) {
    const s = normalizeStage(stage);
    if (s === 'Pre-Seed' || s === 'Seed' || s === 'Series A') return 'Early-Stage';
    if (s === 'Series B' || s === 'Growth / Late') return 'Late & Growth';
    return s;
  }

  function normalizeSubsector(raw) {
    if (!raw) return 'Other';
    const s = String(raw).trim().toLowerCase();
    const exact = HEALTHCARE_SUBSECTORS.find(sub => sub.toLowerCase() === s);
    if (exact) return exact;
    if (/robot/.test(s)) return 'Medical Robotics';
    if (/clinical trial|decentralized trial|cro/.test(s)) return 'Clinical Trials Technology';
    if (/remote|telemonitor|rpm/.test(s)) return 'Remote Patient Monitoring';
    if (/hospital|ehr|ambient|workflow|ops/.test(s)) return 'Hospital Technology';
    if (/diagnos|radiology|pathology|imaging|biomarker/.test(s)) return 'Diagnostics';
    if (/ai|machine learning|foundation model/.test(s)) return 'AI in Healthcare';
    if (/pharma|drug discovery|techbio/.test(s)) return 'PharmaTech';
    if (/biotech|therap|gene|cell|biolog/.test(s)) return 'Biotech';
    if (/medtech|device|implant|surgical/.test(s)) return 'MedTech';
    if (/prevent|longevity|wellness|metabolic/.test(s)) return 'Preventive Healthcare';
    if (/personal|precision|genomic/.test(s)) return 'Personalized Medicine';
    if (/infra|interop|fhir|data platform/.test(s)) return 'Healthcare Infrastructure';
    if (/care delivery|clinic|telehealth|virtual care/.test(s)) return 'Care Delivery Innovation';
    if (/digital health|dtx/.test(s)) return 'Digital Health';
    if (/healthtech|health tech/.test(s)) return 'HealthTech';
    return String(raw).trim();
  }

  function isHealthcareSector(sector, subsector) {
    const combined = `${sector || ''} ${subsector || ''}`.toLowerCase();
    if (HEALTHCARE_SUBSECTORS.some(h => h.toLowerCase() === String(subsector || '').toLowerCase())) {
      return true;
    }
    return /health|med|bio|pharma|clinic|hospital|diagnos|patient|care|life science/.test(combined);
  }

  function parseNumericAmount(val) {
    if (typeof val === 'number') return Number.isFinite(val) ? val : null;
    if (val === null || val === undefined || val === '') return null;
    const str = String(val).trim().replace(/[€$£,\s]/g, '');
    const mMatch = str.match(/^(-?\d+(?:\.\d+)?)\s*(m|mn|million)?$/i);
    if (mMatch) return Number(mMatch[1]);
    const bMatch = str.match(/^(-?\d+(?:\.\d+)?)\s*(b|bn|billion)$/i);
    if (bMatch) return Number(bMatch[1]) * 1000;
    const kMatch = str.match(/^(-?\d+(?:\.\d+)?)\s*(k|thousand)$/i);
    if (kMatch) return Number(kMatch[1]) / 1000;
    const n = Number(str);
    return Number.isFinite(n) ? n : null;
  }

  function normalizeCurrencyToEur(amount, currency = 'EUR', liveFxRates = null) {
    const num = parseNumericAmount(amount);
    if (num === null || num < 0) return { amountEurM: null, fxType: 'unavailable', fxRate: null };
    const cur = String(currency || 'EUR').trim().toUpperCase();
    if (cur === 'EUR' || cur === '€') {
      return { amountEurM: num, fxType: 'actual', fxRate: 1 };
    }
    if (liveFxRates && typeof liveFxRates[cur] === 'number' && liveFxRates[cur] > 0) {
      return {
        amountEurM: Number((num * liveFxRates[cur]).toFixed(4)),
        fxType: 'actual',
        fxRate: liveFxRates[cur]
      };
    }
    if (FALLBACK_FX_TO_EUR[cur]) {
      return {
        amountEurM: Number((num * FALLBACK_FX_TO_EUR[cur]).toFixed(4)),
        fxType: 'estimate',
        fxRate: FALLBACK_FX_TO_EUR[cur]
      };
    }
    return { amountEurM: null, fxType: 'unavailable', fxRate: null };
  }

  function normalizeDateIso(raw) {
    if (!raw) return null;
    const str = String(raw).trim();
    const isoMatch = str.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (isoMatch) return `${isoMatch[1]}-${isoMatch[2]}-${isoMatch[3]}`;
    const ymMatch = str.match(/^(\d{4})-(\d{2})$/);
    if (ymMatch) return `${ymMatch[1]}-${ymMatch[2]}-01`;
    const d = new Date(str);
    if (Number.isNaN(d.getTime())) return null;
    return d.toISOString().slice(0, 10);
  }

  function getQuarterKey(dateIso) {
    if (!dateIso || dateIso.length < 7) return null;
    const y = Number(dateIso.slice(0, 4));
    const m = Number(dateIso.slice(5, 7));
    if (!y || !m) return null;
    const q = Math.ceil(m / 3);
    return `${y}-Q${q}`;
  }

  function parseCsv(text) {
    if (!text || typeof text !== 'string') return [];
    const clean = text.replace(/^\uFEFF/, '');
    const rows = [];
    let row = [];
    let field = '';
    let inQuotes = false;

    for (let i = 0; i < clean.length; i++) {
      const ch = clean[i];
      const next = clean[i + 1];

      if (inQuotes) {
        if (ch === '"' && next === '"') {
          field += '"';
          i++;
        } else if (ch === '"') {
          inQuotes = false;
        } else {
          field += ch;
        }
      } else if (ch === '"') {
        inQuotes = true;
      } else if (ch === ',') {
        row.push(field.trim());
        field = '';
      } else if (ch === '\r' && next === '\n') {
        row.push(field.trim());
        if (row.some(cell => cell !== '')) rows.push(row);
        row = [];
        field = '';
        i++;
      } else if (ch === '\n' || ch === '\r') {
        row.push(field.trim());
        if (row.some(cell => cell !== '')) rows.push(row);
        row = [];
        field = '';
      } else {
        field += ch;
      }
    }
    row.push(field.trim());
    if (row.some(cell => cell !== '')) rows.push(row);

    if (rows.length < 2) return [];
    const headers = rows[0].map(h => h.trim());
    return rows.slice(1).map(r => {
      const obj = {};
      headers.forEach((h, idx) => {
        if (h) obj[h] = r[idx] !== undefined ? r[idx] : '';
      });
      return obj;
    });
  }

  function parseArrayInput(rawInput) {
    if (Array.isArray(rawInput)) return rawInput;
    const trimmed = String(rawInput || '').trim();
    if (!trimmed) return [];
    if (trimmed.startsWith('[') || trimmed.startsWith('{')) {
      const parsed = JSON.parse(trimmed);
      if (Array.isArray(parsed)) return parsed;
      if (parsed && Array.isArray(parsed.deals)) return parsed.deals;
      if (parsed && Array.isArray(parsed.companies)) return parsed.companies;
      if (parsed && Array.isArray(parsed.data)) return parsed.data;
      throw new Error('JSON must be an array or contain a "deals" / "companies" array.');
    }
    return parseCsv(trimmed);
  }

  function splitList(val) {
    if (Array.isArray(val)) return val.map(v => String(v).trim()).filter(Boolean);
    if (!val) return [];
    return String(val)
      .split(/[;|]/)
      .flatMap(part => (part.includes(',') && !part.includes('(') ? part.split(',') : [part]))
      .map(s => s.trim())
      .filter(Boolean);
  }

  function dealFingerprint(deal) {
    const nameKey = String(deal.company || '').toLowerCase().replace(/[^a-z0-9]/g, '');
    const monthKey = (deal.date || '').slice(0, 7);
    const stageKey = (deal.stage || '').toLowerCase();
    const amtKey = deal.amountEurM !== null ? Math.round(deal.amountEurM * 10) : 'na';
    return `${nameKey}::${stageKey}::${monthKey}::${amtKey}`;
  }

  function validateAndNormalizeDeals(rawRecords, options = {}) {
    const records = parseArrayInput(rawRecords);
    const existingDeals = Array.isArray(options.existingDeals) ? options.existingDeals : [];
    const seen = new Set(existingDeals.map(dealFingerprint));
    const validDeals = [];
    const duplicates = [];
    const errors = [];

    records.forEach((raw, idx) => {
      const rowNum = idx + 1;
      const company = String(raw.company || raw.startup || raw.name || '').trim();
      const date = normalizeDateIso(raw.date || raw.announcedAt || raw.announcement_date);
      const rawCountry = raw.country || raw.geography || raw.hq_country;
      const country = normalizeCountry(rawCountry);
      const stage = normalizeStage(raw.stage || raw.funding_stage || raw.round_type);
      const rawAmt = raw.amountEurM !== undefined ? raw.amountEurM : (raw.amount || raw.amount_m || raw.raised);
      const currency = raw.currency || 'EUR';
      const fx = normalizeCurrencyToEur(rawAmt, currency, options.liveFxRates);
      const sector = String(raw.sector || '').trim() || (isHealthcareSector('', raw.subsector) ? 'Healthcare' : 'Unspecified');
      const subsector = normalizeSubsector(raw.subsector || raw.vertical || raw.sector);
      const source = String(raw.source || options.defaultSource || 'User Verified Import').trim();
      const sourceUrl = String(raw.sourceUrl || raw.url || '').trim();

      if (!company) {
        errors.push({ row: rowNum, reason: 'Missing required field: company' });
        return;
      }
      if (!date) {
        errors.push({ row: rowNum, company, reason: 'Missing or invalid announcement date (expected YYYY-MM-DD)' });
        return;
      }
      if (country === 'UNKNOWN') {
        errors.push({ row: rowNum, company, reason: 'Missing country' });
        return;
      }

      const investors = splitList(raw.investors);
      const leadInvestor = String(raw.leadInvestor || raw.lead_investor || investors[0] || '').trim();
      const financingType = String(raw.financingType || raw.financing_type || '').trim() ||
        (stage === 'Grant / Non-Dilutive' ? 'Non-Dilutive' : stage === 'Venture Debt' ? 'Debt' : 'Equity');

      const normalized = {
        id: raw.id || `deal-${company.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${date}-${rowNum}`,
        company,
        country,
        sector,
        subsector,
        isHealthcare: isHealthcareSector(sector, subsector),
        stage,
        stageBucket: normalizeStageBucket(stage),
        financingType,
        amountEurM: fx.amountEurM,
        originalAmount: parseNumericAmount(rawAmt),
        originalCurrency: String(currency).toUpperCase(),
        fxType: fx.fxType,
        valuationEurM: parseNumericAmount(raw.valuationEurM || raw.valuation_m),
        date,
        quarter: getQuarterKey(date),
        investors,
        leadInvestor,
        isInternationalSyndicate: Boolean(raw.isInternationalSyndicate || raw.international_investors === 'true' || raw.international_investors === true),
        previousFundingEurM: parseNumericAmount(raw.previousFundingEurM || raw.previous_funding_m),
        isDistressed: Boolean(raw.isDistressed || raw.distressed === 'true' || raw.distressed === true),
        isExit: stage === 'Exit / M&A' || Boolean(raw.isExit),
        exitType: raw.exitType || raw.exit_type || (stage === 'Exit / M&A' ? (String(raw.round_type || '').toLowerCase().includes('ipo') ? 'IPO' : 'M&A') : null),
        description: String(raw.description || raw.short_description || '').trim(),
        provenance: {
          source,
          sourceUrl: /^https?:\/\//i.test(sourceUrl) ? sourceUrl : '',
          publishedAt: date,
          importedAt: new Date().toISOString(),
          confidence: raw.confidence || (fx.fxType === 'actual' ? 'High' : 'Medium'),
          dataType: 'actual'
        }
      };

      const fp = dealFingerprint(normalized);
      if (seen.has(fp)) {
        duplicates.push({ row: rowNum, company, date, stage, fingerprint: fp });
        return;
      }
      seen.add(fp);
      validDeals.push(normalized);
    });

    return {
      validDeals,
      duplicates,
      errors,
      report: {
        totalRead: records.length,
        importedCount: validDeals.length,
        duplicateCount: duplicates.length,
        errorCount: errors.length,
        currenciesNormalized: [...new Set(validDeals.map(d => d.originalCurrency))],
        fxEstimateCount: validDeals.filter(d => d.fxType === 'estimate').length,
        timestamp: new Date().toISOString()
      }
    };
  }

  function validateAndNormalizePortfolio(rawRecords, existingCompanies = []) {
    const records = parseArrayInput(rawRecords);
    const existingNames = new Set(existingCompanies.map(c => String(c.name || '').trim().toLowerCase()));
    const validCompanies = [];
    const duplicates = [];
    const errors = [];

    records.forEach((raw, idx) => {
      const rowNum = idx + 1;
      const name = String(raw.name || raw.company || '').trim();
      const country = normalizeCountry(raw.geography || raw.country);
      const subsector = normalizeSubsector(raw.subsector || raw.sector);
      const sector = String(raw.sector || (isHealthcareSector('', subsector) ? 'Healthcare' : '')).trim();
      const stage = normalizeStage(raw.stage || raw.investmentStage || raw.investment_stage);
      const businessModel = String(raw.businessModel || raw.business_model || 'B2B').trim();

      if (!name) {
        errors.push({ row: rowNum, reason: 'Missing company name' });
        return;
      }
      if (!sector) {
        errors.push({ row: rowNum, company: name, reason: 'Missing sector' });
        return;
      }

      const key = name.toLowerCase();
      if (existingNames.has(key)) {
        duplicates.push({ row: rowNum, name });
        return;
      }
      existingNames.add(key);

      validCompanies.push({
        id: raw.id || `pf-${key.replace(/[^a-z0-9]+/g, '-')}-${Date.now()}-${rowNum}`,
        name,
        sector,
        subsector,
        isHealthcare: isHealthcareSector(sector, subsector),
        geography: country === 'UNKNOWN' ? 'FR' : country,
        businessModel,
        stage: stage === 'Unknown' ? 'Seed' : stage,
        investedDate: normalizeDateIso(raw.investedDate || raw.invested_date) || null,
        trends: splitList(raw.trends),
        competitors: splitList(raw.competitors),
        comparables: splitList(raw.comparables),
        notes: String(raw.notes || '').trim(),
        updatedAt: new Date().toISOString()
      });
    });

    return {
      validCompanies,
      duplicates,
      errors,
      report: {
        totalRead: records.length,
        importedCount: validCompanies.length,
        duplicateCount: duplicates.length,
        errorCount: errors.length,
        timestamp: new Date().toISOString()
      }
    };
  }

  return {
    EUROPEAN_COUNTRIES,
    HEALTHCARE_SUBSECTORS,
    FALLBACK_FX_TO_EUR,
    normalizeCountry,
    normalizeStage,
    normalizeStageBucket,
    normalizeSubsector,
    isHealthcareSector,
    parseNumericAmount,
    normalizeCurrencyToEur,
    normalizeDateIso,
    getQuarterKey,
    parseCsv,
    parseArrayInput,
    dealFingerprint,
    validateAndNormalizeDeals,
    validateAndNormalizePortfolio
  };
}));