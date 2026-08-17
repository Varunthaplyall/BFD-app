import mongoose from "mongoose";

// A discount coupon (Phase 13). percentage (1-100) or fixed INR amount, optional
// min cart value, optional expiry, and an active flag. Applied server-side at
// checkout — the client never decides the final discount.

const couponSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, unique: true, uppercase: true, trim: true },
    type: { type: String, enum: ["percentage", "fixed"], required: true },
    value: {
      type: Number,
      required: true,
      min: 0,
      validate: {
        validator: function (v) {
          if (this.type === "percentage") return v <= 100;
          return true;
        },
        message: "percentage value must be 0-100",
      },
    },
    minOrderValue: { type: Number, min: 0, default: 0 },
    maxDiscount: { type: Number, min: 0 },
    expiresAt: { type: Date },
    active: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export default mongoose.models.Coupon || mongoose.model("Coupon", couponSchema);
