// app/api/rentals/availability/route.js
// GET /api/rentals/availability?product=<id>&variant=<id>&start=<ISO>&return=<ISO>
// Returns live availability for a costume variant over a date window. Pure
// read — the server recomputes availability from the DB so the client can never
// fake stock (spec §53/§63). Returns { available, reservedQty, rentalStock }.

import { connectToDatabase } from "@/lib/db.js";
import Product from "../../../../models/Product.js";
import RentalReservation from "../../../../models/RentalReservation.js";
import { computeAvailableUnits, reservedQtyOverlapping } from "@/lib/rental/availability.js";

export async function GET(req) {
  const { searchParams } = new URL(req.url);
  const productId = searchParams.get("product");
  const variantId = searchParams.get("variant");
  const start = searchParams.get("start");
  const ret = searchParams.get("return");

  if (!productId || !variantId || !start || !ret) {
    return Response.json(
      { message: "product, variant, start, and return are required" },
      { status: 400 }
    );
  }

  const startDate = new Date(start);
  const returnDate = new Date(ret);
  if (Number.isNaN(startDate.getTime()) || Number.isNaN(returnDate.getTime())) {
    return Response.json({ message: "start and return must be valid dates" }, { status: 400 });
  }

  await connectToDatabase();

  const products = await Product.find({ _id: productId }).lean();
  const product = products[0];
  if (!product) {
    return Response.json({ message: "Product not found" }, { status: 404 });
  }

  const variant = (product.variants || []).find(
    (v) => String(v._id) === String(variantId)
  );
  if (!variant) {
    return Response.json({ message: "Variant not found" }, { status: 404 });
  }

  const reservations = await RentalReservation.find({
    "items.variant": variantId,
    startDate: { $lt: returnDate },
    returnDate: { $gt: startDate },
  }).lean();

  const reservedQty = reservedQtyOverlapping(reservations, startDate, returnDate);
  const available = computeAvailableUnits({
    rentalStock: variant.rentalStock,
    reservations,
    requestedStart: startDate,
    requestedReturn: returnDate,
  });

  return Response.json({
    available,
    reservedQty,
    rentalStock: variant.rentalStock,
  });
}
