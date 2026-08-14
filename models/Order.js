import mongoose from "mongoose";

const orderItemSchema = new mongoose.Schema(
  {
    product: { type: mongoose.Schema.Types.ObjectId, ref: "Product", required: true },
    qty: { type: Number, required: true, min: 1 },
    size: { type: String, required: true, trim: true },
    color: { type: String, required: true, trim: true },
    // Unit price (INR) snapshotted at purchase so later catalog price changes
    // never rewrite historical orders.
    price: { type: Number, required: true, min: 0 },
  },
  { _id: true }
);

// Snapshot of the delivery address at order time — intentionally decoupled
// from User.addresses so edits to the saved address don't mutate past orders.
const shippingAddressSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    line1: { type: String, required: true, trim: true },
    line2: { type: String, trim: true },
    city: { type: String, required: true, trim: true },
    state: { type: String, required: true, trim: true },
    pincode: { type: String, required: true, trim: true },
    phone: { type: String, required: true, trim: true },
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    items: {
      type: [orderItemSchema],
      required: true,
      validate: [(items) => items.length > 0, "An order must have at least one item."],
    },
    shippingAddress: { type: shippingAddressSchema, required: true },
    subtotal: { type: Number, required: true, min: 0 },
    shippingFee: { type: Number, required: true, min: 0, default: 0 },
    total: { type: Number, required: true, min: 0 },
    paymentStatus: {
      type: String,
      enum: ["pending", "paid", "failed"],
      default: "pending",
    },
    // Server-set Razorpay order id (from /api/payment/create-order), used to
    // correlate the client checkout with the verified payment.
    razorpayOrderId: { type: String, trim: true },
    // Set server-side only after Razorpay signature verification (Phase 5).
    razorpayPaymentId: { type: String, trim: true },
    orderStatus: {
      type: String,
      enum: ["placed", "processing", "shipped", "delivered", "cancelled"],
      default: "placed",
    },
  },
  { timestamps: true }
);

export default mongoose.models.Order || mongoose.model("Order", orderSchema);
