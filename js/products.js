// ── PRODUCTS DATA ─────────────────────────────────
import { escapeHTML, cldOptimize, WHATSAPP_NUMBER } from './utils.js';
import { PLUS_SIZE_SURCHARGE, hasPlusSizes, isPlusSize, priceFor } from './pricing.js';
import { track } from './pixel.js';
import { PROMO } from './promo.js';
import { xmasNotice } from './landing.js';

// Price markup: during the holiday sale show the regular price struck through next to
// the sale price (the same 10% Stripe takes off at checkout), otherwise the normal price.
function priceHTML(base, oldPrice) {
  const fmt = n => `$${Number(n).toFixed(2)}`;
  if (PROMO.active) {
    const sale = Math.round(base * (100 - PROMO.discountPercent)) / 100;
    return `<span class="p-was">${fmt(base)}</span><span class="p-now">${fmt(sale)}</span>`;
  }
  return `${oldPrice ? `<span class="p-was">${fmt(oldPrice)}</span>` : ''}${fmt(base)}`;
}

export const PRODUCTS = [
  {
    "name": "REAL CARS TEE (WHITE)",
    "price": 30,
    "cat": "APPAREL",
    "sizes": [
      "S",
      "M",
      "L",
      "XL"
    ],
    "img": "https://res.cloudinary.com/db4ld8cy2/image/upload/v1784000337/gearheadz/products/fosxl4w1fo4r1svx9wce.jpg",
    "badge": "NEW DROP",
    "id": "3T2iP4DsTGl4wgVCrFNJ"
  },
  {
    "name": "FOREVER STATIC TEE (WHITE)",
    "price": 30,
    "cat": "APPAREL",
    "sizes": [
      "S",
      "M",
      "L",
      "XL"
    ],
    "img": "https://res.cloudinary.com/db4ld8cy2/image/upload/v1783993806/gearheadz/products/twjzflojdjwmd0rtrbln.png",
    "badge": null,
    "id": "E1X1pZQ669hLeQMGaX4Z"
  },
  {
    "name": "REAL CARS TEE (BLACK)",
    "price": 30,
    "cat": "APPAREL",
    "badge": "NEW DROP",
    "sizes": [
      "S",
      "M",
      "L",
      "XL"
    ],
    "img": "https://res.cloudinary.com/db4ld8cy2/image/upload/v1784000308/gearheadz/products/uro40euszf2dq0ttnwfi.png",
    "id": "kEQu3U3pYZCcDLRJoeoy"
  },
  {
    "id": "p-180sx",
    "name": "180 SX TEE",
    "price": 30,
    "cat": "APPAREL",
    "badge": null,
    "sizes": [
      "S",
      "M",
      "L",
      "XL",
      "2XL"
    ],
    "img": "https://res.cloudinary.com/db4ld8cy2/image/upload/v1/gearheadz/products/180sx-tee.png"
  },
  {
    "id": "p-beanie",
    "name": "GEAR HEADZ LOGO BEANIE",
    "price": 30,
    "cat": "HEADWEAR",
    "sizes": [
      "ONE SIZE"
    ],
    "img": "https://res.cloudinary.com/db4ld8cy2/image/upload/v1782448977/gearheadz/products/logo-beanie.jpg",
    "badge": "SEASONAL ONLY",
    "outOfStock": true
  },
  {
    "id": "p-bluezilla",
    "name": "BLUEZILLA GODZILLA TEE",
    "price": 30,
    "cat": "APPAREL",
    "sizes": [
      "XS",
      "S",
      "M",
      "L",
      "XL"
    ],
    "img": "https://res.cloudinary.com/db4ld8cy2/image/upload/v1/gearheadz/products/bluezilla-godzilla-tee.png",
    "badge": null
  },
  {
    "id": "p-bluzilla",
    "name": "BLUZILLA TEE",
    "price": 30,
    "cat": "APPAREL",
    "badge": null,
    "sizes": [
      "S",
      "M",
      "L",
      "XL",
      "2XL"
    ],
    "img": "https://res.cloudinary.com/db4ld8cy2/image/upload/v1/gearheadz/products/bluzilla-tee.png"
  },
  {
    "id": "p-boosted-bowl",
    "name": "THE BOOSTED BOWL TEE",
    "price": 30,
    "cat": "APPAREL",
    "badge": "NEW DROP",
    "sizes": [
      "S",
      "M",
      "L",
      "XL",
      "2XL"
    ],
    "img": "https://res.cloudinary.com/db4ld8cy2/image/upload/v1783808059/gearheadz/products/preview_boosted_bowl.png"
  },
  {
    "id": "p-forever-static",
    "name": "FOREVER STATIC TEE",
    "price": 30,
    "cat": "APPAREL",
    "badge": null,
    "sizes": [
      "S",
      "M",
      "L",
      "XL",
      "2XL"
    ],
    "img": "https://res.cloudinary.com/db4ld8cy2/image/upload/v1/gearheadz/products/forever-static-tee.png"
  },
  {
    "id": "p-honda-civic",
    "name": "HONDA CIVIC TEE",
    "price": 30,
    "cat": "APPAREL",
    "badge": "NEW DROP",
    "sticker": true,
    "desc": "Comes with a free exclusive sticker while supplies last.",
    "sizes": [
      "S",
      "M",
      "L",
      "XL",
      "2XL"
    ],
    "img": "https://res.cloudinary.com/db4ld8cy2/image/upload/v1783491448/gearheadz/products/honda-civic.png"
  },
  {
    "id": "p-jdm-legends",
    "name": "JDM LEGENDS TEE",
    "price": 30,
    "cat": "APPAREL",
    "badge": "NEW DROP",
    "sizes": [
      "S",
      "M",
      "L",
      "XL",
      "2XL"
    ],
    "img": "https://res.cloudinary.com/db4ld8cy2/image/upload/v1783758617/gearheadz/products/jdm-legends-custom-bg.png"
  },
  {
    "id": "p-kids-bluezilla",
    "name": "KIDS BLUEZILLA GODZILLA TEE",
    "price": 30,
    "cat": "KIDS",
    "badge": null,
    "sizes": [
      "XS",
      "S",
      "M",
      "L"
    ],
    "img": "https://res.cloudinary.com/db4ld8cy2/image/upload/v1/gearheadz/products/kids-bluezilla-godzilla-tee.png"
  },
  {
    "id": "p-kids-labubu",
    "name": "KIDS LABUBU MIATA TEE",
    "price": 30,
    "cat": "KIDS",
    "badge": null,
    "sizes": [
      "XS",
      "S",
      "M",
      "L",
      "XL"
    ],
    "img": "https://res.cloudinary.com/db4ld8cy2/image/upload/v1/gearheadz/products/kids-labubu-miata-tee.png"
  },
  {
    "id": "p-labubu-miata",
    "name": "LABUBU MIATA TEE",
    "price": 30,
    "cat": "APPAREL",
    "badge": null,
    "sizes": [
      "S",
      "M",
      "L",
      "XL",
      "2XL"
    ],
    "img": "https://res.cloudinary.com/db4ld8cy2/image/upload/v1/gearheadz/products/labubu-miata-tee.png"
  },
  {
    "id": "p-lady-hat",
    "name": "LADY HAT",
    "price": 30,
    "cat": "HEADWEAR",
    "badge": "NEW DROP",
    "sizes": [
      "ONE SIZE"
    ],
    "img": "https://res.cloudinary.com/db4ld8cy2/image/upload/v1784151742/gearheadz/products/lady-hat-final-bg.png"
  },
  {
    "id": "p-logo-hat",
    "name": "GEARHEADZ LOGO HAT — BLACK",
    "price": 30,
    "cat": "HEADWEAR",
    "badge": null,
    "sizes": [
      "ONE SIZE"
    ],
    "img": "https://res.cloudinary.com/db4ld8cy2/image/upload/v1784151743/gearheadz/products/logo-hat-final-bg.png"
  },
  {
    "id": "p-miata",
    "name": "MIATA TEE",
    "price": 30,
    "cat": "APPAREL",
    "badge": null,
    "sizes": [
      "S",
      "M",
      "L",
      "XL",
      "2XL"
    ],
    "img": "https://res.cloudinary.com/db4ld8cy2/image/upload/v1/gearheadz/products/miata-tee.png"
  },
  {
    "id": "p-need-speed",
    "name": "THE FURIOUS TEE",
    "price": 30,
    "cat": "APPAREL",
    "badge": "NEW DROP",
    "sticker": true,
    "desc": "Comes with a free exclusive sticker while supplies last.",
    "sizes": [
      "S",
      "M",
      "L",
      "XL",
      "2XL"
    ],
    "img": "https://res.cloudinary.com/db4ld8cy2/image/upload/v1784234333/gearheadz/products/need-speed-perfect-neon-bg.png"
  },
  {
    "id": "p-new-logo-hat",
    "name": "NEW GEARHEADZ LOGO HAT",
    "price": 30,
    "cat": "HEADWEAR",
    "badge": null,
    "sizes": [
      "ONE SIZE"
    ],
    "img": "https://res.cloudinary.com/db4ld8cy2/image/upload/v1784151744/gearheadz/products/logo-gray-hat-final-bg.png"
  },
  {
    "id": "p-rotary",
    "name": "ROTARY TEE",
    "price": 30,
    "cat": "APPAREL",
    "badge": null,
    "sizes": [
      "S",
      "M",
      "L",
      "XL",
      "2XL"
    ],
    "img": "https://res.cloudinary.com/db4ld8cy2/image/upload/v1/gearheadz/products/rotary-tee.png"
  },
  {
    "id": "p-sakura",
    "name": "SAKURA TEE",
    "price": 30,
    "cat": "APPAREL",
    "badge": null,
    "sizes": [
      "S",
      "M",
      "L",
      "XL",
      "2XL"
    ],
    "img": "https://res.cloudinary.com/db4ld8cy2/image/upload/v1/gearheadz/products/sakura-tee.png"
  },
  {
    "id": "p-sunbrella",
    "name": "GEAR HEADZ SUNBRELLA",
    "price": 15,
    "cat": "ACCESSORIES",
    "badge": null,
    "sizes": [
      "ONE SIZE"
    ],
    "img": "https://res.cloudinary.com/db4ld8cy2/image/upload/v1782448970/gearheadz/products/gear-headz-sunbrella.jpg"
  },
  {
    "id": "p-supra-tee",
    "name": "SUPRA TEE",
    "price": 30,
    "cat": "APPAREL",
    "badge": "NEW DROP",
    "sizes": [
      "S",
      "M",
      "L",
      "XL",
      "2XL"
    ],
    "img": "https://res.cloudinary.com/db4ld8cy2/image/upload/v1784232494/gearheadz/products/cmmgigq6wkbh2m2eohrf.png"
  },
  {
    "id": "p-turbi-hat",
    "name": "GEARHEADZ TURBI HAT — BLACK",
    "price": 30,
    "cat": "HEADWEAR",
    "badge": null,
    "sizes": [
      "ONE SIZE"
    ],
    "img": "https://res.cloudinary.com/db4ld8cy2/image/upload/v1782448985/gearheadz/products/turbi-hat-black.jpg"
  },
  {
    "id": "p-turbo-girl",
    "price": 30,
    "cat": "APPAREL",
    "badge": "NEW DROP",
    "sizes": [
      "S",
      "M",
      "L",
      "XL",
      "2XL"
    ],
    "img": "https://res.cloudinary.com/db4ld8cy2/image/upload/v1783807661/gearheadz/products/preview_toxica_shirt_2.png",
    "name": "LA TOXICA TEE"
  }
];

