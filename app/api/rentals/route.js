// app/api/rentals/route.js
// GET /api/rentals — list rental reservations.
// A normal user sees only their own reservations; an admin (via requireAdminApi)
// sees every reservation. `params` is unused here but the signature matches the
// Next 16 route handler contract.

import { getSessionUserId, requireAdminApi } from "@/lib/auth/session-callbacks.js";
import RentalReservation from "@/models/RentalReservation.js";

export async function GET(req) {
  const userId = await getSessionUserId();
  if (!userId) {
    return Response.json({ message: "Unauthorized" }, { status: 401 });
  }

  const admin = await requireAdminApi();
  const isAdmin = admin.response === null;

  const query = isAdmin ? {} : { user: userId };
  const rentals = await RentalReservation.find(query).sort({ createdAt: -1 }).lean();

  return Response.json({ rentals });
}
