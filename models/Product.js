import mongoose from "mongoose";

// Stock is tracked per size+color combination. A flat stock number cannot
// express "M/black sold out but L/black in stock", so variants[] is the source
// of truth and sizes[]/colors[] are derived from it (see the pre-validate hook).
//
// A costume variant carries TWO pools (Phase 8 — rental model):
//   stock       — sale units available to buy (consumed on purchase)
//   rentalStock — units in the rental pool (reservations consume availability,
//                 see lib/rental/availability.js; never double-booked)
const variantSchema = new mongoose.Schema(
  {
    size: { type: String, required: true, trim: true },
    color: { type: String, required: true, trim: true },
    stock: { type: Number, required: true, min: 0, default: 0 },
    rentalStock: { type: Number, required: true, min: 0, default: 0 },
  },
  { _id: true }
);

// Which business modes a costume supports (Phase 8). A product is NOT
// duplicated per mode — one product can be bought, rented, both, or only
// custom-ordered. UI shows the relevant CTA(s) from these flags.
const fulfillmentSchema = new mongoose.Schema(
  {
    sale: { type: Boolean, default: true },
    rental: { type: Boolean, default: false },
  },
  { _id: false }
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

    // --- Phase 8: multi-mode fulfillment ---
    fulfillment: {
      type: fulfillmentSchema,
      default: () => ({ sale: true, rental: false }),
    },
    // Per-day rental price (INR). Required/meaningful only when fulfillment.rental.
    rentalPricePerDay: {
      type: Number,
      min: 0,
    },
    // Refundable deposit held for a rental (INR).
    securityDeposit: {
      type: Number,
      min: 0,
    },
    // True when Balaji can manufacture this character to order (Phase 11).
    customAvailable: { type: Boolean, default: false },

    // --- Phase 8: fancy-dress domain facets ---
    // e.g. mythological, superhero, cartoon, historical, profession, animal,
    // traditional, fantasy. Controlled vocabulary lives in lib/catalog/constants.js.
    characterType: { type: String, trim: true },
    // e.g. school, festival, party, cultural, theatre, annual-function. Multi.
    occasion: { type: [String], default: [] },
    // kids | boys | girls | men | women | unisex
    gender: {
      type: String,
      enum: ["kids", "boys", "girls", "men", "women", "unisex"],
      trim: true,
    },
    // e.g. "1-3", "4-6", "7-10", "11-14", "teen", "adult". Multi.
    ageGroup: { type: [String], default: [] },
    material: { type: String, trim: true },
    includedItems: { type: [String], default: [] },
    tags: { type: [String], default: [] },
    // Display badges: new, bestseller, popular, rental, sale, limited.
    badges: { type: [String], default: [] },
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

// Rentals must carry a per-day price and a refundable deposit (spec §47/§48).
// Enforced in a pre-validate hook (not a field-level validator) so `this`
// reliably sees the sibling `fulfillment` flag under both validate() and
// validateSync(). Sale-only products skip the requirement.
productSchema.pre("validate", function requireRentalPricing(next) {
  if (this.fulfillment?.rental) {
    if (!(typeof this.rentalPricePerDay === "number" && this.rentalPricePerDay > 0)) {
      this.invalidate("rentalPricePerDay", "rentalPricePerDay is required when rental is enabled");
    }
    if (!(typeof this.securityDeposit === "number" && this.securityDeposit > 0)) {
      this.invalidate("securityDeposit", "securityDeposit is required when rental is enabled");
    }
  }
  next();
});

export default mongoose.models.Product || mongoose.model("Product", productSchema);
