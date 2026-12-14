// Ad landing helpers.
//   /store?c=jdm   opens the store on the JDM collection (Reel B "JDM tees hit different").
//   /store?p=<id>  opens that product right away.
// And the Christmas delivery cut-off shown in the store, the product view and the bag.

export const COLLECTIONS = {
  jdm: {
    title: 'JDM TEES',
    sub: 'The designs from the video. Tap a shirt to pick your size.',
    ids: ['p-jdm-legends', 'p-supra-tee', 'p-need-speed', 'p-honda-civic', 'p-bluezilla', 'p-180sx',
          'p-rotary', 'p-sakura', 'p-boosted-bowl', 'p-miata', 'p-bluzilla'],
  },
};

export function landingParams() {
  const q = new URLSearchParams(location.search);
  // Reel B can't get a new link until the Facebook page is approved, but Meta tags its clicks with
  // utm_content={{ad.name}} ("Reel B | JDM tees hit different | ..."), so the name picks the collection.
  const c = (q.get('c') || (/jdm/i.test(q.get('utm_content') || '') ? 'jdm' : '')).toLowerCase();
  return { collection: COLLECTIONS[c] ? c : null, product: q.get('p') };
}

// Tri-state orders take 3–4 days; the last day that still makes Christmas is Fri Dec 18.
// Shown until the end of that day, New Jersey time (EST = UTC-5).
const XMAS_CUTOFF = Date.UTC(2026, 11, 19, 5, 0, 0);

export function xmasNotice() {
  return Date.now() < XMAS_CUTOFF ? 'Order by Fri Dec 18 to get it by Christmas (NJ · NY · PA)' : '';
}
