import mongoose from "mongoose";

// Stock is tracked per size+color combination. A flat stock number cannot
// express "M/black sold out but L/black in stock", so variants[] is the source
// of truth and sizes[]/colors[] are derived from it (see the pre-validate hook).
const variantSchema = new mongoose.Schema(
  {
    size: { type: String, required: true, trim: true },
    color: { type: String, required: true, trim: true },
    stock: { type: Number, required: true, min: 0, default: 0 },
  },
  { _id: true }
);

const productSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    description: { type: String, trim: true },
    // Prices are INR rupees. Conversion to paise happens at Razorpay time
    // (Phase 5), not in the schema.
    price: { type: Number, required: true, min: 0 },
    compareAtPrice: { type: Number, min: 0 },
    category: { type: mongoose.Schema.Types.ObjectId, ref: "Category" },
    variants: { type: [variantSchema], default: [] },
    // Derived facets — kept in sync by the pre-validate hook. Never set these
    // directly; write variants[] and let the hook project them.
    sizes: { type: [String], default: [] },
    colors: { type: [String], default: [] },
    images: { type: [String], default: [] }, // Cloudinary URLs (Phase 6 upload)
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

// Derive sizes[]/colors[] as the deduped projection of variants so catalog
// filtering stays queryable and the two representations never drift.
productSchema.pre("validate", function deriveFacets(next) {
  const sizes = new Set();
  const colors = new Set();
  for (const variant of this.variants) {
    if (variant.size) sizes.add(variant.size);
    if (variant.color) colors.add(variant.color);
  }
  this.sizes = [...sizes];
  this.colors = [...colors];
  next();
});

export default mongoose.models.Product || mongoose.model("Product", productSchema);
