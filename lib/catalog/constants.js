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
