// app/api/admin/rentals/calendar/route.js
// GET /api/admin/rentals/calendar?month=YYYY-MM — reservations active in that
// month, for the admin rental calendar. We query a generous window covering the
// month (start <= monthEnd AND return >= monthStart) and let the client place
// them on a grid.

import { connectToDatabase } from "@/lib/db.js";
import { requireAdminApi } from "@/lib/auth/session-callbacks.js";
import RentalReservation from "@/models/RentalReservation.js";

export async function GET(request) {
  const admin = await requireAdminApi();
  if (admin.response) return admin.response;

  const { searchParams } = new URL(request.url);
  const month = searchParams.get("month"); // YYYY-MM
  if (!month || !/^\d{4}-\d{2}$/.test(month)) {
    return Response.json({ errors: ["month=YYYY-MM is required"] }, { status: 400 });
  }

  const [year, mon] = month.split("-").map(Number);
  const monthStart = new Date(Date.UTC(year, mon - 1, 1));
  const monthEnd = new Date(Date.UTC(year, mon, 0, 23, 59, 59));

  await connectToDatabase();
  const reservations = await RentalReservation.find({
    startDate: { $lte: monthEnd },
    returnDate: { $gte: monthStart },
  })
    .sort({ startDate: 1 })
    .lean();
  return Response.json({ reservations });
}
