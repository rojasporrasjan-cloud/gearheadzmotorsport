// ── META PIXEL ────────────────────────────────────
// Tells Meta (Facebook / Instagram ads) when someone views the store,
// adds to the bag, starts checkout or buys, so ad campaigns can be measured.
// Importing this module loads the pixel and records a PageView.
// Leave PIXEL_ID empty to turn tracking off everywhere.

export const PIXEL_ID = '1555045764351111';

// Only the live store reports to Meta, so previews and local testing
// don't pollute the ad metrics.
const LIVE_HOSTS = ['gearheadzmotorsports.com', 'www.gearheadzmotorsports.com'];

const enabled = Boolean(PIXEL_ID) && typeof window !== 'undefined'
  && LIVE_HOSTS.includes(window.location.hostname);

if (enabled && !window.fbq) {
  // Standard Meta base code, unrolled.
  const fbq = window.fbq = function (...args) {
    fbq.callMethod ? fbq.callMethod.apply(fbq, args) : fbq.queue.push(args);
  };
  if (!window._fbq) window._fbq = fbq;
  fbq.push = fbq;
  fbq.loaded = true;
  fbq.version = '2.0';
  fbq.queue = [];

  const s = document.createElement('script');
  s.async = true;
  s.src = 'https://connect.facebook.net/en_US/fbevents.js';
  document.head.appendChild(s);

  fbq('init', PIXEL_ID);
  fbq('track', 'PageView');
}

/**
 * Send a standard Meta event (AddToCart, InitiateCheckout, Purchase, …).
 * Safe to call when the pixel is off or blocked by an ad blocker.
 */
export function track(event, data = {}, eventId) {
  if (!enabled || !window.fbq) return;
  try {
    eventId
      ? window.fbq('track', event, data, { eventID: eventId })
      : window.fbq('track', event, data);
  } catch (err) {
    console.warn('[Pixel]', err);
  }
}

/** Cart items → the content fields Meta expects. */
export function cartContents(items) {
  return {
    content_ids: items.map(i => i.id),
    contents:    items.map(i => ({ id: i.id, quantity: i.qty, item_price: i.price })),
    content_type: 'product',
    num_items:   items.reduce((n, i) => n + i.qty, 0),
    currency:    'USD',
  };
}
