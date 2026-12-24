// js/components/marketDashboard.js
(function (root) {
  const esc = s => String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

  const safeUrl = u => (/^https?:\/\//i.test(String(u || '')) ? esc(u) : '');

  const store = root.StorageRepository.createLocalStore();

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
    if (val === null || val === undefined || Number.isNaN(val)) return '<span class="none">Data unavailable</span>';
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
      const selected = btn.dataset.mktTab === tabId;
      btn.classList.toggle('active', selected);
      btn.setAttribute('aria-pressed', String(selected));
      btn.setAttribute('aria-controls', `mkt-panel-${btn.dataset.mktTab}`);
    });
    document.querySelectorAll('[data-mkt-panel]').forEach(panel => {
      panel.classList.toggle('hidden', panel.dataset.mktPanel !== tabId);
    });
    root.Site?.market(tabId);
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
      <div class="telemetry">
        <div class="facts">
          <span>Public APIs: <strong>${state.loadingPublic ? 'Syncing...' : `Synced ${syncTime}`}</strong></span>
          <span>·</span>
          <span>Verified Deals: <strong>${dealCount}</strong></span>
          <span>·</span>
          <span>Portfolio Holdings: <strong>${pfCount}</strong></span>
        </div>
        <div class="actions">
          <button type="button" onclick="MarketDashboard.openModal('deals')" class="btn-outline">Import VC Deals</button>
          <button type="button" onclick="MarketDashboard.openModal('portfolio')" class="btn-outline">Manage Portfolio (${pfCount})</button>
          <button type="button" onclick="MarketDashboard.refreshPublicApis()" class="btn-solid">${state.loadingPublic ? 'Syncing...' : 'Refresh APIs'}</button>
        </div>
      </div>
    `;
  }

  function renderBriefing() {
    const el = document.getElementById('mkt-panel-briefing');
    if (!el || !state.computed) return;
    const b = state.computed.briefing;

    el.innerHTML = `
      <div>
        <div class="sec">
          <div>
            <div class="kicker">Section 11 · Deterministic Executive Investment Briefing</div>
            <h2>IC Market &amp; Portfolio Intelligence Summary</h2>
          </div>
          <div class="sec-meta">
            <div>${esc(b.coverageStatus)}</div>
            <div>Generated ${esc(b.generatedAt.slice(0, 16).replace('T', ' '))} UTC</div>
          </div>
        </div>
        <div class="strip two">
          ${b.blocks.map(blk => `
            <div>
              <div>
                <div class="cell-head">
                  <h3>${esc(blk.title)}</h3>
                  ${typeBadge(blk.dataType)}
                </div>
                <p>${esc(blk.summary)}</p>
              </div>
              <div class="cell-foot">
                Sources: ${blk.sources.length ? blk.sources.map(esc).join('<span class="keep"> ·</span> ') : 'None loaded'}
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
      <div class="sec">
        <div>
          <div class="kicker">Section 1 · Market Overview</div>
          <h2>European &amp; French VC Market Indicators</h2>
        </div>
        <span class="sec-meta">Window: ${esc(ov.bounds.startIso)} → ${esc(ov.bounds.endIso)}</span>
      </div>

      <div class="aside">
        <div class="cell-head">
          <span class="title">Data-Bound Market Interpretation</span>
          ${typeBadge(ov.hasDeals ? 'interpretation' : 'unavailable')}
        </div>
        <p>${esc(ov.interpretation)}</p>
      </div>

      <div class="strip three">
        ${ov.kpis.map(k => {
          const arrow = k.direction === 'up' ? '▲' : k.direction === 'down' ? '▼' : '—';
          const deltaStr = k.pctChange !== null ? `${arrow} ${k.pctChange > 0 ? '+' : ''}${k.pctChange}%` : 'Prior N/A';
          const valStr = k.available
            ? (typeof k.currentValue === 'number'
                ? (k.unit === '€M' ? `€${k.currentValue.toLocaleString('en-US')}M` : k.unit === '%' ? `${k.currentValue.toFixed(2)}%` : `${k.currentValue.toLocaleString('en-US')}`)
                : esc(k.currentValue))
            : 'Data unavailable';
          return `
            <div class="fig">
              <div class="cell-head">
                <span class="fig-label">${esc(k.label)}</span>
                ${typeBadge(k.dataType)}
              </div>
              <div class="fig-row">
                <span class="fig-num ${k.available ? '' : 'none'}">${valStr}</span>
                <span class="fig-delta ${esc(k.direction)}">${esc(deltaStr)}</span>
              </div>
              <div class="cell-foot">
                <div>Prev: ${k.previousValue !== null && k.previousValue !== undefined ? esc(String(k.previousValue)) + (k.unit === '€M' ? 'M' : k.unit === '%' ? '%' : '') : 'N/A'} · ${esc(k.periodLabel)}</div>
                <div title="${esc(k.source)}">Source: ${esc(k.source)} · Conf: ${esc(k.confidence)}</div>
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
      <div class="block">
        <div class="cell-head">
          <h3 class="title">Official Macro &amp; Public Financing Backdrop</h3>
          ${typeBadge(macro?.status === 'available' ? 'actual' : 'unavailable')}
        </div>
        <div class="strip three">
          <div class="fig">
            <div class="fig-label">ECB Deposit Facility Rate</div>
            <div class="fig-num">${macro?.dfr ? `${macro.dfr.current.toFixed(2)}%` : '<span class="none">Data unavailable</span>'}</div>
            <div class="soft">${macro?.dfr ? `As of ${macro.dfr.date} (${macro.dfr.deltaBps ?? 'N/A'} bps YoY)` : 'ECB API'}</div>
          </div>
          <div class="fig">
            <div class="fig-label">Euribor 3M (Monthly Avg)</div>
            <div class="fig-num">${macro?.euribor3m ? `${macro.euribor3m.current.toFixed(2)}%` : '<span class="none">Data unavailable</span>'}</div>
            <div class="soft">${macro?.euribor3m ? `As of ${macro.euribor3m.date} (${macro.euribor3m.deltaBps ?? 'N/A'} bps YoY)` : 'ECB API'}</div>
          </div>
          <div class="fig">
            <div class="fig-label">EU-27 R&amp;D Intensity (GERD)</div>
            <div class="fig-num">${eurostat?.rdPctGdpByGeo?.EU27 ? `${eurostat.rdPctGdpByGeo.EU27.value}% GDP` : '<span class="none">Data unavailable</span>'}</div>
            <div class="soft">${eurostat?.rdPctGdpByGeo?.EU27 ? `Year ${eurostat.rdPctGdpByGeo.EU27.year} · Eurostat` : 'Eurostat API'}</div>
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
      <div class="sec">
        <div>
          <div class="kicker">Section 2 · European VC Landscape</div>
          <h2>Cross-Country Capital Distribution &amp; Public R&amp;D Intensity</h2>
        </div>
        ${typeBadge(eu.hasDealData ? 'actual' : 'unavailable')}
      </div>

      <div class="aside">
        <p>
          Private VC volume, deal counts, and median rounds below come strictly from verified imported transactions. Public R&amp;D % GDP (Eurostat), OpenAlex research works, and recruiting clinical trials (ClinicalTrials.gov) are displayed separately so research activity is never confused with equity financing.
        </p>
      </div>

      ${eu.hasDealData ? `
        <div class="block">
          <h3>European VC Volume by Country (€M)</h3>
          <div class="bars">
            ${eu.rows.filter(r => r.volumeEurM !== null).map(r => `
              <div class="bar">
                <div class="bar-text">
                  <span>${esc(r.name)} (${esc(r.code)}) · ${r.dealCount} deals</span>
                  <span class="strong">€${r.volumeEurM.toLocaleString('en-US')}M (${r.euSharePct ?? 0}%)</span>
                </div>
                <div class="bar-line">
                  <div class="ribbon" style="width: ${Math.max(4, (r.volumeEurM / maxVol) * 100)}%;"></div>
                </div>
              </div>
            `).join('')}
          </div>
        </div>
      ` : ''}

      <div class="table-wrap slides">
        <table>
          <thead>
            <tr>
              <th>Country</th>
              <th>VC Vol (€M)</th>
              <th>Deals</th>
              <th>Median (€M)</th>
              <th>YoY Δ</th>
              <th>EU Share</th>
              <th>Momentum</th>
              <th>R&amp;D % GDP (Eurostat)</th>
              <th>Trials (CT.gov)</th>
            </tr>
          </thead>
          <tbody>
            ${eu.rows.map(r => `
              <tr>
                <td class="name">${esc(r.name)} <span class="soft">${esc(r.code)}</span></td>
                <td>${r.volumeEurM !== null ? `€${r.volumeEurM}` : '<span class="none">Unavailable</span>'}</td>
                <td>${r.dealCount !== null ? r.dealCount : '<span class="none">Unavailable</span>'}</td>
                <td>${r.medianRoundEurM !== null ? `€${r.medianRoundEurM}` : '<span class="none">Unavailable</span>'}</td>
                <td>${r.yoyGrowthPct !== null ? `${r.yoyGrowthPct > 0 ? '+' : ''}${r.yoyGrowthPct}%` : '<span class="none">Unavailable</span>'}</td>
                <td>${r.euSharePct !== null ? `${r.euSharePct}%` : '<span class="none">Unavailable</span>'}</td>
                <td class="more">${esc(r.momentum)}</td>
                <td>${r.publicSignals.rdPctGdp ? `${r.publicSignals.rdPctGdp.value}% (${r.publicSignals.rdPctGdp.year})` : '<span class="none">N/A</span>'}</td>
                <td>${r.publicSignals.recruitingTrials !== null ? r.publicSignals.recruitingTrials.toLocaleString('en-US') : '<span class="none">N/A</span>'}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>

      <div class="strip three">
        ${PORTFOLIO_DATA.marketTaxonomy.countryBenchmarks.map(b => `
          <div>
            <div class="title">${esc(b.code)} · Structural Profile</div>
            <p><strong>Strengths:</strong> ${esc(b.strengths)}</p>
            <p class="soft"><strong>Constraints:</strong> ${esc(b.weaknesses)}</p>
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
      <div class="sec">
        <div>
          <div class="kicker">Section 3 · France Startup &amp; Financing Intelligence</div>
          <h2>French Equity VC, Investor Activity &amp; Non-Dilutive Stack</h2>
        </div>
        ${typeBadge(fr.hasDeals ? 'actual' : 'unavailable')}
      </div>

      <div class="strip four">
        <div class="fig">
          <div class="fig-label">French Equity VC</div>
          <div class="fig-num">${fr.financingStack.equityEurM !== null ? `€${fr.financingStack.equityEurM}M` : '<span class="none">Data unavailable</span>'}</div>
        </div>
        <div class="fig">
          <div class="fig-label">Venture Debt (Logged)</div>
          <div class="fig-num">${fr.financingStack.debtEurM !== null ? `€${fr.financingStack.debtEurM}M` : '<span class="none">Data unavailable</span>'}</div>
        </div>
        <div class="fig">
          <div class="fig-label">Grants / Non-Dilutive</div>
          <div class="fig-num">${fr.financingStack.nonDilutiveEurM !== null ? `€${fr.financingStack.nonDilutiveEurM}M` : '<span class="none">Data unavailable</span>'}</div>
        </div>
        <div class="fig">
          <div class="fig-label">Intl Syndicate Share</div>
          <div class="fig-num">${fr.internationalSharePct !== null ? `${fr.internationalSharePct}%` : '<span class="none">Data unavailable</span>'}</div>
        </div>
      </div>

      <div class="strip two">
        <div>
          <h3>French Equity Stage Breakdown</h3>
          ${fr.hasDeals ? `
            <table class="small-table">
              <thead>
                <tr><th>Stage</th><th>Deals</th><th>Volume</th><th>Median</th></tr>
              </thead>
              <tbody>
                ${fr.stageBreakdown.map(s => `
                  <tr>
                    <td class="name">${esc(s.stage)}</td>
                    <td>${s.count}</td>
                    <td>€${s.volumeEurM}M</td>
                    <td>€${s.medianEurM}M</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          ` : `<p class="soft">Import French VC transactions to compute Seed, Series A, Series B, and Growth-stage breakdowns.</p>`}
        </div>

        <div>
          <h3>Active Investors in France</h3>
          ${fr.topInvestors.length ? `
            <div class="rows">
              ${fr.topInvestors.map(inv => `
                <div class="row">
                  <div>
                    <div class="name">${esc(inv.name)}</div>
                    <div class="soft">${esc(inv.sectors.slice(0, 3).join(', '))}</div>
                  </div>
                  <div class="right">
                    <div>${inv.deals} deals (${inv.leadDeals} lead)</div>
                    <div class="soft">${inv.healthcareDeals} HC</div>
                  </div>
                </div>
              `).join('')}
            </div>
          ` : `<p class="soft">Investor participation &amp; healthcare-fund activity will compute automatically from imported French deals.</p>`}
        </div>
      </div>

      <div class="block">
        <div class="cell-head">
          <h3 class="title">French Full Financing Stack (Equity vs. Debt vs. Non-Dilutive)</h3>
          ${typeBadge('actual')}
        </div>
        <div class="strip two">
          ${fr.financingStack.publicPrograms.map(p => `
            <div>
              <div class="fig-label">${esc(p.category)}</div>
              <div class="name">${esc(p.actor)}</div>
              <div class="soft">${esc(p.instrument)}</div>
              <p>${esc(p.notes)}</p>
            </div>
          `).join('')}
        </div>
      </div>

      <div class="block">
        <div class="cell-head">
          <h3 class="title">Live Official Open Data: data.gouv.fr (France 2030 / Bpifrance)</h3>
          ${typeBadge(state.publicIntel?.dataGouv?.status === 'available' ? 'actual' : 'unavailable')}
        </div>
        ${fr.financingStack.dataGouvDatasets.length ? `
          <div class="links">
            ${fr.financingStack.dataGouvDatasets.map(d => `
              <a href="${safeUrl(d.url)}" target="_blank" rel="noopener" class="link-card">
                <div class="name">${esc(d.title)} ↗</div>
                <div class="soft">${esc(d.organization)} · Updated ${esc(d.lastModified)}</div>
              </a>
            `).join('')}
          </div>
        ` : `<p class="soft">data.gouv.fr catalog unavailable right now.</p>`}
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
      <div class="sec">
        <div>
          <div class="kicker">Section 4 · Healthcare &amp; HealthTech Intelligence</div>
          <h2>15 Subsectors, Clinical/Research Velocity &amp; France vs. Europe</h2>
        </div>
        <form onsubmit="event.preventDefault(); MarketDashboard.refreshPublicApis(document.getElementById('mkt-hc-query').value);" class="query">
          <input id="mkt-hc-query" type="text" value="${esc(state.hcQuery)}" class="field-input" placeholder="Research/Trial query..." />
          <button type="submit" class="btn-solid">Query</button>
        </form>
      </div>

      <div class="aside">
        <strong>Analytical Separation Rule:</strong> OpenAlex publications, ClinicalTrials.gov studies, and US openFDA 510(k) clearances measure scientific, clinical, and US regulatory velocity. They are <strong>not</strong> commercial revenue, EU CE MDR approval, or VC funding.
      </div>

      <!-- Live Public Healthcare Telemetry -->
      <div class="strip two">
        <div>
          <div class="cell-head">
            <span class="title">OpenAlex Research Velocity ("${esc(state.hcQuery)}")</span>
            ${typeBadge(oaYearly.length ? 'actual' : 'unavailable')}
          </div>
          ${oaYearly.length ? `
            <div class="bars">
              ${oaYearly.slice(-6).map(y => `
                <div class="bar">
                  <div class="bar-text"><span>${esc(y.year)}</span><span>${y.count.toLocaleString('en-US')} works</span></div>
                  <div class="bar-line"><div class="ribbon" style="width:${Math.max(5, (y.count / maxOa) * 100)}%"></div></div>
                </div>
              `).join('')}
            </div>
          ` : `<p class="soft">OpenAlex trend data unavailable (no synthetic fallback shown).</p>`}
        </div>

        <div>
          <div class="cell-head">
            <span class="title">US FDA 510(k) Proxy ("${esc(state.hcQuery)}")</span>
            ${typeBadge(intel?.openFda?.status === 'available' ? 'actual' : 'unavailable')}
          </div>
          ${fdaYearly.length ? `
            <div class="bars">
              ${fdaYearly.slice(-6).map(y => `
                <div class="bar">
                  <div class="bar-text"><span>${esc(y.year)}</span><span>${y.count.toLocaleString('en-US')} clearances</span></div>
                  <div class="bar-line"><div class="ribbon" style="width:${Math.max(5, (y.count / maxFda) * 100)}%"></div></div>
                </div>
              `).join('')}
              <p class="soft">Total US FDA 510(k) matches: ${(intel?.openFda?.totalClearances ?? 0).toLocaleString('en-US')}. Not equivalent to EU CE MDR.</p>
            </div>
          ` : `<p class="soft">No matching US FDA 510(k) device clearances for "${esc(state.hcQuery)}" (or query is drug/non-device).</p>`}
        </div>
      </div>

      <!-- 15 Healthcare Subsectors Table -->
      <div class="part">
        <h3>15 Core Healthcare Subsectors</h3>
        <div class="table-wrap slides">
          <table>
            <thead>
              <tr>
                <th>Subsector</th>
                <th>VC Vol (€M)</th>
                <th>Rounds</th>
                <th>Median</th>
                <th>YoY Δ</th>
                <th>M&amp;A/Exits</th>
                <th>Buyer &amp; Regulatory Path</th>
              </tr>
            </thead>
            <tbody>
              ${hc.subsectors.map(s => `
                <tr>
                  <td class="name">${esc(s.name)}</td>
                  <td>${s.fundingVolumeEurM !== null ? `€${s.fundingVolumeEurM}` : '<span class="none">Unavailable</span>'}</td>
                  <td>${s.dealCount !== null ? s.dealCount : '<span class="none">Unavailable</span>'}</td>
                  <td>${s.medianRoundEurM !== null ? `€${s.medianRoundEurM}` : '<span class="none">Unavailable</span>'}</td>
                  <td>${s.yoyGrowthPct !== null ? `${s.yoyGrowthPct > 0 ? '+' : ''}${s.yoyGrowthPct}%` : '<span class="none">Unavailable</span>'}</td>
                  <td>${s.maCount !== null ? s.maCount : '<span class="none">Unavailable</span>'}</td>
                  <td class="more"><div>${esc(s.buyer)}</div><div class="soft">${esc(s.regProfile)}</div></td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>

      <!-- France vs Europe Healthcare Benchmark -->
      <div class="part">
        <h3>France vs. European Healthcare Peers</h3>
        <div class="table-wrap slides">
          <table>
            <thead>
              <tr>
                <th>Country</th>
                <th>HC VC (€M)</th>
                <th>HC Deals</th>
                <th>Recruiting Trials (CT.gov)</th>
                <th>Research Works (OpenAlex)</th>
                <th>Health Spend % GDP</th>
              </tr>
            </thead>
            <tbody>
              ${hc.frVsEurope.map(r => `
                <tr class="${r.code === 'FR' ? 'here' : ''}">
                  <td class="name">${esc(r.country)} (${esc(r.code)})</td>
                  <td>${r.hcFundingEurM !== null ? `€${r.hcFundingEurM}` : '<span class="none">Unavailable</span>'}</td>
                  <td>${r.hcDeals !== null ? r.hcDeals : '<span class="none">Unavailable</span>'}</td>
                  <td>${r.recruitingTrials !== null ? r.recruitingTrials.toLocaleString('en-US') : '<span class="none">N/A</span>'}</td>
                  <td>${r.researchWorks !== null ? r.researchWorks.toLocaleString('en-US') : '<span class="none">N/A</span>'}</td>
                  <td>${r.healthPctGdp !== null ? `${r.healthPctGdp}%` : '<span class="none">N/A</span>'}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>

      <!-- Deep-Dive 8-Field Healthcare Trends -->
      <div class="flaps">
        <div class="cell-head">
          <h3 class="title">Structural Healthcare Market Trends (8-Point Analytical Framework)</h3>
          ${typeBadge('interpretation')}
        </div>
        ${hc.trends.map(t => `
          <details class="flap">
            <summary>
              <span>${esc(t.title)}</span>
              <span class="soft">${t.subsectors.map(esc).join('<span class="keep"> ·</span> ')}</span>
            </summary>
            <div class="pair">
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
      <div class="strip two">
        <div>
          <h3>Live Recruiting Trials in France (ClinicalTrials.gov)</h3>
          <div class="rows">
            ${(intel?.clinicalTrials?.franceStudies || []).slice(0, 5).map(s => {
              const p = s.protocolSection || {};
              const nct = p.identificationModule?.nctId || '';
              return `
                <div class="entry">
                  <div class="entry-meta">
                    <span>${esc(nct)} · ${esc((p.designModule?.phases || []).join(', ') || 'Observational')}</span>
                    <a class="editorial-link" href="https://clinicaltrials.gov/study/${encodeURIComponent(nct)}" target="_blank" rel="noopener">View ↗</a>
                  </div>
                  <div class="name">${esc(p.identificationModule?.briefTitle || 'Untitled')}</div>
                </div>
              `;
            }).join('') || `<p class="soft">No recruiting studies returned.</p>`}
          </div>
        </div>
        <div>
          <h3>Latest Biomedical Literature (Europe PMC)</h3>
          <div class="rows">
            ${(intel?.europePmc?.papers || []).slice(0, 5).map(r => `
              <div class="entry">
                <div class="entry-meta">
                  <span>${esc(r.journalTitle || 'Preprint')} · ${esc(r.firstPublicationDate || r.pubYear || '')}</span>
                  <a class="editorial-link" href="${r.pmid ? `https://europepmc.org/article/MED/${encodeURIComponent(r.pmid)}` : `https://europepmc.org/search?query=${encodeURIComponent(r.title || '')}`}" target="_blank" rel="noopener">Read ↗</a>
                </div>
                <div class="name">${esc(r.title || 'Untitled')}</div>
              </div>
            `).join('') || `<p class="soft">No papers returned.</p>`}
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
      <div class="sec">
        <div>
          <div class="kicker">Section 5 · Startup Funding &amp; Deal Flow Monitor</div>
          <h2>Verified European &amp; French Transactions</h2>
        </div>
        <div class="actions">
          <button type="button" onclick="MarketDashboard.openModal('deals')" class="btn-solid">+ Import JSON / CSV</button>
          ${state.deals.length ? `<button type="button" onclick="MarketDashboard.clearDeals()" class="btn-outline">Clear Dataset</button>` : ''}
        </div>
      </div>

      ${!state.deals.length ? `
        <div class="aside empty">
          <div class="cell-head">
            <strong>No verified private VC transaction dataset loaded</strong>
            ${typeBadge('unavailable')}
          </div>
          <p>
            Private European VC deal records (Dealroom, PitchBook, Crunchbase) require commercial API licenses and are never fabricated. Import your own verified JSON or CSV transaction export using the importer above to unlock deal analytics, investor flows, and country shares.
          </p>
          <div class="columns">
            <strong>Required CSV/JSON columns:</strong> company, country, sector, subsector, stage, amount, currency, date (YYYY-MM-DD), investors (semicolon-separated), leadInvestor, source, sourceUrl
          </div>
        </div>
      ` : `
        <div class="deal-filter">
          <input type="text" value="${esc(state.dealSearch)}" oninput="MarketDashboard.setDealSearch(this.value)" placeholder="Filter company, subsector, investor..." class="field-input" />
          <div class="actions">
            ${[['latest', 'Latest'], ['largest', 'Largest'], ['followon', 'Follow-On'], ['distressed', 'Distressed / Down']].map(([k, lbl]) => `
              <button type="button" onclick="MarketDashboard.setDealSubView('${k}')" class="pill-btn ${state.dealSubView === k ? 'active' : ''}">${lbl}</button>
            `).join('')}
          </div>
        </div>

        <div class="table-wrap stacks">
          <table>
            <thead>
              <tr>
                <th>Startup</th>
                <th>Country</th>
                <th>Subsector</th>
                <th>Stage</th>
                <th>Amount (EUR)</th>
                <th>Lead / Investors</th>
                <th>Date</th>
                <th>Source</th>
              </tr>
            </thead>
            <tbody>
              ${list.slice(0, 100).map(d => `
                <tr>
                  <td class="name">
                    <div>${esc(d.company)} ${d.isDistressed ? '<span class="intel-badge badge-unavail">Distressed</span>' : ''}</div>
                    ${d.description ? `<div class="soft">${esc(d.description)}</div>` : ''}
                  </td>
                  <td>${esc(d.country)}</td>
                  <td>${esc(d.subsector)}</td>
                  <td>${esc(d.stage)}</td>
                  <td>${d.amountEurM !== null ? `€${d.amountEurM}M` : 'Undisclosed'}</td>
                  <td class="more">
                    ${d.leadInvestor ? `<strong>Lead:</strong> ${esc(d.leadInvestor)}<br/>` : ''}
                    <span class="soft">${esc(d.investors.join(', ') || 'Undisclosed')}</span>
                  </td>
                  <td class="date">${esc(d.date)}</td>
                  <td class="more">
                    ${safeUrl(d.provenance.sourceUrl) ? `<a href="${safeUrl(d.provenance.sourceUrl)}" target="_blank" rel="noopener" class="editorial-link">${esc(d.provenance.source)} ↗</a>` : esc(d.provenance.source)}
                  </td>
                </tr>
              `).join('') || `<tr><td colspan="8" class="soft">No deals match current filters.</td></tr>`}
            </tbody>
          </table>
        </div>
        ${list.length > 100 ? `<p class="cell-foot">Showing first 100 of ${list.length} matching records.</p>` : ''}
      `}
    `;
  }

  function renderOpportunities() {
    const el = document.getElementById('mkt-panel-opportunities');
    if (!el || !state.computed) return;
    const opps = state.computed.opportunities;

    el.innerHTML = `
      <div class="sec">
        <div>
          <div class="kicker">Section 6 · Market Trends &amp; Investment Opportunities</div>
          <h2>Transparent 8-Factor Opportunity Scoring &amp; Scenario Outlooks</h2>
        </div>
        ${typeBadge('interpretation')}
      </div>

      <div class="aside">
        <strong>Scoring Transparency:</strong> Composite scores (0–100) weight 8 explicit factors. Private VC factors (Funding Momentum, Capital Availability) remain <code>Unavailable</code> until verified deal data is loaded; Data Coverage % reflects exactly how much of the model is backed by live/imported data vs. structural baseline. Forward outlooks are explicitly labeled <strong>[Scenario]</strong>.
      </div>

      <div class="cards">
        ${opps.map(o => `
          <div class="card">
            <div class="card-head">
              <div>
                <div class="card-meta">
                  <span class="tag">${esc(o.classification)}</span>
                  <span class="soft">${esc(o.sector)} · ${esc(o.geography)} · Horizon: ${esc(o.timeHorizon)}</span>
                </div>
                <h3>${esc(o.title)}</h3>
              </div>
              <div class="score">
                <div class="score-num">${o.compositeScore !== null ? `${o.compositeScore}/100` : 'N/A'}</div>
                <div class="soft">Coverage: ${o.dataCoveragePct}% · ${esc(o.fundingMomentumLabel)}</div>
              </div>
            </div>

            <p class="thesis">${esc(o.thesis)}</p>

            <div class="strip four factors">
              ${o.factors.map(f => `
                <div class="factor" style="--v:${f.score ?? 0}">
                  <div class="fig-label">${esc(f.label)} (${Math.round(f.weight * 100)}%)</div>
                  <div class="fig-num">${f.score !== null ? `${f.score}/10` : '<span class="none">Unavailable</span>'}</div>
                  <div class="soft">${esc(f.evidence)}</div>
                </div>
              `).join('')}
            </div>

            <div class="strip three outlook">
              <div>
                <div class="cell-head"><strong class="title">6M Outlook</strong>${typeBadge('scenario')}</div>
                <p>${esc(o.outlook.m6)}</p>
              </div>
              <div>
                <div class="cell-head"><strong class="title">12M Outlook</strong>${typeBadge('scenario')}</div>
                <p>${esc(o.outlook.m12)}</p>
              </div>
              <div>
                <div class="cell-head"><strong class="title">24M Outlook</strong>${typeBadge('scenario')}</div>
                <p>${esc(o.outlook.m24)}</p>
              </div>
            </div>

            <div class="pair">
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
      <div class="sec">
        <div>
          <div class="kicker">Section 7 · Investor &amp; Capital Flow Analysis</div>
          <h2>Investor Activity, Lead Rates &amp; Co-Investment Networks</h2>
        </div>
        ${typeBadge(inv.hasDeals ? 'actual' : 'unavailable')}
      </div>

      ${!inv.hasDeals ? `
        <div class="aside empty">
          <strong>Investor flow analytics await verified transaction data</strong>
          <p>Active fund rankings, cross-border vs. domestic syndicate ratios, and co-investment pairs are calculated directly from verified rounds. Import a deal dataset or connect Dealroom/PitchBook adapters.</p>
        </div>
      ` : `
        <div class="strip three">
          <div class="fig">
            <div class="fig-label">Cross-Border Syndicates</div>
            <div class="fig-num">${inv.domesticVsCrossBorder.crossBorderPct}%</div>
            <div class="soft">${inv.domesticVsCrossBorder.crossBorderDeals} international vs. ${inv.domesticVsCrossBorder.domesticOnlyDeals} domestic</div>
          </div>
          <div class="fig">
            <div class="fig-label">Unique Active Funds</div>
            <div class="fig-num">${inv.investors.length}</div>
          </div>
          <div class="fig">
            <div class="fig-label">Top Co-Investment Pair</div>
            <div class="fig-num words">${inv.coInvestments[0] ? `${esc(inv.coInvestments[0].pair)} (${inv.coInvestments[0].count}x)` : 'None'}</div>
          </div>
        </div>

        <div class="beside">
          <div class="table-wrap stacks">
            <table>
              <thead>
                <tr><th>Investor</th><th>Deals</th><th>Leads</th><th>Trend</th><th>Geographies</th><th>Focus</th></tr>
              </thead>
              <tbody>
                ${inv.investors.slice(0, 25).map(i => `
                  <tr>
                    <td class="name">${esc(i.name)}</td>
                    <td>${i.dealCount}</td>
                    <td>${i.leadCount}</td>
                    <td>${esc(i.activityChange)}</td>
                    <td>${esc(i.countries.join(', '))}</td>
                    <td class="more">${esc(i.sectors.slice(0, 2).join(', '))}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
          <div class="side">
            <h3>Frequent Co-Investments</h3>
            <div class="rows">
              ${inv.coInvestments.map(c => `
                <div class="row">
                  <span>${esc(c.pair)}</span>
                  <span>${c.count}x</span>
                </div>
              `).join('') || `<p class="soft">No repeat co-investment pairs in filtered slice.</p>`}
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
      <div class="sec">
        <div>
          <div class="kicker">Sections 8 &amp; 9 · Portfolio Market Exposure &amp; Competitive Landscape</div>
          <h2>Portfolio Registry, Tailwinds/Headwinds &amp; Comparables</h2>
        </div>
        <div class="actions">
          <button type="button" onclick="MarketDashboard.openModal('portfolio')" class="btn-solid">+ Add / Import Companies</button>
          ${state.portfolio.length ? `<button type="button" onclick="MarketDashboard.exportPortfolioJson()" class="btn-outline">Export JSON</button>` : ''}
        </div>
      </div>

      ${!pf.hasPortfolio ? `
        <div class="aside empty">
          <div class="cell-head">
            <strong>No portfolio companies configured. Add or import companies to activate portfolio market exposure analysis.</strong>
            ${typeBadge('unavailable')}
          </div>
          <p>
            No fictitious holdings are generated. Configure real portfolio companies (sector, subsector, geography, business model, investment stage, trends, competitors, comparables) via the manager above or JSON/CSV import. All data persists locally in browser storage and is designed for seamless migration to Supabase/PostgreSQL.
          </p>
        </div>
      ` : `
        <div class="aside">
          <strong>Methodological Boundary:</strong> Exposure metrics track external market financing, regulatory shifts, and comparable rounds. They do <strong>not</strong> measure or infer actual portfolio company revenue, retention, or burn.
        </div>

        <div class="strip four">
          <div class="fig"><div class="fig-label">Companies</div><div class="fig-num">${pf.summary.totalCompanies}</div></div>
          <div class="fig"><div class="fig-label">Healthcare</div><div class="fig-num">${pf.summary.healthcareCount}</div></div>
          <div class="fig"><div class="fig-label">Expanding Sectors</div><div class="fig-num">${pf.summary.expandingExposure}</div></div>
          <div class="fig"><div class="fig-label">Contracting Sectors</div><div class="fig-num">${pf.summary.contractingExposure}</div></div>
        </div>

        <div class="cards">
          ${pf.companies.map(c => `
            <div class="card">
              <div class="card-head">
                <div>
                  <div class="card-meta">
                    <h3>${esc(c.name)}</h3>
                    <span class="tag">${esc(c.stage)}</span>
                    <span class="tag">${esc(c.geography)}</span>
                    <span class="soft">${esc(c.sector)} · ${esc(c.subsector)} · ${esc(c.businessModel)}</span>
                  </div>
                  <div class="regime">Regime: ${esc(c.exposureRegime)}</div>
                </div>
                <div class="actions">
                  <button type="button" onclick="MarketDashboard.editPortfolioCompany('${esc(c.id)}')" class="btn-outline">Edit</button>
                  <button type="button" onclick="MarketDashboard.removePortfolioCompany('${esc(c.id)}')" class="btn-outline">Remove</button>
                </div>
              </div>

              <div class="strip three">
                <div>
                  <div class="fig-label">Sector Financing Signal</div>
                  <p>${c.sectorDealCount !== null ? `${c.sectorDealCount} deals (€${c.sectorFundingEurM}M)${c.sectorFundingGrowthPct !== null ? ` · ${c.sectorFundingGrowthPct > 0 ? '+' : ''}${c.sectorFundingGrowthPct}% YoY` : ''}` : 'Unavailable (no deal dataset)'}</p>
                </div>
                <div>
                  <div class="fig-label">Market Tailwinds</div>
                  <p>${c.tailwinds.length ? esc(c.tailwinds.join(' | ')) : 'Associate market trends to map tailwinds.'}</p>
                </div>
                <div>
                  <div class="fig-label">Market Headwinds</div>
                  <p>${c.headwinds.length ? esc(c.headwinds.join(' | ')) : 'No automated headwinds flagged.'}</p>
                </div>
              </div>

              <div class="landscape">
                <div class="fig-label">Section 9 · Competitive Landscape &amp; Comparables</div>
                <div class="pair">
                  <div><strong>Named Competitors:</strong> ${c.competitors.length ? esc(c.competitors.join(', ')) : 'None specified'}</div>
                  <div><strong>Comparable Benchmarks:</strong> ${c.comparables.length ? esc(c.comparables.join(', ')) : 'None specified'}</div>
                </div>
                ${c.comparableDeals.length ? `
                  <div class="comparables">
                    <div class="fig-label">Recent Funded Comparables in ${esc(c.subsector)} (from verified deals):</div>
                    <div class="rows">
                      ${c.comparableDeals.map(cd => `
                        <div class="row">
                          <span><strong>${esc(cd.company)}</strong> (${esc(cd.country)} · ${esc(cd.stage)})</span>
                          <span>${cd.amountEurM !== null ? `€${cd.amountEurM}M` : 'N/A'} · ${esc(cd.date)}</span>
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
      <div class="sec">
        <div>
          <div class="kicker">Section 10 · Risks, Market Signals &amp; Source Governance</div>
          <h2>Early-Warning Monitor &amp; Provider Integration Status</h2>
        </div>
        ${typeBadge('interpretation')}
      </div>

      <div class="signals">
        ${signals.map(s => `
          <div class="signal">
            <div class="cell-head">
              <div class="signal-kind">
                <span class="intel-badge ${s.severity === 'Critical' || s.severity === 'Negative' ? 'badge-unavail' : s.severity === 'Positive' ? 'badge-actual' : 'badge-interp'}">${esc(s.severity)}</span>
                <span class="fig-label">${esc(s.category)}</span>
              </div>
              <span class="soft">${esc(s.date)} · ${esc(s.source)}</span>
            </div>
            <h3>${esc(s.title)}</h3>
            <p>${esc(s.evidence)}</p>
            <div class="cell-foot">
              Affected Sectors: ${esc(s.affectedSectors.join(', '))}${s.affectedPortfolio.length ? ` · Affected Portfolio: ${esc(s.affectedPortfolio.join(', '))}` : ''}
            </div>
          </div>
        `).join('')}
      </div>

      <div class="block">
        <h3>Commercial VC Provider Interfaces (Future Connectors)</h3>
        <div class="strip three">
          ${adapters.map(a => `
            <div>
              <div class="cell-head">
                <strong>${esc(a.name)}</strong>
                <span class="intel-badge badge-unavail">Awaiting Key</span>
              </div>
              <p>${esc(a.coverage)}</p>
              <div class="soft">Env: ${esc(a.requiredEnv)}</div>
            </div>
          `).join('')}
        </div>
      </div>

      <div class="block">
        <h3>Analytical Methodology &amp; Formula Documentation</h3>
        <div class="rows">
          ${root.MarketAnalyticsEngine.ANALYTICAL_METHODOLOGY.map(m => `
            <div class="entry">
              <div class="name">${esc(m.metric)}</div>
              <div><strong>Formula:</strong> ${esc(m.formula)}</div>
              <div class="soft"><strong>Missing values:</strong> ${esc(m.missingValues)} · <strong>Limitation:</strong> ${esc(m.limitations)}</div>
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
        <div class="modal-head">
          <h3>Import Verified VC Transactions (JSON / CSV)</h3>
          <button type="button" onclick="MarketDashboard.closeModal()" class="modal-close">✕</button>
        </div>
        <div class="form">
          <p>Upload a <code>.json</code> or <code>.csv</code> file or paste records below. Schema validation, EUR currency conversion (using live ECB EUR/USD when available), country/stage normalization, and duplicate detection run automatically.</p>
          <input type="file" accept=".json,.csv" onchange="MarketDashboard.handleFileUpload(event, 'deals')" class="file" />
          <textarea id="mkt-import-deals-text" rows="7" class="field-input" placeholder='[{"company":"ExampleBio","country":"France","sector":"Healthcare","subsector":"Biotech","stage":"Series A","amount":25,"currency":"EUR","date":"2026-03-15","investors":"Fund A; Fund B","leadInvestor":"Fund A","source":"Press Release","sourceUrl":"https://..."}]'></textarea>
          <div class="form-end">
            <label class="tick"><input id="mkt-deals-merge" type="checkbox" checked /> Merge with existing (${state.deals.length}) deals</label>
            <button type="button" onclick="MarketDashboard.submitDealsImport()" class="btn-solid">Validate &amp; Import</button>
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
      <div class="modal-head">
        <h3>${existing ? 'Edit Portfolio Company' : 'Portfolio <span class="keep">Registry —</span> <span class="keep">Add or Import</span>'}</h3>
        <button type="button" onclick="MarketDashboard.closeModal()" class="modal-close">✕</button>
      </div>
      <form onsubmit="MarketDashboard.savePortfolioForm(event)" class="form">
        <input type="hidden" id="pf-id" value="${esc(existing?.id || '')}" />
        <div class="form-grid">
          <div>
            <label>Company Name *</label>
            <input id="pf-name" type="text" required value="${esc(existing?.name || '')}" class="field-input" />
          </div>
          <div>
            <label>Geography (Country) *</label>
            <input id="pf-geo" type="text" required value="${esc(existing?.geography || 'FR')}" placeholder="FR, DE, UK..." class="field-input" />
          </div>
          <div>
            <label>Sector *</label>
            <input id="pf-sector" type="text" required value="${esc(existing?.sector || 'Healthcare')}" class="field-input" />
          </div>
          <div>
            <label>Subsector *</label>
            <select id="pf-subsector" class="field-input">
              ${subOptions.map(s => `<option value="${esc(s)}" ${existing?.subsector === s ? 'selected' : ''}>${esc(s)}</option>`).join('')}
            </select>
          </div>
          <div>
            <label>Business Model</label>
            <input id="pf-model" type="text" value="${esc(existing?.businessModel || 'B2B SaaS')}" class="field-input" />
          </div>
          <div>
            <label>Investment Stage</label>
            <select id="pf-stage" class="field-input">
              ${['Pre-Seed', 'Seed', 'Series A', 'Series B', 'Growth / Late'].map(st => `<option value="${st}" ${existing?.stage === st ? 'selected' : ''}>${st}</option>`).join('')}
            </select>
          </div>
        </div>
        <div>
          <label>Associated Market Trends (comma-separated)</label>
          <input id="pf-trends" type="text" value="${esc((existing?.trends || []).join(', '))}" placeholder="AI Adoption, Remote Monitoring, EHDS..." class="field-input" />
        </div>
        <div class="form-grid">
          <div>
            <label>Competitors (comma-separated)</label>
            <input id="pf-comps" type="text" value="${esc((existing?.competitors || []).join(', '))}" class="field-input" />
          </div>
          <div>
            <label>Comparables (comma-separated)</label>
            <input id="pf-comparables" type="text" value="${esc((existing?.comparables || []).join(', '))}" class="field-input" />
          </div>
        </div>
        <div class="form-end">
          <button type="submit" class="btn-solid">Save Company</button>
        </div>
      </form>
      ${!existing ? `
        <div class="form bulk">
          <div class="fig-label">Or Bulk Import Portfolio (JSON / CSV)</div>
          <input type="file" accept=".json,.csv" onchange="MarketDashboard.handleFileUpload(event, 'portfolio')" class="file" />
          <textarea id="mkt-import-pf-text" rows="3" class="field-input" placeholder="Paste JSON array or CSV rows (name,sector,subsector,geography,businessModel,stage,competitors,comparables)..."></textarea>
          <button type="button" onclick="MarketDashboard.submitPortfolioImport()" class="btn-outline">Bulk Import Portfolio</button>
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
          <div class="aside report">
            <div><strong>Import Validation Report:</strong> Read ${res.report.totalRead} · Imported ${res.report.importedCount} · Duplicates Skipped ${res.report.duplicateCount} · Errors ${res.report.errorCount}</div>
            ${res.errors.length ? `<div>Errors: ${esc(res.errors.slice(0, 5).map(e => `Row ${e.row}: ${e.reason}`).join(' | '))}</div>` : ''}
          </div>
        `;
      }
    } catch (err) {
      if (reportEl) reportEl.innerHTML = `<p class="aside report">Import error: ${esc(err.message)}</p>`;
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
        reportEl.innerHTML = `<div class="aside report">Imported ${res.report.importedCount}, Duplicates ${res.report.duplicateCount}, Errors ${res.report.errorCount}</div>`;
      }
    } catch (err) {
      if (reportEl) reportEl.innerHTML = `<p class="aside report">Import error: ${esc(err.message)}</p>`;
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

  function setDealSearch(v) {
    state.dealSearch = v;
    renderDeals();
    const box = document.querySelector('#mkt-panel-deals .deal-filter input');
    box?.focus();
    box?.setSelectionRange(v.length, v.length);
  }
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