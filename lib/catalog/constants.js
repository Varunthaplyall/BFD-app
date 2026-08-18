// lib/catalog/constants.js
export const PAGE_SIZE = 12;
export const DEFAULT_SORT = "newest";
export const LOW_STOCK_THRESHOLD = 5;

export const SORT_OPTIONS = [
  { value: "newest", label: "Newest" },
  { value: "price-asc", label: "Price: Low to High" },
  { value: "price-desc", label: "Price: High to Low" },
];

export const SORT_VALUES = SORT_OPTIONS.map((o) => o.value);

// --- Phase 8: controlled vocabularies for the fancy-dress catalog ---
// Used by filters, seed data, and admin forms. Keep these as the single source
// of truth so the UI and DB never drift.

// Fulfillment modes (product.fulfillment).
export const FULFILLMENT_MODES = [
  { value: "sale", label: "Buy" },
  { value: "rental", label: "Rent" },
];

// Target audiences / shopper segments.
export const GENDERS = [
  { value: "kids", label: "Kids" },
  { value: "boys", label: "Boys" },
  { value: "girls", label: "Girls" },
  { value: "men", label: "Men" },
  { value: "women", label: "Women" },
  { value: "unisex", label: "Unisex" },
];

// Character archetypes (product.characterType).
export const CHARACTER_TYPES = [
  { value: "mythological", label: "Mythological" },
  { value: "superhero", label: "Superhero" },
  { value: "cartoon", label: "Cartoon" },
  { value: "historical", label: "Historical" },
  { value: "freedom-fighter", label: "Freedom Fighter" },
  { value: "profession", label: "Profession" },
  { value: "animal", label: "Animal" },
  { value: "traditional", label: "Traditional" },
  { value: "fantasy", label: "Fantasy" },
];

// Occasions a costume is worn for (product.occasion).
export const OCCASIONS = [
  { value: "school", label: "School" },
  { value: "annual-function", label: "Annual Function" },
  { value: "cultural", label: "Cultural Event" },
  { value: "dance", label: "Dance Performance" },
  { value: "festival", label: "Festival" },
  { value: "party", label: "Theme Party" },
  { value: "theatre", label: "Theatre" },
  { value: "independence-day", label: "Independence Day" },
  { value: "republic-day", label: "Republic Day" },
  { value: "janmashtami", label: "Janmashtami" },
  { value: "diwali", label: "Diwali" },
  { value: "halloween", label: "Halloween" },
];

// Age bands (product.ageGroup). Ordered for display.
export const AGE_GROUPS = [
  { value: "1-3", label: "1–3 years" },
  { value: "4-6", label: "4–6 years" },
  { value: "7-10", label: "7–10 years" },
  { value: "11-14", label: "11–14 years" },
  { value: "teen", label: "Teen" },
  { value: "adult", label: "Adult" },
];

// Display badges (product.badges).
export const BADGES = [
  { value: "new", label: "New" },
  { value: "bestseller", label: "Bestseller" },
  { value: "popular", label: "Popular" },
  { value: "rental", label: "Rental" },
  { value: "sale", label: "Sale" },
  { value: "limited", label: "Limited Stock" },
];

// Category kinds (Category.kind).
export const CATEGORY_KINDS = [
  { value: "category", label: "Category" },
  { value: "character", label: "Character" },
  { value: "occasion", label: "Occasion" },
];

// Human-readable label lookup for any facet value across the controlled
// vocabularies. Used by the filter sidebar / chips to render "Kids" not "kids".
const LABEL_MAP = [
  ...FULFILLMENT_MODES,
  ...GENDERS,
  ...CHARACTER_TYPES,
  ...OCCASIONS,
  ...AGE_GROUPS,
  ...BADGES,
].reduce((acc, o) => {
  acc[o.value] = o.label;
  return acc;
}, {});

export function facetLabel(value) {
  return LABEL_MAP[value] ?? value;
}