// ── BUILD PRODUCT CARD HTML ───────────────────────
// Print-on-demand: products are always available, no stock limits.
export function buildCard(p) {
  const badge = p.badge
    ? `<span class="p-badge ${p.badge === 'LIMITED' ? 'lim' : ''}">${escapeHTML(p.badge)}</span>`
    : '';

  const sizes = p.sizes.map(s =>
    `<button class="osz-btn"
      data-pid="${p.id}" data-size="${escapeHTML(s)}">${escapeHTML(s)}</button>`
  ).join('');

  const imgUrl = cldOptimize(p.img, { w: 500 });
  const hasSecondary = !!p.img2;
  const imgEl = imgUrl
    ? `<img src="${escapeHTML(imgUrl)}" alt="${escapeHTML(p.name)}" class="p-img-primary ${hasSecondary ? 'has-secondary' : ''}" loading="lazy" decoding="async" />`
    : '';
    
  const img2Url = hasSecondary ? cldOptimize(p.img2, { w: 500 }) : null;
  const img2El = img2Url
    ? `<img src="${escapeHTML(img2Url)}" alt="${escapeHTML(p.name)} Alternate" class="p-img-secondary" loading="lazy" decoding="async" />`
    : '';

  return `
    <div class="p-card" data-id="${p.id}" data-cat="${escapeHTML(p.cat)}" style="cursor:pointer">
      <div class="p-card-img">
        <div class="p-card-img-inner">${imgEl}${img2El}</div>
        ${badge}
        <div class="p-card-overlay">
          ${p.outOfStock 
            ? `<div style="color:var(--red); font-family:'Bebas Neue', sans-serif; font-size:1.5rem; letter-spacing:2px; margin:auto; text-shadow: 0 0 10px rgba(255,0,0,0.5);">SOLD OUT</div>`
            : `<div class="osz-row" data-pid="${p.id}" style="display:flex;gap:.35rem;flex-wrap:wrap">${sizes}</div>
               <button class="osz-cart-btn" data-pid="${p.id}">ADD</button>`
          }
        </div>
      </div>
      <div class="p-card-body">
        <span class="p-cat">${escapeHTML(p.cat)}</span>
        <div class="p-name">${escapeHTML(p.name)}</div>
        ${p.sticker || p.badge === '+ FREE STICKER'
          ? `<div style="font-family:'JetBrains Mono', monospace; font-size:0.6rem; letter-spacing:0.5px; color:#ff003c; margin-bottom:0.35rem;">🎁 FREE STICKER · WHILE SUPPLIES LAST</div>`
          : ''}
        <div class="p-foot">
          <span class="p-price">${priceHTML(p.price, p.oldPrice)}</span>
          ${hasPlusSizes(p)
            ? `<span style="font-family:'JetBrains Mono', monospace; font-size:0.6rem; letter-spacing:0.5px; opacity:0.6;">2XL+ &nbsp;+$${PLUS_SIZE_SURCHARGE}</span>`
            : ''}
        </div>
      </div>
    </div>`;
}

