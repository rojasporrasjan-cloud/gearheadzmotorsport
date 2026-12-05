// ── CUSTOM SHIRTS PAGE ───────────────────────────────
import { initCart }                                                from './cart.js';
import { initCursor, initNav, initReveal, initNewsletter, initFaq } from './utils.js';
import { initSmoothScroll }                                        from './smooth-scroll.js';
import { initPromoBanner }                                         from './promo.js';
import { track }                                                   from './pixel.js';

function initCustomForm() {
  let selectedColor = 'Black';
  let selectedSize  = 'L';

  function activateBtn(selector, clicked) {
    document.querySelectorAll(selector).forEach(b => {
      b.classList.remove('active');
    });
    clicked.classList.add('active');
  }

  document.querySelectorAll('.cf-color-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      activateBtn('.cf-color-btn', btn);
      selectedColor = btn.dataset.color;
    });
  });

  document.querySelectorAll('.cf-size-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      activateBtn('.cf-size-btn', btn);
      selectedSize = btn.dataset.size;
    });
  });

  document.getElementById('custom-form')?.addEventListener('submit', e => {
    e.preventDefault();

    const idea    = document.getElementById('cf-car').value.trim();
    const notes   = document.getElementById('cf-notes').value.trim();
    const qty     = document.getElementById('cf-qty')?.value || '1';
    const errorEl = document.getElementById('cf-error');

    if (!idea) {
      errorEl.textContent = 'Please describe your idea or design.';
      errorEl.style.display = 'block';
      document.getElementById('cf-car').focus();
      return;
    }
    errorEl.style.display = 'none';

    const lines = [
      `Hey GearHeadz! 🔥 I'd like to order a custom shirt:`,
      ``,
      `💡 Idea: ${idea}`,
      `👕 Shirt color: ${selectedColor}`,
      `📐 Size: ${selectedSize}`,
      `🔢 Quantity: ${qty}`,
      notes ? `✏️ Design notes: ${notes}` : null,
      ``,
      `Let me know what you can do!`,
    ].filter(l => l !== null).join('\n');

    track('Lead', { content_name: 'Custom shirt request', content_category: 'custom' });

    window.open(
      `https://wa.me/19088846483?text=${encodeURIComponent(lines)}`,
      '_blank',
      'noopener,noreferrer'
    );
  });
}

document.addEventListener('DOMContentLoaded', () => {
  initSmoothScroll();
  initPromoBanner();
  initCart();
  initCursor();
  initNav();
  initNewsletter();
  initCustomForm();
  initReveal();
  initFaq();
});
