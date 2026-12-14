// ── SHARED CART MODULE ────────────────────────────
import { escapeHTML, cldOptimize } from './utils.js';
import { priceFor, sizeSurcharge } from './pricing.js';
import { PROMO, promoDiscount } from './promo.js';
import { track, cartContents } from './pixel.js';
import { getAttribution } from './attribution.js';
import { xmasNotice } from './landing.js';

// Flat shipping per order. Mirror of shipping_options in api/checkout.js (999 cents).
const SHIPPING_FLAT = 9.99;

export const cart = {
  items: [],

  add(product, size) {
    const key = `${product.id}__${size}`;
    const ex  = this.items.find(i => i.key === key);
    // price already includes the plus-size surcharge; the server re-verifies it
    ex ? ex.qty++ : this.items.push({
      key, ...product, size, qty: 1,
      basePrice: Number(product.price || 0),
      price: priceFor(product, size),
    });
    this.save();
    this.render();
    const price = priceFor(product, size);
    track('AddToCart', {
      content_ids: [product.id], content_name: product.name, content_type: 'product',
      contents: [{ id: product.id, quantity: 1, item_price: price }],
      value: price, currency: 'USD',
    });
    openCart();
    toast(`${product.name} added to bag`, '🛍');
  },

  remove(key) {
    this.items = this.items.filter(i => i.key !== key);
    this.save(); this.render();
  },

  qty(key, delta) {
    const item = this.items.find(i => i.key === key);
    if (!item) return;
    item.qty = Math.max(1, item.qty + delta);
    this.save(); this.render();
  },

  total()  { return this.items.reduce((s, i) => s + i.price * i.qty, 0); },
  count()  { return this.items.reduce((s, i) => s + i.qty, 0); },

  save()   { localStorage.setItem('ghz-cart', JSON.stringify(this.items)); },

  load() {
    try {
      const saved = localStorage.getItem('ghz-cart');
      if (!saved) return;
      this.items = JSON.parse(saved).map(item => {
        // Items saved before the plus-size surcharge existed carry the base
        // price only — upgrade them so the bag total matches what Stripe charges.
        if (item.basePrice != null) return item;
        const basePrice = Number(item.price || 0);
        return { ...item, basePrice, price: basePrice + sizeSurcharge(item.size) };
      });
    } catch {}
  },

  render() {
    const body  = document.getElementById('cart-body');
    const total = document.getElementById('cart-total');
    const count = document.getElementById('cart-count');
    const countS = document.getElementById('cart-count-s');
    const n = this.count();

    if (count)  count.textContent  = n;
    if (countS) countS.textContent = n;
    if (total)  total.textContent  = `$${this.total().toFixed(2)}`;

    // Holiday discount preview — Stripe applies the real coupon server-side
    let promoRow = document.getElementById('cart-promo-row');
    const subtotalRow = total?.closest('.cart-total-row');
    if (!promoRow && subtotalRow) {
      promoRow = document.createElement('div');
      promoRow.id = 'cart-promo-row';
      promoRow.className = 'cart-total-row';
      promoRow.style.cssText = 'margin-bottom:0.5rem;display:none;';
      promoRow.innerHTML = `
        <span style="font-size:0.9rem;color:#4ADE80;">🎄 HOLIDAY SALE −${PROMO.discountPercent}%</span>
        <span id="cart-promo-amt" style="font-size:0.9rem;color:#4ADE80;"></span>`;
      subtotalRow.after(promoRow);
    }
    if (promoRow) {
      const off = promoDiscount(this.total());
      promoRow.style.display = off > 0 ? 'flex' : 'none';
      document.getElementById('cart-promo-amt').textContent = `−$${off.toFixed(2)}`;
    }

    // Total up front: what Stripe will charge (subtotal − holiday discount + flat shipping).
    // A surprise shipping cost on the last step is the top reason people abandon a cart.
    let grandRow = document.getElementById('cart-grand-row');
    const shipRow = document.getElementById('cart-ship')?.closest('.cart-total-row');
    if (!grandRow && shipRow) {
      grandRow = document.createElement('div');
      grandRow.id = 'cart-grand-row';
      grandRow.className = 'cart-total-row cart-grand-row';
      grandRow.innerHTML = '<span class="cart-total-lbl">TOTAL</span><span class="cart-total-val" id="cart-grand"></span>';
      shipRow.after(grandRow);
      shipRow.parentElement.querySelector('.btn-red')?.insertAdjacentHTML('afterend',
        '<p class="cart-trust">' + (xmasNotice() ? '<strong class="ct-xmas">🎁 ' + xmasNotice() + '</strong><br>' : '') +
        '🔒 Secure checkout by Stripe · Apple Pay · Google Pay · cards<br>🚚 Tri-state orders usually arrive in 3–4 days</p>');
    }
    if (grandRow) {
      const sub = this.total();
      grandRow.style.display = this.items.length ? 'flex' : 'none';
      document.getElementById('cart-grand').textContent = `$${(sub - promoDiscount(sub) + SHIPPING_FLAT).toFixed(2)}`;
    }

    if (!body)  return;

    if (!this.items.length) {
      body.innerHTML = `
        <div class="cart-empty">
          <div class="cart-empty-icon">🛍</div>
          <div class="cart-empty-text">YOUR BAG IS EMPTY</div>
        </div>`;
      return;
    }

    body.innerHTML = this.items.map(item => `
      <div class="cart-item">
        <div class="ci-thumb">
          ${item.img 
            ? `<img src="${escapeHTML(cldOptimize(item.img, { w: 150 }))}" alt="${escapeHTML(item.name)}" />` 
            : (item.cat === 'TICKET' || item.name.includes('TICKET') 
                ? `<div style="width:100%;height:100%;background:url('/images/events_hero.png') center/cover"></div>` 
                : '')
          }
        </div>
        <div class="ci-info">
          <span class="ci-name">${escapeHTML(item.name)}</span>
          <span class="ci-meta">SIZE: ${escapeHTML(item.size)}${sizeSurcharge(item.size) ? ` (+$${sizeSurcharge(item.size)})` : ''}</span>
          <div class="ci-qty">
            <button class="ci-qty-btn" data-key="${item.key}" data-d="-1">−</button>
            <span class="ci-qty-n">${item.qty}</span>
            <button class="ci-qty-btn" data-key="${item.key}" data-d="1">+</button>
          </div>
          <span class="ci-price">$${(item.price * item.qty).toFixed(2)}</span>
        </div>
        <button class="ci-remove" data-key="${item.key}">✕</button>
      </div>`
    ).join('');

    body.querySelectorAll('.ci-qty-btn').forEach(btn => {
      btn.addEventListener('click', () => this.qty(btn.dataset.key, +btn.dataset.d));
    });
    body.querySelectorAll('.ci-remove').forEach(btn => {
      btn.addEventListener('click', () => this.remove(btn.dataset.key));
    });
  },
};