// ── MODAL ─────────────────────────────────────────
let _cartModule = null;

function ensureModal() {
  if (document.getElementById('pmodal')) return;

  const overlay = document.createElement('div');
  overlay.id = 'pmodal-overlay';
  overlay.addEventListener('click', closeModal);

  const modal = document.createElement('div');
  modal.id = 'pmodal';
  modal.innerHTML = `
    <button class="pmodal-close" id="pmodal-close">✕</button>
    <div class="pmodal-img" id="pmodal-img"></div>
    <div class="pmodal-info">
      <span class="pmodal-cat" id="pmodal-cat"></span>
      <div class="pmodal-name" id="pmodal-name"></div>
      <div class="pmodal-price" id="pmodal-price"></div>
      <div id="pmodal-promo"></div>
      <p class="pmodal-desc" id="pmodal-desc" hidden></p>
      <div class="pmodal-sz-label">SELECT SIZE</div>
      <button class="pmodal-sg-btn" id="pmodal-sg-btn">📐 SIZE GUIDE</button>
      <div class="pmodal-sizes" id="pmodal-sizes"></div>
      <div class="pmodal-stock" id="pmodal-stock"></div>
      <button class="btn-red pmodal-add" id="pmodal-add">ADD TO BAG</button>
      <ul class="pmodal-trust" aria-label="Why shop with us">
        ${xmasNotice() ? `<li class="pt-xmas"><span aria-hidden="true">🎁</span>${xmasNotice()}</li>` : ''}
        <li><span aria-hidden="true">🔒</span>Secure checkout by Stripe · Apple Pay · Google Pay · cards</li>
        <li><span aria-hidden="true">🚚</span>$9.99 flat shipping · tri-state orders usually arrive in 3–4 days</li>
        <li><span aria-hidden="true">🖨️</span>Printed to order by Chris &amp; Elsa in Manville, NJ</li>
        <li><span aria-hidden="true">🔁</span>Size exchanges within 14 days · <a href="/shipping-returns">Policy</a></li>
        <li><span aria-hidden="true">💬</span>Questions? <a href="https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent('Hi GearHeadz! I have a question about a shirt 🏁')}" target="_blank" rel="noopener">WhatsApp us</a></li>
      </ul>
      <div id="pmodal-suggestions-wrap" style="margin-top: 3rem; padding-top: 2rem; border-top: 1px solid rgba(255,255,255,0.1); display: none;">
        <div style="font-family: 'Bebas Neue', sans-serif; font-size: 1.2rem; letter-spacing: 0.1em; margin-bottom: 1rem;">YOU MIGHT ALSO LIKE</div>
        <div id="pmodal-suggestions" style="display: grid; grid-template-columns: 1fr 1fr; gap: 1rem;"></div>
      </div>
    </div>`;

  document.body.appendChild(overlay);
  document.body.appendChild(modal);
  document.getElementById('pmodal-close').addEventListener('click', closeModal);
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeModal(); });
}

