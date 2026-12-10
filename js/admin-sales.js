// ── ADMIN: SALES SUMMARY ──────────────────────────
// Numbers Elsa and Chris check every day: what sold, what still has to ship,
// what sells best and where buyers come from. Days are counted in New Jersey
// time, where the shop is.
import { escapeHTML } from './utils.js';
import { orderNumber } from './admin-orders.js';

const TZ = 'America/New_York';
export const TO_SHIP = new Set(['Confirmed', 'Pending']);

export const money = n => '$' + (Number(n) || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const moneyTick = n => n >= 1000 ? '$' + (n / 1000).toLocaleString('en-US', { maximumFractionDigits: 1 }) + 'K' : '$' + Math.round(n);
const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

/** "2026-12-10" for a unix-seconds date, in NJ time. */
export function dayKey(sec) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' })
    .format(new Date(sec * 1000));
}

const dayLabel = (key, opts = { weekday: 'short', day: 'numeric', month: 'short' }) =>
  new Date(key + 'T12:00:00Z').toLocaleDateString('es-ES', { timeZone: 'UTC', ...opts });

/** How long ago an order came in ("hace 5 h"). */
export function ageText(sec, now = Date.now()) {
  const h = Math.max(0, (now - sec * 1000) / 3.6e6);
  if (h < 1) return 'hace minutos';
  if (h < 24) return `hace ${Math.floor(h)} h`;
  const d = Math.floor(h / 24);
  return d === 1 ? 'hace 1 día' : `hace ${d} días`;
}

/** 0 = fresh, 1 = more than a day waiting, 2 = 3+ days (tri-state promise is 3–4 days). */
export function ageLevel(sec, now = Date.now()) {
  const d = (now - sec * 1000) / 864e5;
  return d >= 3 ? 2 : d >= 1 ? 1 : 0;
}

export function sourceGroup(o) {
  const l = o.source?.label || '';
  if (!o.source) return 'Sin dato (antes del rastreo)';
  if (/^Anuncio/.test(l)) return 'Anuncios';
  if (/Instagram|Facebook/i.test(l)) return 'Instagram / Facebook';
  if (l && !/^Directo/.test(l)) return 'Otros enlaces';
  return 'Directo / sin rastrear';
}

export function salesStats(orders, now = Date.now()) {
  const paid = orders.filter(o => o.date && o.paymentStatus !== 'unpaid');
  const today = dayKey(now / 1000);
  const sum = list => ({ total: list.reduce((s, o) => s + (Number(o.total) || 0), 0), count: list.length });

  const s = {
    today: sum(paid.filter(o => dayKey(o.date) === today)),
    week: sum(paid.filter(o => now / 1000 - o.date < 7 * 86400)),
    month: sum(paid.filter(o => dayKey(o.date).slice(0, 7) === today.slice(0, 7))),
    all: sum(paid),
    toShip: paid.filter(o => TO_SHIP.has(o.status)).sort((a, b) => a.date - b.date),
  };
  s.avg = s.all.count ? s.all.total / s.all.count : 0;

  // Last 30 days, built from calendar keys so DST never skips or repeats a day.
  const [y, m, d] = today.split('-').map(Number);
  s.days = [];
  for (let i = 29; i >= 0; i--) {
    s.days.push({ key: new Date(Date.UTC(y, m - 1, d - i)).toISOString().slice(0, 10), total: 0, count: 0 });
  }
  const at = new Map(s.days.map((x, i) => [x.key, i]));
  for (const o of paid) {
    const i = at.get(dayKey(o.date));
    if (i != null) { s.days[i].total += Number(o.total) || 0; s.days[i].count++; }
  }
  s.days30 = sum(paid.filter(o => at.has(dayKey(o.date))));

  const prods = new Map();
  for (const o of paid) for (const it of o.items || []) {
    const name = it.name || it.id || '—';
    const p = prods.get(name) || { name, units: 0, revenue: 0 };
    p.units += Number(it.qty) || 1;
    p.revenue += (Number(it.price) || 0) * (Number(it.qty) || 1);
    prods.set(name, p);
  }
  s.top = [...prods.values()].sort((a, b) => b.units - a.units || b.revenue - a.revenue).slice(0, 5);

  const srcs = new Map();
  for (const o of paid) {
    const name = sourceGroup(o);
    const x = srcs.get(name) || { name, count: 0, total: 0 };
    x.count++; x.total += Number(o.total) || 0;
    srcs.set(name, x);
  }
  s.sources = [...srcs.values()].sort((a, b) => b.count - a.count);
  return s;
}

