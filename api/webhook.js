// ── STRIPE WEBHOOK (HARDENED v2) ─────────────────────
// Vercel Serverless Function — /api/webhook
// 1. Verifies Stripe signature
// 2. Retrieves FULL session from Stripe API (webhook payload is incomplete)
// 3. Saves order with complete shipping address to Firestore
// 4. Status: "Confirmed" (payment verified by Stripe)

import Stripe from 'stripe';
import { getDb, claimOnce, release } from './_firebase.js';
import { unpackItems, sessionTotals } from './_order-items.js';
import { unpackSource } from './_attribution.js';
import { sendPurchase } from './_meta.js';

const getRawBody = async (req) => {
  const chunks = [];
  for await (const chunk of req) {
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
};

export default async function(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  // ── Validate env vars ────────────────────────────
  const endpointSecret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!endpointSecret) {
    console.error('[Webhook] STRIPE_WEBHOOK_SECRET is missing');
    return res.status(500).json({ error: 'Webhook secret not configured' });
  }

  if (!process.env.STRIPE_SECRET_KEY) {
    console.error('[Webhook] STRIPE_SECRET_KEY is missing');
    return res.status(500).json({ error: 'Stripe key not configured' });
  }

  const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
  const sig = req.headers['stripe-signature'];

  let event;

  try {
    const rawBody = await getRawBody(req);
    event = stripe.webhooks.constructEvent(rawBody, sig, endpointSecret);
  } catch (err) {
    console.error(`[Webhook] Signature verification failed:`, err.message);
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }

  // ── HANDLE checkout.session.completed ──────────────
  if (event.type === 'checkout.session.completed') {
    const sessionFromEvent = event.data.object;

    // Only process paid sessions
    if (sessionFromEvent.payment_status === 'paid') {
      // ── Fail-closed: Firebase MUST be available ────
      const db = getDb();
      if (!db) {
        console.error('[Webhook] Firebase Admin not available — cannot save order');
        return res.status(500).json({ error: 'Database unavailable' });
      }

      try {
        // ── RETRIEVE FULL SESSION from Stripe API ──────
        // The webhook event payload often omits shipping_details,
        // customer_details, etc. We must fetch the complete session.
        const session = await stripe.checkout.sessions.retrieve(sessionFromEvent.id);

        const orderId = 'GHZ-' + session.id.slice(-8).toUpperCase();
        const items = unpackItems(session.metadata);

        // Build full shipping address object
        let shipping = null;
        if (session.shipping_details) {
          shipping = {
            name: session.shipping_details.name || '',
            address: session.shipping_details.address || null,
          };
        } else if (session.collected_information?.shipping_details) {
          // Stripe API v2 sometimes nests differently
          const sd = session.collected_information.shipping_details;
          shipping = {
            name: sd.name || '',
            address: sd.address || null,
          };
        }

        const totals = sessionTotals(session);
        const orderData = {
          id: session.id,
          orderNum: orderId,
          customer: {
            name: session.customer_details?.name || '',
            email: session.customer_details?.email || '',
            phone: session.customer_details?.phone || '',
          },
          shipping,
          ...totals,
          paymentStatus: session.payment_status,
          items,
          source: unpackSource(session.metadata),
          date: Math.floor(event.created),
        };

        // Stripe retries webhooks, and /api/retrieve-session may have saved the
        // order first, so each side effect below runs once (flags on the order).
        const ref = db.collection('orders').doc(session.id);
        const prev = (await ref.get()).data() || {};
        // Auto-confirmed because Stripe verified the payment; never undo "Shipped".
        if (!prev.status) orderData.status = 'Confirmed';

        // Idempotent write using session.id as document key
        await ref.set(orderData, { merge: true });
        console.log(`[Webhook] ✓ Order ${orderId} saved. Shipping: ${shipping ? 'YES' : 'NONE'}. Source: ${orderData.source.label}`);

        // ── SEND CONFIRMATION EMAILS (once each) ──
        const { sendConfirmationEmail, sendMerchantNotificationEmail } = await import('./_emails.js');
        for (const [field, send] of [['emailCustomerSent', sendConfirmationEmail], ['emailMerchantSent', sendMerchantNotificationEmail]]) {
          if (!(await claimOnce(db, ref, field))) continue;
          try { await send(orderData); }
          catch (err) { console.error(`[Webhook] ${field} failed:`, err); await release(ref, field); }
        }

        // ── TELL META ABOUT THE SALE (server-side, survives a closed tab) ──
        const flags = {};
        if (prev.metaCapi !== 'sent') {
          const siteUrl = process.env.SITE_URL || 'https://www.gearheadzmotorsports.com';
          flags.metaCapi = await sendPurchase({ session, items, totals, siteUrl });
          console.log(`[Webhook] Meta Purchase: ${flags.metaCapi}`);
        }

        if (Object.keys(flags).length) await ref.set(flags, { merge: true });

      } catch (err) {
        console.error('[Webhook] Error:', err);
        return res.status(500).json({ error: 'Failed to process order' });
      }
    } else {
      console.log(`[Webhook] Session ${sessionFromEvent.id} completed but not yet paid.`);
    }
  }

  res.json({ received: true });
}

// Disable Vercel's body parser so we can verify the raw Stripe signature
export const config = { api: { bodyParser: false } };
