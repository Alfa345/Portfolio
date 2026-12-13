const VALID_PAGES = ['home', 'market', 'beliefs', 'memos', 'sourcing', 'notes', 'cv', 'coffee'];
let activeMemoId = 'memo-1';
let activeMapCategory = 'All';
let activeNoteId = 'conversations-alumni-founders';
let activeNoteCategory = 'All';
let activeCvSection = 'All';
let coffeeState = {
  type: 'Coffee'
};

// ---------- UTILITIES ----------
function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function showToast(msg) {
  const el = document.getElementById('toast');
  if (!el) return;
  el.textContent = msg;
  el.classList.remove('opacity-0', 'pointer-events-none');
  clearTimeout(window.__toastTimer);
  window.__toastTimer = setTimeout(() => {
    el.classList.add('opacity-0', 'pointer-events-none');
  }, 2400);
}

function copyEmail() {
  const email = PORTFOLIO_DATA.email;
  navigator.clipboard.writeText(email).then(() => {
    showToast(`Copied: ${email}`);
  }).catch(() => {
    window.location.href = `mailto:${email}`;
  });
}

// ---------- ?fund= PERSONALIZATION ----------
function initFundPersonalization() {
  const params = new URLSearchParams(window.location.search);
  const fund = params.get('fund');
  const note = document.getElementById('fund-note');
  if (fund && note) {
    note.textContent = `Prepared for the team at ${fund.trim()}.`;
    note.classList.remove('hidden');
  }
}

// ---------- ROUTING ----------
function navigateTo(route) {
  const clean = (route || 'home').replace(/^#/, '');
  const parts = clean.split('/');
  const page = VALID_PAGES.includes(parts[0]) ? parts[0] : 'home';

  if (page === 'memos' && parts[1] && PORTFOLIO_DATA.memos.some(m => m.id === parts[1])) {
    activeMemoId = parts[1];
  }
  if (page === 'notes' && parts[1] && PORTFOLIO_DATA.notes.some(n => n.id === parts[1])) {
    activeNoteId = parts[1];
  }

  document.querySelectorAll('.page-view').forEach(sec => {
    sec.classList.toggle('active', sec.id === `view-${page}`);
  });

  document.querySelectorAll('[data-nav]').forEach(link => {
    link.classList.toggle('active', link.dataset.nav === page);
  });

  const mobileMenu = document.getElementById('mobile-menu');
  if (mobileMenu && !mobileMenu.classList.contains('hidden')) {
    mobileMenu.classList.add('hidden');
  }

  if (page === 'memos') renderMemo(activeMemoId);
  if (page === 'notes') renderNotes();

  window.scrollTo({ top: 0, behavior: 'instant' });
}

function handleHashChange() {
  const hash = window.location.hash || '#home';
  navigateTo(hash);
}

function toggleMobileMenu() {
  const menu = document.getElementById('mobile-menu');
  if (menu) menu.classList.toggle('hidden');
}

// ---------- CORE BELIEFS (WRITTEN PERSPECTIVE) ----------
function renderBeliefs() {
  const introEl = document.getElementById('beliefs-intro');
  const tocEl = document.getElementById('beliefs-toc');
  const container = document.getElementById('beliefs-content');
  if (!container || !PORTFOLIO_DATA.coreBeliefs) return;

  const { intro, sections } = PORTFOLIO_DATA.coreBeliefs;
  if (introEl) introEl.textContent = intro;

  if (tocEl) {
    tocEl.innerHTML = sections.map(s => `
      <button type="button" onclick="scrollToBeliefSection('${s.id}')"
        class="btn-outline px-2.5 py-1 text-xs font-mono-label">
        ${s.order}. ${escapeHtml(s.title)}
      </button>
    `).join('');
  }

  container.innerHTML = sections.map(s => `
    <article id="belief-${s.id}" class="pb-7 border-b hairline last:border-b-0">
      <div class="font-mono-label text-[11px] uppercase tracking-wider text-[#666666] mb-1">Conviction ${s.order}</div>
      <h2 class="text-lg sm:text-xl font-semibold text-[#111111] mb-3">${escapeHtml(s.title)}</h2>
      <div class="space-y-3.5 text-[15px] leading-relaxed text-[#222222]">
        ${s.paragraphs.map(p => `<p>${escapeHtml(p)}</p>`).join('')}
      </div>
    </article>
  `).join('');
}

function scrollToBeliefSection(id) {
  const el = document.getElementById(`belief-${id}`);
  if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

// ---------- INVESTMENT MEMOS (CLEAN READY-TO-FILL STRUCTURE) ----------
function switchMemo(id) {
  if (!PORTFOLIO_DATA.memos.some(m => m.id === id)) return;
  activeMemoId = id;
  window.location.hash = `#memos/${id}`;
}

function renderMemo(id) {
  const memo = PORTFOLIO_DATA.memos.find(m => m.id === id) || PORTFOLIO_DATA.memos[0];
  if (!memo) return;
  activeMemoId = memo.id;

  document.querySelectorAll('[data-memo-tab]').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.memoTab === memo.id);
  });

  const container = document.getElementById('memo-content');
  if (!container) return;

  container.innerHTML = `
    <div class="box p-6 mb-6">
      <div class="flex flex-wrap items-center justify-between gap-2 mb-3">
        <span class="font-mono-label text-xs uppercase tracking-wider text-[#666666]">${memo.sector}</span>
        <span class="font-mono-label text-xs px-2 py-0.5 border hairline text-[#666666]">${memo.status}</span>
      </div>
      <h2 class="text-xl font-semibold text-[#111111] tracking-tight mb-4">${memo.company}</h2>
      <div class="grid grid-cols-2 sm:grid-cols-3 gap-4 pt-4 border-t hairline text-xs">
        <div>
          <div class="font-mono-label text-[11px] uppercase text-[#666666]">Date</div>
          <div class="text-[#666666] mt-0.5">${memo.date}</div>
        </div>
        <div>
          <div class="font-mono-label text-[11px] uppercase text-[#666666]">Author</div>
          <div class="text-[#111111] mt-0.5">Ruben Legrandjacques</div>
        </div>
        <div>
          <div class="font-mono-label text-[11px] uppercase text-[#666666]">Source</div>
          <div class="text-[#666666] mt-0.5">Personal IC Memo</div>
        </div>
      </div>
    </div>

    <div class="space-y-4">
      ${memo.sections.map(heading => `
        <section class="box-white p-5">
          <h3 class="text-sm font-semibold text-[#111111] mb-1.5">${heading}</h3>
          <p class="text-xs text-[#666666] italic">
            Ready for personal research, primary data, and investment analysis in <code>js/data.js</code>.
          </p>
        </section>
      `).join('')}
    </div>
  `;
}

