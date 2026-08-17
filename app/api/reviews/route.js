// app/api/reviews/route.js
// POST: submit a review (authenticated) — starts Pending for moderation.
// GET ?product=<id>: public list of Approved reviews for that product.

import { connectToDatabase } from "@/lib/db.js";
import { getSessionUserId } from "@/lib/auth/session-callbacks.js";
import Review from "@/models/Review.js";

export async function POST(request) {
  const userId = await getSessionUserId();
  if (!userId) return Response.json({ message: "Unauthorized" }, { status: 401 });

  const body = await request.json();
  if (!body.product || !body.rating) {
    return Response.json({ errors: ["product and rating are required"] }, { status: 400 });
  }

  await connectToDatabase();
  const created = await Review.create({
    user: userId,
    product: body.product,
    rating: body.rating,
    title: body.title,
    body: body.body,
    status: "Pending",
  });
  return Response.json({ reviewId: String(created._id) }, { status: 201 });
}

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const product = searchParams.get("product");
  if (!product) {
    return Response.json({ errors: ["product query param required"] }, { status: 400 });
  }
  await connectToDatabase();
  const reviews = await Review.find({ product, status: "Approved" }).sort({ createdAt: -1 }).lean();
  return Response.json({ reviews });
}
