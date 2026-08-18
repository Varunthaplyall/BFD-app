// scripts/seed-occasions.js
// Idempotent seed: upserts the 6 storefront occasions into the Category
// collection as kind:"occasion" so the admin Occasions page and the homepage
// "Shop by occasion" read from the DB instead of the hardcoded lib/site.js array.
// Usage: npm run seed-occasions
import { connectToDatabase } from "../lib/db.js";
import Category from "../models/Category.js";
import { OCCASIONS } from "../lib/site.js";

// Banner image per occasion slug (generated photos in /public/images).
const OCCASION_IMAGES = {
  navratri: "/images/occasion-navratri.png",
  diwali: "/images/occasion-diwali.png",
  "school-function": "/images/occasion-school-function.png",
  halloween: "/images/occasion-halloween.png",
  birthday: "/images/occasion-birthday.png",
  "themed-party": "/images/occasion-themed-party.png",
};

async function seedOccasions() {
  await connectToDatabase();
  let created = 0;
  let updated = 0;
  for (const o of OCCASIONS) {
    const existing = await Category.findOne({ slug: o.slug });
    if (existing) {
      existing.kind = "occasion";
      existing.name = o.name;
      existing.description = o.blurb;
      existing.image = OCCASION_IMAGES[o.slug] || existing.image;
      await existing.save();
      updated += 1;
    } else {
      await Category.create({
        name: o.name,
        slug: o.slug,
        description: o.blurb,
        kind: "occasion",
        image: OCCASION_IMAGES[o.slug] || null,
      });
      created += 1;
    }
  }
  console.log(`Occasions seeded: ${created} created, ${updated} updated.`);
}

seedOccasions()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("Occasion seed failed:", error);
    process.exit(1);
  });
