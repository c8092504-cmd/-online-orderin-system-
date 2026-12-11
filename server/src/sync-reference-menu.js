import dotenv from 'dotenv';
import mongoose from 'mongoose';
import { fileURLToPath } from 'node:url';
import { Category, Product } from './models/index.js';

dotenv.config({ path: fileURLToPath(new URL('../.env', import.meta.url)) });

const rows = [
  // Matcha Series
  ['Matcha Boba Tea', 'Matcha Series', 3, 3.5, '/images/menu-products/matcha-boba-tea.jpg'],
  ['Cloud Matcha Latte', 'Matcha Series', 3, 3.5, '/images/menu-products/cloud-matcha-latte.jpg'],
  ['Strawberry Matcha Boba', 'Matcha Series', 3, 3.5, '/images/menu-products/strawberry-matcha-boba.jpg'],
  ['Mango Matcha Boba', 'Matcha Series', 3, 3.5, '/images/menu-products/mango-matcha-boba.jpg'],
  // Milk Tea Series
  ['Black Sugar Boba Milk Tea', 'Milk Tea Series', 3, 3.5, '/images/menu-products/brown-sugar-boba.jpg', ['Brown Sugar Pearl Milk Tea']],
  ['Roasted Milk Tea', 'Milk Tea Series', 3, 3.5, '/images/menu-products/roasted-milk-tea.jpg'],
  ['Taro Boba Milk Tea', 'Milk Tea Series', 3, 3.5, '/images/menu-products/taro-boba.jpg', ['Taro Milk Tea']],
  ['Thai Milk Tea', 'Milk Tea Series', 3, 3.5, '/images/menu-products/thai-milk-tea.jpg'],
  ['Chocolate Boba Milk Tea', 'Milk Tea Series', 3.5, 3.5, '/images/menu-products/chocolate-milk-tea.jpg', ['Chocolate Milk Tea']],
  ['Lotus Milk Tea', 'Milk Tea Series', 3, 3.5, '/images/menu-products/lotus-milk-tea.jpg'],
  // Fruit Tea Series
  ['Mango Ice Tea', 'Fruit Tea Series', 2, 2.5, '/images/menu-products/mango-fruit-tea.jpg'],
  ['Strawberry Ice Tea', 'Fruit Tea Series', 2, 2.5, '/images/menu-products/strawberry-milk-tea.jpg'],
  ['Jasmine Lemon Tea', 'Fruit Tea Series', 2, 2.5, '/images/menu-products/jasmine-lemon-tea.jpg'],
  ['Passion Fruit Ice Tea', 'Fruit Tea Series', 2, 2.5, '/images/menu-products/passion-fruit-ice-tea.jpg'],
  ['Passion Mango Blast', 'Fruit Tea Series', 2, 3.5, '/images/menu-products/passion-mango-blast.jpg'],
  ['Strawberry Yogurt Tea', 'Fruit Tea Series', 3, 3.5, '/images/menu-products/strawberry-yogurt-tea.jpg'],
  // Mojito Series
  ['Blue Ocean Mojito', 'Mojito Series', 2.5, 2, '/images/menu-products/blue-ocean-mojito.jpg'],
  ['Strawberry Mojito', 'Mojito Series', 2.5, 2.5, '/images/menu-products/strawberry-mojito.jpg'],
  ['Mint Lemon Mojito', 'Mojito Series', 2.5, 2, '/images/menu-products/mint-lemon-mojito.jpg'],
  ['Passion Mojito', 'Mojito Series', 2.5, 2, '/images/menu-products/passion-mojito.jpg'],
  // Coffee Series
  ['Iced Spanish Latte', 'Coffee Series', 2.5, 2, '/images/menu-products/iced-spanish-latte.jpg'],
  ['Iced Caramel Latte', 'Coffee Series', 2.5, 2, '/images/menu-products/iced-caramel-latte.jpg'],
  ['Iced Americano', 'Coffee Series', 2.5, 2, '/images/menu-products/iced-americano.jpg'],
  ['Iced Latte', 'Coffee Series', 2.5, 3, '/images/menu-products/iced-latte.jpg'],
  // Premium Specials
  ['Mango Pomelo Sago', 'Premium Specials', 3, 3.5, '/images/menu-products/mango-pomelo-sago.jpg'],
  ['Cloud Crispy Grape', 'Premium Specials', 3, 3.5, '/images/menu-products/cloud-crispy-grape.jpg'],
  ['Oreo Bray Ice (Oreo)', 'Premium Specials', 3, 3.5, '/images/menu-products/oreo-bray-ice.jpg']
];