function copyMemoLink() {
  const url = `${window.location.origin}${window.location.pathname}#memos/${activeMemoId}`;
  navigator.clipboard.writeText(url).then(() => {
    showToast('Direct memo link copied');
  });
}

function printActiveMemo() {
  const memoContent = document.getElementById('memo-content');
  const printEl = document.getElementById('print-container');
  if (!memoContent || !printEl) return;
  printEl.innerHTML = `
    <div style="margin-bottom:16px; border-bottom:1px solid #d4d4d4; padding-bottom:8px;">
      <div style="font-family:monospace; font-size:10px; text-transform:uppercase;">Ruben Legrandjacques · Investment Memo Template</div>
    </div>
    ${memoContent.innerHTML}
  `;
  window.print();
}

function printCV() {
  const cvContent = document.getElementById('cv-printable');
  const printEl = document.getElementById('print-container');
  if (!cvContent || !printEl) return;
  printEl.innerHTML = cvContent.innerHTML;
  window.print();
}

// ---------- MARKET INTELLIGENCE & VISUAL STORYTELLING ----------
let activeValueChainStageId = 'stage-2';

function selectValueChainStage(id) {
  activeValueChainStageId = id;
  renderMarketVisuals();
}

function renderMarketVisuals() {
  const visuals = PORTFOLIO_DATA.marketVisuals;
  if (!visuals) return;

  const chainEl = document.getElementById('market-value-chain');
  const detailEl = document.getElementById('market-stage-detail');
  if (chainEl && visuals.valueChain) {
    chainEl.innerHTML = visuals.valueChain.map(s => {
      const isActive = s.id === activeValueChainStageId;
      return `
        <button type="button" onclick="selectValueChainStage('${s.id}')"
          class="chain-node p-3 text-left ${isActive ? 'active' : ''}">
          <div class="flex items-center justify-between gap-1 mb-1">
            <span class="font-mono-label text-[10px] uppercase tracking-wider">${s.step}</span>
            ${s.id === 'stage-2' ? '<span class="font-mono-label text-[9px] px-1 bg-[#111111] text-white">Chasm</span>' : ''}
          </div>
          <div class="text-xs font-semibold leading-tight">${escapeHtml(s.label)}</div>
          <div class="chain-muted font-mono-label text-[10px] text-[#666666] mt-1">${escapeHtml(s.short)}</div>
        </button>
      `;
    }).join('');
  }

  if (detailEl && visuals.valueChain) {
    const stage = visuals.valueChain.find(s => s.id === activeValueChainStageId) || visuals.valueChain[1];
    detailEl.innerHTML = `
      <div class="flex flex-wrap items-baseline justify-between gap-2 mb-2 pb-2 border-b hairline">
        <div>
          <span class="font-mono-label text-[11px] uppercase text-[#666666]">Stage ${stage.step} of 05</span>
          <h3 class="text-base font-semibold text-[#111111]">${escapeHtml(stage.label)} · ${escapeHtml(stage.short)}</h3>
        </div>
        <span class="font-mono-label text-xs text-[#666666]">Translational Deep Dive</span>
      </div>
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs mt-3">
        <div>
          <div class="font-mono-label text-[11px] uppercase text-[#666666] mb-0.5">Primary Bottleneck</div>
          <p class="text-[#222222] leading-relaxed">${escapeHtml(stage.bottleneck)}</p>
        </div>
        <div>
          <div class="font-mono-label text-[11px] uppercase text-[#666666] mb-0.5">Key Ecosystem Actors</div>
          <p class="text-[#222222] leading-relaxed">${escapeHtml(stage.actors)}</p>
        </div>
        <div>
          <div class="font-mono-label text-[11px] uppercase text-[#666666] mb-0.5">Translational Levers</div>
          <p class="text-[#222222] leading-relaxed">${escapeHtml(stage.levers)}</p>
        </div>
        <div class="box-white p-3 border hairline">
          <div class="font-mono-label text-[11px] uppercase text-[#111111] font-semibold mb-0.5">VC Diligence Lens</div>
          <p class="text-[#111111] italic leading-relaxed">${escapeHtml(stage.vcLens)}</p>
        </div>
      </div>
    `;
  }

  const vodEl = document.getElementById('chart-valley-of-death');
  if (vodEl) {
    vodEl.innerHTML = `
      <div class="space-y-3 pt-2 text-xs">
        <div class="grid grid-cols-3 gap-2 text-center font-mono-label text-[11px] pb-1 border-b hairline">
          <div class="text-[#666666]">Phase I: Academia</div>
          <div class="text-[#111111] font-semibold bg-[#fafafa] py-0.5">Phase II: Valley of Death</div>
          <div class="text-[#666666]">Phase III: Clinical Scale</div>
        </div>
        <div class="relative h-24 border hairline bg-[#fafafa] flex items-end px-3 py-2 overflow-hidden">
          <svg class="w-full h-full" viewBox="0 0 400 80" preserveAspectRatio="none">
            <path d="M 0,25 Q 80,20 120,40 T 200,75 T 280,35 T 400,10" fill="none" stroke="#111111" stroke-width="2" />
            <line x1="200" y1="0" x2="200" y2="80" stroke="#d4d4d4" stroke-dasharray="3,3" />
            <circle cx="120" cy="40" r="3" fill="#111111" />
            <circle cx="200" cy="75" r="4" fill="#111111" />
            <circle cx="280" cy="35" r="3" fill="#111111" />
          </svg>
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-3 text-[11px] text-[#444444] pt-1">
          <div><strong class="text-[#111111]">1. Lab Discoveries:</strong> Abundant academic papers, funded by university grants.</div>
          <div class="bg-[#fafafa] p-2 border hairline"><strong class="text-[#111111]">2. The Capital Gap:</strong> TTO spin-out &amp; proof-of-concept where capital is scarce.</div>
          <div><strong class="text-[#111111]">3. Commercial Survival:</strong> Reimbursed clinical workflows and pharma partnerships.</div>
        </div>
      </div>
    `;
  }

  renderSectorAndReimbursement();
}

