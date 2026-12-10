// ── ORDER ATTRIBUTION ─────────────────────────────
// Remembers where a shopper came from (the ad's UTM tags or a Meta click id)
// so the order can record it: "Instagram ad: Reel B" vs. organic vs. direct.
// Importing this module records the visit. Nothing leaves the browser until
// checkout, when getAttribution() is sent with the cart.

const KEY = 'ghz-attr';
const MAX_AGE_DAYS = 30;          // same window an ad gets credit for a sale
const FIELDS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'fbclid'];

function readCookie(name) {
  const m = document.cookie.match(new RegExp('(?:^|; )' + name + '=([^;]*)'));
  return m ? decodeURIComponent(m[1]) : '';
}

function capture() {
  if (typeof window === 'undefined') return;
  try {
    const params = new URLSearchParams(window.location.search);
    const found = {};
    for (const f of FIELDS) {
      const v = params.get(f);
      if (v) found[f] = v.slice(0, 120);
    }
    // Only a tagged visit (ad, link in bio, etc.) replaces what we had: last click wins.
    if (!Object.keys(found).length) return;
    found.landing = window.location.pathname.slice(0, 80);
    found.at = Date.now();
    localStorage.setItem(KEY, JSON.stringify(found));
  } catch { /* storage blocked: attribution is optional */ }
}

/** What to send with the checkout request. Never throws. */
export function getAttribution() {
  const out = {};
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (saved && Date.now() - (saved.at || 0) < MAX_AGE_DAYS * 864e5) Object.assign(out, saved);
  } catch { /* ignore */ }
  try {
    // Meta browser ids, so the server-side Purchase matches the ad click.
    const fbp = readCookie('_fbp');
    let fbc = readCookie('_fbc');
    if (!fbc && out.fbclid) fbc = `fb.1.${out.at || Date.now()}.${out.fbclid}`;
    if (fbp) out.fbp = fbp;
    if (fbc) out.fbc = fbc;
    out.page = window.location.href.split('?')[0].slice(0, 200);
  } catch { /* ignore */ }
  return out;
}

capture();
