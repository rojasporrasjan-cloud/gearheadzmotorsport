// ── HOLIDAY PROMO ────────────────────────────────────
// 10% off everything — discount applied server-side via Stripe coupon.
// Started as the Thanksgiving sale; extended to midnight Eastern closing Dec 15.
// Keep in sync with api/_promo.js.

export const PROMO = {
  discountPercent: 10,
  end: new Date('2026-12-16T05:00:00Z'),
  get active() { return new Date() < this.end; },
};

// Same rounding Stripe uses for a percent-off coupon on the order subtotal.
export function promoDiscount(subtotal) {
  return PROMO.active ? Math.round(subtotal * 100 * PROMO.discountPercent / 100) / 100 : 0;
}

export function initPromoBanner() {
  if (!PROMO.active) return;

  const H = 44;
  document.documentElement.style.setProperty('--promo-h', `${H}px`);

  const bar = document.createElement('div');
  bar.id = 'promo-bar';
  bar.innerHTML = `
    <span class="promo-label">🎄 HOLIDAY SALE — 10% OFF EVERYTHING</span>
    <span class="promo-countdown" id="promo-countdown"></span>
    <span class="promo-note">APPLIED AT CHECKOUT · ENDS DEC 15</span>`;

  document.body.insertAdjacentElement('afterbegin', bar);

  function tick() {
    const diff = PROMO.end - new Date();
    if (diff <= 0) {
      bar.remove();
      document.documentElement.style.setProperty('--promo-h', '0px');
      return;
    }
    const d = Math.floor(diff / 864e5);
    const h = Math.floor((diff % 864e5) / 36e5);
    const m = Math.floor((diff % 36e5) / 6e4);
    const s = Math.floor((diff % 6e4) / 1e3);
    const el = document.getElementById('promo-countdown');
    if (el) el.textContent = `${d}d ${h}h ${m}m ${s}s`;
  }

  tick();
  setInterval(tick, 1000);
}