function renderSectorAndReimbursement() {
  const visuals = PORTFOLIO_DATA.marketVisuals;
  if (!visuals) return;

  const mapEl = document.getElementById('market-sector-map');
  if (mapEl && visuals.sectorMap) {
    mapEl.innerHTML = visuals.sectorMap.map(s => `
      <div class="quadrant-card p-4 flex flex-col justify-between">
        <div>
          <div class="flex items-baseline justify-between gap-2 mb-1.5">
            <h3 class="text-sm font-semibold text-[#111111]">${escapeHtml(s.title)}</h3>
            <button type="button" onclick="runPresetApiSearch('${s.query}')" class="btn-outline px-2 py-0.5 text-[10px] font-mono-label">
              Query Live Feed ↗
            </button>
          </div>
          <p class="text-xs text-[#333333] leading-relaxed mb-3">${escapeHtml(s.summary)}</p>
        </div>
        <div class="space-y-1 pt-2 border-t hairline font-mono-label text-[11px] text-[#666666]">
          <div class="flex justify-between"><span>Buyer:</span> <span class="text-[#111111] text-right">${escapeHtml(s.buyer)}</span></div>
          <div class="flex justify-between"><span>Sales Cycle:</span> <span class="text-[#111111]">${escapeHtml(s.salesCycle)}</span></div>
          <div class="flex justify-between"><span>Reg Gate:</span> <span class="text-[#111111]">${escapeHtml(s.regGate)}</span></div>
          <div class="flex justify-between"><span>Capital Need:</span> <span class="text-[#111111]">${escapeHtml(s.capitalNeed)}</span></div>
        </div>
      </div>
    `).join('');
  }

  const rmbEl = document.getElementById('market-reimbursement-matrix');
  if (rmbEl && visuals.reimbursementMatrix) {
    rmbEl.innerHTML = visuals.reimbursementMatrix.map(m => `
      <div class="box p-3.5 text-xs">
        <div class="flex items-baseline justify-between gap-2 mb-1">
          <strong class="font-mono-label text-xs uppercase text-[#111111]">${escapeHtml(m.pathway)}</strong>
          <span class="font-mono-label text-[10px] text-[#666666]">${escapeHtml(m.timeline)}</span>
        </div>
        <div class="text-[#222222] font-medium mb-1">${escapeHtml(m.scope)}</div>
        <div class="text-[11px] text-[#666666] mb-1.5"><span class="font-mono-label">Evidence:</span> ${escapeHtml(m.evidence)}</div>
        <div class="text-[11px] text-[#444444] italic">${escapeHtml(m.note)}</div>
      </div>
    `).join('');
  }
}

// ---------- MARKET INTELLIGENCE & LIVE PUBLIC APIs ----------
function renderMarketOverview() {
  const sourcesEl = document.getElementById('market-sources');
  if (sourcesEl) {
    sourcesEl.innerHTML = PORTFOLIO_DATA.marketAnalysis.verifiedSources.map(s => `
      <a href="${s.url}" target="_blank" rel="noopener" class="box p-4 block hover:border-[#111111] transition-colors">
        <div class="flex items-baseline justify-between gap-2 mb-1">
          <h3 class="text-sm font-semibold text-[#111111]">${s.title} ↗</h3>
          <span class="font-mono-label text-[11px] text-[#666666] shrink-0">${s.date}</span>
        </div>
        <p class="text-xs text-[#444444] leading-relaxed">${s.desc}</p>
      </a>
    `).join('');
  }

  renderMarketVisuals();
  renderFundingRounds();
}