// ── PIECES ────────────────────────────────────────

function tile(label, value, sub) {
  return `<div class="sv-tile"><div class="sv-tile-lbl">${label}</div>
    <div class="sv-tile-val">${value}</div><div class="sv-tile-sub">${sub}</div></div>`;
}

function shipBanner(s) {
  if (!s.toShip.length) {
    return `<div class="sv-banner ok"><span class="sv-banner-ico">✓</span>
      <div><b>Todo enviado.</b> No hay pedidos esperando.</div></div>`;
  }
  const oldest = s.toShip[0];
  const lvl = ageLevel(oldest.date);
  return `<button class="sv-banner ${lvl === 2 ? 'late' : 'todo'}" data-go="orders">
    <span class="sv-banner-ico">📦</span>
    <div><b>${plural(s.toShip.length, 'pedido por enviar', 'pedidos por enviar')}</b>
      <span class="sv-banner-sub">· el más antiguo llegó ${ageText(oldest.date)}${lvl === 2 ? ' ⚠' : ''}</span></div>
    <span class="sv-banner-go">Ver pedidos →</span></button>`;
}

/** Clean axis steps: 0 and two or three round values above it. */
function niceMax(max) {
  if (max <= 0) return { top: 100, step: 50 };
  const raw = max / 3;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map(f => f * mag).find(v => v >= raw);
  return { top: Math.ceil(max / step) * step, step };
}

function dailyChart(days) {
  const max = Math.max(...days.map(d => d.total));
  const { top, step } = niceMax(max);
  const ticks = [];
  for (let v = 0; v <= top + 1e-9; v += step) ticks.push(v);
  const peak = max > 0 ? days.reduce((b, d, i) => (d.total > days[b].total ? i : b), 0) : -1;
  const last = days.length - 1;

  const cols = days.map((d, i) => {
    const h = d.total ? Math.max(2, (d.total / top) * 100) : 0;
    const name = `${dayLabel(d.key)}: ${d.total ? money(d.total) + ', ' + plural(d.count, 'pedido', 'pedidos') : 'sin ventas'}`;
    return `<button class="sv-col${i === last ? ' today' : ''}" data-i="${i}" aria-label="${escapeHTML(name)}">
      ${i === peak ? `<span class="sv-peak" style="bottom:${h}%">${money(d.total)}</span>` : ''}
      <span class="sv-bar" style="height:${h}%"></span></button>`;
  }).join('');

  const xl = [0, 7, 14, 21, last].map(i => `<span style="left:${((i + 0.5) / days.length) * 100}%">${i === last ? 'Hoy' : dayLabel(days[i].key, { day: 'numeric', month: 'short' })}</span>`).join('');

  return `<div class="sv-chart">
      <div class="sv-y">${ticks.map(v => `<span style="bottom:${(v / top) * 100}%">${moneyTick(v)}</span>`).join('')}</div>
      <div class="sv-plot">
        ${ticks.map(v => `<i class="sv-grid" style="bottom:${(v / top) * 100}%"></i>`).join('')}
        <div class="sv-cols">${cols}</div>
      </div>
      <div></div><div class="sv-x">${xl}</div>
    </div>
    <div class="sv-tip" role="status" hidden></div>
    ${max > 0 ? '' : '<div class="sv-empty-note">Sin ventas en los últimos 30 días</div>'}
    <details class="sv-table"><summary>Ver como tabla</summary>
      <table><thead><tr><th>Día</th><th>Pedidos</th><th>Vendido</th></tr></thead><tbody>
      ${days.filter(d => d.count).reverse().map(d => `<tr><td>${dayLabel(d.key)}</td><td>${d.count}</td><td>${money(d.total)}</td></tr>`).join('') || '<tr><td colspan="3">Sin ventas</td></tr>'}
      </tbody></table></details>`;
}

