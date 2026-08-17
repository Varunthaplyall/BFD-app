// lib/catalog/query.js
// Phase 8: added mode/characterType/occasion/gender/ageGroup filters and a
// rental-aware price sort so the same listing pipeline serves both buying and
// renting. Filters combine with AND; multi-valued filters match if any value
// in the product's array is present.
export function filterProducts(
  products,
  {
    category,
    size,
    color,
    minPrice,
    maxPrice,
    mode,
    characterType,
    occasion,
    gender,
    ageGroup,
  } = {}
) {
  return products.filter((product) => {
    if (category && product.category !== category) return false;
    if (size && !product.sizes.includes(size)) return false;
    if (color && !product.colors.includes(color)) return false;
    if (mode === "sale" && !product.fulfillment?.sale) return false;
    if (mode === "rental" && !product.fulfillment?.rental) return false;
    if (characterType && product.characterType !== characterType) return false;
    if (occasion && !product.occasion?.includes(occasion)) return false;
    if (gender && product.gender !== gender) return false;
    if (ageGroup && !product.ageGroup?.includes(ageGroup)) return false;
    // Price filter reads the active mode's price (buy price, or per-day rent).
    const price =
      mode === "rental"
        ? product.rentalPricePerDay ?? product.price
        : product.price;
    if (minPrice != null && price < minPrice) return false;
    if (maxPrice != null && price > maxPrice) return false;
    return true;
  });
}

export function sortProducts(products, sort, mode) {
  const copy = [...products];
  switch (sort) {
    case "price-asc":
    case "price-desc": {
      // When renting, sort by the per-day rental price; otherwise by buy price.
      const field = sort === "price-asc" ? 1 : -1;
      return copy.sort((a, b) => {
        const pa = mode === "rental" ? a.rentalPricePerDay ?? a.price : a.price;
        const pb = mode === "rental" ? b.rentalPricePerDay ?? b.price : b.price;
        return (pa - pb) * field;
      });
    }
    case "newest":
    default:
      return copy.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  }
}

export function paginate(items, page, pageSize) {
  const total = items.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const clamped = Math.min(Math.max(1, page), totalPages);
  const start = (clamped - 1) * pageSize;
  return {
    items: items.slice(start, start + pageSize),
    total,
    page: clamped,
    pageSize,
    totalPages,
  };
}