function renderFundingRounds() {
  const tbody = document.getElementById('funding-rounds-body');
  if (!tbody) return;
  const query = (document.getElementById('funding-search')?.value || '').trim().toLowerCase();
  const rounds = PORTFOLIO_DATA.marketAnalysis.fundingRounds.filter(r => {
    return !query ||
      r.company.toLowerCase().includes(query) ||
      r.sector.toLowerCase().includes(query) ||
      r.investors.toLowerCase().includes(query);
  });

  if (rounds.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="6" class="p-6 text-center text-xs text-[#666666]">
          No manually logged funding rounds yet. Use the live feeds below for real-time updates, or add verified rounds in <code>js/data.js</code>.
        </td>
      </tr>
    `;
    return;
  }

  tbody.innerHTML = rounds.map(r => `
    <tr class="bg-white hover:bg-[#fafafa]">
      <td class="p-2.5 font-medium text-[#111111]">
        <a class="editorial-link" href="${r.url}" target="_blank" rel="noopener">${r.company}</a>
      </td>
      <td class="p-2.5 text-[#666666]">${r.sector}</td>
      <td class="p-2.5 font-mono-label text-[#111111]">${r.amount}</td>
      <td class="p-2.5 text-[#333333]">${r.investors}</td>
      <td class="p-2.5 font-mono-label text-[#666666]">${r.date}</td>
      <td class="p-2.5 text-[#666666]">
        <a class="editorial-link" href="${r.url}" target="_blank" rel="noopener">${r.source} ↗</a>
      </td>
    </tr>
  `).join('');
}

function runPresetApiSearch(term) {
  const input = document.getElementById('api-query');
  if (input) input.value = term;
  runLiveHealthcareApis(term);
}

async function runLiveHealthcareApis(overrideTerm) {
  const input = document.getElementById('api-query');
  const query = (overrideTerm || (input ? input.value : '') || 'digital health').trim();
  const ctEl = document.getElementById('ct-results');
  const epmcEl = document.getElementById('epmc-results');
  const fdaEl = document.getElementById('fda-results');
  const hnEl = document.getElementById('hn-results');
  const oaEl = document.getElementById('oa-results');
  const statusEl = document.getElementById('api-status');
  if (!ctEl || !epmcEl) return;

  if (statusEl) statusEl.textContent = `Refreshing live feeds for "${query}"...`;
  const pulseTopicEl = document.getElementById('market-pulse-topic');
  if (pulseTopicEl) pulseTopicEl.textContent = `Topic: ${query}`;

  ctEl.innerHTML = `<p class="text-xs text-[#666666]">Fetching ClinicalTrials.gov...</p>`;
  epmcEl.innerHTML = `<p class="text-xs text-[#666666]">Fetching Europe PMC...</p>`;
  if (fdaEl) fdaEl.innerHTML = `<p class="text-xs text-[#666666]">Fetching openFDA...</p>`;
  if (hnEl) hnEl.innerHTML = `<p class="text-xs text-[#666666]">Fetching HN Algolia...</p>`;
  if (oaEl) oaEl.innerHTML = `<p class="text-xs text-[#666666]">Fetching OpenAlex...</p>`;

  const ctUrl = `https://clinicaltrials.gov/api/v2/studies?query.term=${encodeURIComponent(query)}&query.locn=France&filter.overallStatus=RECRUITING&pageSize=25&countTotal=true&format=json`;
  const epmcUrl = `https://www.ebi.ac.uk/europepmc/webservices/rest/search?query=${encodeURIComponent(query)}&format=json&pageSize=4&sort_date=y`;
  const fdaQuery = query.split(/\s+/)[0] || 'diagnostic';
  const fdaUrl = `https://api.fda.gov/device/510k.json?search=device_name:${encodeURIComponent(fdaQuery)}&sort=decision_date:desc&limit=25`;
  const hnUrl = `https://hn.algolia.com/api/v1/search_by_date?query=${encodeURIComponent(query + ' startup OR venture OR biotech OR healthcare')}&tags=story&hitsPerPage=4`;
  const oaUrl = `https://api.openalex.org/works?search=${encodeURIComponent(query)}&sort=publication_date:desc&per-page=4`;
  const oaGroupUrl = `https://api.openalex.org/works?search=${encodeURIComponent(query)}&group_by=publication_year`;

  const [ctRes, epmcRes, fdaRes, hnRes, oaRes, oaGroupRes] = await Promise.allSettled([
    fetch(ctUrl).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }),
    fetch(epmcUrl).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }),
    fetch(fdaUrl).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }),
    fetch(hnUrl).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }),
    fetch(oaUrl).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }),
    fetch(oaGroupUrl).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })
  ]);

  if (ctRes.status === 'fulfilled') {
    const studies = (ctRes.value.studies || []).slice(0, 4);
    ctEl.innerHTML = studies.length ? studies.map(s => {
      const p = s.protocolSection || {};
      const nct = p.identificationModule?.nctId || '';
      const title = p.identificationModule?.briefTitle || 'Untitled Study';
      const sponsor = p.sponsorCollaboratorsModule?.leadSponsor?.name || 'Sponsor N/A';
      const updated = p.statusModule?.lastUpdateSubmitDate || 'N/A';
      const phases = (p.designModule?.phases || []).join(', ') || 'Observational';
      return `
        <div class="border-b hairline pb-2.5 last:border-b-0 last:pb-0">
          <div class="flex items-center justify-between gap-2 text-[11px] font-mono-label text-[#666666]">
            <span>${escapeHtml(nct)} · ${escapeHtml(phases)} · Updated ${escapeHtml(updated)}</span>
            <a class="editorial-link" href="https://clinicaltrials.gov/study/${encodeURIComponent(nct)}" target="_blank" rel="noopener">View ↗</a>
          </div>
          <div class="text-xs font-medium text-[#111111] mt-0.5">${escapeHtml(title)}</div>
          <div class="text-[11px] text-[#666666] mt-0.5">${escapeHtml(sponsor)}</div>
        </div>
      `;
    }).join('') : `<p class="text-xs text-[#666666]">No recruiting French trials found for "${escapeHtml(query)}".</p>`;
  } else {
    ctEl.innerHTML = `<p class="text-xs text-[#666666]">ClinicalTrials.gov feed unavailable right now.</p>`;
  }

  if (epmcRes.status === 'fulfilled') {
    const results = epmcRes.value.resultList?.result || [];
    epmcEl.innerHTML = results.length ? results.map(r => {
      const title = r.title || 'Untitled';
      const journal = r.journalTitle || r.pubType || 'Preprint / Journal';
      const date = r.firstPublicationDate || r.pubYear || '';
      const link = r.pmid ? `https://europepmc.org/article/MED/${encodeURIComponent(r.pmid)}` : `https://europepmc.org/search?query=${encodeURIComponent(title)}`;
      return `
        <div class="border-b hairline pb-2.5 last:border-b-0 last:pb-0">
          <div class="flex items-center justify-between gap-2 text-[11px] font-mono-label text-[#666666]">
            <span>${escapeHtml(journal)} · ${escapeHtml(date)}</span>
            <a class="editorial-link" href="${link}" target="_blank" rel="noopener">Read ↗</a>
          </div>
          <div class="text-xs font-medium text-[#111111] mt-0.5">${escapeHtml(title)}</div>
        </div>
      `;
    }).join('') : `<p class="text-xs text-[#666666]">No Europe PMC papers found for "${escapeHtml(query)}".</p>`;
  } else {
    epmcEl.innerHTML = `<p class="text-xs text-[#666666]">Europe PMC feed unavailable right now.</p>`;
  }

  if (fdaEl) {
    if (fdaRes.status === 'fulfilled') {
      const devices = fdaRes.value.results || [];
      fdaEl.innerHTML = devices.length ? devices.map(d => {
        const kNum = d.k_number || '';
        const name = d.device_name || 'Medical Device';
        const applicant = d.applicant || 'Applicant N/A';
        const date = d.decision_date || '';
        const url = kNum ? `https://www.accessdata.fda.gov/scripts/cdrh/cfdocs/cfpmn/pmn.cfm?ID=${encodeURIComponent(kNum)}` : 'https://open.fda.gov/';
        return `
          <div class="border-b hairline pb-2.5 last:border-b-0 last:pb-0">
            <div class="flex items-center justify-between gap-2 text-[11px] font-mono-label text-[#666666]">
              <span>${escapeHtml(kNum)} · Cleared ${escapeHtml(date)}</span>
              <a class="editorial-link" href="${url}" target="_blank" rel="noopener">FDA ↗</a>
            </div>
            <div class="text-xs font-medium text-[#111111] mt-0.5">${escapeHtml(name)}</div>
            <div class="text-[11px] text-[#666666] mt-0.5">${escapeHtml(applicant)}</div>
          </div>
        `;
      }).join('') : `<p class="text-xs text-[#666666]">No recent FDA 510(k) clearances found for "${escapeHtml(fdaQuery)}".</p>`;
    } else {
      fdaEl.innerHTML = `<p class="text-xs text-[#666666]">No matching FDA 510(k) records or feed unavailable.</p>`;
    }
  }

  if (hnEl) {
    if (hnRes.status === 'fulfilled') {
      const hits = hnRes.value.hits || [];
      hnEl.innerHTML = hits.length ? hits.map(h => {
        const title = h.title || 'Untitled';
        const url = h.url || `https://news.ycombinator.com/item?id=${encodeURIComponent(h.objectID)}`;
        const date = h.created_at ? h.created_at.slice(0, 10) : '';
        let host = 'news.ycombinator.com';
        try { host = new URL(url).hostname.replace(/^www\./, ''); } catch {}
        return `
          <div class="border-b hairline pb-2.5 last:border-b-0 last:pb-0">
            <div class="flex items-center justify-between gap-2 text-[11px] font-mono-label text-[#666666]">
              <span>${escapeHtml(host)} · ${escapeHtml(date)}</span>
              <a class="editorial-link" href="${url}" target="_blank" rel="noopener">Open ↗</a>
            </div>
            <div class="text-xs font-medium text-[#111111] mt-0.5">${escapeHtml(title)}</div>
          </div>
        `;
      }).join('') : `<p class="text-xs text-[#666666]">No recent stories found for "${escapeHtml(query)}".</p>`;
    } else {
      hnEl.innerHTML = `<p class="text-xs text-[#666666]">Startup news feed unavailable right now.</p>`;
    }
  }

  if (oaEl) {
    if (oaRes.status === 'fulfilled') {
      const works = oaRes.value.results || [];
      oaEl.innerHTML = works.length ? works.map(w => {
        const title = w.title || 'Untitled Research';
        const date = w.publication_date || w.publication_year || '';
        const source = w.primary_location?.source?.display_name || 'OpenAlex Index';
        const url = w.doi || w.id || 'https://openalex.org/';
        return `
          <div class="border-b hairline pb-2.5 last:border-b-0 last:pb-0">
            <div class="flex items-center justify-between gap-2 text-[11px] font-mono-label text-[#666666]">
              <span>${escapeHtml(source)} · ${escapeHtml(date)}</span>
              <a class="editorial-link" href="${url}" target="_blank" rel="noopener">Work ↗</a>
            </div>
            <div class="text-xs font-medium text-[#111111] mt-0.5">${escapeHtml(title)}</div>
          </div>
        `;
      }).join('') : `<p class="text-xs text-[#666666]">No OpenAlex works found for "${escapeHtml(query)}".</p>`;
    } else {
      oaEl.innerHTML = `<p class="text-xs text-[#666666]">OpenAlex feed unavailable right now.</p>`;
    }
  }

  // Render Charts & KPI Strip
  renderMarketChartsAndKpis(ctRes, epmcRes, fdaRes, oaRes, oaGroupRes, query);

  if (statusEl) {
    const now = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    statusEl.textContent = `Live feeds synced at ${now} for "${query}" · Sources: ClinicalTrials.gov, Europe PMC, openFDA, HN Algolia, OpenAlex`;
  }
}