function hbars(rows, value, text) {
  if (!rows.length) return '<div class="sv-empty-note">Todavía no hay datos</div>';
  const max = Math.max(...rows.map(value)) || 1;
  return rows.map(r => `<div class="sv-hrow">
      <div class="sv-hname">${escapeHTML(r.name)}</div>
      <div class="sv-htrack"><span class="sv-hbar" style="width:${Math.max(2, (value(r) / max) * 100)}%"></span></div>
      <div class="sv-hval">${text(r)}</div></div>`).join('');
}

const STATUS_CHIP = {
  Confirmed: ['Por enviar', 'todo'], Pending: ['Por enviar', 'todo'],
  Shipped: ['Enviado', 'ship'], Completed: ['Entregado', 'done'],
};
export function statusChip(status) {
  const [t, c] = STATUS_CHIP[status] || STATUS_CHIP.Pending;
  return `<span class="sv-chip ${c}">${t}</span>`;
}

function recentList(orders) {
  if (!orders.length) return '<div class="sv-empty-note">Todavía no hay pedidos</div>';
  return orders.slice(0, 5).map(o => `<button class="sv-recent" data-order="${escapeHTML(o.id)}">
      <span class="sv-recent-num">${escapeHTML(orderNumber(o))}</span>
      <span class="sv-recent-who">${escapeHTML(o.customer?.name || o.shipping?.name || 'Invitado')}
        <small>${ageText(o.date)}</small></span>
      <span class="sv-recent-tot">${money(o.total)}</span>
      ${statusChip(o.status)}</button>`).join('');
}

/** Whole summary page body. */
export function salesSummaryHtml(orders, now = Date.now()) {
  const s = salesStats(orders, now);
  const todayName = new Date(now).toLocaleDateString('es-ES', { timeZone: TZ, weekday: 'long', day: 'numeric', month: 'long' });
  return `
    <div class="sv-date">${escapeHTML(todayName)} · hora de New Jersey</div>
    ${shipBanner(s)}
    <div class="sv-tiles">
      ${tile('Hoy', money(s.today.total), plural(s.today.count, 'pedido', 'pedidos'))}
      ${tile('Últimos 7 días', money(s.week.total), plural(s.week.count, 'pedido', 'pedidos'))}
      ${tile('Este mes', money(s.month.total), plural(s.month.count, 'pedido', 'pedidos'))}
      ${tile('Total vendido', money(s.all.total), `${plural(s.all.count, 'pedido', 'pedidos')} · promedio ${money(s.avg)}`)}
    </div>
    <section class="sv-card">
      <div class="sv-card-hd"><h3>Ventas por día</h3><span>Últimos 30 días · ${money(s.days30.total)} en ${plural(s.days30.count, 'pedido', 'pedidos')}</span></div>
      ${dailyChart(s.days)}
    </section>
    <div class="sv-two">
      <section class="sv-card">
        <div class="sv-card-hd"><h3>Lo más vendido</h3><span>Unidades, desde el inicio</span></div>
        ${hbars(s.top, r => r.units, r => `${plural(r.units, 'ud.', 'uds.')} · ${money(r.revenue)}`)}
      </section>
      <section class="sv-card">
        <div class="sv-card-hd"><h3>De dónde vienen las ventas</h3><span>Pedidos por origen</span></div>
        ${hbars(s.sources, r => r.count, r => `${plural(r.count, 'pedido', 'pedidos')} · ${money(r.total)}`)}
      </section>
    </div>
    <section class="sv-card">
      <div class="sv-card-hd"><h3>Últimos pedidos</h3><button class="sv-link" data-go="orders">Ver todos →</button></div>
      ${recentList(orders)}
    </section>`;
}

