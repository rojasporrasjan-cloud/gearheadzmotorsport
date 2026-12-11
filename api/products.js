// ── PUBLIC PRODUCT CATALOG ────────────────────────
// The store used to load the Firebase client (~750 KB of JS plus a Firestore
// channel handshake) before it could show a single shirt: 3–5 s on a phone,
// which is where ad visitors give up. This returns the same catalog as small
// JSON from Vercel's edge cache.
// Edits made in the admin show up within a minute (s-maxage=60).
import { getDb } from './_firebase.js';

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const db = getDb();
  if (!db) return res.status(503).json({ error: 'Catalog unavailable' });

  try {
    const snap = await db.collection('products').get();
    const products = snap.docs.map(d => ({ ...d.data(), id: d.id }));
    res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=60, stale-while-revalidate=600');
    return res.status(200).json(products);
  } catch (err) {
    console.error('[products] read failed:', err.message);
    return res.status(500).json({ error: 'Catalog unavailable' });
  }
}
