// Curated, dated research is independent of the dashboard filters.
function researchCitations(ids) {
  return ids.map(id => {
    const [label, url] = HEALTH_RESEARCH.sources[id];
    if (new URL(url).protocol !== 'https:') throw new Error('Public research sources must use HTTPS');
    return `<a class="underline" href="${escapeHtml(url)}">${escapeHtml(label)}</a>`;
  }).join(' · ');
}

function renderResearch() {
  const { date, brief, leads, ecosystem, memos } = HEALTH_RESEARCH;
  const entries = Object.entries(memos);
  document.getElementById('memo-tabs').innerHTML = entries.map(([id, m]) =>
    `<a data-memo-tab="${id}" class="btn-outline px-3 py-1.5 text-sm" href="#memos/${id}">${escapeHtml(m.name)}</a>`).join('');
  document.getElementById('research-brief').innerHTML = `
    <p class="font-mono-label text-xs uppercase text-[#666666]">Last reviewed · <time datetime="${date}">${date}</time></p>
    <h2 id="research-title" class="text-xl font-semibold my-2">France-first field notes</h2>
    <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
      ${brief.map(([title, detail, sources]) => `<article class="box p-4">
        <h3 class="font-semibold mb-2">${escapeHtml(title)}</h3>
        <p class="text-sm leading-relaxed">${escapeHtml(detail)}</p>
        <p class="mt-3 text-xs leading-relaxed text-[#555555]">${researchCitations(sources)}</p>
      </article>`).join('')}
    </div>
    <div class="flex flex-wrap gap-2 mt-4">
      <a class="btn-outline px-3 py-1.5 text-xs" href="#sourcing">Sourcing watchlist</a>
      <a class="btn-outline px-3 py-1.5 text-xs" href="#memos/owkin">Owkin financial diligence</a>
    </div>`;
  const card = ([title, category, next, sources], status = '') => {
    const memo = entries.find(([, m]) => m.name === title);
    return `<article class="box-white p-4">
      <p class="font-mono-label text-xs text-[#666666]">${escapeHtml(category)}${status ? ` · ${escapeHtml(status)}` : ''}</p>
      <h3 class="font-semibold my-1">${escapeHtml(title)}</h3>
      <p class="text-sm leading-relaxed">${escapeHtml(next)}</p>
      <p class="text-xs mt-2 leading-relaxed">${researchCitations(sources)}${memo ? ` · <a class="underline" href="#memos/${memo[0]}">${escapeHtml(title)} ${memo[0] === 'owkin' ? 'financial diligence' : 'memo'}</a>` : ''}</p>
    </article>`;
  };
  document.getElementById('sourcing-list').innerHTML = leads.map(([title, category, status, next, sources]) => card([title, category, next, sources], status)).join('');
  document.getElementById('market-map-grid').innerHTML = ecosystem.map(item => card(item)).join('');
}

function renderInvestmentMemo(container, id) {
  const { date, memos } = HEALTH_RESEARCH;
  const memo = memos[id];
  const section = (heading, text) => `<section><h3 class="font-semibold mb-1">${heading}</h3><p class="text-sm leading-relaxed">${escapeHtml(text)}</p></section>`;
  container.innerHTML = `<article class="box-white p-4 sm:p-6 space-y-5">
    <div><p class="font-mono-label text-xs uppercase text-[#666666]">Public-source financial diligence · <time datetime="${date}">${date}</time></p>
    <h2 class="text-xl font-semibold mt-2">${escapeHtml(memo.name)}</h2></div>
    ${section('Thesis', memo.thesis)}
    ${section('Why now', memo.why)}
    ${section('Product &amp; clinical edge', memo.edge)}
    <p class="text-xs leading-relaxed">${researchCitations(memo.refs)}</p>
    ${section('Market &amp; competition', memo.market)}
    <section><h3 class="font-semibold mb-2">Financials &amp; key numbers</h3>
    <div class="overflow-x-auto" tabindex="0" role="region" aria-label="${escapeHtml(memo.name)} financial metrics">
      <table class="w-full text-left text-xs leading-relaxed">
        <thead><tr class="border-b hairline"><th class="p-2" scope="col">Metric</th><th class="p-2" scope="col">Public evidence</th><th class="p-2" scope="col">My interpretation</th></tr></thead>
        <tbody>${memo.metrics.map(([metric, evidence, detail, sources]) => `<tr class="border-b hairline"><th class="p-2 align-top" scope="row">${escapeHtml(metric)}</th><td class="p-2 align-top">${escapeHtml(evidence)}</td><td class="p-2 align-top">${escapeHtml(detail)}${sources.length ? `<div class="mt-1">${researchCitations(sources)}</div>` : ''}</td></tr>`).join('')}</tbody>
      </table>
    </div></section>
    ${section('How I’d size it · assumptions, not a forecast', memo.size)}
    ${section('Risks', memo.risk)}
    ${section('What would change my mind', memo.change)}
    <details class="box p-3 text-sm leading-relaxed"><summary class="cursor-pointer font-semibold">Valuation &amp; dilution</summary>
      <p class="mt-2">${escapeHtml(memo.price)}</p>
      <p class="mt-2">In a simple priced round, new ownership = new primary capital ÷ (pre-money equity value + new primary capital). That assumes no option pool increase, conversions or secondary sales. I’d check the fully diluted cap table and who gets paid first in a sale before estimating returns.</p>
      <p class="mt-2 text-xs">${researchCitations(['cap', 'pref'])} · <a class="underline" href="tools.html">Try the calculator</a></p>
    </details>
    <div class="flex flex-wrap gap-3 text-sm"><a class="underline" href="#market">Market research brief</a><a class="underline" href="#sourcing">Sourcing watchlist</a><a class="underline" href="#notes/who-reads-the-alert">Who reads the alert?</a></div>
  </article>`;
}