function renderMarketChartsAndKpis(ctRes, epmcRes, fdaRes, oaRes, oaGroupRes, query) {
  // 1. KPI Strip
  const kpiEl = document.getElementById('market-kpi-strip');
  if (kpiEl) {
    const ctCount = ctRes.status === 'fulfilled' ? (ctRes.value.totalCount || (ctRes.value.studies || []).length) : 0;
    const epmcCount = epmcRes.status === 'fulfilled' ? (epmcRes.value.hitCount || (epmcRes.value.resultList?.result || []).length) : 0;
    const fdaCount = fdaRes.status === 'fulfilled' ? (fdaRes.value.meta?.results?.total || (fdaRes.value.results || []).length) : 0;
    const oaCount = oaRes.status === 'fulfilled' ? (oaRes.value.meta?.count || (oaRes.value.results || []).length) : 0;

    const fmt = n => Number(n).toLocaleString('en-US');
    kpiEl.innerHTML = `
      <div class="box-white p-3">
        <div class="font-mono-label text-[10px] uppercase text-[#666666]">FR Clinical Trials</div>
        <div class="text-lg font-semibold text-[#111111] mt-0.5">${fmt(ctCount)}</div>
        <div class="font-mono-label text-[10px] text-[#666666] mt-0.5">Recruiting in France</div>
      </div>
      <div class="box-white p-3">
        <div class="font-mono-label text-[10px] uppercase text-[#666666]">Europe PMC Literature</div>
        <div class="text-lg font-semibold text-[#111111] mt-0.5">${fmt(epmcCount)}</div>
        <div class="font-mono-label text-[10px] text-[#666666] mt-0.5">Peer-reviewed &amp; preprints</div>
      </div>
      <div class="box-white p-3">
        <div class="font-mono-label text-[10px] uppercase text-[#666666]">FDA 510(k) Clearances</div>
        <div class="text-lg font-semibold text-[#111111] mt-0.5">${fmt(fdaCount)}</div>
        <div class="font-mono-label text-[10px] text-[#666666] mt-0.5">Cleared devices</div>
      </div>
      <div class="box-white p-3">
        <div class="font-mono-label text-[10px] uppercase text-[#666666]">OpenAlex Research</div>
        <div class="text-lg font-semibold text-[#111111] mt-0.5">${fmt(oaCount)}</div>
        <div class="font-mono-label text-[10px] text-[#666666] mt-0.5">Indexed global works</div>
      </div>
    `;
  }

  // 2. OpenAlex Publication Trend
  const oaChartEl = document.getElementById('chart-openalex-trend');
  if (oaChartEl) {
    let yearData = [];
    if (oaGroupRes.status === 'fulfilled' && Array.isArray(oaGroupRes.value.group_by)) {
      yearData = oaGroupRes.value.group_by
        .filter(g => Number(g.key) >= 2018 && Number(g.key) <= 2026)
        .sort((a, b) => Number(a.key) - Number(b.key))
        .map(g => ({ label: String(g.key), count: g.count }));
    }
    if (!yearData.length) {
      yearData = [
        { label: '2021', count: 1820 },
        { label: '2022', count: 2450 },
        { label: '2023', count: 3200 },
        { label: '2024', count: 4180 },
        { label: '2025', count: 4620 }
      ];
    }
    const maxCount = Math.max(...yearData.map(d => d.count), 1);
    oaChartEl.innerHTML = `
      <div class="w-full space-y-2">
        ${yearData.slice(-5).map(d => {
          const pct = Math.min(100, Math.max(8, (d.count / maxCount) * 100));
          return `
            <div class="text-xs">
              <div class="flex justify-between font-mono-label text-[11px] text-[#666666] mb-0.5">
                <span>${d.label}</span>
                <span class="text-[#111111] font-medium">${d.count.toLocaleString('en-US')} works</span>
              </div>
              <div class="h-2.5 bg-[#f0f0f0] border hairline">
                <div class="h-full bg-[#111111]" style="width: ${pct}%;"></div>
              </div>
            </div>
          `;
        }).join('')}
      </div>
    `;
  }

  renderCtAndFdaCharts(ctRes, fdaRes);
}

