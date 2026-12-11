// ── ADMIN: ORDER DETAIL, CONTACT & INVOICE ────────
// Everything Elsa and Chris need to handle one order: who bought, what, where
// it ships, how to reach the customer, and a printable invoice.
import { escapeHTML, cldOptimize } from './utils.js';
// Circular with admin-sales.js on purpose: both only call each other at render time.
import { ageText, ageLevel, statusChip, money, sourceGroup, TO_SHIP } from './admin-sales.js';

const STORE = {
  name: 'GearHeadz Motorsports',
  web: 'gearheadzmotorsports.com',
  email: '2gearheadzmotorsports@gmail.com',
  whatsapp: '+1 (908) 884-6483',
};

// ── CONTEXT: catalog + all orders ─────────────────
// Lets an order show each product's photos and the customer's past orders.
// admin.js fills it whenever it loads products/orders.
const CTX = { byId: new Map(), byName: new Map(), orders: [] };
const normName = s => String(s || '').toUpperCase().replace(/\s+/g, ' ').trim();

export function setOrderContext({ products, orders } = {}) {
  if (products) {
    CTX.byId = new Map(products.map(p => [p.id, p]));
    CTX.byName = new Map(products.map(p => [normName(p.name), p]));
  }
  if (orders) CTX.orders = orders;
}

/** Catalog product for an order line: by id, else by name (older orders). */
function productFor(item) {
  return CTX.byId.get(item.id) || CTX.byName.get(normName(item.name)) || null;
}

/** Absolute image URL (the invoice opens in a blank window). */
function absUrl(u) {
  if (!u) return '';
  return /^https?:/.test(u) ? u : location.origin + (u.startsWith('/') ? '' : '/') + u;
}

function thumb(url, w, cls = '') {
  return url
    ? `<img class="${cls}" src="${escapeHTML(cldOptimize(url, { w }))}" alt="" loading="lazy" decoding="async" />`
    : `<span class="${cls} ph" aria-hidden="true">👕</span>`;
}

const fmtWhen = ms => new Date(ms).toLocaleString('es-ES', {
  timeZone: 'America/New_York', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit',
});

function customerHistory(o) {
  const key = String(o.customer?.email || '').toLowerCase();
  if (!key || !CTX.orders.length) return '';
  const mine = CTX.orders.filter(x => String(x.customer?.email || '').toLowerCase() === key);
  if (mine.length <= 1) return '<div class="ao-badge new">🆕 Primera compra</div>';
  const spent = mine.reduce((s, x) => s + (Number(x.total) || 0), 0);
  return `<div class="ao-badge vip">⭐ Cliente que repite · ${mine.length} pedidos · ${money(spent)} en total</div>`;
}

function itemsHtml(items) {
  return items.map(i => {
    const p = productFor(i);
    const qty = Number(i.qty) || 1;
    const pics = [p?.img, p?.img2].filter(Boolean);
    const photos = pics.length
      ? pics.map((u, n) => `<a class="ao-ph" href="${escapeHTML(cldOptimize(u, { w: 1200 }))}" target="_blank" rel="noopener noreferrer" title="${n ? 'Ver atrás en grande' : 'Ver foto en grande'}">${thumb(u, 240)}${pics.length > 1 ? `<em>${n ? 'ATRÁS' : 'FRENTE'}</em>` : ''}</a>`).join('')
      : `<span class="ao-ph">${thumb('', 0)}</span>`;
    return `<div class="ao-item">
      <div class="ao-phs">${photos}</div>
      <div class="ao-it-info">
        <div class="ao-it-name">${escapeHTML(i.name || p?.name || i.id || 'Producto')}</div>
        <div class="ao-it-tags">
          <span class="ao-size big">TALLA ${escapeHTML(i.size || 'ONE SIZE')}</span>
          <span class="ao-qty${qty > 1 ? ' many' : ''}">× ${qty}</span>
        </div>
        <div class="ao-it-meta">${money(i.price)} c/u${(p?.category || p?.cat) ? ' · ' + escapeHTML(p.category || p.cat) : ''}${p ? '' : ' · <span title="Ya no está en el catálogo">sin foto</span>'}</div>
      </div>
      <div class="ao-it-total">${money((Number(i.price) || 0) * qty)}</div>
    </div>`;
  }).join('');
}