function closeModal() {
  document.getElementById('pmodal')?.classList.remove('open');
  document.getElementById('pmodal-overlay')?.classList.remove('open');
  document.body.style.overflow = '';
}

function openProductModal(product, allProds = PRODUCTS) {
  ensureModal();
  track('ViewContent', {
    content_ids: [product.id], content_name: product.name, content_type: 'product',
    value: Number(product.price || 0), currency: 'USD',
  });
  let selectedSize = null;

  // image
  const imgEl = document.getElementById('pmodal-img');
  const modalImgUrl = cldOptimize(product.img, { w: 800 });
  imgEl.innerHTML = modalImgUrl
    ? `<img src="${escapeHTML(modalImgUrl)}" alt="${escapeHTML(product.name)}" />`
    : '';
  if (product.badge) {
    const b = document.createElement('span');
    b.className = `pmodal-badge${product.badge === 'LIMITED' ? ' lim' : ''}`;
    b.textContent = product.badge;
    imgEl.appendChild(b);
  }

  // text
  document.getElementById('pmodal-cat').textContent   = product.cat;
  document.getElementById('pmodal-name').textContent  = product.name;

  // price — reflects the selected size (2XL and up cost more)
  const priceEl = document.getElementById('pmodal-price');
  function renderPrice(size) {
    const unit = priceFor(product, size);
    const plus = isPlusSize(size);
    priceEl.innerHTML = `
      ${priceHTML(unit, product.oldPrice)}
      ${PROMO.active ? `<span class="p-sale-tag">HOLIDAY −${PROMO.discountPercent}%</span>` : ''}
      ${plus ? `<span style="font-size:0.6em; opacity:0.7; margin-left:8px; letter-spacing:1px;">INCLUDES +$${PLUS_SIZE_SURCHARGE} ${escapeHTML(size)}</span>` : ''}`;
  }
  renderPrice(null);

  // description (size, material, colours…) — plain text from the catalog
  const descEl = document.getElementById('pmodal-desc');
  if (descEl) {
    // the sticker products' desc only repeats the sticker box below
    const desc = product.sticker ? '' : (product.desc || '');
    descEl.textContent = desc;
    descEl.hidden = !desc;
  }

  // promo — free sticker (flag, or the legacy badge that used to carry it)
  const promoEl = document.getElementById('pmodal-promo');
  if (product.sticker || product.badge === '+ FREE STICKER') {
    promoEl.innerHTML = `
      <div style="background: rgba(255, 0, 60, 0.1); color: #ff003c; border: 1px dashed #ff003c; padding: 0.75rem; margin: 1rem 0; font-family: 'Bebas Neue', sans-serif; font-size: 1.1rem; letter-spacing: 1px; text-align: center;">
        🎁 WITH THE PURCHASE OF THIS TEE YOU GET A FREE EXCLUSIVE STICKER!
        <div style="font-family: 'Inter', sans-serif; font-size: 0.7rem; letter-spacing: 0; opacity: 0.85; margin-top: 0.35rem; text-transform: none;">
          *While supplies last.
        </div>
      </div>`;
    promoEl.style.display = 'block';
  } else {
    promoEl.style.display = 'none';
  }

  // stock — print-on-demand, always available unless explicitly marked outOfStock
  const stockEl = document.getElementById('pmodal-stock');
  if (product.outOfStock) {
    stockEl.textContent = 'SOLD OUT';
    stockEl.className = 'pmodal-stock out-of-stock';
    stockEl.style.color = 'var(--red)';
    stockEl.style.fontWeight = 'bold';
    stockEl.style.marginTop = '0.5rem';
    stockEl.style.fontSize = '0.9rem';
  } else {
    stockEl.textContent = '';
    stockEl.className = 'pmodal-stock';
    stockEl.style.color = '';
  }

  // sizes — all always enabled
  const sizesEl = document.getElementById('pmodal-sizes');
  sizesEl.innerHTML = product.sizes.map(s =>
    `<button class="pmodal-sz" data-size="${escapeHTML(s)}">${escapeHTML(s)}</button>`
  ).join('') + (hasPlusSizes(product)
    ? `<div style="flex-basis:100%; font-family:'JetBrains Mono', monospace; font-size:0.65rem; letter-spacing:0.5px; opacity:0.6; margin-top:0.5rem;">
         2XL AND UP: +$${PLUS_SIZE_SURCHARGE}
       </div>`
    : '');

  sizesEl.querySelectorAll('.pmodal-sz').forEach(btn => {
    btn.addEventListener('click', () => {
      sizesEl.querySelectorAll('.pmodal-sz').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      selectedSize = btn.dataset.size;
      renderPrice(selectedSize);
    });
  });

  // add button — replace node to clear old listeners
  const oldBtn = document.getElementById('pmodal-add');
  const newBtn = oldBtn.cloneNode(true);
  oldBtn.replaceWith(newBtn);
  
  if (product.outOfStock) {
    newBtn.textContent = 'SOLD OUT';
    newBtn.disabled = true;
    newBtn.style.opacity = '0.4';
    newBtn.style.cursor = 'not-allowed';
  } else {
    newBtn.textContent = 'ADD TO CART';
    newBtn.disabled = false;
    newBtn.style.opacity = '1';
    newBtn.style.cursor = 'pointer';
    newBtn.addEventListener('click', () => {
      if (!selectedSize) {
        _cartModule?.toast('Select a size first', '⚠');
        return;
      }
      _cartModule?.cart.add(product, selectedSize);
      closeModal();
    });
  }

  // size guide button
  document.getElementById('pmodal-sg-btn')?.addEventListener('click', e => {
    e.stopPropagation();
    import('./utils.js').then(m => m.openSizeGuide());
  });

  // suggestions
  const suggestionsEl = document.getElementById('pmodal-suggestions');
  if (suggestionsEl) {
    const related = allProds.filter(p => p.cat === product.cat && p.id !== product.id)
      .sort(() => 0.5 - Math.random())
      .slice(0, 2);
    
    if (related.length > 0) {
      document.getElementById('pmodal-suggestions-wrap').style.display = 'block';
      suggestionsEl.innerHTML = related.map(p => `
        <div class="pmodal-sugg-card" data-id="${p.id}" style="cursor:pointer; display:flex; flex-direction:column; gap:0.5rem; transition: transform 0.2s;">
          <img src="${cldOptimize(p.img, { w: 300 })}" style="width:100%; aspect-ratio:1/1; object-fit:cover; background:#0d0d0d; border:1px solid rgba(255,255,255,0.1);" />
          <div>
            <div style="font-size:0.75rem; text-overflow:ellipsis; white-space:nowrap; overflow:hidden;">${escapeHTML(p.name)}</div>
            <div style="font-family:'JetBrains Mono', monospace; font-size:0.7rem; color:#aaa;">${priceHTML(p.price, p.oldPrice)}</div>
          </div>
        </div>
      `).join('');
      
      suggestionsEl.querySelectorAll('.pmodal-sugg-card').forEach(card => {
        card.addEventListener('click', () => {
          const p = allProds.find(prod => prod.id === card.dataset.id);
          if (p) openProductModal(p, allProds);
        });
      });
    } else {
      document.getElementById('pmodal-suggestions-wrap').style.display = 'none';
    }
  }

  document.getElementById('pmodal-overlay').classList.add('open');
  document.getElementById('pmodal').classList.add('open');
  document.body.style.overflow = 'hidden';
}