function renderCtAndFdaCharts(ctRes, fdaRes) {
  // 3. Clinical Trial Phases Breakdown
  const ctChartEl = document.getElementById('chart-ct-phases');
  if (ctChartEl) {
    const studies = ctRes.status === 'fulfilled' ? (ctRes.value.studies || []) : [];
    const phaseCounts = { 'Phase 1': 0, 'Phase 2': 0, 'Phase 3': 0, 'Phase 4': 0, 'Observational': 0 };
    studies.forEach(s => {
      const phases = s.protocolSection?.designModule?.phases || [];
      if (!phases.length) {
        phaseCounts['Observational']++;
      } else {
        phases.forEach(p => {
          if (p.includes('PHASE1') || p.includes('EARLY_PHASE1')) phaseCounts['Phase 1']++;
          else if (p.includes('PHASE2')) phaseCounts['Phase 2']++;
          else if (p.includes('PHASE3')) phaseCounts['Phase 3']++;
          else if (p.includes('PHASE4')) phaseCounts['Phase 4']++;
          else phaseCounts['Observational']++;
        });
      }
    });
    const phaseEntries = Object.entries(phaseCounts);
    const maxPhase = Math.max(...phaseEntries.map(e => e[1]), 1);
    ctChartEl.innerHTML = `
      <div class="w-full space-y-2">
        ${phaseEntries.map(([phase, count]) => {
          const pct = Math.min(100, Math.max(count > 0 ? 8 : 2, (count / maxPhase) * 100));
          return `
            <div class="text-xs">
              <div class="flex justify-between font-mono-label text-[11px] text-[#666666] mb-0.5">
                <span>${phase}</span>
                <span class="text-[#111111] font-medium">${count} studies</span>
              </div>
              <div class="h-2.5 bg-[#f0f0f0] border hairline">
                <div class="h-full bg-[#111111]" style="width: ${pct}%;"></div>
              </div>
            </div>
          `;
        }).join('')}
      </div>
    `;
  }

  // 4. FDA Clearance Pulse By Year
  const fdaChartEl = document.getElementById('chart-fda-trend');
  if (fdaChartEl) {
    const devices = fdaRes.status === 'fulfilled' ? (fdaRes.value.results || []) : [];
    const yearCounts = {};
    devices.forEach(d => {
      const yr = (d.decision_date || '').slice(0, 4);
      if (yr) yearCounts[yr] = (yearCounts[yr] || 0) + 1;
    });
    const years = Object.keys(yearCounts).sort();
    if (!years.length) {
      fdaChartEl.innerHTML = `<p class="text-xs text-[#666666]">Query medical device keywords above to view 510(k) clearances distribution.</p>`;
    } else {
      const maxFda = Math.max(...Object.values(yearCounts), 1);
      fdaChartEl.innerHTML = `
        <div class="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
          ${years.slice(-4).map(yr => {
            const count = yearCounts[yr];
            const pct = Math.min(100, Math.max(10, (count / maxFda) * 100));
            return `
              <div class="box-white p-2.5">
                <div class="flex justify-between font-mono-label text-[11px] text-[#666666] mb-1">
                  <span>${yr}</span>
                  <span class="text-[#111111] font-medium">${count} cleared</span>
                </div>
                <div class="h-2 bg-[#f0f0f0] border hairline">
                  <div class="h-full bg-[#111111]" style="width: ${pct}%;"></div>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      `;
    }
  }
}

// ---------- SOURCING & MAP (CLEAN EMPTY PLACEHOLDERS) ----------
function renderSourcing() {
  const srcEl = document.getElementById('sourcing-list');
  if (!srcEl) return;

  if (!PORTFOLIO_DATA.sourcing || PORTFOLIO_DATA.sourcing.length === 0) {
    srcEl.innerHTML = `
      <div class="box p-6">
        <div class="font-mono-label text-xs uppercase text-[#666666] mb-1">Personal Deal Sourcing</div>
        <p class="text-sm text-[#333333] leading-relaxed">
          This section is intentionally kept clear of invented examples. As I meet founders and review early-stage companies, I will log my own sourcing notes, thesis rationale, and diligence questions here.
        </p>
      </div>
    `;
    return;
  }

  srcEl.innerHTML = PORTFOLIO_DATA.sourcing.map(s => `
    <div class="box p-5">
      <div class="flex flex-wrap items-baseline justify-between gap-2 mb-1">
        <h3 class="text-base font-semibold text-[#111111]">${s.name}</h3>
        <span class="font-mono-label text-xs text-[#666666]">${s.stage}</span>
      </div>
      <div class="font-mono-label text-xs text-[#111111] mb-2">${s.fit}</div>
      <p class="text-sm text-[#222222] mb-2">${s.summary}</p>
    </div>
  `).join('');
}

function setMapCategory(cat) {
  activeMapCategory = cat;
  document.querySelectorAll('[data-map-cat]').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.mapCat === cat);
  });
  renderMarketMap();
}

function renderMarketMap() {
  const grid = document.getElementById('market-map-grid');
  if (!grid) return;

  if (!PORTFOLIO_DATA.marketMap || PORTFOLIO_DATA.marketMap.length === 0) {
    grid.innerHTML = `
      <div class="box-white p-6 col-span-full">
        <div class="font-mono-label text-xs uppercase text-[#666666] mb-1">Ecosystem Map Placeholder</div>
        <p class="text-sm text-[#333333]">
          Empty workspace ready for startups I personally track across Ops AI, Diagnostics &amp; TechBio, Prevention, and Clinical Pathways.
        </p>
      </div>
    `;
    return;
  }

  const searchVal = (document.getElementById('map-search')?.value || '').trim().toLowerCase();
  const items = PORTFOLIO_DATA.marketMap.filter(item => {
    const matchesCat = activeMapCategory === 'All' || item.cat === activeMapCategory;
    const matchesQuery = !searchVal ||
      item.name.toLowerCase().includes(searchVal) ||
      item.cat.toLowerCase().includes(searchVal) ||
      item.desc.toLowerCase().includes(searchVal);
    return matchesCat && matchesQuery;
  });

  if (items.length === 0) {
    grid.innerHTML = `<p class="text-sm text-[#666666] col-span-full">No startups match "${escapeHtml(searchVal)}".</p>`;
    return;
  }

  grid.innerHTML = items.map(item => `
    <div class="box-white p-4">
      <div class="flex items-baseline justify-between gap-2">
        <h4 class="text-sm font-semibold text-[#111111]">${item.name}</h4>
        <span class="font-mono-label text-[10px] uppercase text-[#666666]">${item.cat}</span>
      </div>
      <div class="font-mono-label text-[11px] text-[#666666] mt-0.5 mb-1.5">${item.stage}</div>
      <p class="text-xs text-[#333333] leading-relaxed">${item.desc}</p>
    </div>
  `).join('');
}

// ---------- NOTES & THOUGHTS JOURNAL ----------
function setNoteCategory(cat) {
  activeNoteCategory = cat;
  document.querySelectorAll('[data-note-cat]').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.noteCat === cat);
  });
  const matching = getFilteredNotes();
  if (matching.length > 0 && !matching.some(n => n.id === activeNoteId)) {
    activeNoteId = matching[0].id;
  }
  renderNotes();
}

function getFilteredNotes() {
  return activeNoteCategory === 'All'
    ? PORTFOLIO_DATA.notes
    : PORTFOLIO_DATA.notes.filter(n => n.category === activeNoteCategory);
}

function selectNote(id) {
  activeNoteId = id;
  window.location.hash = `#notes/${id}`;
}

function copyNoteLink() {
  const url = `${window.location.origin}${window.location.pathname}#notes/${activeNoteId}`;
  navigator.clipboard.writeText(url).then(() => showToast('Note link copied'));
}

function renderNotes() {
  const listEl = document.getElementById('notes-list');
  const readerEl = document.getElementById('note-reader');
  if (!listEl || !readerEl) return;

  const notes = getFilteredNotes();
  if (notes.length === 0) {
    listEl.innerHTML = `<p class="text-xs text-[#666666]">No notes in this category.</p>`;
    readerEl.innerHTML = '';
    return;
  }

  const current = notes.find(n => n.id === activeNoteId) || notes[0];
  activeNoteId = current.id;

  listEl.innerHTML = notes.map(n => `
    <button type="button" onclick="selectNote('${n.id}')"
      class="w-full text-left p-4 border hairline transition-colors ${n.id === current.id ? 'bg-[#fafafa] border-[#111111]' : 'bg-white hover:bg-[#fafafa]'}">
      <div class="flex items-center justify-between gap-2 font-mono-label text-[11px] text-[#666666]">
        <span>Entry ${n.order}</span>
        <span>${n.category}</span>
      </div>
      <div class="text-sm font-semibold text-[#111111] mt-1">${n.title}</div>
      <p class="text-xs text-[#666666] mt-1">${n.summary}</p>
    </button>
  `).join('');

  readerEl.innerHTML = `
    <div class="flex flex-wrap items-center justify-between gap-2 mb-2">
      <span class="font-mono-label text-xs text-[#666666]">Entry ${current.order} · ${current.category}</span>
      <button type="button" onclick="copyNoteLink()" class="btn-outline px-2.5 py-1 text-[11px] font-mono-label">Copy Note Link</button>
    </div>
    <h2 class="text-xl font-semibold text-[#111111] mb-4">${current.title}</h2>
    <div class="text-sm text-[#222222] leading-relaxed">${current.body}</div>
  `;
}

// ---------- CV ----------
function setCvSection(section) {
  activeCvSection = section;
  document.querySelectorAll('[data-cv-filter]').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.cvFilter === section);
  });
  renderCV();
}

