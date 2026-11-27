// ── ORDER ITEMS ⇄ STRIPE METADATA ─────────────────
// Stripe caps each metadata value at 500 characters, which one JSON blob of a
// 3+ item cart exceeds. Items are split across items_0, items_1, … instead.

const CHUNK = 500;

export function packItems(items) {
  const json = JSON.stringify(items.map(({ id, name, size, qty, price }) => ({ id, name, size, qty, price })));
  const chars = Array.from(json);
  const meta = {};
  for (let i = 0, n = 0; i < chars.length; i += CHUNK, n++) {
    meta[`items_${n}`] = chars.slice(i, i + CHUNK).join('');
  }
  return meta;
}

export function unpackItems(metadata = {}) {
  if (metadata.items) return JSON.parse(metadata.items);
  let json = '';
  for (let n = 0; metadata[`items_${n}`] !== undefined; n++) json += metadata[`items_${n}`];
  return json ? JSON.parse(json) : [];
}

// Money breakdown of a completed Checkout Session, in dollars.
export function sessionTotals(session) {
  return {
    subtotal: (session.amount_subtotal ?? 0) / 100,
    discount: (session.total_details?.amount_discount ?? 0) / 100,
    shippingCost: (session.total_details?.amount_shipping ?? 0) / 100,
    total: (session.amount_total ?? 0) / 100,
  };
}
