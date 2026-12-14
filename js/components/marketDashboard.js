// js/components/marketDashboard.js
(function (root) {
  const esc = s => String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

  const safeUrl = u => (/^https?:\/\//i.test(String(u || '')) ? esc(u) : '');

 const supabaseRepo = {
  async list() {
    const { data } = await supabase.from('portfolio_companies').select('*');
    return data;
  },
  async upsert(record) {
    const { data } = await supabase.from('portfolio_companies').upsert(record).select();
    return data;
  }
};

  const state = {
    initialized: false,
    loadingPublic: false,
    activeTab: 'briefing',
    hcQuery: 'digital health',
    filters: {
      period: '1y',
      geography: 'ALL',
      sector: 'ALL',
      stage: 'ALL'
    },
    dealSearch: '',
    dealSubView: 'latest',
    publicIntel: null,
    deals: store.dealsRepo.list(),
    dealsMeta: store.dealsRepo.getMeta(),
    portfolio: store.portfolioRepo.list(),
    computed: null,
    lastImportReport: null,
    lastPortfolioReport: null
  };

  function typeBadge(dataType) {
    const map = {
      actual: { label: 'Actual', cls: 'badge-actual' },
      estimate: { label: 'Estimate', cls: 'badge-estimate' },
      scenario: { label: 'Scenario', cls: 'badge-scenario' },
      interpretation: { label: 'Analytical Interpretation', cls: 'badge-interp' },
      unavailable: { label: 'Data Unavailable', cls: 'badge-unavail' }
    };
    const cfg = map[dataType] || map.unavailable;
    return `<span class="intel-badge ${cfg.cls}">${cfg.label}</span>`;
  }

  function formatNum(val, suffix = '') {
    if (val === null || val === undefined || Number.isNaN(val)) return '<span class="text-[#666666]">Data unavailable</span>';
    if (typeof val === 'string') return `${esc(val)}${suffix}`;
    return `${val.toLocaleString('en-US')}${suffix}`;
  }

  function recompute() {
    const E = root.MarketAnalyticsEngine;
    const tax = PORTFOLIO_DATA.marketTaxonomy;
    const overview = E.computeMarketOverview(state.deals, state.filters, state.publicIntel);
    const europe = E.computeEuropeanLandscape(state.deals, state.filters, state.publicIntel);
    const france = E.computeFrenchIntelligence(state.deals, state.filters, state.publicIntel, tax);
    const healthcare = E.computeHealthcareIntelligence(state.deals, state.filters, state.publicIntel, tax);
    const investors = E.computeInvestorFlows(state.deals, state.filters);
    const opportunities = E.computeOpportunityScores(tax.opportunityTheses, state.deals, state.filters, state.publicIntel);
    const portfolioExposure = E.computePortfolioExposure(state.portfolio, state.deals, state.filters, tax.healthcareTrends, state.publicIntel);
    const riskSignals = E.computeRiskSignals(state.deals, state.filters, state.publicIntel, state.portfolio);
    const briefing = E.generateExecutiveBriefing({
      overview, europe, france, healthcare, opportunities, portfolioExposure, riskSignals, publicIntel: state.publicIntel
    });

    state.computed = {
      overview, europe, france, healthcare, investors, opportunities, portfolioExposure, riskSignals, briefing
    };
  }

  async function refreshPublicApis(overrideQuery) {
    if (overrideQuery) state.hcQuery = overrideQuery;
    state.loadingPublic = true;
    renderHeaderStatus();

    try {
      state.publicIntel = await root.MarketDataSources.fetchAllPublicIntelligence(state.hcQuery, store.cacheRepo);
    } catch (_) {
      // Keep prior state or null safely
    } finally {
      state.loadingPublic = false;
      recompute();
      renderAll();
    }
  }

  function setTab(tabId) {
    state.activeTab = tabId;
    document.querySelectorAll('[data-mkt-tab]').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.mktTab === tabId);
    });
    document.querySelectorAll('[data-mkt-panel]').forEach(panel => {
      panel.classList.toggle('hidden', panel.dataset.mktPanel !== tabId);
    });
  }

  function updateFilter(key, val) {
    state.filters[key] = val;
    recompute();
    renderAll();
  }

  function renderHeaderStatus() {
    const el = document.getElementById('mkt-telemetry-bar');
    if (!el) return;
    const dealCount = state.deals.length;
    const pfCount = state.portfolio.length;
    const syncTime = state.publicIntel?.lastUpdated
      ? new Date(state.publicIntel.lastUpdated).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      : 'Pending';
    el.innerHTML = `
      <div class="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono-label">
        <div class="flex flex-wrap items-center gap-3 text-[#444444]">
          <span>Public APIs: <strong class="text-[#111111]">${state.loadingPublic ? 'Syncing...' : `Synced ${syncTime}`}</strong></span>
          <span>·</span>
          <span>Verified Deals: <strong class="text-[#111111]">${dealCount}</strong></span>
          <span>·</span>
          <span>Portfolio Holdings: <strong class="text-[#111111]">${pfCount}</strong></span>
        </div>
        <div class="flex flex-wrap items-center gap-2">
          <button type="button" onclick="MarketDashboard.openModal('deals')" class="btn-outline px-2.5 py-1 text-[11px] font-mono-label">Import VC Deals</button>
          <button type="button" onclick="MarketDashboard.openModal('portfolio')" class="btn-outline px-2.5 py-1 text-[11px] font-mono-label">Manage Portfolio (${pfCount})</button>
          <button type="button" onclick="MarketDashboard.refreshPublicApis()" class="btn-solid px-2.5 py-1 text-[11px] font-mono-label">${state.loadingPublic ? 'Syncing...' : 'Refresh APIs'}</button>
        </div>
      </div>
    `;
  }

  function renderBriefing() {
    const el = document.getElementById('mkt-panel-briefing');
    if (!el || !state.computed) return;
    const b = state.computed.briefing;

    el.innerHTML = `
      <div class="box p-5 mb-5">
        <div class="flex flex-wrap items-center justify-between gap-2 pb-3 mb-4 border-b hairline">
          <div>
            <div class="font-mono-label text-[11px] uppercase tracking-wider text-[#666666]">Section 11 · Deterministic Executive Investment Briefing</div>
            <h2 class="text-lg font-semibold text-[#111111] mt-0.5">IC Market &amp; Portfolio Intelligence Summary</h2>
          </div>
          <div class="text-right font-mono-label text-[11px] text-[#666666]">
            <div>${esc(b.coverageStatus)}</div>
            <div>Generated ${esc(b.generatedAt.slice(0, 16).replace('T', ' '))} UTC</div>
          </div>
        </div>
        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          ${b.blocks.map(blk => `
            <div class="box-white p-4 flex flex-col justify-between">
              <div>
                <div class="flex items-center justify-between gap-2 mb-2">
                  <h3 class="text-sm font-semibold text-[#111111]">${esc(blk.title)}</h3>
                  ${typeBadge(blk.dataType)}
                </div>
                <p class="text-xs text-[#222222] leading-relaxed">${esc(blk.summary)}</p>
              </div>
              <div class="font-mono-label text-[10px] text-[#666666] mt-3 pt-2 border-t hairline">
                Sources: ${blk.sources.length ? esc(blk.sources.join(' · ')) : 'None loaded'}
              </div>
            </div>
          `).join('')}
        </div>
      </div>
    `;
  }

  function renderOverview() {
    const el = document.getElementById('mkt-panel-overview');
    if (!el || !state.computed) return;
    const ov = state.computed.overview;

    el.innerHTML = `
      <div class="mb-4 flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <div class="font-mono-label text-[11px] uppercase text-[#666666]">Section 1 · Market Overview</div>
          <h2 class="text-lg font-semibold text-[#111111]">European &amp; French VC Market Indicators</h2>
        </div>
        <span class="font-mono-label text-[11px] text-[#666666]">Window: ${esc(ov.bounds.startIso)} → ${esc(ov.bounds.endIso)}</span>
      </div>

      <div class="box p-4 mb-5">
        <div class="flex items-center justify-between gap-2 mb-1.5">
          <span class="font-mono-label text-[11px] uppercase text-[#111111] font-semibold">Data-Bound Market Interpretation</span>
          ${typeBadge(ov.hasDeals ? 'interpretation' : 'unavailable')}
        </div>
        <p class="text-xs text-[#222222] leading-relaxed">${esc(ov.interpretation)}</p>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 mb-6">
        ${ov.kpis.map(k => {
          const arrow = k.direction === 'up' ? '▲' : k.direction === 'down' ? '▼' : '—';
          const deltaStr = k.pctChange !== null ? `${arrow} ${k.pctChange > 0 ? '+' : ''}${k.pctChange}%` : 'Prior N/A';
          const valStr = k.available
            ? (typeof k.currentValue === 'number'
                ? (k.unit === '€M' ? `€${k.currentValue.toLocaleString('en-US')}M` : k.unit === '%' ? `${k.currentValue.toFixed(2)}%` : `${k.currentValue.toLocaleString('en-US')}`)
                : esc(k.currentValue))
            : 'Data unavailable';
          return `
            <div class="box-white p-3.5 flex flex-col justify-between">
              <div class="flex items-start justify-between gap-2">
                <span class="font-mono-label text-[11px] text-[#666666] uppercase">${esc(k.label)}</span>
                ${typeBadge(k.dataType)}
              </div>
              <div class="mt-2 flex items-baseline justify-between gap-2">
                <span class="text-lg font-semibold tabular-nums ${k.available ? 'text-[#111111]' : 'text-[#666666] text-sm'}">${valStr}</span>
                <span class="font-mono-label text-[11px] ${k.direction === 'up' ? 'text-[#111111]' : 'text-[#666666]'}">${esc(deltaStr)}</span>
              </div>
              <div class="mt-2 pt-2 border-t hairline text-[10px] font-mono-label text-[#666666] space-y-0.5">
                <div>Prev: ${k.previousValue !== null && k.previousValue !== undefined ? esc(String(k.previousValue)) + (k.unit === '€M' ? 'M' : k.unit === '%' ? '%' : '') : 'N/A'} · ${esc(k.periodLabel)}</div>
                <div class="truncate" title="${esc(k.source)}">Source: ${esc(k.source)} · Conf: ${esc(k.confidence)}</div>
              </div>
            </div>
          `;
        }).join('')}
      </div>

      ${renderMacroSnapshotBox()}
    `;
  }

  function renderMacroSnapshotBox() {
    const macro = state.publicIntel?.macro;
    const eurostat = state.publicIntel?.eurostat;
    return `
      <div class="box p-4">
        <div class="flex flex-wrap items-center justify-between gap-2 mb-3 pb-2 border-b hairline">
          <h3 class="font-mono-label text-xs uppercase text-[#111111]">Official Macro &amp; Public Financing Backdrop</h3>
          ${typeBadge(macro?.status === 'available' ? 'actual' : 'unavailable')}
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <div class="box-white p-3">
            <div class="font-mono-label text-[10px] text-[#666666] uppercase">ECB Deposit Facility Rate</div>
            <div class="text-base font-semibold mt-1 tabular-nums">${macro?.dfr ? `${macro.dfr.current.toFixed(2)}%` : 'Data unavailable'}</div>
            <div class="font-mono-label text-[10px] text-[#666666] mt-1">${macro?.dfr ? `As of ${macro.dfr.date} (${macro.dfr.deltaBps ?? 'N/A'} bps YoY)` : 'ECB API'}</div>
          </div>
          <div class="box-white p-3">
            <div class="font-mono-label text-[10px] text-[#666666] uppercase">Euribor 3M (Monthly Avg)</div>
            <div class="text-base font-semibold mt-1 tabular-nums">${macro?.euribor3m ? `${macro.euribor3m.current.toFixed(2)}%` : 'Data unavailable'}</div>
            <div class="font-mono-label text-[10px] text-[#666666] mt-1">${macro?.euribor3m ? `As of ${macro.euribor3m.date} (${macro.euribor3m.deltaBps ?? 'N/A'} bps YoY)` : 'ECB API'}</div>
          </div>
          <div class="box-white p-3">
            <div class="font-mono-label text-[10px] text-[#666666] uppercase">EU-27 R&amp;D Intensity (GERD)</div>
            <div class="text-base font-semibold mt-1 tabular-nums">${eurostat?.rdPctGdpByGeo?.EU27 ? `${eurostat.rdPctGdpByGeo.EU27.value}% GDP` : 'Data unavailable'}</div>
            <div class="font-mono-label text-[10px] text-[#666666] mt-1">${eurostat?.rdPctGdpByGeo?.EU27 ? `Year ${eurostat.rdPctGdpByGeo.EU27.year} · Eurostat` : 'Eurostat API'}</div>
          </div>
        </div>
      </div>
    `;
  }

  function renderEurope() {
    const el = document.getElementById('mkt-panel-europe');
    if (!el || !state.computed) return;
    const eu = state.computed.europe;
    const maxVol = Math.max(...eu.rows.map(r => r.volumeEurM || 0), 1);

    el.innerHTML = `
      <div class="mb-4 flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <div class="font-mono-label text-[11px] uppercase text-[#666666]">Section 2 · European VC Landscape</div>
          <h2 class="text-lg font-semibold text-[#111111]">Cross-Country Capital Distribution &amp; Public R&amp;D Intensity</h2>
        </div>
        ${typeBadge(eu.hasDealData ? 'actual' : 'unavailable')}
      </div>

      <div class="box p-4 mb-5">
        <p class="text-xs text-[#333333] leading-relaxed">
          Private VC volume, deal counts, and median rounds below come strictly from verified imported transactions. Public R&amp;D % GDP (Eurostat), OpenAlex research works, and recruiting clinical trials (ClinicalTrials.gov) are displayed separately so research activity is never confused with equity financing.
        </p>
      </div>

      ${eu.hasDealData ? `
        <div class="box-white p-4 mb-5">
          <h3 class="font-mono-label text-xs uppercase text-[#111111] mb-3">European VC Volume by Country (€M)</h3>
          <div class="space-y-2">
            ${eu.rows.filter(r => r.volumeEurM !== null).map(r => `
              <div class="text-xs">
                <div class="flex justify-between font-mono-label text-[11px] mb-0.5">
                  <span>${esc(r.name)} (${esc(r.code)}) · ${r.dealCount} deals</span>
                  <span class="font-semibold">€${r.volumeEurM.toLocaleString('en-US')}M (${r.euSharePct ?? 0}%)</span>
                </div>
                <div class="h-2.5 bg-[#f3f3f3] border hairline">
                  <div class="h-full bg-[#111111]" style="width: ${Math.max(4, (r.volumeEurM / maxVol) * 100)}%;"></div>
                </div>
              </div>
            `).join('')}
          </div>
        </div>
      ` : ''}

      <div class="overflow-x-auto border hairline bg-white mb-6">
        <table class="w-full text-left text-xs border-collapse tabular-nums">
          <thead class="bg-[#fafafa] border-b hairline font-mono-label text-[11px] text-[#666666]">
            <tr>
              <th class="p-2.5">Country</th>
              <th class="p-2.5">VC Vol (€M)</th>
              <th class="p-2.5">Deals</th>
              <th class="p-2.5">Median (€M)</th>
              <th class="p-2.5">YoY Δ</th>
              <th class="p-2.5">EU Share</th>
              <th class="p-2.5">Momentum</th>
              <th class="p-2.5">R&amp;D % GDP (Eurostat)</th>
              <th class="p-2.5">Trials (CT.gov)</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-[#e5e5e5]">
            ${eu.rows.map(r => `
              <tr class="hover:bg-[#fafafa]">
                <td class="p-2.5 font-medium text-[#111111]">${esc(r.name)} <span class="font-mono-label text-[10px] text-[#666666]">${esc(r.code)}</span></td>
                <td class="p-2.5 font-mono-label">${r.volumeEurM !== null ? `€${r.volumeEurM}` : 'Unavailable'}</td>
                <td class="p-2.5 font-mono-label">${r.dealCount !== null ? r.dealCount : 'Unavailable'}</td>
                <td class="p-2.5 font-mono-label">${r.medianRoundEurM !== null ? `€${r.medianRoundEurM}` : 'Unavailable'}</td>
                <td class="p-2.5 font-mono-label">${r.yoyGrowthPct !== null ? `${r.yoyGrowthPct > 0 ? '+' : ''}${r.yoyGrowthPct}%` : 'Unavailable'}</td>
                <td class="p-2.5 font-mono-label">${r.euSharePct !== null ? `${r.euSharePct}%` : 'Unavailable'}</td>
                <td class="p-2.5 text-[11px]">${esc(r.momentum)}</td>
                <td class="p-2.5 font-mono-label">${r.publicSignals.rdPctGdp ? `${r.publicSignals.rdPctGdp.value}% (${r.publicSignals.rdPctGdp.year})` : 'N/A'}</td>
                <td class="p-2.5 font-mono-label">${r.publicSignals.recruitingTrials !== null ? r.publicSignals.recruitingTrials.toLocaleString('en-US') : 'N/A'}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        ${PORTFOLIO_DATA.marketTaxonomy.countryBenchmarks.map(b => `
          <div class="box p-4 text-xs">
            <div class="font-mono-label text-[11px] uppercase text-[#111111] font-semibold mb-1.5">${esc(b.code)} · Structural Profile</div>
            <p class="text-[#222222] mb-1.5"><strong>Strengths:</strong> ${esc(b.strengths)}</p>
            <p class="text-[#666666]"><strong>Constraints:</strong> ${esc(b.weaknesses)}</p>
          </div>
        `).join('')}
      </div>
    `;
  }

  function renderFrance() {
    const el = document.getElementById('mkt-panel-france');
    if (!el || !state.computed) return;
    const fr = state.computed.france;

    el.innerHTML = `
      <div class="mb-4 flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <div class="font-mono-label text-[11px] uppercase text-[#666666]">Section 3 · France Startup &amp; Financing Intelligence</div>
          <h2 class="text-lg font-semibold text-[#111111]">French Equity VC, Investor Activity &amp; Non-Dilutive Stack</h2>
        </div>
        ${typeBadge(fr.hasDeals ? 'actual' : 'unavailable')}
      </div>

      <div class="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-5">
        <div class="box-white p-3">
          <div class="font-mono-label text-[10px] uppercase text-[#666666]">French Equity VC</div>
          <div class="text-base font-semibold mt-0.5 tabular-nums">${fr.financingStack.equityEurM !== null ? `€${fr.financingStack.equityEurM}M` : 'Data unavailable'}</div>
        </div>
        <div class="box-white p-3">
          <div class="font-mono-label text-[10px] uppercase text-[#666666]">Venture Debt (Logged)</div>
          <div class="text-base font-semibold mt-0.5 tabular-nums">${fr.financingStack.debtEurM !== null ? `€${fr.financingStack.debtEurM}M` : 'Data unavailable'}</div>
        </div>
        <div class="box-white p-3">
          <div class="font-mono-label text-[10px] uppercase text-[#666666]">Grants / Non-Dilutive</div>
          <div class="text-base font-semibold mt-0.5 tabular-nums">${fr.financingStack.nonDilutiveEurM !== null ? `€${fr.financingStack.nonDilutiveEurM}M` : 'Data unavailable'}</div>
        </div>
        <div class="box-white p-3">
          <div class="font-mono-label text-[10px] uppercase text-[#666666]">Intl Syndicate Share</div>
          <div class="text-base font-semibold mt-0.5 tabular-nums">${fr.internationalSharePct !== null ? `${fr.internationalSharePct}%` : 'Data unavailable'}</div>
        </div>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
        <div class="box-white p-4">
          <h3 class="font-mono-label text-xs uppercase text-[#111111] mb-3 pb-2 border-b hairline">French Equity Stage Breakdown</h3>
          ${fr.hasDeals ? `
            <table class="w-full text-xs text-left tabular-nums">
              <thead class="font-mono-label text-[10px] text-[#666666] border-b hairline">
                <tr><th class="py-1.5">Stage</th><th class="py-1.5">Deals</th><th class="py-1.5">Volume</th><th class="py-1.5">Median</th></tr>
              </thead>
              <tbody class="divide-y divide-[#e5e5e5]">
                ${fr.stageBreakdown.map(s => `
                  <tr>
                    <td class="py-1.5 font-medium">${esc(s.stage)}</td>
                    <td class="py-1.5 font-mono-label">${s.count}</td>
                    <td class="py-1.5 font-mono-label">€${s.volumeEurM}M</td>
                    <td class="py-1.5 font-mono-label">€${s.medianEurM}M</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          ` : `<p class="text-xs text-[#666666]">Import French VC transactions to compute Seed, Series A, Series B, and Growth-stage breakdowns.</p>`}
        </div>

        <div class="box-white p-4">
          <h3 class="font-mono-label text-xs uppercase text-[#111111] mb-3 pb-2 border-b hairline">Active Investors in France</h3>
          ${fr.topInvestors.length ? `
            <div class="space-y-2 max-h-60 overflow-y-auto">
              ${fr.topInvestors.map(inv => `
                <div class="flex items-center justify-between text-xs border-b hairline pb-1.5 last:border-b-0">
                  <div>
                    <div class="font-medium text-[#111111]">${esc(inv.name)}</div>
                    <div class="text-[10px] text-[#666666] font-mono-label">${esc(inv.sectors.slice(0, 3).join(', '))}</div>
                  </div>
                  <div class="text-right font-mono-label text-[11px]">
                    <div>${inv.deals} deals (${inv.leadDeals} lead)</div>
                    <div class="text-[10px] text-[#666666]">${inv.healthcareDeals} HC</div>
                  </div>
                </div>
              `).join('')}
            </div>
          ` : `<p class="text-xs text-[#666666]">Investor participation &amp; healthcare-fund activity will compute automatically from imported French deals.</p>`}
        </div>
      </div>

      <div class="box p-4 mb-6">
        <div class="flex items-center justify-between gap-2 mb-3 pb-2 border-b hairline">
          <h3 class="font-mono-label text-xs uppercase text-[#111111]">French Full Financing Stack (Equity vs. Debt vs. Non-Dilutive)</h3>
          ${typeBadge('actual')}
        </div>
        <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
          ${fr.financingStack.publicPrograms.map(p => `
            <div class="box-white p-3 text-xs">
              <div class="font-mono-label text-[10px] uppercase text-[#666666]">${esc(p.category)}</div>
              <div class="font-semibold text-[#111111] mt-0.5">${esc(p.actor)}</div>
              <div class="text-[11px] font-mono-label text-[#444444] mt-0.5">${esc(p.instrument)}</div>
              <p class="text-[#333333] mt-1.5 leading-relaxed">${esc(p.notes)}</p>
            </div>
          `).join('')}
        </div>
      </div>

      <div class="box-white p-4">
        <div class="flex items-center justify-between gap-2 mb-3 pb-2 border-b hairline">
          <h3 class="font-mono-label text-xs uppercase text-[#111111]">Live Official Open Data: data.gouv.fr (France 2030 / Bpifrance)</h3>
          ${typeBadge(state.publicIntel?.dataGouv?.status === 'available' ? 'actual' : 'unavailable')}
        </div>
        ${fr.financingStack.dataGouvDatasets.length ? `
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            ${fr.financingStack.dataGouvDatasets.map(d => `
              <a href="${safeUrl(d.url)}" target="_blank" rel="noopener" class="box p-3 block hover:border-[#111111]">
                <div class="text-xs font-semibold text-[#111111]">${esc(d.title)} ↗</div>
                <div class="font-mono-label text-[10px] text-[#666666] mt-1">${esc(d.organization)} · Updated ${esc(d.lastModified)}</div>
              </a>
            `).join('')}
          </div>
        ` : `<p class="text-xs text-[#666666]">data.gouv.fr catalog unavailable right now.</p>`}
      </div>
    `;
  }

  function renderHealthcare() {
    const el = document.getElementById('mkt-panel-healthcare');
    if (!el || !state.computed) return;
    const hc = state.computed.healthcare;
    const intel = state.publicIntel;

    const oaYearly = intel?.openAlex?.yearly || [];
    const maxOa = Math.max(...oaYearly.map(d => d.count), 1);
    const fdaYearly = intel?.openFda?.yearly || [];
    const maxFda = Math.max(...fdaYearly.map(d => d.count), 1);

    el.innerHTML = `
      <div class="mb-4 flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <div class="font-mono-label text-[11px] uppercase text-[#666666]">Section 4 · Healthcare &amp; HealthTech Intelligence</div>
          <h2 class="text-lg font-semibold text-[#111111]">15 Subsectors, Clinical/Research Velocity &amp; France vs. Europe</h2>
        </div>
        <form onsubmit="event.preventDefault(); MarketDashboard.refreshPublicApis(document.getElementById('mkt-hc-query').value);" class="flex gap-2">
          <input id="mkt-hc-query" type="text" value="${esc(state.hcQuery)}" class="field-input text-xs py-1 px-2.5 w-48" placeholder="Research/Trial query..." />
          <button type="submit" class="btn-solid px-3 py-1 text-xs font-mono-label">Query</button>
        </form>
      </div>

      <div class="box p-3 mb-5 text-xs text-[#333333]">
        <strong>Analytical Separation Rule:</strong> OpenAlex publications, ClinicalTrials.gov studies, and US openFDA 510(k) clearances measure scientific, clinical, and US regulatory velocity. They are <strong>not</strong> commercial revenue, EU CE MDR approval, or VC funding.
      </div>

      <!-- Live Public Healthcare Telemetry -->
      <div class="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
        <div class="box-white p-4">
          <div class="flex items-center justify-between mb-2 pb-2 border-b hairline">
            <span class="font-mono-label text-xs uppercase text-[#111111]">OpenAlex Research Velocity ("${esc(state.hcQuery)}")</span>
            ${typeBadge(oaYearly.length ? 'actual' : 'unavailable')}
          </div>
          ${oaYearly.length ? `
            <div class="space-y-1.5">
              ${oaYearly.slice(-6).map(y => `
                <div class="text-xs">
                  <div class="flex justify-between font-mono-label text-[11px]"><span>${esc(y.year)}</span><span>${y.count.toLocaleString('en-US')} works</span></div>
                  <div class="h-2 bg-[#f3f3f3] border hairline"><div class="h-full bg-[#111111]" style="width:${Math.max(5, (y.count / maxOa) * 100)}%"></div></div>
                </div>
              `).join('')}
            </div>
          ` : `<p class="text-xs text-[#666666]">OpenAlex trend data unavailable (no synthetic fallback shown).</p>`}
        </div>

        <div class="box-white p-4">
          <div class="flex items-center justify-between mb-2 pb-2 border-b hairline">
            <span class="font-mono-label text-xs uppercase text-[#111111]">US FDA 510(k) Proxy ("${esc(state.hcQuery)}")</span>
            ${typeBadge(intel?.openFda?.status === 'available' ? 'actual' : 'unavailable')}
          </div>
          ${fdaYearly.length ? `
            <div class="space-y-1.5">
              ${fdaYearly.slice(-6).map(y => `
                <div class="text-xs">
                  <div class="flex justify-between font-mono-label text-[11px]"><span>${esc(y.year)}</span><span>${y.count.toLocaleString('en-US')} clearances</span></div>
                  <div class="h-2 bg-[#f3f3f3] border hairline"><div class="h-full bg-[#111111]" style="width:${Math.max(5, (y.count / maxFda) * 100)}%"></div></div>
                </div>
              `).join('')}
              <p class="font-mono-label text-[10px] text-[#666666] pt-1">Total US FDA 510(k) matches: ${(intel?.openFda?.totalClearances ?? 0).toLocaleString('en-US')}. Not equivalent to EU CE MDR.</p>
            </div>
          ` : `<p class="text-xs text-[#666666]">No matching US FDA 510(k) device clearances for "${esc(state.hcQuery)}" (or query is drug/non-device).</p>`}
        </div>
      </div>

      <!-- 15 Healthcare Subsectors Table -->
      <div class="mb-6">
        <h3 class="font-mono-label text-xs uppercase text-[#111111] mb-2">15 Core Healthcare Subsectors</h3>
        <div class="overflow-x-auto border hairline bg-white">
          <table class="w-full text-left text-xs border-collapse tabular-nums">
            <thead class="bg-[#fafafa] border-b hairline font-mono-label text-[10px] text-[#666666]">
              <tr>
                <th class="p-2.5">Subsector</th>
                <th class="p-2.5">VC Vol (€M)</th>
                <th class="p-2.5">Rounds</th>
                <th class="p-2.5">Median</th>
                <th class="p-2.5">YoY Δ</th>
                <th class="p-2.5">M&amp;A/Exits</th>
                <th class="p-2.5">Buyer &amp; Regulatory Path</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-[#e5e5e5]">
              ${hc.subsectors.map(s => `
                <tr class="hover:bg-[#fafafa]">
                  <td class="p-2.5 font-medium text-[#111111]">${esc(s.name)}</td>
                  <td class="p-2.5 font-mono-label">${s.fundingVolumeEurM !== null ? `€${s.fundingVolumeEurM}` : 'Unavailable'}</td>
                  <td class="p-2.5 font-mono-label">${s.dealCount !== null ? s.dealCount : 'Unavailable'}</td>
                  <td class="p-2.5 font-mono-label">${s.medianRoundEurM !== null ? `€${s.medianRoundEurM}` : 'Unavailable'}</td>
                  <td class="p-2.5 font-mono-label">${s.yoyGrowthPct !== null ? `${s.yoyGrowthPct > 0 ? '+' : ''}${s.yoyGrowthPct}%` : 'Unavailable'}</td>
                  <td class="p-2.5 font-mono-label">${s.maCount !== null ? s.maCount : 'Unavailable'}</td>
                  <td class="p-2.5 text-[11px] text-[#444444]"><div>${esc(s.buyer)}</div><div class="font-mono-label text-[10px] text-[#666666]">${esc(s.regProfile)}</div></td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>

      <!-- France vs Europe Healthcare Benchmark -->
      <div class="mb-6">
        <h3 class="font-mono-label text-xs uppercase text-[#111111] mb-2">France vs. European Healthcare Peers</h3>
        <div class="overflow-x-auto border hairline bg-white">
          <table class="w-full text-left text-xs border-collapse tabular-nums">
            <thead class="bg-[#fafafa] border-b hairline font-mono-label text-[10px] text-[#666666]">
              <tr>
                <th class="p-2.5">Country</th>
                <th class="p-2.5">HC VC (€M)</th>
                <th class="p-2.5">HC Deals</th>
                <th class="p-2.5">Recruiting Trials (CT.gov)</th>
                <th class="p-2.5">Research Works (OpenAlex)</th>
                <th class="p-2.5">Health Spend % GDP</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-[#e5e5e5]">
              ${hc.frVsEurope.map(r => `
                <tr class="${r.code === 'FR' ? 'bg-[#fafafa] font-semibold' : ''}">
                  <td class="p-2.5">${esc(r.country)} (${esc(r.code)})</td>
                  <td class="p-2.5 font-mono-label">${r.hcFundingEurM !== null ? `€${r.hcFundingEurM}` : 'Unavailable'}</td>
                  <td class="py-2.5 px-2.5 font-mono-label">${r.hcDeals !== null ? r.hcDeals : 'Unavailable'}</td>
                  <td class="p-2.5 font-mono-label">${r.recruitingTrials !== null ? r.recruitingTrials.toLocaleString('en-US') : 'N/A'}</td>
                  <td class="p-2.5 font-mono-label">${r.researchWorks !== null ? r.researchWorks.toLocaleString('en-US') : 'N/A'}</td>
                  <td class="p-2.5 font-mono-label">${r.healthPctGdp !== null ? `${r.healthPctGdp}%` : 'N/A'}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>

      <!-- Deep-Dive 8-Field Healthcare Trends -->
      <div class="space-y-3 mb-6">
        <div class="flex items-center justify-between">
          <h3 class="font-mono-label text-xs uppercase text-[#111111]">Structural Healthcare Market Trends (8-Point Analytical Framework)</h3>
          ${typeBadge('interpretation')}
        </div>
        ${hc.trends.map(t => `
          <details class="box-white p-4">
            <summary class="cursor-pointer font-semibold text-sm text-[#111111] flex items-center justify-between">
              <span>${esc(t.title)}</span>
              <span class="font-mono-label text-[10px] text-[#666666]">${esc(t.subsectors.join(' · '))}</span>
            </summary>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-3 pt-3 border-t hairline text-xs leading-relaxed">
              <div><strong>1. What is changing:</strong> ${esc(t.whatIsChanging)}</div>
              <div><strong>2. Drivers:</strong> ${esc(t.drivers)}</div>
              <div><strong>3. Supporting evidence:</strong> ${esc(t.evidence)}</div>
              <div><strong>4. Beneficiaries:</strong> ${esc(t.beneficiaries)}</div>
              <div><strong>5. Investment opportunity:</strong> ${esc(t.opportunity)}</div>
              <div><strong>6. Adoption barriers:</strong> ${esc(t.barriers)}</div>
              <div><strong>7. Invalidation risks:</strong> ${esc(t.invalidationRisks)}</div>
              <div><strong>8. Metrics to monitor:</strong> ${esc(t.monitor)}</div>
            </div>
          </details>
        `).join('')}
      </div>

      <!-- Live Recruiting French Clinical Trials & Europe PMC Feed -->
      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div class="box p-4">
          <h3 class="font-mono-label text-xs uppercase text-[#111111] mb-2 pb-2 border-b hairline">Live Recruiting Trials in France (ClinicalTrials.gov)</h3>
          <div class="space-y-2.5">
            ${(intel?.clinicalTrials?.franceStudies || []).slice(0, 5).map(s => {
              const p = s.protocolSection || {};
              const nct = p.identificationModule?.nctId || '';
              return `
                <div class="text-xs border-b hairline pb-2 last:border-b-0">
                  <div class="flex justify-between font-mono-label text-[10px] text-[#666666]">
                    <span>${esc(nct)} · ${esc((p.designModule?.phases || []).join(', ') || 'Observational')}</span>
                    <a class="editorial-link" href="https://clinicaltrials.gov/study/${encodeURIComponent(nct)}" target="_blank" rel="noopener">View ↗</a>
                  </div>
                  <div class="font-medium text-[#111111] mt-0.5">${esc(p.identificationModule?.briefTitle || 'Untitled')}</div>
                </div>
              `;
            }).join('') || `<p class="text-xs text-[#666666]">No recruiting studies returned.</p>`}
          </div>
        </div>
        <div class="box p-4">
          <h3 class="font-mono-label text-xs uppercase text-[#111111] mb-2 pb-2 border-b hairline">Latest Biomedical Literature (Europe PMC)</h3>
          <div class="space-y-2.5">
            ${(intel?.europePmc?.papers || []).slice(0, 5).map(r => `
              <div class="text-xs border-b hairline pb-2 last:border-b-0">
                <div class="flex justify-between font-mono-label text-[10px] text-[#666666]">
                  <span>${esc(r.journalTitle || 'Preprint')} · ${esc(r.firstPublicationDate || r.pubYear || '')}</span>
                  <a class="editorial-link" href="${r.pmid ? `https://europepmc.org/article/MED/${encodeURIComponent(r.pmid)}` : `https://europepmc.org/search?query=${encodeURIComponent(r.title || '')}`}" target="_blank" rel="noopener">Read ↗</a>
                </div>
                <div class="font-medium text-[#111111] mt-0.5">${esc(r.title || 'Untitled')}</div>
              </div>
            `).join('') || `<p class="text-xs text-[#666666]">No papers returned.</p>`}
          </div>
        </div>
      </div>
    `;
  }

  function renderDeals() {
    const el = document.getElementById('mkt-panel-deals');
    if (!el || !state.computed) return;
    const E = root.MarketAnalyticsEngine;
    const { current } = E.applyDealFilters(state.deals, state.filters, false);

    const q = state.dealSearch.trim().toLowerCase();
    let list = current.filter(d => !q ||
      d.company.toLowerCase().includes(q) ||
      d.subsector.toLowerCase().includes(q) ||
      d.leadInvestor.toLowerCase().includes(q) ||
      d.investors.some(i => i.toLowerCase().includes(q))
    );

    if (state.dealSubView === 'largest') list = [...list].sort((a, b) => (b.amountEurM || 0) - (a.amountEurM || 0));
    else if (state.dealSubView === 'followon') list = list.filter(d => d.previousFundingEurM !== null && d.previousFundingEurM > 0);
    else if (state.dealSubView === 'distressed') list = list.filter(d => d.isDistressed);
    else list = [...list].sort((a, b) => b.date.localeCompare(a.date));

    el.innerHTML = `
      <div class="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <div class="font-mono-label text-[11px] uppercase text-[#666666]">Section 5 · Startup Funding &amp; Deal Flow Monitor</div>
          <h2 class="text-lg font-semibold text-[#111111]">Verified European &amp; French Transactions</h2>
        </div>
        <div class="flex gap-2">
          <button type="button" onclick="MarketDashboard.openModal('deals')" class="btn-solid px-3 py-1.5 text-xs font-mono-label">+ Import JSON / CSV</button>
          ${state.deals.length ? `<button type="button" onclick="MarketDashboard.clearDeals()" class="btn-outline px-3 py-1.5 text-xs font-mono-label">Clear Dataset</button>` : ''}
        </div>
      </div>

      ${!state.deals.length ? `
        <div class="box p-6 text-xs space-y-3">
          <div class="flex items-center justify-between">
            <strong class="text-sm text-[#111111]">No verified private VC transaction dataset loaded</strong>
            ${typeBadge('unavailable')}
          </div>
          <p class="text-[#333333] leading-relaxed">
            Private European VC deal records (Dealroom, PitchBook, Crunchbase) require commercial API licenses and are never fabricated. Import your own verified JSON or CSV transaction export using the importer above to unlock deal analytics, investor flows, and country shares.
          </p>
          <div class="box-white p-3 font-mono-label text-[11px] text-[#444444]">
            <strong>Required CSV/JSON columns:</strong> company, country, sector, subsector, stage, amount, currency, date (YYYY-MM-DD), investors (semicolon-separated), leadInvestor, source, sourceUrl
          </div>
        </div>
      ` : `
        <div class="flex flex-wrap items-center justify-between gap-3 mb-4">
          <input type="text" value="${esc(state.dealSearch)}" oninput="MarketDashboard.setDealSearch(this.value)" placeholder="Filter company, subsector, investor..." class="field-input sm:max-w-xs text-xs" />
          <div class="flex flex-wrap gap-1.5">
            ${[['latest', 'Latest'], ['largest', 'Largest'], ['followon', 'Follow-On'], ['distressed', 'Distressed / Down']].map(([k, lbl]) => `
              <button type="button" onclick="MarketDashboard.setDealSubView('${k}')" class="pill-btn px-2.5 py-1 text-xs font-mono-label ${state.dealSubView === k ? 'active' : ''}">${lbl}</button>
            `).join('')}
          </div>
        </div>

        <div class="overflow-x-auto border hairline bg-white">
          <table class="w-full text-left text-xs border-collapse tabular-nums">
            <thead class="bg-[#fafafa] border-b hairline font-mono-label text-[10px] text-[#666666]">
              <tr>
                <th class="p-2.5">Startup</th>
                <th class="p-2.5">Country</th>
                <th class="p-2.5">Subsector</th>
                <th class="p-2.5">Stage</th>
                <th class="p-2.5">Amount (EUR)</th>
                <th class="p-2.5">Lead / Investors</th>
                <th class="p-2.5">Date</th>
                <th class="p-2.5">Source</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-[#e5e5e5]">
              ${list.slice(0, 100).map(d => `
                <tr class="hover:bg-[#fafafa]">
                  <td class="p-2.5">
                    <div class="font-medium text-[#111111]">${esc(d.company)} ${d.isDistressed ? '<span class="intel-badge badge-unavail">Distressed</span>' : ''}</div>
                    ${d.description ? `<div class="text-[11px] text-[#666666] max-w-xs truncate">${esc(d.description)}</div>` : ''}
                  </td>
                  <td class="p-2.5 font-mono-label">${esc(d.country)}</td>
                  <td class="p-2.5">${esc(d.subsector)}</td>
                  <td class="p-2.5 font-mono-label">${esc(d.stage)}</td>
                  <td class="p-2.5 font-mono-label">${d.amountEurM !== null ? `€${d.amountEurM}M` : 'Undisclosed'}</td>
                  <td class="p-2.5 text-[11px]">
                    ${d.leadInvestor ? `<strong>Lead:</strong> ${esc(d.leadInvestor)}<br/>` : ''}
                    <span class="text-[#666666]">${esc(d.investors.join(', ') || 'Undisclosed')}</span>
                  </td>
                  <td class="p-2.5 font-mono-label">${esc(d.date)}</td>
                  <td class="p-2.5 text-[11px]">
                    ${safeUrl(d.provenance.sourceUrl) ? `<a href="${safeUrl(d.provenance.sourceUrl)}" target="_blank" rel="noopener" class="editorial-link">${esc(d.provenance.source)} ↗</a>` : esc(d.provenance.source)}
                  </td>
                </tr>
              `).join('') || `<tr><td colspan="8" class="p-4 text-center text-[#666666]">No deals match current filters.</td></tr>`}
            </tbody>
          </table>
        </div>
        ${list.length > 100 ? `<p class="font-mono-label text-[10px] text-[#666666] mt-2">Showing first 100 of ${list.length} matching records.</p>` : ''}
      `}
    `;
  }

  function renderOpportunities() {
    const el = document.getElementById('mkt-panel-opportunities');
    if (!el || !state.computed) return;
    const opps = state.computed.opportunities;

    el.innerHTML = `
      <div class="mb-4 flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <div class="font-mono-label text-[11px] uppercase text-[#666666]">Section 6 · Market Trends &amp; Investment Opportunities</div>
          <h2 class="text-lg font-semibold text-[#111111]">Transparent 8-Factor Opportunity Scoring &amp; Scenario Outlooks</h2>
        </div>
        ${typeBadge('interpretation')}
      </div>

      <div class="box p-4 mb-5 text-xs text-[#333333] leading-relaxed">
        <strong>Scoring Transparency:</strong> Composite scores (0–100) weight 8 explicit factors. Private VC factors (Funding Momentum, Capital Availability) remain <code>Unavailable</code> until verified deal data is loaded; Data Coverage % reflects exactly how much of the model is backed by live/imported data vs. structural baseline. Forward outlooks are explicitly labeled <strong>[Scenario]</strong>.
      </div>

      <div class="space-y-4">
        ${opps.map(o => `
          <div class="box-white p-5">
            <div class="flex flex-wrap items-start justify-between gap-3 pb-3 mb-3 border-b hairline">
              <div>
                <div class="flex flex-wrap items-center gap-2 mb-1">
                  <span class="font-mono-label text-[10px] uppercase px-2 py-0.5 border hairline">${esc(o.classification)}</span>
                  <span class="font-mono-label text-[10px] text-[#666666]">${esc(o.sector)} · ${esc(o.geography)} · Horizon: ${esc(o.timeHorizon)}</span>
                </div>
                <h3 class="text-base font-semibold text-[#111111]">${esc(o.title)}</h3>
              </div>
              <div class="text-right">
                <div class="text-xl font-semibold tabular-nums">${o.compositeScore !== null ? `${o.compositeScore}/100` : 'N/A'}</div>
                <div class="font-mono-label text-[10px] text-[#666666]">Coverage: ${o.dataCoveragePct}% · ${esc(o.fundingMomentumLabel)}</div>
              </div>
            </div>

            <p class="text-xs text-[#222222] leading-relaxed mb-4">${esc(o.thesis)}</p>

            <div class="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-4">
              ${o.factors.map(f => `
                <div class="box p-2.5 text-[11px]">
                  <div class="font-mono-label text-[10px] text-[#666666]">${esc(f.label)} (${Math.round(f.weight * 100)}%)</div>
                  <div class="font-semibold text-[#111111] mt-0.5">${f.score !== null ? `${f.score}/10` : 'Unavailable'}</div>
                  <div class="text-[10px] text-[#666666] mt-0.5">${esc(f.evidence)}</div>
                </div>
              `).join('')}
            </div>

            <div class="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs pt-3 border-t hairline">
              <div class="box p-3">
                <div class="flex justify-between mb-1"><strong class="font-mono-label text-[10px] uppercase">6M Outlook</strong>${typeBadge('scenario')}</div>
                <p class="text-[11px] text-[#333333]">${esc(o.outlook.m6)}</p>
              </div>
              <div class="box p-3">
                <div class="flex justify-between mb-1"><strong class="font-mono-label text-[10px] uppercase">12M Outlook</strong>${typeBadge('scenario')}</div>
                <p class="text-[11px] text-[#333333]">${esc(o.outlook.m12)}</p>
              </div>
              <div class="box p-3">
                <div class="flex justify-between mb-1"><strong class="font-mono-label text-[10px] uppercase">24M Outlook</strong>${typeBadge('scenario')}</div>
                <p class="text-[11px] text-[#333333]">${esc(o.outlook.m24)}</p>
              </div>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-3 text-[11px]">
              <div><strong>Confirming signals:</strong> ${esc(o.confirmSignals.join('; '))}</div>
              <div><strong>Invalidation signals:</strong> ${esc(o.invalidateSignals.join('; '))}</div>
            </div>
          </div>
        `).join('')}
      </div>
    `;
  }

  function renderInvestors() {
    const el = document.getElementById('mkt-panel-investors');
    if (!el || !state.computed) return;
    const inv = state.computed.investors;

    el.innerHTML = `
      <div class="mb-4 flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <div class="font-mono-label text-[11px] uppercase text-[#666666]">Section 7 · Investor &amp; Capital Flow Analysis</div>
          <h2 class="text-lg font-semibold text-[#111111]">Investor Activity, Lead Rates &amp; Co-Investment Networks</h2>
        </div>
        ${typeBadge(inv.hasDeals ? 'actual' : 'unavailable')}
      </div>

      ${!inv.hasDeals ? `
        <div class="box p-6 text-xs space-y-2">
          <strong class="text-sm text-[#111111]">Investor flow analytics await verified transaction data</strong>
          <p class="text-[#333333]">Active fund rankings, cross-border vs. domestic syndicate ratios, and co-investment pairs are calculated directly from verified rounds. Import a deal dataset or connect Dealroom/PitchBook adapters.</p>
        </div>
      ` : `
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-5">
          <div class="box-white p-3.5">
            <div class="font-mono-label text-[10px] uppercase text-[#666666]">Cross-Border Syndicates</div>
            <div class="text-lg font-semibold mt-0.5">${inv.domesticVsCrossBorder.crossBorderPct}%</div>
            <div class="font-mono-label text-[10px] text-[#666666]">${inv.domesticVsCrossBorder.crossBorderDeals} international vs. ${inv.domesticVsCrossBorder.domesticOnlyDeals} domestic</div>
          </div>
          <div class="box-white p-3.5">
            <div class="font-mono-label text-[10px] uppercase text-[#666666]">Unique Active Funds</div>
            <div class="text-lg font-semibold mt-0.5">${inv.investors.length}</div>
          </div>
          <div class="box-white p-3.5">
            <div class="font-mono-label text-[10px] uppercase text-[#666666]">Top Co-Investment Pair</div>
            <div class="text-xs font-semibold mt-1">${inv.coInvestments[0] ? `${esc(inv.coInvestments[0].pair)} (${inv.coInvestments[0].count}x)` : 'None'}</div>
          </div>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div class="md:col-span-2 overflow-x-auto border hairline bg-white">
            <table class="w-full text-left text-xs border-collapse tabular-nums">
              <thead class="bg-[#fafafa] border-b hairline font-mono-label text-[10px] text-[#666666]">
                <tr><th class="p-2.5">Investor</th><th class="p-2.5">Deals</th><th class="p-2.5">Leads</th><th class="p-2.5">Trend</th><th class="p-2.5">Geographies</th><th class="p-2.5">Focus</th></tr>
              </thead>
              <tbody class="divide-y divide-[#e5e5e5]">
                ${inv.investors.slice(0, 25).map(i => `
                  <tr>
                    <td class="p-2.5 font-medium">${esc(i.name)}</td>
                    <td class="p-2.5 font-mono-label">${i.dealCount}</td>
                    <td class="p-2.5 font-mono-label">${i.leadCount}</td>
                    <td class="p-2.5 font-mono-label text-[11px]">${esc(i.activityChange)}</td>
                    <td class="p-2.5 font-mono-label">${esc(i.countries.join(', '))}</td>
                    <td class="p-2.5 text-[11px] text-[#666666]">${esc(i.sectors.slice(0, 2).join(', '))}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
          <div class="box p-4">
            <h3 class="font-mono-label text-xs uppercase text-[#111111] mb-3 pb-2 border-b hairline">Frequent Co-Investments</h3>
            <div class="space-y-2 text-xs">
              ${inv.coInvestments.map(c => `
                <div class="flex justify-between border-b hairline pb-1.5 last:border-b-0">
                  <span>${esc(c.pair)}</span>
                  <span class="font-mono-label">${c.count}x</span>
                </div>
              `).join('') || `<p class="text-[#666666]">No repeat co-investment pairs in filtered slice.</p>`}
            </div>
          </div>
        </div>
      `}
    `;
  }

  function renderPortfolioAndComps() {
    const el = document.getElementById('mkt-panel-portfolio');
    if (!el || !state.computed) return;
    const pf = state.computed.portfolioExposure;

    el.innerHTML = `
      <div class="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <div class="font-mono-label text-[11px] uppercase text-[#666666]">Sections 8 &amp; 9 · Portfolio Market Exposure &amp; Competitive Landscape</div>
          <h2 class="text-lg font-semibold text-[#111111]">Portfolio Registry, Tailwinds/Headwinds &amp; Comparables</h2>
        </div>
        <div class="flex gap-2">
          <button type="button" onclick="MarketDashboard.openModal('portfolio')" class="btn-solid px-3 py-1.5 text-xs font-mono-label">+ Add / Import Companies</button>
          ${state.portfolio.length ? `<button type="button" onclick="MarketDashboard.exportPortfolioJson()" class="btn-outline px-3 py-1.5 text-xs font-mono-label">Export JSON</button>` : ''}
        </div>
      </div>

      ${!pf.hasPortfolio ? `
        <div class="box p-6 text-xs space-y-3">
          <div class="flex items-center justify-between">
            <strong class="text-sm text-[#111111]">No portfolio companies configured. Add or import companies to activate portfolio market exposure analysis.</strong>
            ${typeBadge('unavailable')}
          </div>
          <p class="text-[#333333] leading-relaxed">
            No fictitious holdings are generated. Configure real portfolio companies (sector, subsector, geography, business model, investment stage, trends, competitors, comparables) via the manager above or JSON/CSV import. All data persists locally in browser storage and is designed for seamless migration to Supabase/PostgreSQL.
          </p>
        </div>
      ` : `
        <div class="box p-3 mb-4 text-xs text-[#333333]">
          <strong>Methodological Boundary:</strong> Exposure metrics track external market financing, regulatory shifts, and comparable rounds. They do <strong>not</strong> measure or infer actual portfolio company revenue, retention, or burn.
        </div>

        <div class="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-5">
          <div class="box-white p-3"><div class="font-mono-label text-[10px] text-[#666666] uppercase">Companies</div><div class="text-lg font-semibold mt-0.5">${pf.summary.totalCompanies}</div></div>
          <div class="box-white p-3"><div class="font-mono-label text-[10px] text-[#666666] uppercase">Healthcare</div><div class="text-lg font-semibold mt-0.5">${pf.summary.healthcareCount}</div></div>
          <div class="box-white p-3"><div class="font-mono-label text-[10px] text-[#666666] uppercase">Expanding Sectors</div><div class="text-lg font-semibold mt-0.5">${pf.summary.expandingExposure}</div></div>
          <div class="box-white p-3"><div class="font-mono-label text-[10px] text-[#666666] uppercase">Contracting Sectors</div><div class="text-lg font-semibold mt-0.5">${pf.summary.contractingExposure}</div></div>
        </div>

        <div class="space-y-4">
          ${pf.companies.map(c => `
            <div class="box-white p-5">
              <div class="flex flex-wrap items-start justify-between gap-2 pb-3 mb-3 border-b hairline">
                <div>
                  <div class="flex flex-wrap items-center gap-2">
                    <h3 class="text-base font-semibold text-[#111111]">${esc(c.name)}</h3>
                    <span class="font-mono-label text-[10px] px-2 py-0.5 border hairline">${esc(c.stage)}</span>
                    <span class="font-mono-label text-[10px] px-2 py-0.5 border hairline">${esc(c.geography)}</span>
                    <span class="font-mono-label text-[10px] text-[#666666]">${esc(c.sector)} · ${esc(c.subsector)} · ${esc(c.businessModel)}</span>
                  </div>
                  <div class="font-mono-label text-[11px] text-[#111111] mt-1">Regime: ${esc(c.exposureRegime)}</div>
                </div>
                <div class="flex gap-2">
                  <button type="button" onclick="MarketDashboard.editPortfolioCompany('${esc(c.id)}')" class="btn-outline px-2 py-1 text-[10px] font-mono-label">Edit</button>
                  <button type="button" onclick="MarketDashboard.removePortfolioCompany('${esc(c.id)}')" class="btn-outline px-2 py-1 text-[10px] font-mono-label">Remove</button>
                </div>
              </div>

              <div class="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs mb-4">
                <div>
                  <div class="font-mono-label text-[10px] uppercase text-[#666666] mb-1">Sector Financing Signal</div>
                  <p>${c.sectorDealCount !== null ? `${c.sectorDealCount} deals (€${c.sectorFundingEurM}M)${c.sectorFundingGrowthPct !== null ? ` · ${c.sectorFundingGrowthPct > 0 ? '+' : ''}${c.sectorFundingGrowthPct}% YoY` : ''}` : 'Unavailable (no deal dataset)'}</p>
                </div>
                <div>
                  <div class="font-mono-label text-[10px] uppercase text-[#666666] mb-1">Market Tailwinds</div>
                  <p>${c.tailwinds.length ? esc(c.tailwinds.join(' | ')) : 'Associate market trends to map tailwinds.'}</p>
                </div>
                <div>
                  <div class="font-mono-label text-[10px] uppercase text-[#666666] mb-1">Market Headwinds</div>
                  <p>${c.headwinds.length ? esc(c.headwinds.join(' | ')) : 'No automated headwinds flagged.'}</p>
                </div>
              </div>

              <div class="pt-3 border-t hairline text-xs">
                <div class="font-mono-label text-[10px] uppercase text-[#666666] mb-1.5">Section 9 · Competitive Landscape &amp; Comparables</div>
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-2">
                  <div><strong>Named Competitors:</strong> ${c.competitors.length ? esc(c.competitors.join(', ')) : 'None specified'}</div>
                  <div><strong>Comparable Benchmarks:</strong> ${c.comparables.length ? esc(c.comparables.join(', ')) : 'None specified'}</div>
                </div>
                ${c.comparableDeals.length ? `
                  <div class="box p-2.5 mt-2">
                    <div class="font-mono-label text-[10px] text-[#666666] mb-1">Recent Funded Comparables in ${esc(c.subsector)} (from verified deals):</div>
                    <div class="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                      ${c.comparableDeals.map(cd => `
                        <div class="text-[11px] flex justify-between border-b hairline pb-1">
                          <span><strong>${esc(cd.company)}</strong> (${esc(cd.country)} · ${esc(cd.stage)})</span>
                          <span class="font-mono-label">${cd.amountEurM !== null ? `€${cd.amountEurM}M` : 'N/A'} · ${esc(cd.date)}</span>
                        </div>
                      `).join('')}
                    </div>
                  </div>
                ` : ''}
              </div>
            </div>
          `).join('')}
        </div>
      `}
    `;
  }

  function renderRisksAndSources() {
    const el = document.getElementById('mkt-panel-risks');
    if (!el || !state.computed) return;
    const signals = state.computed.riskSignals;
    const adapters = root.MarketDataSources.PAID_PROVIDER_ADAPTERS;

    el.innerHTML = `
      <div class="mb-4 flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <div class="font-mono-label text-[11px] uppercase text-[#666666]">Section 10 · Risks, Market Signals &amp; Source Governance</div>
          <h2 class="text-lg font-semibold text-[#111111]">Early-Warning Monitor &amp; Provider Integration Status</h2>
        </div>
        ${typeBadge('interpretation')}
      </div>

      <div class="space-y-3 mb-6">
        ${signals.map(s => `
          <div class="box-white p-4">
            <div class="flex flex-wrap items-center justify-between gap-2 mb-1.5">
              <div class="flex items-center gap-2">
                <span class="intel-badge ${s.severity === 'Critical' || s.severity === 'Negative' ? 'badge-unavail' : s.severity === 'Positive' ? 'badge-actual' : 'badge-interp'}">${esc(s.severity)}</span>
                <span class="font-mono-label text-[10px] uppercase text-[#666666]">${esc(s.category)}</span>
              </div>
              <span class="font-mono-label text-[10px] text-[#666666]">${esc(s.date)} · ${esc(s.source)}</span>
            </div>
            <h3 class="text-sm font-semibold text-[#111111]">${esc(s.title)}</h3>
            <p class="text-xs text-[#333333] mt-1 leading-relaxed">${esc(s.evidence)}</p>
            <div class="font-mono-label text-[10px] text-[#666666] mt-2">
              Affected Sectors: ${esc(s.affectedSectors.join(', '))}${s.affectedPortfolio.length ? ` · Affected Portfolio: ${esc(s.affectedPortfolio.join(', '))}` : ''}
            </div>
          </div>
        `).join('')}
      </div>

      <div class="box p-4 mb-6">
        <h3 class="font-mono-label text-xs uppercase text-[#111111] mb-3 pb-2 border-b hairline">Commercial VC Provider Interfaces (Future Connectors)</h3>
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
          ${adapters.map(a => `
            <div class="box-white p-3 text-xs">
              <div class="flex justify-between items-center mb-1">
                <strong>${esc(a.name)}</strong>
                <span class="intel-badge badge-unavail">Awaiting Key</span>
              </div>
              <p class="text-[11px] text-[#444444] mb-1.5">${esc(a.coverage)}</p>
              <div class="font-mono-label text-[10px] text-[#666666]">Env: ${esc(a.requiredEnv)}</div>
            </div>
          `).join('')}
        </div>
      </div>

      <div class="box-white p-4">
        <h3 class="font-mono-label text-xs uppercase text-[#111111] mb-3 pb-2 border-b hairline">Analytical Methodology &amp; Formula Documentation</h3>
        <div class="space-y-2.5 text-xs">
          ${root.MarketAnalyticsEngine.ANALYTICAL_METHODOLOGY.map(m => `
            <div class="border-b hairline pb-2 last:border-b-0">
              <div class="font-semibold text-[#111111]">${esc(m.metric)}</div>
              <div class="text-[11px] text-[#333333]"><strong>Formula:</strong> ${esc(m.formula)}</div>
              <div class="text-[11px] text-[#666666]"><strong>Missing values:</strong> ${esc(m.missingValues)} · <strong>Limitation:</strong> ${esc(m.limitations)}</div>
            </div>
          `).join('')}
        </div>
      </div>
    `;
  }

  function renderAll() {
    renderHeaderStatus();
    renderBriefing();
    renderOverview();
    renderEurope();
    renderFrance();
    renderHealthcare();
    renderDeals();
    renderOpportunities();
    renderInvestors();
    renderPortfolioAndComps();
    renderRisksAndSources();
  }

  // ---------- MODALS: DEALS IMPORTER & PORTFOLIO REGISTRY ----------
  function openModal(kind) {
    const modal = document.getElementById('mkt-modal');
    const body = document.getElementById('mkt-modal-body');
    if (!modal || !body) return;
    modal.classList.remove('hidden');

    if (kind === 'deals') {
      body.innerHTML = `
        <div class="flex items-center justify-between pb-3 border-b hairline mb-4">
          <h3 class="font-mono-label text-xs uppercase font-semibold">Import Verified VC Transactions (JSON / CSV)</h3>
          <button type="button" onclick="MarketDashboard.closeModal()" class="font-mono-label text-sm">✕</button>
        </div>
        <div class="space-y-3 text-xs">
          <p class="text-[#444444]">Upload a <code>.json</code> or <code>.csv</code> file or paste records below. Schema validation, EUR currency conversion (using live ECB EUR/USD when available), country/stage normalization, and duplicate detection run automatically.</p>
          <input type="file" accept=".json,.csv" onchange="MarketDashboard.handleFileUpload(event, 'deals')" class="block text-xs" />
          <textarea id="mkt-import-deals-text" rows="7" class="field-input font-mono text-[11px]" placeholder='[{"company":"ExampleBio","country":"France","sector":"Healthcare","subsector":"Biotech","stage":"Series A","amount":25,"currency":"EUR","date":"2026-03-15","investors":"Fund A; Fund B","leadInvestor":"Fund A","source":"Press Release","sourceUrl":"https://..."}]'></textarea>
          <div class="flex justify-between items-center pt-2">
            <label class="flex items-center gap-1.5 text-[11px]"><input id="mkt-deals-merge" type="checkbox" checked /> Merge with existing (${state.deals.length}) deals</label>
            <button type="button" onclick="MarketDashboard.submitDealsImport()" class="btn-solid px-4 py-1.5 text-xs font-mono-label">Validate &amp; Import</button>
          </div>
          <div id="mkt-import-deals-report"></div>
        </div>
      `;
    } else if (kind === 'portfolio') {
      renderPortfolioModalForm(null);
    }
  }

  function renderPortfolioModalForm(editId) {
    const body = document.getElementById('mkt-modal-body');
    if (!body) return;
    const existing = editId ? state.portfolio.find(c => c.id === editId) : null;
    const subOptions = root.MarketNormalizer.HEALTHCARE_SUBSECTORS.concat(['B2B SaaS', 'Fintech', 'DeepTech', 'ClimateTech', 'Other']);

    body.innerHTML = `
      <div class="flex items-center justify-between pb-3 border-b hairline mb-4">
        <h3 class="font-mono-label text-xs uppercase font-semibold">${existing ? 'Edit Portfolio Company' : 'Portfolio Registry — Add or Import'}</h3>
        <button type="button" onclick="MarketDashboard.closeModal()" class="font-mono-label text-sm">✕</button>
      </div>
      <form onsubmit="MarketDashboard.savePortfolioForm(event)" class="space-y-3 text-xs">
        <input type="hidden" id="pf-id" value="${esc(existing?.id || '')}" />
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label class="block font-mono-label text-[10px] uppercase text-[#666666] mb-1">Company Name *</label>
            <input id="pf-name" type="text" required value="${esc(existing?.name || '')}" class="field-input" />
          </div>
          <div>
            <label class="block font-mono-label text-[10px] uppercase text-[#666666] mb-1">Geography (Country) *</label>
            <input id="pf-geo" type="text" required value="${esc(existing?.geography || 'FR')}" placeholder="FR, DE, UK..." class="field-input" />
          </div>
          <div>
            <label class="block font-mono-label text-[10px] uppercase text-[#666666] mb-1">Sector *</label>
            <input id="pf-sector" type="text" required value="${esc(existing?.sector || 'Healthcare')}" class="field-input" />
          </div>
          <div>
            <label class="block font-mono-label text-[10px] uppercase text-[#666666] mb-1">Subsector *</label>
            <select id="pf-subsector" class="field-input">
              ${subOptions.map(s => `<option value="${esc(s)}" ${existing?.subsector === s ? 'selected' : ''}>${esc(s)}</option>`).join('')}
            </select>
          </div>
          <div>
            <label class="block font-mono-label text-[10px] uppercase text-[#666666] mb-1">Business Model</label>
            <input id="pf-model" type="text" value="${esc(existing?.businessModel || 'B2B SaaS')}" class="field-input" />
          </div>
          <div>
            <label class="block font-mono-label text-[10px] uppercase text-[#666666] mb-1">Investment Stage</label>
            <select id="pf-stage" class="field-input">
              ${['Pre-Seed', 'Seed', 'Series A', 'Series B', 'Growth / Late'].map(st => `<option value="${st}" ${existing?.stage === st ? 'selected' : ''}>${st}</option>`).join('')}
            </select>
          </div>
        </div>
        <div>
          <label class="block font-mono-label text-[10px] uppercase text-[#666666] mb-1">Associated Market Trends (comma-separated)</label>
          <input id="pf-trends" type="text" value="${esc((existing?.trends || []).join(', '))}" placeholder="AI Adoption, Remote Monitoring, EHDS..." class="field-input" />
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label class="block font-mono-label text-[10px] uppercase text-[#666666] mb-1">Competitors (comma-separated)</label>
            <input id="pf-comps" type="text" value="${esc((existing?.competitors || []).join(', '))}" class="field-input" />
          </div>
          <div>
            <label class="block font-mono-label text-[10px] uppercase text-[#666666] mb-1">Comparables (comma-separated)</label>
            <input id="pf-comparables" type="text" value="${esc((existing?.comparables || []).join(', '))}" class="field-input" />
          </div>
        </div>
        <div class="flex justify-end gap-2 pt-2 border-t hairline">
          <button type="submit" class="btn-solid px-4 py-1.5 text-xs font-mono-label">Save Company</button>
        </div>
      </form>
      ${!existing ? `
        <div class="mt-4 pt-4 border-t hairline space-y-2 text-xs">
          <div class="font-mono-label text-[10px] uppercase text-[#666666]">Or Bulk Import Portfolio (JSON / CSV)</div>
          <input type="file" accept=".json,.csv" onchange="MarketDashboard.handleFileUpload(event, 'portfolio')" class="block text-xs" />
          <textarea id="mkt-import-pf-text" rows="3" class="field-input font-mono text-[11px]" placeholder="Paste JSON array or CSV rows (name,sector,subsector,geography,businessModel,stage,competitors,comparables)..."></textarea>
          <button type="button" onclick="MarketDashboard.submitPortfolioImport()" class="btn-outline px-3 py-1 text-xs font-mono-label">Bulk Import Portfolio</button>
          <div id="mkt-import-pf-report"></div>
        </div>
      ` : ''}
    `;
  }

  function closeModal() {
    document.getElementById('mkt-modal')?.classList.add('hidden');
  }

  function handleFileUpload(event, target) {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = e => {
      const box = document.getElementById(target === 'deals' ? 'mkt-import-deals-text' : 'mkt-import-pf-text');
      if (box) box.value = e.target.result || '';
    };
    reader.readAsText(file);
  }

  function submitDealsImport() {
    const text = document.getElementById('mkt-import-deals-text')?.value || '';
    const merge = document.getElementById('mkt-deals-merge')?.checked;
    const reportEl = document.getElementById('mkt-import-deals-report');
    try {
      const liveFx = state.publicIntel?.macro?.liveFxToEur || null;
      const res = root.MarketNormalizer.validateAndNormalizeDeals(text, {
        existingDeals: merge ? state.deals : [],
        liveFxRates: liveFx
      });
      const nextDeals = merge ? state.deals.concat(res.validDeals) : res.validDeals;
      store.dealsRepo.saveDataset(nextDeals, res.report);
      state.deals = store.dealsRepo.list();
      state.dealsMeta = res.report;
      recompute();
      renderAll();

      if (reportEl) {
        reportEl.innerHTML = `
          <div class="box p-3 text-[11px] font-mono-label mt-2">
            <div><strong>Import Validation Report:</strong> Read ${res.report.totalRead} · Imported ${res.report.importedCount} · Duplicates Skipped ${res.report.duplicateCount} · Errors ${res.report.errorCount}</div>
            ${res.errors.length ? `<div class="mt-1 text-[#666666]">Errors: ${esc(res.errors.slice(0, 5).map(e => `Row ${e.row}: ${e.reason}`).join(' | '))}</div>` : ''}
          </div>
        `;
      }
    } catch (err) {
      if (reportEl) reportEl.innerHTML = `<p class="text-xs text-[#111111] font-mono-label">Import error: ${esc(err.message)}</p>`;
    }
  }

  function savePortfolioForm(e) {
    e.preventDefault();
    const id = document.getElementById('pf-id').value;
    const name = document.getElementById('pf-name').value.trim();
    const geography = root.MarketNormalizer.normalizeCountry(document.getElementById('pf-geo').value);
    const sector = document.getElementById('pf-sector').value.trim();
    const subsector = root.MarketNormalizer.normalizeSubsector(document.getElementById('pf-subsector').value);
    const businessModel = document.getElementById('pf-model').value.trim();
    const stage = root.MarketNormalizer.normalizeStage(document.getElementById('pf-stage').value);
    const split = s => s.split(',').map(x => x.trim()).filter(Boolean);

    const record = {
      id: id || `pf-${name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${Date.now()}`,
      name,
      sector,
      subsector,
      isHealthcare: root.MarketNormalizer.isHealthcareSector(sector, subsector),
      geography: geography === 'UNKNOWN' ? 'FR' : geography,
      businessModel,
      stage,
      trends: split(document.getElementById('pf-trends').value),
      competitors: split(document.getElementById('pf-comps').value),
      comparables: split(document.getElementById('pf-comparables').value),
      updatedAt: new Date().toISOString()
    };

    state.portfolio = store.portfolioRepo.upsert(record);
    recompute();
    renderAll();
    closeModal();
  }

  function submitPortfolioImport() {
    const text = document.getElementById('mkt-import-pf-text')?.value || '';
    const reportEl = document.getElementById('mkt-import-pf-report');
    try {
      const res = root.MarketNormalizer.validateAndNormalizePortfolio(text, state.portfolio);
      state.portfolio = store.portfolioRepo.saveAll(state.portfolio.concat(res.validCompanies));
      recompute();
      renderAll();
      if (reportEl) {
        reportEl.innerHTML = `<div class="box p-2 text-[11px] font-mono-label">Imported ${res.report.importedCount}, Duplicates ${res.report.duplicateCount}, Errors ${res.report.errorCount}</div>`;
      }
    } catch (err) {
      if (reportEl) reportEl.innerHTML = `<p class="text-xs font-mono-label">Import error: ${esc(err.message)}</p>`;
    }
  }

  function editPortfolioCompany(id) {
    openModal('portfolio');
    renderPortfolioModalForm(id);
  }

  function removePortfolioCompany(id) {
    state.portfolio = store.portfolioRepo.remove(id);
    recompute();
    renderAll();
  }

  function exportPortfolioJson() {
    const blob = new Blob([JSON.stringify(state.portfolio, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'portfolio-registry.json';
    a.click();
    URL.revokeObjectURL(url);
  }

  function clearDeals() {
    store.dealsRepo.clear();
    state.deals = [];
    state.dealsMeta = null;
    recompute();
    renderAll();
  }

  function setDealSearch(v) { state.dealSearch = v; renderDeals(); }
  function setDealSubView(v) { state.dealSubView = v; renderDeals(); }

  function init() {
    if (state.initialized) return;
    state.initialized = true;
    recompute();
    renderAll();
    setTab(state.activeTab);
    refreshPublicApis();
  }

 root.MarketDashboard = {
    init,
    setTab,
    updateFilter,
    refreshPublicApis,
    openModal,
    closeModal,
    handleFileUpload,
    submitDealsImport,
    submitPortfolioImport,
    savePortfolioForm,
    editPortfolioCompany,
    removePortfolioCompany,
    exportPortfolioJson,
    clearDeals,
    setDealSearch,
    setDealSubView
  };
})(typeof self !== 'undefined' ? self : this);