// These small prices were already present in the catalog before the reference-menu sync.
// New drinks stay unpriced for Small until an approved price is entered in Admin.
const existingSmallPrices = new Map([
  ['Mango Ice Tea', 2],
  ['Strawberry Ice Tea', 2.25],
  ['Jasmine Lemon Tea', 2],
  ['Passion Fruit Ice Tea', 2.5],
  ['Blue Ocean Mojito', 2.5],
  ['Strawberry Mojito', 2.5],
  ['Mint Lemon Mojito', 2.25],
  ['Iced Spanish Latte', 2.75],
  ['Iced Caramel Latte', 2.75],
  ['Iced Americano', 2.25],
  ['Mango Pomelo Sago', 3.5],
  ['Black Sugar Boba Milk Tea', 2.75],
  ['Taro Boba Milk Tea', 2.75],
  ['Thai Milk Tea', 2.5],
  ['Chocolate Boba Milk Tea', 2.75]
]);

const slug = value => value.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const normalized = value => value.toLowerCase().replace(/[^a-z0-9]/g, '');

async function main() {
  if (!process.env.MONGO_URI) throw new Error('MONGO_URI is not configured in server/.env.');
  await mongoose.connect(process.env.MONGO_URI);

  // Ensure every reference category, including the new Matcha Series, exists.
  for (const name of [...new Set(rows.map(row => row[1]))]) {
    const key = slug(name);
    await Category.findOneAndUpdate({ slug: key }, {
      $setOnInsert: { name, slug: key, description: `${name} drinks.`, visible: true, sortOrder: name === 'Matcha Series' ? 4 : 0 }
    }, { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true });
  }
  const categories = new Map((await Category.find({ slug: { $in: [...new Set(rows.map(row => slug(row[1])))] } })).map(c => [c.name, c]));
  const docs = await Product.find({}).select('_id name').lean();
  let created = 0;
  let updated = 0;

  for (const [name, categoryName, medium, large, image, aliases = []] of rows) {
    const possibleNames = [name, ...aliases].map(normalized);
    const matches = docs.filter(product => possibleNames.includes(normalized(product.name)));
    if (matches.length > 1) throw new Error(`Duplicate catalog records match ${name}; resolve them in Admin before syncing.`);
    const category = categories.get(categoryName);
    if (!category) throw new Error(`The ${categoryName} category could not be prepared.`);

    const values = {
      name,
      category: category._id,
      description: `A ${categoryName} drink from SIP TEA, prepared fresh to order.`,
      image,
      prices: { small: existingSmallPrices.get(name) ?? 0, medium, large },
      active: true,
      available: true
    };
    if (matches.length) {
      await Product.updateOne({ _id: matches[0]._id }, { $set: values }, { runValidators: true });
      updated += 1;
    } else {
      await Product.create({ ...values, stockQuantity: null });
      created += 1;
    }
  }

  const result = await Product.find({ name: { $in: rows.map(row => row[0]) } }).populate('category', 'name').select('name category image prices active available').lean();
  console.log(JSON.stringify({ synced: result.length, created, updated, matchaCategory: categories.has('Matcha Series') }));
}

main().catch(error => {
  console.error(error.message || 'Menu sync failed.');
  process.exitCode = 1;
}).finally(async () => {
  await mongoose.disconnect();
});
