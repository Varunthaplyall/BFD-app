// lib/checkout/splitCart.js
// Pure helpers to separate a mixed cart into buy and rent lines. Checkout routes
// each group to its own endpoint (orders vs rentals), so this is the single
// decision point for that split.

export function buyLines(cart) {
  return cart.filter((item) => item.mode !== "rent");
}

export function rentalLines(cart) {
  return cart.filter((item) => item.mode === "rent");
}

export function splitCartByMode(cart) {
  return { buy: buyLines(cart), rent: rentalLines(cart) };
}
