// Render curated research separately from live dashboard data and filters.
function researchCitations(ids) {
  return ids.map(id => {
    const [label, url] = HEALTH_RESEARCH.sources[id];
    if (new URL(url).protocol !== 'https:') throw new Error('Public research sources must use HTTPS');
    return `<a class="underline" href="${escapeHtml(url)}">${escapeHtml(label)}</a>`;
  }).join(' · ');
}

function renderResearch() {
  const { date, brief, leads, ecosystem } = HEALTH_RESEARCH;
  document.getElementById('research-brief').innerHTML = `
    <p class="font-mono-label text-xs uppercase text-[#666666]">Reviewed research · <time datetime="${date}">${date}</time> · Independent of terminal filters</p>
    <h2 id="research-title" class="text-xl font-semibold my-2">France-first: clinical AI, reimbursement and pharma economics</h2>
    <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
      ${brief.map(([title, detail, sources]) => `<article class="box p-3">
        <h3 class="font-semibold text-sm mb-1">${escapeHtml(title)}</h3>
        <p class="text-sm leading-relaxed">${escapeHtml(detail)}</p>
        <p class="mt-2 text-xs text-[#555555]">${researchCitations(sources)}</p>
      </article>`).join('')}
    </div>
    <div class="flex flex-wrap gap-2 mt-4">
      <a class="btn-outline px-3 py-1.5 text-xs" href="#sourcing">Sourcing watchlist</a>
      <a class="btn-outline px-3 py-1.5 text-xs" href="#memos/owkin">Owkin financial diligence</a>
    </div>`;
  const card = ([title, category, next, sources], status = '') => `<article class="box-white p-4">
    <p class="font-mono-label text-xs text-[#666666]">${escapeHtml(category)}${status ? ` · ${escapeHtml(status)}` : ''}</p>
    <h3 class="font-semibold my-1">${escapeHtml(title)}</h3>
    <p class="text-sm">${escapeHtml(next)}</p>
    <p class="text-xs mt-2">${researchCitations(sources)}${title === 'Owkin' ? ' · <a class="underline" href="#memos/owkin">Owkin financial diligence</a>' : ''}</p>
  </article>`;
  document.getElementById('sourcing-list').innerHTML = leads.map(([title, category, status, next, sources]) => card([title, category, next, sources], status)).join('');
  document.getElementById('market-map-grid').innerHTML = ecosystem.map(item => card(item)).join('');
}

function renderOwkinMemo(container) {
  const { date, owkin: { decision, metrics, requests } } = HEALTH_RESEARCH;
  container.innerHTML = `<article class="box-white p-5 space-y-4">
    <p class="font-mono-label text-xs uppercase text-[#666666]">Public-source financial diligence · <time datetime="${date}">${date}</time></p>
    <h2 class="text-xl font-semibold">Owkin</h2>
    <p class="text-sm">${escapeHtml(decision)}</p>
    <div class="overflow-x-auto" tabindex="0" role="region" aria-label="Owkin financial metrics">
      <table class="w-full text-left text-xs">
        <thead><tr class="border-b hairline"><th class="p-2" scope="col">Metric</th><th class="p-2" scope="col">Public evidence</th><th class="p-2" scope="col">Interpretation / calculation</th></tr></thead>
        <tbody>${metrics.map(([metric, evidence, detail, sources]) => `<tr class="border-b hairline"><th class="p-2 align-top" scope="row">${escapeHtml(metric)}</th><td class="p-2 align-top">${escapeHtml(evidence)}</td><td class="p-2 align-top">${escapeHtml(detail)}${sources.length ? `<div class="mt-1">${researchCitations(sources)}</div>` : ''}</td></tr>`).join('')}</tbody>
      </table>
    </div>
    <h3 class="text-sm font-semibold">Diligence requests</h3>
    <p class="text-sm">${escapeHtml(requests)}</p>
    <div class="flex flex-wrap gap-3 text-xs"><a class="underline" href="#market">Market research brief</a><a class="underline" href="#sourcing">Sourcing watchlist</a></div>
  </article>`;
}
