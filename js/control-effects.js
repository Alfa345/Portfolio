// Faithful Underline & Gesture effect ported from vendor/framer/underline.source.js
// Preserves existing CV sticker fold effect and element semantics/text.
document.addEventListener('DOMContentLoaded', () => {
  const stickers = document.querySelectorAll('.cv-sticker');
  for (const sticker of stickers) {
    sticker.setAttribute('aria-pressed', 'false');
    sticker.addEventListener('click', () => {
      const pressed = sticker.getAttribute('aria-pressed') !== 'true';
      sticker.setAttribute('aria-pressed', String(pressed));
    });
  }

  // Enhance main action links and buttons with Framer-style smooth underline behavior
  const selectors = '.editorial-link, .btn-solid, .btn-outline, .pill-btn, button:not(.cv-sticker):not(#theme-toggle)';
  const actions = document.querySelectorAll(selectors);

  actions.forEach(el => {
    if (el.dataset.underlineInitialized) return;
    el.dataset.underlineInitialized = 'true';

    // Ensure smooth cubic-bezier transition on hover/focus
    el.style.setProperty('transition', 'all 0.4s cubic-bezier(0.44, 0, 0.56, 1)', 'important');
  });
});
