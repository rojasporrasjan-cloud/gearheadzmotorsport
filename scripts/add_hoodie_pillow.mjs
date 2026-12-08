// Adds the new hoodie and the Turbi pillow to the live store (Firestore "products").
// No deploy needed: the store and checkout read Firestore directly.
//
// 1. Fill in the values Elsa sends (every field marked TODO).
// 2. Preview:  node scripts/add_hoodie_pillow.mjs
// 3. Write:    node scripts/add_hoodie_pillow.mjs --apply
//
// It refuses to run while a TODO is left, and never overwrites an existing product.
// To remove them again: delete docs p-hoodie-turbo / p-turbi-pillow in the Firebase console.
// Note: 2XL and bigger automatically cost +$2 at checkout (api/_pricing.js).
import fs from 'fs';
import { initializeApp, cert } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';

const PRODUCTS = [
  {
    id: 'p-hoodie-turbo',
    name: 'TODO',                 // e.g. 'TURBO GRAFFITI HOODIE' (uppercase, like the other products)
    price: 'TODO',                // number in USD, e.g. 55
    cat: 'APPAREL',
    sizes: 'TODO',                // e.g. ['S', 'M', 'L', 'XL', '2XL']
    badge: 'NEW DROP',
    img: 'https://res.cloudinary.com/db4ld8cy2/image/upload/v1796713827/gearheadz/products/mjv1grz00mf7vca8impw.jpg',
  },
  {
    id: 'p-turbi-pillow',
    name: 'TODO',                 // e.g. 'TURBI PILLOW'
    price: 'TODO',                // number in USD
    cat: 'ACCESSORIES',
    sizes: ['ONE SIZE'],
    badge: 'NEW DROP',
    img: 'https://res.cloudinary.com/db4ld8cy2/image/upload/v1796713828/gearheadz/products/sbqb205bkueubcrayq5p.jpg',
  },
];

const apply = process.argv.includes('--apply');

const bad = PRODUCTS.flatMap(p => {
  const errs = [];
  if (typeof p.name !== 'string' || !p.name.trim() || p.name === 'TODO') errs.push(`${p.id}: name`);
  if (typeof p.price !== 'number' || !(p.price > 0)) errs.push(`${p.id}: price must be a number`);
  if (!Array.isArray(p.sizes) || !p.sizes.length) errs.push(`${p.id}: sizes must be a list`);
  return errs;
});
if (bad.length) {
  console.error('Fill these in first:\n  ' + bad.join('\n  '));
  process.exit(1);
}

const serviceAccount = JSON.parse(fs.readFileSync('./gearheadzmotorsport-firebase-adminsdk-fbsvc-59eb5f7475.json', 'utf8'));
initializeApp({ credential: cert(serviceAccount) });
const db = getFirestore();

for (const p of PRODUCTS) {
  const ref = db.collection('products').doc(p.id);
  if ((await ref.get()).exists) {
    console.log(`skip ${p.id}: already in the store`);
    continue;
  }
  console.log(`${apply ? 'add ' : 'would add'} ${p.id}: ${p.name} $${p.price} [${p.sizes.join(', ')}]`);
  if (apply) await ref.set(p);
}
if (!apply) console.log('\nDry run only. Run again with --apply to put them in the store.');
