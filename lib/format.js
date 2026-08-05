const inr = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

// Amounts are INR rupees (never paise). Rounds to whole rupees for display.
export function formatINR(amount) {
  return inr.format(amount);
}
