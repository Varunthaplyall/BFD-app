// scripts/seed-admin.js
// Promotes an existing user (or creates one) as an admin. Signup only creates
// `customer` accounts, so the first admin must be bootstrapped this way.
// Usage: ADMIN_EMAIL=you@example.com ADMIN_PASSWORD=... npm run seed-admin
// Only ADMIN_EMAIL is required to promote an existing account; password is
// required only when creating a brand-new admin user.
import { connectToDatabase } from "../lib/db.js";
import User from "../models/User.js";
import { hashPassword } from "../lib/auth/password.js";

async function seedAdmin() {
  const email = (process.env.ADMIN_EMAIL || "").toLowerCase().trim();
  if (!email) {
    console.error("Set ADMIN_EMAIL (e.g. ADMIN_EMAIL=you@example.com npm run seed-admin).");
    process.exit(1);
  }
  await connectToDatabase();

  const existing = await User.findOne({ email }).select("+passwordHash");
  if (existing) {
    existing.role = "admin";
    await existing.save();
    console.log(`Promoted ${email} to admin.`);
    return;
  }

  const password = process.env.ADMIN_PASSWORD;
  if (!password) {
    console.error(`No user exists for ${email}. Provide ADMIN_PASSWORD to create the admin account.`);
    process.exit(1);
  }

  const name = process.env.ADMIN_NAME || email.split("@")[0];
  await User.create({
    name,
    email,
    passwordHash: await hashPassword(password),
    role: "admin",
  });
  console.log(`Created admin ${email}.`);
}

seedAdmin()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("Admin seed failed:", error);
    process.exit(1);
  });
