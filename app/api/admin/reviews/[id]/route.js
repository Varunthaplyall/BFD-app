// app/api/admin/reviews/[id]/route.js
// PATCH: moderate a review — set status Approved/Rejected (admin only).

import { connectToDatabase } from "@/lib/db.js";
import { requireAdminApi } from "@/lib/auth/session-callbacks.js";
import Review from "@/models/Review.js";

export async function PATCH(request, { params }) {
  const admin = await requireAdminApi();
  if (admin.response) return admin.response;

  const { id } = await params;
  const body = await request.json();
  if (!["Approved", "Rejected", "Pending"].includes(body.status)) {
    return Response.json({ errors: ["invalid status"] }, { status: 400 });
  }

  await connectToDatabase();
  const doc = await Review.findById(id);
  if (!doc) return Response.json({ message: "Not found" }, { status: 404 });

  doc.status = body.status;
  await doc.save();
  return Response.json({ status: doc.status, reviewId: String(doc._id) });
}
