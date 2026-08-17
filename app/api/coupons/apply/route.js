// app/api/coupons/apply/route.js
// POST /api/coupons/apply — preview a coupon's discount for a given subtotal.
// Public (so the cart can preview), but the order pipeline re-validates server-side.

import { connectToDatabase } from "@/lib/db.js";
import Coupon from "@/models/Coupon.js";
import { computeCouponDiscount, isCouponApplicable } from "@/lib/coupon/coupon.js";

export async function POST(request) {
  const body = await request.json();
  if (!body.code || body.subtotal == null) {
    return Response.json({ errors: ["code and subtotal are required"] }, { status: 400 });
  }

  await connectToDatabase();
  const coupon = await Coupon.findOne({ code: String(body.code).toUpperCase() });
  if (!coupon) {
    return Response.json({ message: "Coupon not found" }, { status: 404 });
  }

  const subtotal = Number(body.subtotal);
  const applicable = isCouponApplicable(coupon, subtotal);
  const discount = applicable ? computeCouponDiscount(coupon, subtotal) : 0;

  return Response.json({
    code: coupon.code,
    applicable,
    discount,
    type: coupon.type,
    value: coupon.value,
  });
}
