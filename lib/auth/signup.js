import { connectToDatabase } from "../db.js";
import User from "../../models/User.js";
import { validateSignup } from "./validation.js";
import { hashPassword } from "./password.js";

export async function registerUser({ name, email, password } = {}) {
  const validation = validateSignup({ name, email, password });
  if (!validation.ok) {
    return { ok: false, status: 400, errors: validation.errors };
  }

  await connectToDatabase();
  const normalizedEmail = email.toLowerCase().trim();

  const existing = await User.findOne({ email: normalizedEmail });
  if (existing) {
    return { ok: false, status: 409, message: "An account with this email already exists." };
  }

  const passwordHash = await hashPassword(password);
  // Explicitly customer: self-signups are never admin, and the route never
  // accepts a role from the client.
  const user = await User.create({
    name: name.trim(),
    email: normalizedEmail,
    passwordHash,
    role: "customer",
  });
  return {
    ok: true,
    user: { id: String(user._id), name: user.name, email: user.email, role: user.role },
  };
}
