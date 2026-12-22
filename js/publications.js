(() => {
  const menu = document.getElementById('nav-toggle');
  const close = () => menu.setAttribute('aria-expanded', 'false');
  menu.addEventListener('click', () => menu.setAttribute('aria-expanded', String(menu.getAttribute('aria-expanded') !== 'true')));
  document.addEventListener('click', e => { if (!menu.contains(e.target)) close(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
  const toc = [...document.querySelectorAll('.contents a:not([href="#top"])')];
  const sections = toc.map(a => document.querySelector(a.hash));
  function update() {
    const active = Math.max(0, sections.findLastIndex(h => h.getBoundingClientRect().top <= 130));
    toc.forEach((a,i) => i === active ? a.setAttribute('aria-current','location') : a.removeAttribute('aria-current'));
  }
  addEventListener('scroll', update, {passive:true});
  update();
  const events = [...document.querySelectorAll('.milestone')];
  let saved;
  addEventListener('beforeprint', () => {
    saved = events.map(e => [e.hidden,e.open]);
    events.forEach(e => { e.hidden = false; e.open = true; });
  });
  addEventListener('afterprint', () => events.forEach((e,i) => { [e.hidden,e.open] = saved[i]; }));
  function reveal() {
    const target = document.getElementById(location.hash.slice(1));
    const row = target?.closest('.milestone');
    if(row) {
      if(row.hidden) document.getElementById('reset')?.click();
      row.open = true;
      target.scrollIntoView({block:'center'});
    }
  }
  addEventListener('hashchange', reveal);
  document.querySelector('.compact').addEventListener('click', e => {
    if(e.target.closest('a')) e.currentTarget.open = false;
  });
  const controls = document.querySelector('.explorer');
  if(!controls) { reveal(); return; }
  controls.hidden = false;
  const plot = controls.querySelector('.yearplot');
  const input = controls.querySelector('input');
  const labs = [...controls.querySelectorAll('[data-lab]')];
  const expand = document.getElementById('expand');
  const yearOf = e => e.dataset.date.slice(0,4);
  const years = [...new Set(events.map(yearOf))];
  let lab = '', year = '';
  const ticks = years.map(y => {
    const button = document.createElement('button');
    button.innerHTML = `<span></span><span class="marks" aria-hidden="true"></span>${y}`;
    button.onclick = () => { year = year === y ? '' : y; render(); };
    plot.append(button);
    return button;
  });
  function visible(){return events.filter(e => !e.hidden);}
  function sync() {
    const shown = visible();
    expand.disabled = !shown.length;
    expand.textContent = shown.length && shown.every(e => e.open) ? 'Collapse all' : 'Expand all';
  }
  function render() {
    const query = input.value.toLowerCase().trim();
    const matched = events.filter(e => (!lab || lab === e.dataset.org) && (e.textContent + ' ' + e.dataset.date).toLowerCase().includes(query));
    events.forEach(e => {e.hidden = !matched.includes(e) || !!(year && year !== yearOf(e));});
    ticks.forEach((b,i) => {
      const group = matched.filter(e => yearOf(e) === years[i]);
      b.setAttribute('aria-pressed',String(year === years[i]));
      b.setAttribute('aria-label',`${years[i]}: ${group.length} milestones`);
      b.firstElementChild.textContent = group.length;
      b.lastElementChild.replaceChildren(...group.map(e => {
        const mark = document.createElement('i');
        mark.className = e.dataset.org === 'OpenAI' ? 'oai' : 'gdm';
        return mark;
      }));
    });
    labs.forEach(b => b.setAttribute('aria-pressed',String(b.dataset.lab === lab)));
    document.getElementById('matched').textContent = `${visible().length} of ${events.length} milestones · ${year || 'All years'}`;
    sync();
  }
  labs.forEach(b => b.onclick = () => {lab = b.dataset.lab;render();});
  input.oninput = render;
  document.getElementById('reset').onclick = () => {lab = year = input.value = '';render();};
  expand.onclick = () => {
    const open = !visible().every(e => e.open);
    visible().forEach(e => e.open = open);
    sync();
  };
  events.forEach(e => e.addEventListener('toggle',sync));
  render(); reveal();
})();
