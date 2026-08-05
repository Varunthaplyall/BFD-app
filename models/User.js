import mongoose from "mongoose";

// Pragmatic email shape check at the schema boundary; real deliverability is
// out of scope. NextAuth (Phase 3) writes passwordHash — never a raw password.
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const addressSchema = new mongoose.Schema(
  {
    line1: { type: String, required: true, trim: true },
    line2: { type: String, trim: true },
    city: { type: String, required: true, trim: true },
    state: { type: String, required: true, trim: true },
    pincode: { type: String, required: true, trim: true },
    phone: { type: String, required: true, trim: true },
    isDefault: { type: Boolean, default: false },
  },
  { _id: true }
);

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      match: [EMAIL_REGEX, "Please provide a valid email address."],
    },
    // select:false so the hash never ships in a default query result; auth
    // code must opt in with .select("+passwordHash").
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: ["customer", "admin"], default: "customer" },
    addresses: { type: [addressSchema], default: [] },
  },
  { timestamps: true }
);

// mongoose.models.X guard: Next dev HMR re-imports this module, and calling
// mongoose.model() twice for the same name throws OverwriteModelError.
export default mongoose.models.User || mongoose.model("User", userSchema);
