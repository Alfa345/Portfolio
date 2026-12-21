(() => {
  const key = 'slop-color-theme';
  const system = matchMedia('(prefers-color-scheme: dark)');
  const valid = value => ['light', 'dark'].includes(value) ? value : null;
  let choice, button;
  try { choice = valid(localStorage.getItem(key)); } catch {}
  function apply() {
    const theme = choice || (system.matches ? 'dark' : 'light');
    document.documentElement.dataset.theme = theme;
    button?.setAttribute('aria-pressed', String(theme === 'dark'));
    window.dispatchEvent(new CustomEvent('site-theme-change', { detail: theme }));
  }
  apply();
  system.addEventListener('change', apply);
  window.addEventListener('storage', event => {
    if (event.key === key || event.key === null) { choice = valid(event.newValue); apply(); }
  });
  document.addEventListener('DOMContentLoaded', () => {
    const row = document.querySelector('header > div');
    if (!row) return;
    button = document.createElement('button');
    button.id = 'theme-toggle';
    button.type = 'button';
    button.setAttribute('aria-label', 'Dark mode');
    button.innerHTML = '<svg aria-hidden="true" viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.7"><g class="sun"><circle cx="12" cy="12" r="4"/><path d="M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2"/></g><path class="moon" d="M20 15A9 9 0 0 1 9 4a9 9 0 1 0 11 11Z"/></svg>';
    button.onclick = () => {
      choice = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
      try { localStorage.setItem(key, choice); } catch {}
      apply();
    };
    row.append(button);
    apply();
  });
})();