// Curated, dated research is independent of the dashboard filters.
function researchCitations(ids) {
  return ids.map(id => {
    const [label, url] = HEALTH_RESEARCH.sources[id];
    if (new URL(url).protocol !== 'https:') throw new Error('Public research sources must use HTTPS');
    return `<a class="cite" href="${escapeHtml(url)}">${escapeHtml(label).replace(/(\S+) ·/g, '<span class="keep">$1 ·</span>')}</a>`;
  }).join('<span class="keep"> ·</span> ');
}

// The paper object that goes with each field note and each place on the map, in the order of the register.
const FIELD_SCENES = ['clinics', 'wallet', 'referral', 'slides', 'invoice', 'suitcase', 'keys', 'five'];
const PLACE_SCENES = ['brain', 'campus', 'gears', 'coins', 'station', 'door', 'plane', 'books'];

function renderResearch() {
  const { date, brief, leads, ecosystem, memos } = HEALTH_RESEARCH;
  const entries = Object.entries(memos);
  document.getElementById('memo-tabs').innerHTML = entries.map(([id, m]) =>
    `<a data-memo-tab="${id}" class="folder-tab" href="#memos/${id}">${escapeHtml(m.name)}</a>`).join('');
  document.getElementById('research-brief').innerHTML = `
    <p class="soft">Last reviewed · <time datetime="${date}">${date}</time></p>
    <h2 id="research-title">France-first field notes</h2>
    <div class="map-sheet">
      ${brief.map(([title, detail, sources], i) => `<article class="opens" data-paper-area>
        <div class="pop" data-paper="${FIELD_SCENES[i]}"></div>
        <h3>${escapeHtml(title)}</h3>
        <p>${escapeHtml(detail)}</p>
        <p class="cites">${researchCitations(sources)}</p>
      </article>`).join('')}
    </div>
    <div class="actions">
      <a class="btn-outline" href="#sourcing">Sourcing watchlist</a>
      <a class="btn-outline" href="#memos/owkin">Owkin financial diligence</a>
    </div>`;
  const card = ([title, category, next, sources], status = '', scene = '') => {
    const memo = entries.find(([, m]) => m.name === title);
    return `<article class="${scene ? 'place' : 'lead-row'}"${scene ? ' data-paper-area' : ''}>${scene ? `
      <div class="pop" data-paper="${scene}"></div>` : ''}
      <p class="soft">${escapeHtml(category)}${status ? ` · ${escapeHtml(status)}` : ''}</p>
      <h3>${escapeHtml(title)}</h3>
      <p class="ask">${escapeHtml(next)}</p>
      <p class="cites">${researchCitations(sources)}${memo ? ` · <a class="editorial-link" href="#memos/${memo[0]}">${escapeHtml(title)} ${memo[0] === 'owkin' ? 'financial diligence' : 'memo'}</a>` : ''}</p>
    </article>`;
  };
  document.getElementById('sourcing-list').innerHTML = leads.map(([title, category, status, next, sources]) => card([title, category, next, sources], status)).join('');
  document.getElementById('market-map-grid').innerHTML = ecosystem.map((item, i) => card(item, '', PLACE_SCENES[i])).join('');
}

function renderInvestmentMemo(container, id) {
  const { date, memos } = HEALTH_RESEARCH;
  const memo = memos[id];
  const section = (heading, text) => `<section><h3>${heading}</h3><p>${escapeHtml(text)}</p></section>`;
  container.innerHTML = `<article class="memo">
    <div class="memo-head"><p class="soft">Public-source financial diligence · <time datetime="${date}">${date}</time></p>
    <h2>${escapeHtml(memo.name)}</h2></div>
    ${section('Thesis', memo.thesis)}
    ${section('Why now', memo.why)}
    ${section('Product &amp; clinical edge', memo.edge)}
    <p class="cites">${researchCitations(memo.refs)}</p>
    ${section('Market &amp; competition', memo.market)}
    <section class="memo-numbers"><h3>Financials &amp; key numbers</h3>
    <div class="table-wrap" tabindex="0" role="region" aria-label="${escapeHtml(memo.name)} financial metrics">
      <table>
        <thead><tr><th scope="col">Metric</th><th scope="col">Public evidence</th><th scope="col">My interpretation</th></tr></thead>
        <tbody>${memo.metrics.map(([metric, evidence, detail, sources]) => `<tr><th scope="row">${escapeHtml(metric)}</th><td>${escapeHtml(evidence)}</td><td>${escapeHtml(detail)}${sources.length ? `<div class="cites">${researchCitations(sources)}</div>` : ''}</td></tr>`).join('')}</tbody>
      </table>
    </div></section>
    ${section('How I’d size it · assumptions, not a forecast', memo.size)}
    ${section('Risks', memo.risk)}
    ${section('What would change my mind', memo.change)}
    <details class="flap"><summary>Valuation &amp; dilution</summary>
      <p>${escapeHtml(memo.price)}</p>
      <p>In a simple priced round, new ownership = new primary capital ÷ (pre-money equity value + new primary capital). That assumes no option pool increase, conversions or secondary sales. I’d check the fully diluted cap table and who gets paid first in a sale before estimating returns.</p>
      <p class="cites">${researchCitations(['cap', 'pref'])} · <a class="editorial-link" href="tools.html">Try the calculator</a></p>
    </details>
    <div class="memo-links"><a class="editorial-link" href="#market">Market research brief</a><a class="editorial-link" href="#sourcing">Sourcing watchlist</a><a class="editorial-link" href="#notes/who-reads-the-alert">Who reads the alert?</a></div>
  </article>`;
}
