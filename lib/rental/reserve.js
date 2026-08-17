// lib/rental/reserve.js
// Server-side rental reservation. Re-validates the variant's rental stock and the
// date window against the live DB and creates a RentalReservation with
// server-computed pricing. The client never dictates price, deposit, or
// availability — the server is the single source of truth (spec §53/§62).
//
// Double-booking rule (spec §50): for a variant with rentalStock = N, available
// units over [start, return] = N − Σ(reserved qty where status is active AND the
// date ranges overlap). We load only the overlapping active reservations for that
// variant and subtract their qty via lib/rental/availability.js.

import { connectToDatabase } from "../db.js";
import Product from "../../models/Product.js";
import RentalReservation from "../../models/RentalReservation.js";
import { computeAvailableUnits } from "./availability.js";
import { rentalDays, calculateRentalSubtotal, calculateRentalTotal } from "./pricing.js";

function findVariant(product, variantId) {
  return product.variants?.find((v) => String(v._id) === String(variantId));
}

async function loadOverlappingReservations(productId, variantId, startDate, returnDate) {
  // Only reservations for THIS variant whose window overlaps the request and are
  // still occupying inventory participate in availability. computeAvailableUnits
  // further filters by active status and date overlap.
  return RentalReservation.find({
    "items.variant": variantId,
    startDate: { $lt: returnDate },
    returnDate: { $gt: startDate },
  }).lean();
}

export async function reserveRental(userId, reservation) {
  await connectToDatabase();

  const { items, startDate, returnDate, pickupMethod } = reservation ?? {};

  if (!Array.isArray(items) || items.length === 0) {
    throw new Error("A rental must have at least one item.");
  }
  if (!(startDate instanceof Date) || !(returnDate instanceof Date)) {
    throw new Error("startDate and returnDate are required.");
  }
  if (returnDate < startDate) {
    throw new Error("returnDate must be on or after startDate");
  }

  const productIds = items.map((i) => i.productId);
  const products = await Product.find({ _id: { $in: productIds } }).lean();
  const productById = new Map(products.map((p) => [String(p._id), p]));

  const rentalItems = [];
  let rentalSubtotal = 0;

  for (const item of items) {
    const product = productById.get(String(item.productId));
    if (!product) throw new Error(`Product not found: ${item.productId}`);
    if (!product.fulfillment?.rental) {
      throw new Error(`Rental is not available for ${product.name}`);
    }

    const variant = findVariant(product, item.variantId);
    if (!variant) {
      throw new Error(`Variant not found for ${item.productId}: ${item.variantId}`);
    }

    const overlapping = await loadOverlappingReservations(
      item.productId,
      item.variantId,
      startDate,
      returnDate
    );
    const available = computeAvailableUnits({
      rentalStock: variant.rentalStock,
      reservations: overlapping,
      requestedStart: startDate,
      requestedReturn: returnDate,
    });
    if (item.qty > available) {
      throw new Error(
        `Insufficient rental stock for ${product.name} (${variant.size}/${variant.color}): ${available} available, ${item.qty} requested`
      );
    }

    const days = rentalDays(startDate, returnDate);
    const itemSubtotal = calculateRentalSubtotal(product.rentalPricePerDay, days, item.qty);
    rentalSubtotal += itemSubtotal;

    rentalItems.push({
      product: product._id,
      variant: variant._id,
      qty: item.qty,
      pricePerDay: product.rentalPricePerDay,
    });
  }

  const securityDeposit = products.reduce(
    (sum, p) => sum + (Number(p.securityDeposit) || 0),
    0
  );
  const total = calculateRentalTotal(rentalSubtotal, securityDeposit);

  const created = await RentalReservation.create({
    user: userId,
    items: rentalItems,
    startDate,
    returnDate,
    securityDeposit,
    rentalSubtotal,
    total,
    paymentStatus: "pending",
    reservationStatus: "pending",
    pickupMethod: pickupMethod || "store",
  });

  return created;
}
