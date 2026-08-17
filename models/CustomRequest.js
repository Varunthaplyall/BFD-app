import mongoose from "mongoose";

// A customer's request to have Balaji manufacture a custom costume (Phase 11).
// Distinct from a rental: a custom request has no fixed price/inventory, so it
// carries its own lifecycle (New -> ... -> Completed/Cancelled) and an admin-owned
// quotation + finalPrice.

const customRequestSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    characterName: { type: String, required: true, trim: true },
    description: { type: String, trim: true },
    eventType: { type: String, required: true, trim: true },
    eventDate: { type: Date },
    qty: { type: Number, required: true, min: 1 },
    ageGroup: { type: String, trim: true },
    sizeOrMeasurements: { type: String, trim: true },
    budget: { type: Number, min: 0 },
    referenceImages: { type: [String], default: [] }, // Cloudinary URLs (Phase 16 wiring)
    deliveryRequirement: {
      type: String,
      enum: ["store", "delivery"],
      default: "store",
    },
    status: {
      type: String,
      enum: [
        "New",
        "Reviewing",
        "Contacted",
        "QuotationSent",
        "Approved",
        "InProduction",
        "Ready",
        "Delivered",
        "Completed",
        "Cancelled",
      ],
      default: "New",
    },
    adminNotes: { type: String, trim: true },
    quotation: { type: String, trim: true },
    finalPrice: { type: Number, min: 0 },
  },
  { timestamps: true }
);

export default mongoose.models.CustomRequest ||
  mongoose.model("CustomRequest", customRequestSchema);
