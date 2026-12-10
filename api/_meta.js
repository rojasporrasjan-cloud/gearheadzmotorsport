// ── META CONVERSIONS API (server-side Purchase) ────
// The browser Pixel only reports a sale if the shopper lands back on /success.
// With Apple Pay many close the tab first, so the server reports every paid
// order too. Both use the Stripe session id as event_id, so Meta counts it once.
//
// Needs env META_CAPI_TOKEN (Events Manager → dataset → Configuración →
// API de conversiones → Generar token). Without it this does nothing.
// Optional: META_TEST_EVENT_CODE to see events in "Probar eventos".

import crypto from 'crypto';

const PIXEL_ID = process.env.META_PIXEL_ID || '1555045764351111';
const GRAPH_VERSION = process.env.META_GRAPH_VERSION || 'v23.0';

const sha = v => crypto.createHash('sha256').update(v).digest('hex');
const norm = v => String(v ?? '').trim().toLowerCase();
const hashed = v => (norm(v) ? [sha(norm(v))] : undefined);

/** Builds the Purchase event for one paid Checkout Session (exported for tests). */
export function buildPurchaseEvent({ session, items, totals, siteUrl }) {
  const md = session.metadata || {};
  const cust = session.customer_details || {};
  const ship = session.shipping_details || session.collected_information?.shipping_details || {};
  const addr = ship.address || cust.address || {};
  const [first, ...rest] = norm(ship.name || cust.name).split(/\s+/);
  const phone = String(cust.phone || '').replace(/\D/g, '');

  const user_data = {
    em: hashed(cust.email),
    ph: phone ? [sha(phone.length === 10 ? '1' + phone : phone)] : undefined,
    fn: hashed(first),
    ln: hashed(rest.join(' ')),
    ct: hashed(String(addr.city || '').replace(/\s+/g, '')),
    st: hashed(addr.state),
    zp: hashed(String(addr.postal_code || '').slice(0, 5)),
    country: hashed(addr.country || 'us'),
    external_id: hashed(cust.email),
    client_ip_address: md.ip || undefined,
    client_user_agent: md.ua || undefined,
    fbp: md.fbp || undefined,
    fbc: md.fbc || undefined,
  };
  for (const k of Object.keys(user_data)) if (user_data[k] === undefined) delete user_data[k];

  return {
    event_name: 'Purchase',
    event_time: Math.floor(session.created || Date.now() / 1000),
    event_id: session.id,
    action_source: 'website',
    event_source_url: md.page || `${siteUrl}/success`,
    user_data,
    custom_data: {
      currency: 'USD',
      value: Number(totals.total) || 0,
      order_id: session.id,
      content_type: 'product',
      content_ids: items.map(i => i.id).filter(Boolean),
      contents: items.map(i => ({ id: i.id, quantity: Number(i.qty) || 1, item_price: Number(i.price) || 0 })),
      num_items: items.reduce((n, i) => n + (Number(i.qty) || 1), 0),
    },
  };
}

/** Sends the Purchase. Returns 'sent' | 'skipped' | 'error: …'. Never throws. */
export async function sendPurchase(args) {
  const token = process.env.META_CAPI_TOKEN;
  if (!token) return 'skipped';
  try {
    const body = { data: [buildPurchaseEvent(args)] };
    if (process.env.META_TEST_EVENT_CODE) body.test_event_code = process.env.META_TEST_EVENT_CODE;
    const res = await fetch(`https://graph.facebook.com/${GRAPH_VERSION}/${PIXEL_ID}/events?access_token=${encodeURIComponent(token)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(5000),
    });
    if (res.ok) return 'sent';
    const err = await res.json().catch(() => ({}));
    return `error: ${res.status} ${String(err?.error?.message || '').slice(0, 160)}`;
  } catch (err) {
    return `error: ${String(err.message).slice(0, 160)}`;
  }
}
