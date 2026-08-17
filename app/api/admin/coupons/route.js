// app/api/admin/coupons/route.js
// GET: list coupons. POST: create a coupon (admin only).

import { connectToDatabase } from "@/lib/db.js";
import { requireAdminApi } from "@/lib/auth/session-callbacks.js";
import Coupon from "@/models/Coupon.js";

export async function GET() {
  const admin = await requireAdminApi();
  if (admin.response) return admin.response;
  await connectToDatabase();
  const coupons = await Coupon.find({}).sort({ createdAt: -1 }).lean();
  return Response.json({ coupons });
}

export async function POST(request) {
  const admin = await requireAdminApi();
  if (admin.response) return admin.response;

  const body = await request.json();
  if (!body.code || !body.type || body.value == null) {
    return Response.json({ errors: ["code, type and value are required"] }, { status: 400 });
  }

  await connectToDatabase();
  const created = await Coupon.create({
    code: body.code,
    type: body.type,
    value: body.value,
    minOrderValue: body.minOrderValue || 0,
    maxDiscount: body.maxDiscount,
    expiresAt: body.expiresAt ? new Date(body.expiresAt) : undefined,
    active: body.active !== false,
  });
  return Response.json({ couponId: String(created._id) }, { status: 201 });
}
