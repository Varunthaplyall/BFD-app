// lib/catalog/variants.js
import { LOW_STOCK_THRESHOLD } from "./constants.js";

export function findVariant(product, size, color) {
  return product.variants.find((v) => v.size === size && v.color === color);
}

export function isCombinationAvailable(product, size, color) {
  const variant = findVariant(product, size, color);
  return Boolean(variant && variant.stock > 0);
}

export function isProductOutOfStock(product) {
  return !product.variants.some((v) => v.stock > 0);
}

// Phase 8: rental availability for a single variant (sale-stock unaffected).
export function findRentalVariant(product, size, color) {
  return product.variants.find((v) => v.size === size && v.color === color);
}

export function rentalStockFor(product, size, color) {
  const variant = findRentalVariant(product, size, color);
  return variant ? variant.rentalStock ?? 0 : 0;
}

export function isRentalAvailable(product, size, color) {
  if (!product.fulfillment?.rental) return false;
  return rentalStockFor(product, size, color) > 0;
}

// Total rental units across all variants — used for "rental available" badges.
export function totalRentalStock(product) {
  if (!product.fulfillment?.rental) return 0;
  return product.variants.reduce((sum, v) => sum + (v.rentalStock ?? 0), 0);
}

export function isRentalOut(product) {
  return Boolean(product.fulfillment?.rental) && totalRentalStock(product) === 0;
}

export function stockLabel(stock) {
  if (stock <= 0) return "Out of stock";
  if (stock <= LOW_STOCK_THRESHOLD) return `Only ${stock} left`;
  return "In stock";
}
