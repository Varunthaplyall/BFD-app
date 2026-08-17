import mongoose from "mongoose";

// One line within a rental reservation — a specific variant booked for the
// reservation's date window. pricePerDay is snapshotted at reservation time so
// later catalog price changes never rewrite historical rentals.
const rentalItemSchema = new mongoose.Schema(
  {
    product: { type: mongoose.Schema.Types.ObjectId, ref: "Product", required: true },
    variant: { type: mongoose.Schema.Types.ObjectId, required: true }, // which variant booked
    qty: { type: Number, required: true, min: 1 },
    pricePerDay: { type: Number, required: true, min: 0 }, // snapshot
  },
  { _id: true }
);

const rentalSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    items: {
      type: [rentalItemSchema],
      required: true,
      validate: [(items) => items.length > 0, "A rental must have at least one item."],
    },
    startDate: { type: Date, required: true },
    returnDate: { type: Date, required: true },
    securityDeposit: { type: Number, required: true, min: 1 },
    rentalSubtotal: { type: Number, required: true, min: 0 }, // price/day*qty*days
    total: { type: Number, required: true, min: 0 }, // subtotal + deposit
    paymentStatus: {
      type: String,
      enum: ["pending", "paid", "failed"],
      default: "pending",
    },
    reservationStatus: {
      type: String,
      enum: [
        "pending",
        "confirmed",
        "ready",
        "out",
        "returned",
        "late",
        "damaged",
        "cancelled",
        "completed",
      ],
      default: "pending",
    },
    pickupMethod: {
      type: String,
      enum: ["store", "delivery"],
      default: "store",
    },
    returnStatus: {
      type: String,
      enum: ["pending", "returned", "late", "damaged"],
    },
    damageNotes: { type: String },
    razorpayOrderId: { type: String, trim: true },
    razorpayPaymentId: { type: String, trim: true },
  },
  { timestamps: true }
);

// A rental must end on or after it starts. Enforced in a pre-validate hook
// (not a field validator) because it compares two sibling fields; that hook runs
// under validate() but not validateSync(), so tests assert via validate().
rentalSchema.pre("validate", function validateDates(next) {
  if (this.returnDate && this.startDate && this.returnDate < this.startDate) {
    this.invalidate("returnDate", "returnDate must be on or after startDate");
  }
  next();
});

export default mongoose.models.RentalReservation ||
  mongoose.model("RentalReservation", rentalSchema);
