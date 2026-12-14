// api/market.js — Official Public API Proxy & TTL Cache (Vercel Serverless)
const CACHE = new Map();
const DEFAULT_TTL_MS = 15 * 60 * 1000; // 15 minutes

function getCached(key) {
  const entry = CACHE.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    CACHE.delete(key);
    return null;
  }
  return entry.data;
}

function setCached(key, data, ttlMs = DEFAULT_TTL_MS) {
  CACHE.set(key, { data, expiresAt: Date.now() + ttlMs });
}

function buildTargetUrl(source, params) {
  const q = String(params.q || 'digital health').trim();
  const country = String(params.country || 'France').trim();
  const sanitizedWords = q
    .split(/\s+/)
    .map(w => w.replace(/[^a-zA-Z0-9-]/g, ''))
    .filter(Boolean);
  const fdaTerm = sanitizedWords.length
    ? sanitizedWords.map(w => `device_name:${w}`).join('+AND+')
    : 'device_name:diagnostic';

  switch (source) {
    case 'ecb-dfr':
      return 'https://data-api.ecb.europa.eu/service/data/FM/D.U2.EUR.4F.KR.DFR.LEV?lastNObservations=400&format=jsondata';
    case 'ecb-euribor':
      return 'https://data-api.ecb.europa.eu/service/data/FM/M.U2.EUR.RT.MM.EURIBOR3MD_.HSTA?lastNObservations=36&format=jsondata';
    case 'ecb-fx':
      return 'https://data-api.ecb.europa.eu/service/data/EXR/D.USD.EUR.SP00.A?lastNObservations=10&format=jsondata';
    case 'eurostat-rd':
      return 'https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/rd_e_gerdtot?format=JSON&lang=EN&sectperf=TOTAL&unit=PC_GDP&sinceTimePeriod=2019&geo=EU27_2020&geo=FR&geo=DE&geo=NL&geo=SE&geo=ES&geo=IT&geo=BE&geo=CH&geo=UK';
    case 'eurostat-health':
      return 'https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/hlth_sha11_hf?format=JSON&lang=EN&freq=A&unit=PC_GDP&icha11_hf=TOT_HF&sinceTimePeriod=2019&geo=EU27_2020&geo=FR&geo=DE&geo=NL&geo=SE&geo=ES&geo=IT&geo=BE&geo=CH';
    case 'clinicaltrials':
      return `https://clinicaltrials.gov/api/v2/studies?query.term=${encodeURIComponent(q)}&query.locn=${encodeURIComponent(country)}&filter.overallStatus=RECRUITING&pageSize=${Number(params.pageSize) || 10}&countTotal=true&format=json`;
    case 'europepmc':
      return `https://www.ebi.ac.uk/europepmc/webservices/rest/search?query=${encodeURIComponent(q)}&format=json&pageSize=6&sort_date=y`;
    case 'openalex-works':
      return `https://api.openalex.org/works?search=${encodeURIComponent(q)}&sort=publication_date:desc&per-page=6`;
    case 'openalex-years':
      return `https://api.openalex.org/works?search=${encodeURIComponent(q)}&group_by=publication_year`;
    case 'openalex-countries':
      return `https://api.openalex.org/works?search=${encodeURIComponent(q)}&group_by=authorships.countries`;
    case 'openfda-list':
      return `https://api.fda.gov/device/510k.json?search=${fdaTerm}&sort=decision_date:desc&limit=6`;
    case 'openfda-count':
      return `https://api.fda.gov/device/510k.json?search=${fdaTerm}&count=decision_date`;
    case 'datagouv-france':
      return 'https://www.data.gouv.fr/api/1/datasets/?q=france+2030+bpifrance&page_size=6';
    default:
      return null;
  }
}

module.exports = async function handler(req, res) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const source = String(req.query?.source || '');
  const targetUrl = buildTargetUrl(source, req.query || {});
  if (!targetUrl) {
    return res.status(400).json({ error: 'Invalid or unsupported public source' });
  }

  const cacheKey = `${source}:${targetUrl}`;
  const cached = getCached(cacheKey);
  if (cached) {
    res.setHeader('X-Cache', 'HIT');
    return res.status(200).json(cached);
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 9000);

  try {
    const upstream = await fetch(targetUrl, {
      signal: controller.signal,
      headers: { Accept: 'application/json' }
    });
    clearTimeout(timeout);

    if (upstream.status === 404 && source.startsWith('openfda')) {
      const emptyFda = { meta: { results: { total: 0 } }, results: [] };
      setCached(cacheKey, emptyFda, DEFAULT_TTL_MS);
      return res.status(200).json(emptyFda);
    }

    if (!upstream.ok) {
      return res.status(upstream.status).json({ error: `Upstream returned ${upstream.status}` });
    }

    const data = await upstream.json();
    setCached(cacheKey, data, DEFAULT_TTL_MS);
    res.setHeader('X-Cache', 'MISS');
    return res.status(200).json(data);
  } catch (err) {
    clearTimeout(timeout);
    return res.status(502).json({ error: err.message || 'Upstream fetch failed' });
  }
};