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
    button.innerHTML = '<svg aria-hidden="true" viewBox="0 0 24 24" width="24" height="24"><g class="sun"><path fill="#e8b23c" d="M12 1l2.7 4.5 5.1-1.3-1.3 5.1L23 12l-4.5 2.7 1.3 5.1-5.1-1.3L12 23l-2.7-4.5-5.1 1.3 1.3-5.1L1 12l4.5-2.7-1.3-5.1 5.1 1.3z"/><path fill="#fbe3a2" d="M12 1v11L5.5 9.3 4.2 4.2l5.1 1.3zM23 12H12l2.7-6.5 5.1-1.3-1.3 5.1zM12 23V12l6.5 2.7 1.3 5.1-5.1-1.3zM1 12h11l-2.7 6.5-5.1 1.3 1.3-5.1z"/></g><g class="moon"><path fill="#2f5fd0" d="M9.5 2L4 6.500 2 12.500l2.500 6L10 22l6.500-.5L21.500 17l-6.300-.6L10.800 12.200 8.700 7z"/><path fill="#8fb0f5" d="M9.500 2L4 6.500 2 12.500l6.200-1.700L8.700 7zM2 12.500l2.500 6 6.300-6.300-2.600-1.400zM10 22l5.200-5.600 6.300.6-5 4.500z"/></g></svg>';
    button.onclick = () => {
      choice = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
      try { localStorage.setItem(key, choice); } catch {}
      apply();
    };
    row.append(button);
    apply();
  });
})();