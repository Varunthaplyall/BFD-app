// scripts/tag-occasions.mjs
// Ensures Halloween and Birthday occasion pages aren't empty by tagging a few
// existing products with those slugs (idempotent — uses $addToSet).
import { connectToDatabase } from "../lib/db.js";
import Product from "../models/Product.js";

const TAGS = {
  // Halloween-friendly costumes
  "spider-man-costume": ["halloween"],
  "superman-costume": ["halloween"],
  "clown-costume": ["halloween", "birthday"],
  "bunny-animal-costume": ["halloween", "birthday"],
  "princess-gown": ["birthday"],
  "doctor-costume-set": ["birthday"],
};

await connectToDatabase();
for (const [slug, occasions] of Object.entries(TAGS)) {
  const res = await Product.updateOne(
    { slug },
    { $addToSet: { occasion: { $each: occasions } } }
  );
  console.log(`${slug}: ${res.modifiedCount ? "tagged" : "unchanged"} -> ${occasions.join(", ")}`);
}
console.log("Done.");
process.exit(0);