function timelineHtml(o) {
  const steps = [
    ['🛒', 'Compra pagada', o.date ? fmtWhen(o.date * 1000) : '', !!o.date],
    ['✉️', 'Correo de confirmación al cliente', o.emailCustomerSent ? 'Enviado' : '', !!o.emailCustomerSent],
    ['📦', 'Enviado', o.shippedAt ? fmtWhen(o.shippedAt) + (o.trackingNumber ? ` · ${o.trackingCarrier || ''} ${o.trackingNumber}` : '') : '', !!(o.shippedAt || o.status === 'Shipped' || o.status === 'Completed')],
    ['✉️', 'Correo con el tracking', o.shippedEmailAt ? fmtWhen(o.shippedEmailAt) : '', !!o.shippedEmailAt],
    ['✔', 'Entregado', o.completedAt ? fmtWhen(o.completedAt) : '', !!(o.completedAt || o.status === 'Completed')],
  ];
  return `<ol class="ao-tl">${steps.map(([ico, label, when, done]) =>
    `<li class="${done ? 'done' : ''}"><span class="ao-tl-dot">${done ? ico : ''}</span><div><b>${label}</b><small>${escapeHTML(done ? (when || 'Listo') : 'Pendiente')}</small></div></li>`).join('')}</ol>`;
}

const firstName = o => String(o.customer?.name || o.shipping?.name || '').trim().split(/\s+/)[0] || '';

export function orderNumber(o) {
  return o.orderNum || String(o.id || '').slice(-8).toUpperCase();
}