// ── BIND CARD EVENTS ──────────────────────────────
export function bindCards(container, deps, allProds = PRODUCTS) {
  _cartModule = deps;
  const { cart, toast } = deps;
  const selected = {}; // pid -> size

  // size selection
  container.querySelectorAll('.osz-btn').forEach(btn => {
    btn.addEventListener('click', e => {
      e.stopPropagation();
      const row = btn.closest('.osz-row');
      const pid = row.dataset.pid;
      row.querySelectorAll('.osz-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      selected[pid] = btn.dataset.size;
    });
  });

  // quick add from overlay
  container.querySelectorAll('.osz-cart-btn').forEach(btn => {
    btn.addEventListener('click', e => {
      e.stopPropagation();
      const pid  = btn.dataset.pid;
      const size = selected[pid];
      if (!size) {
        toast('Select a size first', '⚠');
        return;
      }
      const product = allProds.find(p => p.id === pid);
      if (product) cart.add(product, size);
    });
  });

  // click card → open modal
  container.querySelectorAll('.p-card').forEach(card => {
    card.addEventListener('click', e => {
      if (e.target.closest('.osz-btn') || e.target.closest('.osz-cart-btn')) return;
      const pid = card.dataset.id;
      const product = allProds.find(p => p.id === pid);
      if (product) openProductModal(product, allProds);
    });
  });
}
