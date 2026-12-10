// ── ORDER ATTRIBUTION ⇄ STRIPE METADATA ───────────
// The browser sends where the shopper came from (js/attribution.js). It is only
// a label for reporting, never used for pricing, so it is trimmed and stored as-is.

const clip = (v, n) => (typeof v === 'string' ? v.trim().slice(0, n) : '');

/** Client attribution + request details → Stripe metadata keys (each ≤ 500 chars). */
export function packAttribution(raw, req) {
  const a = raw && typeof raw === 'object' ? raw : {};
  const src = {
    s: clip(a.utm_source, 60),
    m: clip(a.utm_medium, 40),
    c: clip(a.utm_campaign, 80),
    ct: clip(a.utm_content, 120),
    t: clip(a.utm_term, 60),
    lp: clip(a.landing, 60),
    click: a.fbclid ? 1 : 0,
    at: Number(a.at) || 0,
  };
  for (const k of Object.keys(src)) if (!src[k]) delete src[k];

  const meta = {};
  if (Object.keys(src).length) meta.attr = JSON.stringify(src).slice(0, 500);
  if (clip(a.fbp, 200)) meta.fbp = clip(a.fbp, 200);
  if (clip(a.fbc, 300)) meta.fbc = clip(a.fbc, 300);
  if (clip(a.page, 200)) meta.page = clip(a.page, 200);

  const ip = String(req?.headers?.['x-forwarded-for'] || '').split(',')[0].trim();
  if (ip) meta.ip = ip.slice(0, 60);
  const ua = clip(req?.headers?.['user-agent'], 400);
  if (ua) meta.ua = ua;
  return meta;
}

/** Stripe metadata → the "source" saved on the order (shown in the admin panel). */
export function unpackSource(metadata = {}) {
  let src = {};
  try { src = JSON.parse(metadata.attr || '{}'); } catch { /* old or bad metadata */ }
  const source = {
    utmSource: src.s || '',
    utmMedium: src.m || '',
    utmCampaign: src.c || '',
    utmContent: src.ct || '',
    landing: src.lp || '',
    metaClick: !!(src.click || metadata.fbc),
  };
  source.label = sourceLabel(source);
  return source;
}

/** Short Spanish label for Elsa: which channel brought the sale. */
export function sourceLabel(s) {
  const src = (s.utmSource || '').toLowerCase();
  const med = (s.utmMedium || '').toLowerCase();
  const paid = /paid|cpc|ads?$|paid_social/.test(med);
  if (paid && /instagram|facebook|meta|fb|ig/.test(src)) return `Anuncio Meta${s.utmContent ? ': ' + s.utmContent : ''}`;
  if (paid) return `Anuncio ${s.utmSource || ''}`.trim();
  if (s.metaClick) return 'Clic desde Instagram/Facebook';
  if (src) return `${s.utmSource}${med ? ' (' + s.utmMedium + ')' : ''}`;
  return 'Directo / sin rastrear';
}
