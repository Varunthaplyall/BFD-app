import mongoose from "mongoose";

// A customer product review (Phase 12). Submitted reviews start as Pending and
// are flipped to Approved/Rejected by an admin (moderation) before they show on
// the storefront.

const reviewSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    product: { type: mongoose.Schema.Types.ObjectId, ref: "Product", required: true },
    rating: { type: Number, required: true, min: 1, max: 5 },
    title: { type: String, trim: true },
    body: { type: String, trim: true },
    status: {
      type: String,
      enum: ["Pending", "Approved", "Rejected"],
      default: "Pending",
    },
  },
  { timestamps: true }
);

reviewSchema.index({ product: 1, status: 1 });

export default mongoose.models.Review || mongoose.model("Review", reviewSchema);
