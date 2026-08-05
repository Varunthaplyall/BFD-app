// lib/catalog/mock-data.js
export const mockCategories = [
  { slug: "t-shirts", name: "T-Shirts", description: "Everyday tees." },
  { slug: "shirts", name: "Shirts", description: "Casual and formal shirts." },
  { slug: "jeans", name: "Jeans", description: "Denim for every fit." },
  { slug: "jackets", name: "Jackets", description: "Layers for the cooler days." },
];

const IMAGES = ["/placeholders/p1.svg", "/placeholders/p2.svg", "/placeholders/p3.svg", "/placeholders/p4.svg"];
const BASE = new Date("2026-01-01T00:00:00.000Z").getTime();
const DAY = 86400000;

// seed: [name, category, price, compareAtPrice|null, variants, isActive?]
// variants: array of [size, color, stock]
const seed = [
  ["Classic Cotton Tee", "t-shirts", 799, 999, [["S", "black", 5], ["M", "black", 12], ["L", "black", 0], ["M", "white", 8]]],
  ["Oversized Tee", "t-shirts", 999, null, [["M", "white", 3], ["L", "white", 6]]],
  ["Graphic Print Tee", "t-shirts", 899, null, [["S", "navy", 0], ["M", "navy", 0], ["L", "navy", 0]]],
  ["Henley Tee", "t-shirts", 1099, 1299, [["M", "olive", 10], ["L", "olive", 4]]],
  ["Formal Shirt", "shirts", 1799, null, [["M", "white", 7], ["L", "white", 2], ["M", "blue", 9]]],
  ["Flannel Shirt", "shirts", 1999, 2499, [["M", "red", 5], ["L", "red", 5]]],
  ["Linen Shirt", "shirts", 2199, null, [["S", "beige", 4], ["M", "beige", 6]]],
  ["Denim Shirt", "shirts", 2099, null, [["M", "blue", 8], ["L", "blue", 3]]],
  ["Slim Fit Jeans", "jeans", 2499, 2999, [["30", "blue", 10], ["32", "blue", 6], ["34", "blue", 0]]],
  ["Straight Jeans", "jeans", 2299, null, [["32", "black", 5], ["34", "black", 7]]],
  ["Distressed Jeans", "jeans", 2699, null, [["30", "grey", 2], ["32", "grey", 4]]],
  ["Bomber Jacket", "jackets", 3499, 3999, [["M", "black", 6], ["L", "black", 3]]],
  ["Denim Jacket", "jackets", 3299, null, [["M", "blue", 5], ["L", "blue", 5]]],
  ["Puffer Jacket", "jackets", 3999, null, [["M", "navy", 4], ["L", "navy", 2]]],
  ["Discontinued Hoodie", "jackets", 1599, null, [["M", "grey", 5]], false],
];

function slugify(name) {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
}

export const mockProducts = seed.map(([name, category, price, compareAtPrice, variantRows, isActive = true], i) => {
  const variants = variantRows.map(([size, color, stock]) => ({ size, color, stock }));
  return {
    id: String(i + 1),
    name,
    slug: slugify(name),
    description: `${name} - a wardrobe staple in a comfortable, durable fabric.`,
    price,
    ...(compareAtPrice ? { compareAtPrice } : {}),
    category,
    variants,
    sizes: [...new Set(variants.map((v) => v.size))],
    colors: [...new Set(variants.map((v) => v.color))],
    images: [IMAGES[i % IMAGES.length]],
    isActive,
    createdAt: new Date(BASE + i * DAY).toISOString(),
  };
});
