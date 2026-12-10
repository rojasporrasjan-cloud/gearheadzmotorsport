// ── SHARED FIREBASE ADMIN SINGLETON ──────────────────
// Used by all Vercel Serverless Functions (checkout, webhook, etc.)
// Firebase Admin v14 ESM exports: initializeApp, getApps, cert, getApp
// NOT: admin.credential.cert (that's the old CommonJS API)
// NOT: admin.apps (undefined in ESM — use getApps())

import { initializeApp, getApps, getApp, cert } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';

// Public web key of the Firebase project (same one the site ships in js/firebase.js).
const WEB_API_KEY = process.env.FIREBASE_WEB_API_KEY || 'AIzaSyBwsrIUrvubEUTnCkZyInPYlh77DmbHBUc';

let _db = null;
let _initError = null;

function ensureInit() {
  if (_db) return _db;
  if (_initError) return null;

  try {
    if (getApps().length === 0) {
      const b64 = process.env.FIREBASE_SERVICE_ACCOUNT;
      if (!b64) {
        _initError = 'FIREBASE_SERVICE_ACCOUNT env var is missing';
        console.error(`[firebase-admin] ${_initError}`);
        return null;
      }
      const serviceAccount = JSON.parse(
        Buffer.from(b64, 'base64').toString('utf8')
      );
      initializeApp({ credential: cert(serviceAccount) });
    }
    _db = getFirestore(getApp());
    return _db;
  } catch (err) {
    _initError = err.message;
    console.error('[firebase-admin] Init failed:', err.message);
    return null;
  }
}

export function getDb() {
  return ensureInit();
}

/**
 * Claims a one-time job on an order (e.g. "emailCustomerSent") so the webhook
 * and /api/retrieve-session can't both do it when they run at the same moment.
 * Returns true if this caller should do the job. Call release() if it failed.
 */
export async function claimOnce(db, ref, field) {
  return db.runTransaction(async tx => {
    const data = (await tx.get(ref)).data() || {};
    if (data[field]) return false;
    tx.set(ref, { [field]: true }, { merge: true });
    return true;
  });
}

export async function release(ref, field) {
  await ref.set({ [field]: false }, { merge: true });
}

/**
 * Checks the "Authorization: Bearer <Firebase ID token>" of an admin-panel
 * request. Returns the admin's email if it belongs to an active admin in the
 * users collection (same rule as firestore.rules), otherwise null.
 */
export async function verifyAdmin(req) {
  const db = ensureInit();
  if (!db) return null;
  const m = String(req.headers?.authorization || '').match(/^Bearer (.+)$/);
  if (!m) return null;
  try {
    // Google checks the ID token and returns its account. We don't use
    // firebase-admin/auth: it fails to load on Vercel (ERR_REQUIRE_ESM) and
    // takes every function that imports this file down with it.
    const r = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${WEB_API_KEY}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ idToken: m[1] }),
      signal: AbortSignal.timeout(5000),
    });
    if (!r.ok) return null;
    const email = String((await r.json()).users?.[0]?.email || '').toLowerCase();
    if (!email) return null;
    const user = await db.collection('users').doc(email).get();
    return user.exists && user.data().active === true ? email : null;
  } catch {
    return null;
  }
}
