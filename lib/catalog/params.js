import { SORT_VALUES, DEFAULT_SORT, FULFILLMENT_MODES, CHARACTER_TYPES, OCCASIONS, GENDERS, AGE_GROUPS } from "./constants.js";

const first = (v) => (Array.isArray(v) ? v[0] : v);

const STR_ENUM = {
  mode: FULFILLMENT_MODES,
  characterType: CHARACTER_TYPES,
  occasion: OCCASIONS,
  gender: GENDERS,
  ageGroup: AGE_GROUPS,
};

function toPrice(v) {
  const s = first(v);
  if (typeof s !== "string" || s.trim() === "") return undefined;
  const n = Number(s);
  return Number.isFinite(n) && n >= 0 ? n : undefined;
}

function toStr(v) {
  const s = first(v);
  return typeof s === "string" && s.length > 0 ? s : undefined;
}

// Validate against a controlled vocabulary; returns the value only if it's a
// known member, else undefined (unknown values are ignored rather than stored).
function toEnum(key, v) {
  const value = toStr(v);
  if (!value) return undefined;
  const allowed = STR_ENUM[key].map((o) => o.value);
  return allowed.includes(value) ? value : undefined;
}

export function parseCatalogSearchParams(searchParams = {}) {
  const sortRaw = first(searchParams.sort);
  const pageRaw = parseInt(first(searchParams.page), 10);
  const result = {
    category: toStr(searchParams.category),
    size: toStr(searchParams.size),
    color: toStr(searchParams.color),
    minPrice: toPrice(searchParams.minPrice),
    maxPrice: toPrice(searchParams.maxPrice),
    mode: toEnum("mode", searchParams.mode),
    characterType: toEnum("characterType", searchParams.characterType),
    occasion: toEnum("occasion", searchParams.occasion),
    gender: toEnum("gender", searchParams.gender),
    ageGroup: toEnum("ageGroup", searchParams.ageGroup),
    sort: SORT_VALUES.includes(sortRaw) ? sortRaw : DEFAULT_SORT,
    page: Number.isInteger(pageRaw) && pageRaw >= 1 ? pageRaw : 1,
  };
  // Drop undefined keys so equality checks and query building stay clean.
  Object.keys(result).forEach((k) => result[k] === undefined && delete result[k]);
  return result;
}

const FACET_KEYS = [
  "category", "size", "color", "minPrice", "maxPrice",
  "mode", "characterType", "occasion", "gender", "ageGroup", "sort",
];

export function buildCatalogQuery(current, updates) {
  const merged = { ...current, ...updates };
  if (!("page" in updates)) merged.page = 1;

  const sp = new URLSearchParams();
  for (const key of FACET_KEYS) {
    const value = merged[key];
    if (value == null || value === "") continue;
    if (key === "sort" && value === DEFAULT_SORT) continue;
    sp.set(key, String(value));
  }
  if (merged.page && merged.page !== 1) sp.set("page", String(merged.page));
  return sp.toString();
}
