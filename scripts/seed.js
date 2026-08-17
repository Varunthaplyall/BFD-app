// scripts/seed.js
// Idempotent catalog seed: upserts every category and product from the shared
// seed dataset (lib/catalog/mock-data.js) into Mongo. Safe to re-run — matches
// by slug and overwrites in place. Runs via `npm run seed`; Playwright e2e
// triggers it automatically through the pretest:e2e hook.
import { connectToDatabase } from "../lib/db.js";
import Category from "../models/Category.js";
import Product from "../models/Product.js";
import { mockCategories, mockProducts } from "../lib/catalog/mock-data.js";

async function seed() {
  await connectToDatabase();

  const categoryBySlug = new Map();
  for (const c of mockCategories) {
    const doc = await Category.findOneAndUpdate(
      { slug: c.slug },
      { $set: { name: c.name, description: c.description, kind: c.kind ?? "category" } },
      { upsert: true, new: true, runValidators: true }
    );
    categoryBySlug.set(c.slug, doc._id);
  }

  for (const p of mockProducts) {
    const set = {
      name: p.name,
      description: p.description,
      price: p.price,
      category: categoryBySlug.get(p.category),
      fulfillment: p.fulfillment,
      customAvailable: p.customAvailable ?? false,
      characterType: p.characterType ?? null,
      occasion: p.occasion ?? [],
      gender: p.gender ?? null,
      ageGroup: p.ageGroup ?? [],
      material: p.material ?? null,
      includedItems: p.includedItems ?? [],
      tags: p.tags ?? [],
      badges: p.badges ?? [],
      variants: p.variants,
      sizes: p.sizes,
      colors: p.colors,
      images: p.images,
      isActive: p.isActive,
      createdAt: new Date(p.createdAt),
    };
    // Rental fields are meaningful only when rental is enabled.
    if (p.fulfillment?.rental) {
      set.rentalPricePerDay = p.rentalPricePerDay;
      set.securityDeposit = p.securityDeposit;
    }
    // compareAtPrice is optional in the seed; omit the key when absent so the
    // stored doc has no null/undefined compareAtPrice.
    if (p.compareAtPrice != null) set.compareAtPrice = p.compareAtPrice;

    await Product.findOneAndUpdate(
      { slug: p.slug },
      { $set: set },
      { upsert: true, new: true, runValidators: true }
    );
  }

  console.log(`Seeded ${mockCategories.length} categories and ${mockProducts.length} products.`);
}

seed()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("Seeding failed:", error);
    process.exit(1);
  });