// ── CART OPEN / CLOSE ─────────────────────────────
export function openCart() {
  document.getElementById('cart-sidebar')?.classList.add('open');
  document.getElementById('cart-overlay')?.classList.add('open');
  document.body.style.overflow = 'hidden';
}

export function closeCart() {
  document.getElementById('cart-sidebar')?.classList.remove('open');
  document.getElementById('cart-overlay')?.classList.remove('open');
  document.body.style.overflow = '';
}

export async function startCheckout() {
  if (!cart.items.length) {
    toast('Your bag is empty', '🛍');
    return;
  }

  const btn = document.querySelector('#cart-sidebar .btn-red');
  const original = btn?.textContent;

  track('InitiateCheckout', { ...cartContents(cart.items), value: cart.total() });

  // Loading state
  if (btn) { btn.textContent = 'LOADING...'; btn.disabled = true; }

  try {
    const res = await fetch('/api/checkout', {
      method:  'POST',
      headers: { 'Content-Type': 'application/json' },
      body:    JSON.stringify({ items: cart.items, attribution: getAttribution() }),
    });

    const data = await res.json();

    if (!res.ok) throw new Error(data.error || 'Something went wrong');

    // Redirect to Stripe hosted checkout
    window.location.href = data.url;

  } catch (err) {
    console.error('[Checkout]', err);
    toast(err.message || 'Checkout failed. Try again.', '⚠');
    if (btn) { btn.textContent = original; btn.disabled = false; }
  }
}

export function initCart() {
  cart.load();
  cart.render();
  document.getElementById('cart-btn')?.addEventListener('click', openCart);
  document.getElementById('cart-close')?.addEventListener('click', closeCart);
  document.getElementById('cart-overlay')?.addEventListener('click', closeCart);
  document.querySelector('#cart-sidebar .btn-red')?.addEventListener('click', startCheckout);
}

// ── TOAST ─────────────────────────────────────────
export function toast(msg, icon = '✓') {
  const wrap = document.getElementById('toast-wrap');
  if (!wrap) return;
  const el = document.createElement('div');
  el.className = 'toast';
  el.innerHTML = `<span>${escapeHTML(icon)}</span><span>${escapeHTML(msg)}</span>`;
  wrap.appendChild(el);
  setTimeout(() => {
    el.classList.add('out');
    el.addEventListener('animationend', () => el.remove());
  }, 2600);
}
