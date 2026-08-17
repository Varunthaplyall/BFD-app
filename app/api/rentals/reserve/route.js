// app/api/rentals/reserve/route.js
// POST /api/rentals/reserve — create a rental reservation.
// Authenticated via NextAuth. Parses + validates the request shape, delegates to
// lib/rental/reserve.js (which re-validates stock/dates/pricing against the DB —
// the server is the single source of truth, spec §53/§62), and returns the
// created reservation. Never trusts client-reported price or availability.

import { getSessionUserId } from "@/lib/auth/session-callbacks.js";
import { reserveRental } from "@/lib/rental/reserve.js";

const PID_RE = /^[0-9a-fA-F]{24}$/;

function parseDate(value) {
  if (!value) return null;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
}

export async function POST(req) {
  const userId = await getSessionUserId();
  if (!userId) {
    return Response.json({ message: "Unauthorized" }, { status: 401 });
  }

  let body;
  try {
    body = await req.json();
  } catch {
    return Response.json({ ok: false, errors: ["Invalid JSON"] }, { status: 400 });
  }

  const { items, startDate, returnDate, pickupMethod } = body ?? {};
  const errors = [];

  if (!Array.isArray(items) || items.length === 0) {
    errors.push("At least one rental item is required");
  } else {
    for (const item of items) {
      if (!PID_RE.test(String(item?.productId))) errors.push("Invalid productId");
      if (!PID_RE.test(String(item?.variantId))) errors.push("Invalid variantId");
      if (!Number.isInteger(item?.qty) || item.qty < 1) errors.push("qty must be a positive integer");
    }
  }

  const start = parseDate(startDate);
  const ret = parseDate(returnDate);
  if (!start) errors.push("startDate is required and must be a valid date");
  if (!ret) errors.push("returnDate is required and must be a valid date");
  if (start && ret && ret < start) errors.push("returnDate must be on or after startDate");

  if (errors.length > 0) {
    return Response.json({ ok: false, errors }, { status: 400 });
  }

  try {
    const reservation = await reserveRental(userId, {
      items,
      startDate: start,
      returnDate: ret,
      pickupMethod,
    });
    return Response.json({ reservation }, { status: 200 });
  } catch (error) {
    return Response.json({ ok: false, errors: [error.message] }, { status: 400 });
  }
}
