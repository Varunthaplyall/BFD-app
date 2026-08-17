// app/api/wishlist/route.js
// GET/POST/DELETE a customer's wishlist. One document per user (unique index).
// Adds are de-duplicated via $addToSet on productId; removes via $pull.

import { connectToDatabase } from "@/lib/db.js";
import { getSessionUserId } from "@/lib/auth/session-callbacks.js";
import Wishlist from "@/models/Wishlist.js";

export async function GET() {
  const userId = await getSessionUserId();
  if (!userId) return Response.json({ message: "Unauthorized" }, { status: 401 });
  await connectToDatabase();
  const wl = await Wishlist.findOne({ user: userId });
  return Response.json({ items: wl?.items || [] });
}

export async function POST(request) {
  const userId = await getSessionUserId();
  if (!userId) return Response.json({ message: "Unauthorized" }, { status: 401 });

  const body = await request.json();
  if (!body.productId) {
    return Response.json({ errors: ["productId is required"] }, { status: 400 });
  }

  await connectToDatabase();
  const item = {
    productId: body.productId,
    name: body.name,
    slug: body.slug,
    image: body.image,
    price: body.price,
  };
  const updated = await Wishlist.findOneAndUpdate(
    { user: userId },
    { $addToSet: { items: item } },
    { new: true, upsert: true, setDefaultsOnInsert: true }
  );
  return Response.json({ items: updated.items });
}

export async function DELETE(request) {
  const userId = await getSessionUserId();
  if (!userId) return Response.json({ message: "Unauthorized" }, { status: 401 });

  const body = await request.json();
  if (!body.productId) {
    return Response.json({ errors: ["productId is required"] }, { status: 400 });
  }

  await connectToDatabase();
  const updated = await Wishlist.findOneAndUpdate(
    { user: userId },
    { $pull: { items: { productId: body.productId } } },
    { new: true }
  );
  return Response.json({ items: updated?.items || [] });
}
