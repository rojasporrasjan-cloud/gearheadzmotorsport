// ── SHIPPING EMAIL (admin panel → customer) ───────
// Only a logged-in, active admin can trigger it, and the recipient, name and
// tracking come from the order in Firestore, never from the request. Before
// this, anyone could send email from the store's address to anyone.
import { sendShippingEmail } from './_emails.js';
import { getDb, verifyAdmin } from './_firebase.js';

export default async function(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const admin = await verifyAdmin(req);
  if (!admin) return res.status(401).json({ error: 'Not authorized' });

  try {
    const { type, orderDocId } = req.body || {};
    if (type !== 'shipped') return res.status(400).json({ error: 'Invalid email type requested' });
    if (!orderDocId || typeof orderDocId !== 'string') return res.status(400).json({ error: 'Missing order' });

    const ref = getDb().collection('orders').doc(orderDocId);
    const snap = await ref.get();
    if (!snap.exists) return res.status(404).json({ error: 'Order not found' });
    const o = snap.data();
    if (!o.customer?.email) return res.status(400).json({ error: 'Order has no customer email' });

    await sendShippingEmail(o.orderNum || orderDocId, o.trackingNumber || '', o.trackingCarrier || '',
      o.customer.email, o.customer.name || o.shipping?.name || '', o.shippingNotes || '');
    await ref.set({ shippedEmailAt: Date.now(), shippedEmailBy: admin }, { merge: true });
    return res.status(200).json({ success: true });
  } catch (err) {
    console.error('[SendEmail API] Error:', err);
    return res.status(500).json({ error: 'Internal server error while sending email' });
  }
}
