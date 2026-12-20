// js/app.js — Core Application Router & View Controller
const VALID_PAGES = ['home', 'market', 'beliefs', 'memos', 'sourcing', 'notes', 'cv', 'coffee'];
let activeMemoId = 'memo-1';
let activeNoteId = 'conversations-alumni-founders';
let activeNoteCategory = 'All';
let coffeeState = { type: 'Coffee' };

function escapeHtml(str) {
  return String(str ?? '')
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

function initFundPersonalization() {
  const params = new URLSearchParams(window.location.search);
  const fund = params.get('fund');
  const note = document.getElementById('fund-note');
  if (fund && note) {
    note.textContent = `Prepared for the investment team at ${fund.trim()}.`;
    note.classList.remove('hidden');
  }
}

function navigateTo(route) {
  const clean = (route || 'home').replace(/^#/, '');
  const parts = clean.split('/');
  const page = VALID_PAGES.includes(parts[0]) ? parts[0] : 'home';

  if (page === 'memos' && parts[1] && (parts[1] === 'owkin' || PORTFOLIO_DATA.memos.some(m => m.id === parts[1]))) {
    activeMemoId = parts[1];
  }
  const linkedNote = page === 'notes' && PORTFOLIO_DATA.notes.find(n => n.id === parts[1]);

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

  if (page === 'market') {
    if (window.MarketDashboard && typeof window.MarketDashboard.init === 'function') {
      window.MarketDashboard.init();
    }
  }
  if (page === 'memos') renderMemo(activeMemoId);
  if (page === 'notes') renderNotes(linkedNote);
  if (linkedNote) return focusNote();
  if (page === 'cv' && parts[1]) {
    const target = document.getElementById(`cv-${parts[1]}`);
    if (target?.parentElement.id === 'view-cv') {
      target.focus({ preventScroll: true });
      target.scrollIntoView({ behavior: 'instant' });
      return;
    }
  }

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

// ---------- BELIEFS ----------
function renderBeliefs() {
  const introEl = document.getElementById('beliefs-intro');
  const tocEl = document.getElementById('beliefs-toc');
  const container = document.getElementById('beliefs-content');
  if (!container || !PORTFOLIO_DATA.coreBeliefs) return;

  const { intro, sections } = PORTFOLIO_DATA.coreBeliefs;
  if (introEl) introEl.textContent = intro;

  if (tocEl) {
    tocEl.innerHTML = sections.map(s => `
      <button type="button" onclick="scrollToBeliefSection('${s.id}')" class="btn-outline px-2.5 py-1 text-xs font-mono-label">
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

// ---------- MEMOS ----------
function switchMemo(id) {
  if (!PORTFOLIO_DATA.memos.some(m => m.id === id)) return;
  activeMemoId = id;
  window.location.hash = `#memos/${id}`;
}

function renderMemo(id) {
  const target = id === 'owkin' ? id : (PORTFOLIO_DATA.memos.find(m => m.id === id) || PORTFOLIO_DATA.memos[0])?.id;
  activeMemoId = target;
  document.querySelectorAll('[data-memo-tab]').forEach(tab => {
    const active = tab.dataset.memoTab === target;
    tab.classList.toggle('active', active);
    if (active) tab.setAttribute('aria-current', 'page');
    else tab.removeAttribute('aria-current');
  });
  const container = document.getElementById('memo-content');
  if (!container) return;
  if (target === 'owkin') return renderOwkinMemo(container);
  const memo = PORTFOLIO_DATA.memos.find(m => m.id === id) || PORTFOLIO_DATA.memos[0];
  if (!memo) return;

  container.innerHTML = `
    <div class="box p-6 mb-6">
      <div class="flex flex-wrap items-center justify-between gap-2 mb-3">
        <span class="font-mono-label text-xs uppercase tracking-wider text-[#666666]">${memo.sector}</span>
        <span class="font-mono-label text-xs px-2 py-0.5 border hairline text-[#666666]">${memo.status}</span>
      </div>
      <h2 class="text-xl font-semibold text-[#111111] tracking-tight mb-4">${memo.company}</h2>
      <div class="grid grid-cols-2 sm:grid-cols-3 gap-4 pt-4 border-t hairline text-xs">
        <div><div class="font-mono-label text-[11px] uppercase text-[#666666]">Date</div><div class="text-[#666666] mt-0.5">${memo.date}</div></div>
        <div><div class="font-mono-label text-[11px] uppercase text-[#666666]">Author</div><div class="text-[#111111] mt-0.5">Ruben Legrandjacques</div></div>
        <div><div class="font-mono-label text-[11px] uppercase text-[#666666]">Source</div><div class="text-[#666666] mt-0.5">Personal IC Memo</div></div>
      </div>
    </div>
    <div class="space-y-4">
      ${memo.sections.map(heading => `
        <section class="box-white p-5">
          <h3 class="text-sm font-semibold text-[#111111] mb-1.5">${heading}</h3>
          <p class="text-xs text-[#666666] italic">Ready for personal research, primary data, and investment analysis.</p>
        </section>
      `).join('')}
    </div>
  `;
}

function copyMemoLink() {
  const url = `${window.location.origin}${window.location.pathname}#memos/${activeMemoId}`;
  navigator.clipboard.writeText(url).then(() => showToast('Direct memo link copied'));
}

function printActiveMemo() {
  const memoContent = document.getElementById('memo-content');
  const printEl = document.getElementById('print-container');
  if (!memoContent || !printEl) return;
  printEl.innerHTML = `<div style="margin-bottom:16px; border-bottom:1px solid #d4d4d4; padding-bottom:8px;"><div style="font-family:monospace; font-size:10px; text-transform:uppercase;">Ruben Legrandjacques · Investment Memo</div></div>${memoContent.innerHTML}`;
  window.print();
}

// ---------- SOURCING ----------
function renderSourcing() {
  const srcEl = document.getElementById('sourcing-list');
  const mapGrid = document.getElementById('market-map-grid');
  if (srcEl) {
    srcEl.innerHTML = `
      <div class="box p-6">
        <div class="font-mono-label text-xs uppercase text-[#666666] mb-1">Deal Sourcing Registry</div>
        <p class="text-sm text-[#333333] leading-relaxed">
          Clean workspace for personal deal tracking and meeting logs. Connects with the verified Deal Monitor in the Market section.
        </p>
      </div>
    `;
  }
  if (mapGrid) {
    mapGrid.innerHTML = `
      <div class="box-white p-6 col-span-full">
        <div class="font-mono-label text-xs uppercase text-[#666666] mb-1">Ecosystem Map</div>
        <p class="text-sm text-[#333333]">Empty workspace ready for tracked startups across Ops AI, Diagnostics, and TechBio.</p>
      </div>
    `;
  }
}

// ---------- NOTES JOURNAL ----------
const noteIndex = new Map();

function initNotes() {
  const filters = document.getElementById('note-filters');
  const search = document.getElementById('note-search');
  const template = document.createElement('template');
  for (const note of PORTFOLIO_DATA.notes) {
    // Index editorial text, not markup or attribute values.
    template.innerHTML = note.body;
    noteIndex.set(note.id, [note.title, note.summary, note.category, template.content.textContent].join(' ').toLowerCase());
  }
  for (const category of new Set(['All', ...PORTFOLIO_DATA.notes.map(n => n.category)])) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'pill-btn px-2.5 py-1.5 text-xs font-mono-label';
    button.dataset.noteCat = category;
    button.textContent = category;
    button.addEventListener('click', () => {
      activeNoteCategory = category;
      renderNotes();
    });
    filters.append(button);
  }
  search.addEventListener('input', () => renderNotes());
  document.getElementById('note-clear').addEventListener('click', () => {
    activeNoteCategory = 'All';
    search.value = '';
    renderNotes();
    search.focus();
  });
  document.getElementById('notes-list').addEventListener('click', event => {
    const link = event.target.closest('a');
    if (link && link.hash === location.hash && !event.ctrlKey && !event.metaKey && !event.shiftKey) {
      event.preventDefault();
      focusNote();
    }
  });
}

function focusNote() {
  const reader = document.getElementById('note-reader');
  reader.focus({ preventScroll: true });
  reader.scrollIntoView({ behavior: 'instant', block: 'start' });
}

function renderNotes(linkedNote) {
  const listEl = document.getElementById('notes-list');
  const readerEl = document.getElementById('note-reader');
  const search = document.getElementById('note-search');
  const query = search.value.trim().toLowerCase();
  let notes = PORTFOLIO_DATA.notes.filter(note =>
    (activeNoteCategory === 'All' || note.category === activeNoteCategory) && noteIndex.get(note.id).includes(query)
  );
  // An explicit deep link takes precedence over a previous search.
  if (linkedNote && !notes.includes(linkedNote)) {
    activeNoteCategory = 'All';
    search.value = '';
    notes = PORTFOLIO_DATA.notes;
  }
  const current = linkedNote || notes.find(n => n.id === activeNoteId) || notes[0];
  if (location.hash.startsWith('#notes/') && location.hash !== `#notes/${current?.id}`) {
    history.replaceState(history.state, '', '#notes');
  }
  document.querySelectorAll('[data-note-cat]').forEach(button => {
    const selected = button.dataset.noteCat === activeNoteCategory;
    button.classList.toggle('active', selected);
    button.setAttribute('aria-pressed', String(selected));
  });
  document.getElementById('note-count').textContent = `${notes.length} ${notes.length === 1 ? 'note' : 'notes'}`;
  document.getElementById('note-clear').hidden = activeNoteCategory === 'All' && !search.value;
  readerEl.hidden = !current;
  if (!current) {
    listEl.innerHTML = '<p class="text-sm text-[#666666]">No matching notes. Try another term or clear the filters.</p>';
    readerEl.replaceChildren();
    return;
  }
  activeNoteId = current.id;

  listEl.innerHTML = notes.map(n => `
    <a href="#notes/${n.id}" ${n === current ? 'aria-current="true"' : ''} class="block w-full text-left p-4 border transition-colors ${n === current ? 'bg-[#fafafa] border-[#111111]' : 'hairline bg-white hover:bg-[#fafafa]'}">
      <div class="flex items-center justify-between gap-2 font-mono-label text-[11px] text-[#666666]">
        <span>Entry ${n.order}</span>
        <span>${n.category}</span>
      </div>
      <div class="text-sm font-semibold text-[#111111] mt-1">${n.title}</div>
      <p class="text-xs text-[#666666] mt-1">${n.summary}</p>
    </a>
  `).join('');

  readerEl.innerHTML = `
    <div class="font-mono-label text-xs text-[#666666] mb-2">Entry ${current.order} · ${current.category}</div>
    <h2 class="text-xl font-semibold text-[#111111] mb-4">${current.title}</h2>
    <div class="text-sm text-[#222222] leading-relaxed space-y-3">${current.body}</div>
  `;
}
// ---------- COFFEE FORM ----------
function selectContactType(type, btn) {
  coffeeState.type = type;
  document.querySelectorAll('[data-contact-type]').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
}

async function submitCoffeeForm(e) {
  e.preventDefault();
  const btn = document.getElementById('coffee-submit-btn');
  const statusBox = document.getElementById('coffee-status');
  const name = (document.getElementById('c-name')?.value || '').trim();
  const social = (document.getElementById('c-social')?.value || '').trim();
  const datetime = (document.getElementById('c-datetime')?.value || '').trim();
  const note = (document.getElementById('c-note')?.value || '').trim();
  const message = `Hi Ruben,\n\nI'd like to schedule a ${coffeeState.type}.\n- Name: ${name}\n- Social/Email: ${social}\n- Preferred Time: ${datetime}\n- Reason: ${note}`;
  const replyEmail = social.includes('@') ? social : PORTFOLIO_DATA.email;

  btn.disabled = true;
  btn.textContent = 'Sending...';

  try {
    const res = await fetch('/api/coffee', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, email: replyEmail, topic: coffeeState.type, message })
    });
    if (res.ok) {
      statusBox.textContent = `${coffeeState.type} request sent. Looking forward to connecting.`;
      statusBox.classList.remove('hidden');
      showToast(`${coffeeState.type} request sent`);
      return;
    }
    throw new Error('Fallback required');
  } catch {
    const targetEmail = PORTFOLIO_DATA.email;
    const mailto = `mailto:${targetEmail}?subject=${encodeURIComponent(`${coffeeState.type} Request — ${name}`)}&body=${encodeURIComponent(message)}`;
    window.location.href = mailto;
    await navigator.clipboard.writeText(message).catch(() => {});
    statusBox.textContent = `Opening your email client — request details also copied to clipboard.`;
    statusBox.classList.remove('hidden');
    showToast('Opening email client');
  } finally {
    btn.disabled = false;
    btn.textContent = 'Send request';
  }
}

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

document.addEventListener('DOMContentLoaded', () => {
  initFundPersonalization();
  initBackToTop();
  renderBeliefs();
  renderMemo('memo-1');
  renderResearch();
  initNotes();
  handleHashChange();
  window.addEventListener('hashchange', handleHashChange);
});