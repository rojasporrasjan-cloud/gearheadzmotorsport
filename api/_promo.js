// ── THANKSGIVING PROMO (SERVER COPY) ──────────────
// Mirror of js/promo.js. Ends at midnight Eastern (the shop is in New Jersey)
// at the close of December 7, 2026. Keep both files in sync.

export const THANKSGIVING = {
  couponId: 'THANKSGIVING_2026',
  percentOff: 10,
  end: new Date('2026-12-08T05:00:00Z'),
};

export function thanksgivingActive(now = new Date()) {
  return now < THANKSGIVING.end;
}

// Creates the Stripe coupon the first time it is needed. Safe when two
// checkouts race to create it at once.
export async function ensureThanksgivingCoupon(stripe) {
  try {
    await stripe.coupons.retrieve(THANKSGIVING.couponId);
  } catch (e) {
    if (e.code !== 'resource_missing') return;
    try {
      await stripe.coupons.create({
        id: THANKSGIVING.couponId,
        percent_off: THANKSGIVING.percentOff,
        duration: 'once',
        name: '🍂 Thanksgiving Sale — 10% OFF',
        redeem_by: Math.floor(THANKSGIVING.end.getTime() / 1000),
      });
    } catch (e2) {
      if (e2.code !== 'resource_already_exists') throw e2;
    }
  }
}