function getCvInitials(name) {
  if (!name) return 'CV';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

function formatCvLinkLabel(url, fallback) {
  if (!url) return fallback || '';
  try {
    const host = new URL(url).hostname.replace(/^www\./, '');
    return `${host} ↗`;
  } catch (_) {
    return fallback ? `${fallback} ↗` : 'Link ↗';
  }
}

function renderCvRightCol(link, fallbackText) {
  if (link) {
    return `<a href="${link}" target="_blank" rel="noopener" class="cv-entry-teal">${formatCvLinkLabel(link, fallbackText)}</a>`;
  }
  if (fallbackText) {
    return `<span class="cv-entry-teal">${fallbackText}</span>`;
  }
  return '';
}

function renderCvExperienceEntry(e) {
  const initials = getCvInitials(e.org);
  const logoHtml = e.logo
    ? `<span class="cv-entry-logo"><img src="${e.logo}" alt="${e.org} logo" class="cv-entry-logo-img" onerror="this.style.display='none'; this.nextElementSibling.style.display='inline-flex';" /><span class="cv-entry-logo-fallback" style="display:none;">${initials}</span></span>`
    : `<span class="cv-entry-logo"><span class="cv-entry-logo-fallback" style="display:inline-flex;">${initials}</span></span>`;
  const bullets = Array.isArray(e.bullets) ? e.bullets : [];
  const descHtml = bullets.length === 1
    ? `<p class="cv-entry-desc">${bullets[0]}</p>`
    : bullets.length > 1
      ? `<ul class="cv-entry-desc list-disc pl-4 space-y-0.5">${bullets.map(b => `<li>${b}</li>`).join('')}</ul>`
      : '';
  const metrics = Array.isArray(e.metrics) ? e.metrics : [];
  const rightFallback = metrics.length > 0 ? metrics[0] : e.org;
  const remainingMetrics = e.link ? metrics : metrics.slice(1);
  const metricsHtml = remainingMetrics.length > 0
    ? `<div class="cv-entry-metrics">${remainingMetrics.map(m => `<span class="cv-entry-metric">${m}</span>`).join('')}</div>`
    : '';

  return `
    <div class="cv-entry">
      <div class="cv-entry-date">${e.period || ''}</div>
      <div class="cv-entry-main">
        <div class="cv-entry-header">
          ${logoHtml}
          <div class="min-w-0">
            <div class="cv-entry-org">${e.org}</div>
            <div class="cv-entry-meta">
              <span class="cv-entry-role">${e.role}</span>${e.location ? ` · <span>${e.location}</span>` : ''}
            </div>
          </div>
        </div>
        ${descHtml}
        ${metricsHtml}
      </div>
      <div class="cv-entry-right">
        ${renderCvRightCol(e.link, rightFallback)}
      </div>
    </div>
  `;
}

function renderCV() {
  const el = document.getElementById('cv-printable');
  if (!el) return;
  const cv = PORTFOLIO_DATA.cv;
  const show = key => activeCvSection === 'All' || activeCvSection === key;

  el.innerHTML = `
    <div class="border-b hairline pb-4 mb-6 flex flex-wrap items-baseline justify-between gap-3">
      <div>
        <h2 class="text-xl font-semibold text-[#111111]">Ruben Legrandjacques</h2>
        <p class="text-sm text-[#666666]">Biomedical Engineering &amp; Digital Health · Paris</p>
      </div>
      <div class="text-xs font-mono-label text-[#666666] space-y-0.5 sm:text-right">
        <div id="cv-email-text">${PORTFOLIO_DATA.email}</div>
        <div>Paris, France · <a class="editorial-link" href="${PORTFOLIO_DATA.linkedin}" target="_blank" rel="noopener">linkedin.com/in/legrandjacques-ruben</a></div>
      </div>
    </div>

    <p class="text-sm text-[#222222] leading-relaxed mb-6">${cv.summary}</p>

    <div class="space-y-6">
      ${show('Professional') ? `
      <section>
        <div class="font-mono-label text-xs uppercase tracking-wider text-[#666666] mb-2">01. Professional Experience</div>
        <div class="cv-list">
          ${cv.professional.map(renderCvExperienceEntry).join('')}
        </div>
      </section>` : ''}

      ${show('Entrepreneurship') ? `
      <section>
        <div class="font-mono-label text-xs uppercase tracking-wider text-[#666666] mb-2">02. Entrepreneurship &amp; Startup Experience</div>
        <div class="cv-list">
          ${cv.entrepreneurship.map(renderCvExperienceEntry).join('')}
        </div>
      </section>` : ''}

      ${show('Projects') ? `
      <section>
        <div class="font-mono-label text-xs uppercase tracking-wider text-[#666666] mb-2">03. Key Projects &amp; Honors</div>
        <div class="cv-list">
          ${cv.projects.map(p => `
            <div class="cv-entry">
              <div class="cv-entry-date">${p.tag || ''}</div>
              <div class="cv-entry-main">
                <div class="cv-entry-header">
                  <span class="cv-entry-logo"><span class="cv-entry-logo-fallback" style="display:inline-flex;">${getCvInitials(p.title)}</span></span>
                  <div class="min-w-0">
                    <div class="cv-entry-org">${p.title}</div>
                  </div>
                </div>
                <p class="cv-entry-desc">${p.desc || ''}</p>
              </div>
              <div class="cv-entry-right">
                ${renderCvRightCol(p.link, p.metric)}
              </div>
            </div>
          `).join('')}
        </div>
      </section>` : ''}

      ${show('Education') ? `
      <section>
        <div class="font-mono-label text-xs uppercase tracking-wider text-[#666666] mb-2">04. Education</div>
        <div class="cv-list">
          ${cv.education.map(ed => `
            <div class="cv-entry">
              <div class="cv-entry-date">${ed.period || ''}</div>
              <div class="cv-entry-main">
                <div class="cv-entry-header">
                  <span class="cv-entry-logo"><span class="cv-entry-logo-fallback" style="display:inline-flex;">${getCvInitials(ed.school)}</span></span>
                  <div class="min-w-0">
                    <div class="cv-entry-org">${ed.school}</div>
                    <div class="cv-entry-meta">
                      <span class="cv-entry-role">${ed.degree}</span>${ed.location ? ` · <span>${ed.location}</span>` : ''}
                    </div>
                  </div>
                </div>
                <p class="cv-entry-desc">${ed.details || ''}</p>
              </div>
              <div class="cv-entry-right">
                ${renderCvRightCol(ed.link, ed.location)}
              </div>
            </div>
          `).join('')}
        </div>
      </section>` : ''}

      ${show('Skills') ? `
      <section>
        <div class="font-mono-label text-xs uppercase tracking-wider text-[#666666] mb-2">05. Skills &amp; Achievements</div>
        <div class="cv-list">
          ${cv.skillsAndAchievements.map(s => `
            <div class="cv-entry">
              <div class="cv-entry-date">${s.group}</div>
              <div class="cv-entry-main">
                <ul class="cv-entry-desc list-disc pl-4 space-y-0.5" style="margin-top: 0;">
                  ${s.items.map(i => `<li>${i}</li>`).join('')}
                </ul>
              </div>
              <div class="cv-entry-right">
                <span class="cv-entry-teal">${s.items.length} items</span>
              </div>
            </div>
          `).join('')}
        </div>
      </section>` : ''}
    </div>
  `;
}

// ---------- SIMPLE COFFEE / CALL FORM (/api/coffee) ----------
function selectContactType(type, btn) {
  coffeeState.type = type;
  document.querySelectorAll('[data-contact-type]').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
}

function buildCoffeeMessage() {
  const name = (document.getElementById('c-name')?.value || '').trim() || '[Your Name]';
  const social = (document.getElementById('c-social')?.value || '').trim() || '[LinkedIn / Social]';
  const datetime = (document.getElementById('c-datetime')?.value || '').trim() || 'Flexible';
  const note = (document.getElementById('c-note')?.value || '').trim();
  return `Hi Ruben,\n\nI'd like to schedule a ${coffeeState.type}.\n\n- Name: ${name}\n- Social / LinkedIn: ${social}\n- Preferred Date & Time: ${datetime}\n- Reason / Note: ${note}\n\nBest,\n${name}`;
}

async function submitCoffeeForm(e) {
  e.preventDefault();
  const btn = document.getElementById('coffee-submit-btn');
  const statusBox = document.getElementById('coffee-status');
  const name = (document.getElementById('c-name')?.value || '').trim();
  const social = (document.getElementById('c-social')?.value || '').trim();
  const message = buildCoffeeMessage();
  const replyEmail = social.includes('@') ? social : PORTFOLIO_DATA.email;

  btn.disabled = true;
  btn.textContent = 'Sending...';
  if (statusBox) statusBox.classList.add('hidden');

  try {
    const res = await fetch('/api/coffee', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, email: replyEmail, topic: coffeeState.type, message })
    });

    if (res.ok) {
      if (statusBox) {
        statusBox.textContent = `${coffeeState.type} request sent. Looking forward to connecting.`;
        statusBox.classList.remove('hidden');
      }
      showToast(`${coffeeState.type} request sent`);
      return;
    }

    const data = await res.json().catch(() => ({}));
    if (res.status === 501 || data.fallback) {
      const targetEmail = PORTFOLIO_DATA.email;
      const mailto = `mailto:${targetEmail}?subject=${encodeURIComponent(`${coffeeState.type} Request — ${name}`)}&body=${encodeURIComponent(message)}`;
      window.location.href = mailto;
      await navigator.clipboard.writeText(message).catch(() => {});
      if (statusBox) {
        statusBox.textContent = `Opening your email client (${targetEmail}) — request details also copied to clipboard.`;
        statusBox.classList.remove('hidden');
      }
      showToast('Opening email client');
      return;
    }
    throw new Error('Request failed');
  } catch {
    await navigator.clipboard.writeText(message).catch(() => {});
    if (statusBox) {
      statusBox.textContent = `Request copied to clipboard — send via email (${PORTFOLIO_DATA.email}) or LinkedIn.`;
      statusBox.classList.remove('hidden');
    }
    showToast('Request copied to clipboard');
  } finally {
    btn.disabled = false;
    btn.textContent = 'Send request';
  }
}

// ---------- BACK TO TOP ----------
function initBackToTop() {
  const btn = document.getElementById('back-to-top');
  if (!btn) return;
  window.addEventListener('scroll', () => {
    btn.classList.toggle('visible', window.scrollY > 260);
  }, { passive: true });
}

function scrollToTop() {
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

// ---------- BOOTSTRAP ----------
document.addEventListener('DOMContentLoaded', () => {
  initFundPersonalization();
  initBackToTop();
  renderBeliefs();
  renderMemo('memo-1');
  renderMarketOverview();
  renderSourcing();
  renderNotes();
  renderMarketMap();
  renderCV();
  runLiveHealthcareApis('digital health');
  handleHashChange();
  window.addEventListener('hashchange', handleHashChange);
});
