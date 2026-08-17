// app/api/admin/coupons/[id]/route.js
// PATCH: update a coupon (active flag, value, etc). DELETE: remove it.
// Admin only.

import { connectToDatabase } from "@/lib/db.js";
import { requireAdminApi } from "@/lib/auth/session-callbacks.js";
import Coupon from "@/models/Coupon.js";

export async function PATCH(request, { params }) {
  const admin = await requireAdminApi();
  if (admin.response) return admin.response;

  const { id } = await params;
  const body = await request.json();

  await connectToDatabase();
  const doc = await Coupon.findById(id);
  if (!doc) return Response.json({ message: "Not found" }, { status: 404 });

  for (const field of ["type", "value", "minOrderValue", "maxDiscount", "active", "expiresAt"]) {
    if (body[field] !== undefined) {
      doc[field] = field === "expiresAt" ? new Date(body[field]) : body[field];
    }
  }
  await doc.save();
  return Response.json({ couponId: String(doc._id) });
}

export async function DELETE(request, { params }) {
  const admin = await requireAdminApi();
  if (admin.response) return admin.response;

  const { id } = await params;
  await connectToDatabase();
  const doc = await Coupon.findById(id);
  if (!doc) return Response.json({ message: "Not found" }, { status: 404 });
  await doc.deleteOne();
  return Response.json({ couponId: String(id) });
}
