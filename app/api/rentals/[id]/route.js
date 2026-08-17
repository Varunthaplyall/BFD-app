// app/api/rentals/[id]/route.js
// GET /api/rentals/[id] — fetch a single rental reservation.
// Owners and admins may view; anyone else gets 403. Authorization mirrors the
// order/admin RBAC pattern (session-callbacks.js). `params` is a Promise in
// Next 16 (AGENTS.md) and must be awaited.

import { getSessionUserId, requireAdminApi } from "@/lib/auth/session-callbacks.js";
import RentalReservation from "@/models/RentalReservation.js";

export async function GET(req, { params }) {
  const userId = await getSessionUserId();
  if (!userId) {
    return Response.json({ message: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  if (!id || typeof id !== "string") {
    return Response.json({ message: "Invalid reservation id" }, { status: 400 });
  }

  const rental = await RentalReservation.findById(id).lean();
  if (!rental) {
    return Response.json({ message: "Reservation not found" }, { status: 404 });
  }

  const admin = await requireAdminApi();
  const isAdmin = admin.response === null;
  if (!isAdmin && String(rental.user) !== String(userId)) {
    return Response.json({ message: "Forbidden" }, { status: 403 });
  }

  return Response.json({ rental });
}