/** Hover / focus tooltip for the daily chart. */
export function bindDailyChart(root, orders, now = Date.now()) {
  const { days } = salesStats(orders, now);
  const tip = root.querySelector('.sv-tip');
  const chart = root.querySelector('.sv-chart');
  if (!tip || !chart) return;
  const show = col => {
    const d = days[Number(col.dataset.i)];
    tip.replaceChildren();
    const v = document.createElement('b');
    v.textContent = d.total ? money(d.total) : 'Sin ventas';
    const l = document.createElement('span');
    l.textContent = `${dayLabel(d.key, { weekday: 'long', day: 'numeric', month: 'short' })}${d.count ? ' · ' + plural(d.count, 'pedido', 'pedidos') : ''}`;
    tip.append(v, l);
    tip.hidden = false;
    // Sit just above the bar (or the baseline on a day without sales).
    const c = col.getBoundingClientRect(), p = chart.parentElement.getBoundingClientRect();
    const barTop = col.querySelector('.sv-bar').getBoundingClientRect().top;
    const x = Math.min(Math.max(c.left + c.width / 2 - p.left, 70), p.width - 70);
    tip.style.left = x + 'px';
    tip.style.top = (barTop - p.top - 8) + 'px';
    chart.querySelectorAll('.sv-col.hover').forEach(e => e.classList.remove('hover'));
    col.classList.add('hover');
  };
  const hide = () => { tip.hidden = true; chart.querySelectorAll('.sv-col.hover').forEach(e => e.classList.remove('hover')); };
  chart.querySelectorAll('.sv-col').forEach(col => {
    col.addEventListener('pointerenter', () => show(col));
    col.addEventListener('focus', () => show(col));
    col.addEventListener('blur', hide);
  });
  chart.addEventListener('pointerleave', hide);
}

// ── CSV EXPORT ────────────────────────────────────
export function downloadOrdersCsv(orders) {
  const cell = v => {
    const t = String(v ?? '');
    // A leading = @ (or + - before text) would run as a formula in Excel / Sheets.
    // Plain numbers and phones like +1 201-555-0100 stay as they are.
    const safe = /^[=@\t\r]|^[+\-](?![\d\s().-]*$)/.test(t) ? "'" + t : t;
    return /[",\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
  };
  const head = ['Pedido', 'Fecha (NJ)', 'Estado', 'Cliente', 'Email', 'Teléfono', 'Productos', 'Subtotal', 'Descuento', 'Envío', 'Total', 'Origen', 'Transportista', 'Tracking', 'Ciudad', 'Estado EE.UU.', 'ZIP'];
  const rows = orders.map(o => {
    const a = o.shipping?.address || {};
    const date = o.date ? new Date(o.date * 1000).toLocaleString('en-US', { timeZone: TZ }) : '';
    return [orderNumber(o), date, (STATUS_CHIP[o.status] || STATUS_CHIP.Pending)[0], o.customer?.name || o.shipping?.name || '',
      o.customer?.email || '', o.customer?.phone || '',
      (o.items || []).map(i => `${i.qty || 1}x ${i.name} (${i.size || 'ONE SIZE'})`).join('; '),
      o.subtotal ?? '', o.discount ?? '', o.shippingCost ?? '', o.total ?? '', o.source?.label || '',
      o.trackingCarrier || '', o.trackingNumber || '', a.city || '', a.state || '', a.postal_code || ''];
  });
  const csv = '﻿' + [head, ...rows].map(r => r.map(cell).join(',')).join('\r\n');
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  const a = Object.assign(document.createElement('a'), { href: url, download: `pedidos-gearheadz-${dayKey(Date.now() / 1000)}.csv` });
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
