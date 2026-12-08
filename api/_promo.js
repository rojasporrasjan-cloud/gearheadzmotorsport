// ── HOLIDAY PROMO (SERVER COPY) ───────────────────
// Mirror of js/promo.js. Ends at midnight Eastern (the shop is in New Jersey)
// at the close of December 25, 2026. Keep both files in sync.
// A new coupon id because Stripe can't move a coupon's redeem_by date: the
// earlier HOLIDAY_2026 coupon expires Dec 15 (and THANKSGIVING_2026 on Dec 8).

export const HOLIDAY = {
  couponId: 'HOLIDAY_2026_XMAS',
  percentOff: 10,
  end: new Date('2026-12-26T05:00:00Z'),
};

export function holidayActive(now = new Date()) {
  return now < HOLIDAY.end;
}

// Creates the Stripe coupon the first time it is needed. Safe when two
// checkouts race to create it at once.
export async function ensureHolidayCoupon(stripe) {
  try {
    await stripe.coupons.retrieve(HOLIDAY.couponId);
  } catch (e) {
    if (e.code !== 'resource_missing') return;
    try {
      await stripe.coupons.create({
        id: HOLIDAY.couponId,
        percent_off: HOLIDAY.percentOff,
        duration: 'once',
        name: '🎄 Holiday Sale — 10% OFF',
        redeem_by: Math.floor(HOLIDAY.end.getTime() / 1000),
      });
    } catch (e2) {
      if (e2.code !== 'resource_already_exists') throw e2;
    }
  }
}
