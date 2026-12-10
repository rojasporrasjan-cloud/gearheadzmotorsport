// ── STRIPE CHECKOUT SESSION (HARDENED) ──────────────
// Vercel Serverless Function — /api/checkout
// 1. Receives cart items from the client
// 2. Validates EVERY price and product against Firestore (NEVER trusts client)
// 3. Sanitizes quantities (positive integers only)
// 4. Creates Stripe Checkout Session with SERVER-VERIFIED data
// 5. Writes SERVER-VERIFIED items into metadata for the webhook

import Stripe from 'stripe';
import { getDb } from './_firebase.js';
import { sizeSurcharge } from './_pricing.js';
import { HOLIDAY, holidayActive, ensureHolidayCoupon } from './_promo.js';
import { packItems } from './_order-items.js';
import { packAttribution } from './_attribution.js';

const normSize = s => String(s ?? '').toUpperCase().replace(/[\s-]/g, '');

export default async function(req, res) {
  // CORS headers
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  // ── Validate env vars ────────────────────────────
  if (!process.env.STRIPE_SECRET_KEY) {
    return res.status(500).json({ error: 'Stripe key not configured' });
  }

  // ── Fail-closed: Firebase MUST be available ──────
  const db = getDb();
  if (!db) {
    console.error('[Checkout] Firebase Admin not available — refusing checkout');
    return res.status(503).json({ error: 'Service temporarily unavailable. Please try again.' });
  }

  // ── Derive site URL from headers ─────────────────
  const protocol = req.headers['x-forwarded-proto'] || 'https';
  const host = req.headers.host || process.env.VERCEL_URL || 'gearheadzmotorsports.vercel.app';
  const siteUrl = process.env.SITE_URL || `${protocol}://${host}`;

  try {
    const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
    const { items } = req.body;

    if (!items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: 'Cart is empty' });
    }

    // Cap cart size to prevent abuse
    if (items.length > 50) {
      return res.status(400).json({ error: 'Too many items in cart' });
    }

    // ── Fetch ALL product prices from Firestore (batch) ──
    const productIds = [...new Set(items.map(i => i.id).filter(Boolean))];
    // ── Fetch ALL products from Firestore ─────────────
    // We load the full catalog because cart items may use either:
    // - Firestore auto-generated doc IDs (from live DB)
    // - Hardcoded IDs like "p-bluezilla" (from fallback data)
    // A single collection read is cheap and handles both cases.
    const productsSnap = await db.collection('products').get();

    // Build lookup maps: by doc ID and by exact name
    const catalogById = {};
    const catalogByName = {};
    productsSnap.forEach(snap => {
      const data = snap.data();
      const entry = {
        firestoreId: snap.id,
        price: Number(data.price),
        name: data.name || 'Product',
        img: data.img || '',
        sizes: Array.isArray(data.sizes) ? data.sizes : [],
        outOfStock: !!data.outOfStock,
      };
      catalogById[snap.id] = entry;
      // Index by normalized name for fallback matching
      catalogByName[entry.name.toUpperCase().trim()] = entry;
    });

    // ── Validate each item against the catalog ─────────
    const validatedItems = [];
    const errors = [];

    for (const item of items) {
      const id = item.id;
      // Try by Firestore doc ID first, then by product name
      const product = catalogById[id]
        || catalogByName[(item.name || '').toUpperCase().trim()];

      if (!product) {
        errors.push(`Product "${item.name || id}" not found or has been removed`);
        continue;
      }

      if (product.outOfStock) {
        errors.push(`"${product.name}" is sold out`);
        continue;
      }

      // Sanitize quantity: must be a positive integer
      const qty = Math.max(1, Math.min(99, Math.floor(Number(item.qty) || 1)));

      // The size must be one the product offers; the catalog's spelling is what gets printed and priced
      let size = item.size || 'ONE SIZE';
      if (product.sizes.length) {
        const match = product.sizes.find(s => normSize(s) === normSize(size));
        if (!match) {
          errors.push(`Size "${String(size).slice(0, 12)}" is not available for "${product.name}"`);
          continue;
        }
        size = match;
      }

      // Plus sizes (2XL and up) cost more — recomputed here, never taken from the client
      const surcharge = sizeSurcharge(size);

      // Use SERVER price, SERVER name — NEVER trust client
      validatedItems.push({
        id,
        name: product.name,
        price: product.price + surcharge,
        img: product.img,
        size,
        qty,
      });
    }

    if (errors.length > 0) {
      return res.status(400).json({ error: errors.join('. ') });
    }

    if (validatedItems.length === 0) {
      return res.status(400).json({ error: 'No valid items in cart' });
    }

    // ── Build Stripe line items from VALIDATED data ────
    const lineItems = validatedItems.map(item => ({
      price_data: {
        currency: 'usd',
        product_data: {
          name: item.name + (item.size && item.size !== 'ONE SIZE' ? ` (${item.size})` : ''),
          ...(item.img && {
            images: [item.img.startsWith('http') ? item.img : `${siteUrl}${item.img}`],
          }),
        },
        // SERVER price — the client's price is ignored
        unit_amount: Math.round(item.price * 100),
      },
      quantity: item.qty,
    }));

    // ── HOLIDAY PROMO — 10% off through Dec 25, 2026 (Eastern) ──
    // Coupon is applied server-side only; the client never controls pricing.
    const discounts = [];
    if (holidayActive()) {
      await ensureHolidayCoupon(stripe);
      discounts.push({ coupon: HOLIDAY.couponId });
    }

    // ── Create Stripe Checkout Session ───────────────
    const sessionOptions = {
      payment_method_types: ['card'],
      line_items: lineItems,
      mode: 'payment',
      success_url: `${siteUrl}/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url:  `${siteUrl}/cancel`,
      shipping_address_collection: {
        allowed_countries: ['US'],
      },
      phone_number_collection: {
        enabled: true,
      },
      shipping_options: [
        {
          shipping_rate_data: {
            type: 'fixed_amount',
            fixed_amount: {
              amount: 999, // $9.99
              currency: 'usd',
            },
            display_name: 'Standard Shipping',
            delivery_estimate: {
              minimum: { unit: 'business_day', value: 5 },
              maximum: { unit: 'business_day', value: 7 },
            },
          },
        },
      ],
      billing_address_collection: 'auto',
      // Metadata uses SERVER-VALIDATED items (not client data)
      // plus where the shopper came from (reporting only, never pricing)
      metadata: { ...packItems(validatedItems), ...packAttribution(req.body.attribution, req) },
    };

    // Cannot combine allow_promotion_codes with discounts — use one or the other
    if (discounts.length) {
      sessionOptions.discounts = discounts;
    }

    const session = await stripe.checkout.sessions.create(sessionOptions);

    return res.status(200).json({ url: session.url });

  } catch (err) {
    console.error('[Stripe] Error:', err.message);
    return res.status(500).json({ error: 'Payment initialization failed. Please try again.' });
  }
}