export function orderDate(o, locale = 'es-ES') {
  return o.date
    ? new Date(o.date * 1000).toLocaleString(locale, { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
    : '—';
}

/** US phone → digits with country code, for wa.me and tel: links. */
export function phoneDigits(raw) {
  const d = String(raw || '').replace(/\D/g, '');
  if (!d) return '';
  return d.length === 10 ? '1' + d : d;
}

/** WhatsApp / call / email buttons for a customer. */
export function contactButtons(o, { compact = false } = {}) {
  const phone = phoneDigits(o.customer?.phone);
  const email = o.customer?.email || '';
  const num = orderNumber(o);
  const hi = `Hi ${firstName(o) || 'there'}! This is GearHeadz Motorsports 🏁 about your order ${num}.`;
  const btn = (href, label, color, extra = '') =>
    `<a class="ao-contact" href="${href}" ${extra} style="--c:${color}">${label}</a>`;
  const out = [];
  if (phone) out.push(btn(`https://wa.me/${phone}?text=${encodeURIComponent(hi)}`, compact ? '💬' : '💬 WhatsApp', '#25D366', 'target="_blank" rel="noopener noreferrer" title="WhatsApp"'));
  if (phone) out.push(btn(`tel:+${phone}`, compact ? '📞' : '📞 Llamar', '#60a5fa', 'title="Llamar"'));
  if (email) out.push(btn(`mailto:${encodeURIComponent(email)}?subject=${encodeURIComponent(`Your GearHeadz order ${num}`)}&body=${encodeURIComponent(hi + '\n\n')}`, compact ? '✉️' : '✉️ Email', '#f59e0b', 'title="Email"'));
  return out.length ? `<div class="ao-contacts${compact ? ' compact' : ''}">${out.join('')}</div>` : '';
}

function addressLines(o) {
  const a = o.shipping?.address;
  if (!a) return [];
  return [
    o.shipping.name || o.customer?.name || '',
    [a.line1, a.line2].filter(Boolean).join(', '),
    `${a.city || ''}, ${a.state || ''} ${a.postal_code || ''}`.trim(),
    a.country && a.country !== 'US' ? a.country : 'United States',
  ].filter(Boolean);
}

const STATUS_ES = {
  Confirmed: ['✓ CONFIRMADO — falta enviar', 'ok'],
  Pending: ['⏳ PENDIENTE', 'pending'],
  Shipped: ['📦 ENVIADO', 'ship'],
  Completed: ['✔ ENTREGADO', 'done'],
};

/** Body of the order drawer. */
export function orderDetailHtml(o) {
  const [statusText, statusCls] = STATUS_ES[o.status] || STATUS_ES.Pending;
  const items = o.items || [];
  const subtotal = o.subtotal ?? items.reduce((s, i) => s + (Number(i.price) || 0) * (Number(i.qty) || 1), 0);
  const addr = addressLines(o);
  const mapQ = encodeURIComponent(addr.slice(1).join(', '));
  const src = o.source?.label || 'Sin dato (pedido anterior)';

  return `
  <div class="ao">
    <div class="ao-head">
      <div>
        <div class="ao-num">${escapeHTML(orderNumber(o))}</div>
        <div class="ao-date">${escapeHTML(orderDate(o))}</div>
      </div>
      <span class="ao-status ${statusCls}">${statusText}</span>
    </div>

    <div class="ao-grid">
      <section class="ao-card">
        <h4>CLIENTE</h4>
        <div class="ao-big">${escapeHTML(o.customer?.name || o.shipping?.name || 'Invitado')}</div>
        ${o.customer?.email ? `<div class="ao-line">${escapeHTML(o.customer.email)}</div>` : ''}
        ${o.customer?.phone ? `<div class="ao-line">${escapeHTML(o.customer.phone)}</div>` : ''}
        ${customerHistory(o)}
        ${contactButtons(o)}
      </section>

      <section class="ao-card">
        <h4>ENVIAR A</h4>
        ${addr.length ? addr.map((l, i) => `<div class="${i ? 'ao-line' : 'ao-big'}">${escapeHTML(l)}</div>`).join('') : '<div class="ao-line">Sin dirección</div>'}
        ${addr.length ? `<div class="ao-actions-row">
          <button type="button" class="ao-mini" data-copy-addr>📋 Copiar dirección</button>
          <a class="ao-mini" href="https://www.google.com/maps/search/?api=1&query=${mapQ}" target="_blank" rel="noopener noreferrer">📍 Mapa</a>
        </div>` : ''}
        ${o.trackingNumber ? `<div class="ao-track">📦 ${escapeHTML(o.trackingCarrier || '')} ${escapeHTML(o.trackingNumber)}</div>` : ''}
      </section>
    </div>

    <section class="ao-card">
      <h4>PRODUCTOS · ${items.reduce((n, i) => n + (Number(i.qty) || 1), 0)} ${items.reduce((n, i) => n + (Number(i.qty) || 1), 0) === 1 ? 'PIEZA' : 'PIEZAS'} PARA EMPACAR</h4>
      <div class="ao-items-list">${itemsHtml(items)}</div>
      <div class="ao-totals">
        <div><span>Subtotal</span><span>${money(subtotal)}</span></div>
        ${o.discount ? `<div class="disc"><span>Descuento (Holiday Sale)</span><span>−${money(o.discount)}</span></div>` : ''}
        <div><span>Envío</span><span>${money(o.shippingCost)}</span></div>
        <div class="grand"><span>TOTAL COBRADO</span><span>${money(o.total)}</span></div>
      </div>
    </section>

    <div class="ao-grid">
      <section class="ao-card">
        <h4>PAGO</h4>
        <div class="ao-line">${o.paymentStatus === 'paid' ? '✅ Pagado con Stripe' : escapeHTML(o.paymentStatus || '—')}</div>
        <a class="ao-mini" href="https://dashboard.stripe.com/search?query=${encodeURIComponent(o.id || '')}" target="_blank" rel="noopener noreferrer">Ver en Stripe ↗</a>
      </section>
      <section class="ao-card">
        <h4>DE DÓNDE VINO</h4>
        <div class="ao-line">${/^Anuncio/.test(src) ? '📣 ' : ''}${escapeHTML(src)}</div>
        <div class="ao-line">${o.metaCapi === 'sent' ? '✓ Meta registró la venta' : 'Meta: sin registrar'}</div>
      </section>
    </div>
    <section class="ao-card"><h4>HISTORIAL DEL PEDIDO</h4>${timelineHtml(o)}</section>
    ${o.shippingNotes ? `<section class="ao-card"><h4>NOTA AL CLIENTE</h4><div class="ao-line">${escapeHTML(o.shippingNotes)}</div></section>` : ''}
  </div>`;
}

/** Opens a clean, printable invoice (customer-facing, in English). */
export function printInvoice(o) {
  const items = o.items || [];
  const subtotal = o.subtotal ?? items.reduce((s, i) => s + (Number(i.price) || 0) * (Number(i.qty) || 1), 0);
  const addr = addressLines(o);
  const date = o.date ? new Date(o.date * 1000).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }) : '';
  const e = escapeHTML;

  const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><title>Invoice ${e(orderNumber(o))} — GearHeadz</title>
<style>
  *{box-sizing:border-box;margin:0;padding:0}
  body{font-family:Arial,Helvetica,sans-serif;color:#111;background:#f2f2f2;padding:24px}
  .page{max-width:780px;margin:0 auto;background:#fff;padding:44px 48px;border-top:8px solid #E8001C}
  .top{display:flex;justify-content:space-between;align-items:flex-start;gap:24px}
  .logo{font-size:30px;font-weight:900;font-style:italic;letter-spacing:2px}
  .logo span{color:#E8001C}
  .sub{font-size:11px;letter-spacing:3px;color:#777;margin-top:2px}
  .inv{text-align:right}
  .inv h1{font-size:26px;letter-spacing:4px}
  .inv div{font-size:13px;color:#444;margin-top:4px}
  .paid{display:inline-block;margin-top:8px;padding:4px 12px;border:2px solid #16a34a;color:#16a34a;font-weight:700;letter-spacing:2px;font-size:12px;border-radius:3px}
  .cols{display:flex;gap:32px;margin:36px 0 28px}
  .cols>div{flex:1}
  h3{font-size:11px;letter-spacing:2px;color:#E8001C;margin-bottom:8px}
  .cols p{font-size:13px;line-height:1.55}
  table{width:100%;border-collapse:collapse;font-size:13px}
  th{text-align:left;background:#111;color:#fff;padding:10px;font-size:11px;letter-spacing:1px}
  td{padding:11px 10px;border-bottom:1px solid #e5e5e5}
  .it{display:flex;align-items:center;gap:10px}
  .it img{width:44px;height:44px;object-fit:cover;border-radius:4px;background:#f2f2f2;border:1px solid #e5e5e5}
  th.r,td.r{text-align:right}
  .tot{margin-left:auto;width:300px;margin-top:18px;font-size:13px}
  .tot div{display:flex;justify-content:space-between;padding:6px 0}
  .tot .disc{color:#16a34a}
  .tot .grand{border-top:2px solid #111;margin-top:6px;padding-top:10px;font-size:17px;font-weight:900}
  .foot{margin-top:44px;padding-top:18px;border-top:1px solid #e5e5e5;font-size:12px;color:#555;line-height:1.6;text-align:center}
  .foot b{color:#111}
  .bar{max-width:780px;margin:0 auto 14px;display:flex;gap:10px;justify-content:flex-end}
  .bar button{background:#E8001C;color:#fff;border:0;padding:10px 18px;font-weight:700;letter-spacing:1px;cursor:pointer;border-radius:4px}
  @media print{body{background:#fff;padding:0}.bar{display:none}.page{padding:28px 32px}}
</style></head><body>
<div class="bar"><button onclick="window.print()">PRINT / SAVE PDF</button></div>
<div class="page">
  <div class="top">
    <div><div class="logo">GEAR<span>HEADZ</span></div><div class="sub">MOTORSPORTS</div>
      <p style="font-size:12px;color:#555;margin-top:12px;line-height:1.5">${e(STORE.web)}<br>${e(STORE.email)}<br>WhatsApp ${e(STORE.whatsapp)}</p></div>
    <div class="inv"><h1>INVOICE</h1><div><b>${e(orderNumber(o))}</b></div><div>${e(date)}</div>
      ${o.paymentStatus === 'paid' ? '<span class="paid">PAID</span>' : ''}</div>
  </div>
  <div class="cols">
    <div><h3>BILL TO</h3><p>${e(o.customer?.name || addr[0] || '')}<br>${e(o.customer?.email || '')}<br>${e(o.customer?.phone || '')}</p></div>
    <div><h3>SHIP TO</h3><p>${addr.map(e).join('<br>') || '—'}</p></div>
  </div>
  <table>
    <thead><tr><th>ITEM</th><th>SIZE</th><th class="r">QTY</th><th class="r">PRICE</th><th class="r">AMOUNT</th></tr></thead>
    <tbody>${items.map(i => { const img = productFor(i)?.img; return `<tr><td><div class="it">${img ? `<img src="${e(absUrl(cldOptimize(img, { w: 120 })))}" alt="">` : ''}<span>${e(i.name || i.id)}</span></div></td><td>${e(i.size || 'ONE SIZE')}</td><td class="r">${Number(i.qty) || 1}</td><td class="r">${money(i.price)}</td><td class="r">${money((Number(i.price) || 0) * (Number(i.qty) || 1))}</td></tr>`; }).join('')}</tbody>
  </table>
  <div class="tot">
    <div><span>Subtotal</span><span>${money(subtotal)}</span></div>
    ${o.discount ? `<div class="disc"><span>Holiday discount</span><span>−${money(o.discount)}</span></div>` : ''}
    <div><span>Shipping</span><span>${money(o.shippingCost)}</span></div>
    <div class="grand"><span>TOTAL PAID</span><span>${money(o.total)}</span></div>
  </div>
  <div class="foot"><b>Thank you for supporting the culture! 🏁</b><br>Questions about your order? Email ${e(STORE.email)} or WhatsApp ${e(STORE.whatsapp)}.</div>
</div></body></html>`;

  const w = window.open('', '_blank');
  if (!w) throw new Error('El navegador bloqueó la ventana. Permite ventanas emergentes para imprimir.');
  w.document.open();
  w.document.write(html);
  w.document.close();
}

/** Plain-text address for the clipboard. */
export function addressText(o) {
  return addressLines(o).join('\n');
}

// ── ORDER CARD (orders list) ──────────────────────

export function orderCardHtml(o) {
  const toShip = TO_SHIP.has(o.status);
  const lvl = toShip && o.date ? ageLevel(o.date) : 0;
  const tone = toShip ? (lvl === 2 ? 'late' : 'todo') : o.status === 'Shipped' ? 'ship' : 'done';
  const a = o.shipping?.address;
  const where = a ? [a.city, a.state].filter(Boolean).join(', ') : '';
  const src = sourceGroup(o);
  const date = o.date
    ? new Date(o.date * 1000).toLocaleString('es-ES', { timeZone: 'America/New_York', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
    : '—';

  const next = toShip
    ? '<button class="oc-btn go mark-shipped">📦 Marcar enviado</button>'
    : o.status === 'Shipped'
      ? '<button class="oc-btn go green mark-completed">✔ Entregado</button>'
      : '<button class="oc-btn reopen-order">↩ Reabrir</button>';

  return `<article class="oc ${tone}" data-order-id="${escapeHTML(o.id)}">
    <header class="oc-hd">
      <button class="oc-num view-order" title="Ver pedido completo">${escapeHTML(orderNumber(o))}</button>
      <span class="oc-date">${escapeHTML(date)}</span>
      ${toShip && o.date ? `<span class="oc-age lvl${lvl}">${lvl === 2 ? '⚠ ' : ''}llegó ${ageText(o.date)}</span>` : ''}
      ${statusChip(o.status)}
    </header>
    <div class="oc-body">
      <div class="oc-who">
        <b>${escapeHTML(o.customer?.name || o.shipping?.name || 'Invitado')}</b>
        <span>${escapeHTML(where || o.customer?.email || '')}</span>
        ${contactButtons(o, { compact: true })}
      </div>
      <div class="oc-items">${(o.items || []).map(i =>
        `<div class="oc-it">${thumb(productFor(i)?.img, 120, 'oc-th')}<span>${Number(i.qty) || 1}× ${escapeHTML(i.name || i.id)} <small>· ${escapeHTML(i.size || 'ONE SIZE')}</small></span></div>`).join('')}</div>
      <div class="oc-total"><b>${money(o.total)}</b><span>${/^Anuncios/.test(src) ? '📣 ' : ''}${escapeHTML(src)}</span></div>
    </div>
    ${o.trackingNumber ? `<div class="oc-track">📦 ${escapeHTML(o.trackingCarrier || '')} ${escapeHTML(o.trackingNumber)}</div>` : ''}
    <footer class="oc-ft">
      <button class="oc-btn view-order">👁 Ver pedido</button>
      <button class="oc-btn print-invoice">🧾 Factura</button>
      ${next}
      <button class="oc-del delete-order">Eliminar</button>
    </footer>
  </article>`;
}
