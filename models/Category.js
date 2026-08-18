import mongoose from "mongoose";

// kind disambiguates how a category is used in discovery (Phase 8):
//   category  — product taxonomy (e.g. "Kids", "Adults", "Accessories")
//   character — character taxonomy (e.g. "Krishna", "Superman", "Police")
//   occasion  — occasion taxonomy (e.g. "School", "Janmashtami", "Halloween")
// "category" is the default so existing seed rows stay top-level taxonomy.
// parent enables sub-categories (e.g. Mythological → Krishna) without a hard
// type; null parent = top level.
const categorySchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    description: { type: String, trim: true },
    kind: {
      type: String,
      enum: ["category", "character", "occasion"],
      default: "category",
    },
    parent: { type: mongoose.Schema.Types.ObjectId, ref: "Category", default: null },
    // Optional banner image URL (e.g. /images/occasion-diwali.png) shown on
    // occasion tiles and the occasion landing page header.
    image: { type: String, trim: true },
  },
  { timestamps: true }
);

export default mongoose.models.Category || mongoose.model("Category", categorySchema);
