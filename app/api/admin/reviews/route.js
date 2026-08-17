// app/api/admin/reviews/route.js
// GET /api/admin/reviews — list reviews for moderation (admin only).
// Supports ?status=Pending to narrow; defaults to all.

import { connectToDatabase } from "@/lib/db.js";
import { requireAdminApi } from "@/lib/auth/session-callbacks.js";
import Review from "@/models/Review.js";

export async function GET(request) {
  const admin = await requireAdminApi();
  if (admin.response) return admin.response;

  const { searchParams } = new URL(request.url);
  const status = searchParams.get("status");
  const filter = status ? { status } : {};

  await connectToDatabase();
  const reviews = await Review.find(filter).sort({ createdAt: -1 }).lean();
  return Response.json({ reviews });
}
