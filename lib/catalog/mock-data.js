// lib/catalog/mock-data.js
// Balaji Fancy Dress seed dataset (Phase 8). Replaces the generic clothing
// seed with costumes that exercise every business mode: sale, rental, and
// sale+rental. Categories use the three kinds (category / character / occasion)
// so the discovery sections in later phases have real data.
//
// variant rows: [size, color, stock, rentalStock]  (stock = buy pool,
// rentalStock = rental pool; 0 means that mode is unavailable for the variant).

export const mockCategories = [
  // Character taxonomy (search + "Characters" discovery)
  { slug: "krishna", name: "Krishna", description: "Little Krishna & Radha sets.", kind: "character" },
  { slug: "superhero", name: "Superheroes", description: "Spider-Man, Superman & more.", kind: "character" },
  { slug: "police", name: "Police", description: "Police & army uniforms.", kind: "character" },
  { slug: "hanuman", name: "Hanuman", description: "Devotional Hanuman costumes.", kind: "character" },

  // Occasion taxonomy ("What are you dressing up for?")
  { slug: "school", name: "School", description: "School fancy-dress competitions.", kind: "occasion" },
  { slug: "janmashtami", name: "Janmashtami", description: "Krishna Janmashtami.", kind: "occasion" },
  { slug: "independence-day", name: "Independence Day", description: "August 15 functions.", kind: "occasion" },
  { slug: "festival", name: "Festival", description: "Diwali, Ram Leela & more.", kind: "occasion" },
];

const IMAGES = ["/placeholders/p1.svg", "/placeholders/p2.svg", "/placeholders/p3.svg", "/placeholders/p4.svg"];

// Real generated product photos, keyed by slug (fallback to placeholder SVG).
const PRODUCT_IMAGES = {
  "little-krishna-costume": "/images/little-krishna-costume.png",
  "radha-costume": "/images/radha-costume.png",
  "spider-man-costume": "/images/spider-man-costume.png",
  "superman-costume": "/images/superman-costume.png",
  "police-uniform-costume": "/images/police-uniform-costume.png",
  "army-soldier-costume": "/images/army-soldier-costume.png",
  "hanuman-costume": "/images/hanuman-costume.png",
  "freedom-fighter-netaji-costume": "/images/freedom-fighter-netaji-costume.png",
  "doctor-costume-set": "/images/doctor-costume-set.png",
  "princess-gown-disney-style": "/images/princess-gown.png",
  "bunny-animal-costume": "/images/bunny-animal-costume.png",
  "rabindranath-tagore-costume": "/images/rabindranath-tagore-costume.png",
  "maharaja-costume": "/images/maharaja-costume.png",
  "rani-costume": "/images/rani-costume.png",
  "clown-costume": "/images/clown-costume.png",
  "krishna-mukut-crown": "/images/krishna-mukut-crown.png",
};

// The storefront occasions (seed-occasions.js) use these slugs. Map the older
// per-product occasion tags onto them so every occasion page is populated.
const OCCASION_REMAP = {
  school: "school-function",
  "janmashtami": "navratri",
  festival: "diwali",
  party: "themed-party",
  "annual-function": "school-function",
  cultural: "themed-party",
  "independence-day": "school-function",
  "republic-day": "school-function",
};
function remapOccasions(list = []) {
  const out = new Set();
  for (const tag of list) {
    const mapped = OCCASION_REMAP[tag] || tag;
    if (["navratri", "diwali", "school-function", "halloween", "birthday", "themed-party"].includes(mapped)) {
      out.add(mapped);
    }
  }
  return [...out];
}
const BASE = new Date("2026-01-01T00:00:00.000Z").getTime();
const DAY = 86400000;

// seed: [name, categorySlug, price, compareAtPrice|null, fulfillment,
//        rentalPricePerDay|null, securityDeposit|null, characterType|null,
//        occasion[], gender, ageGroup[], material, includedItems[], badges[],
//        variants, customAvailable?, isActive?]
//
// fulfillment: { sale, rental }
const seed = [
  [
    "Little Krishna Costume", "krishna", 899, 1099,
    { sale: true, rental: true }, 299, 500, "mythological",
    ["school", "janmashtami", "festival"], "boys", ["4-6", "7-10"],
    "Satin & polyester", ["Flute", "Mukut", "Angvastram"], ["new", "rental"],
    [["4-6", "yellow", 5, 3], ["7-10", "yellow", 8, 4]], false,
  ],
  [
    "Radha Costume", "krishna", 999, null,
    { sale: true, rental: true }, 349, 500, "mythological",
    ["school", "janmashtami", "festival"], "girls", ["4-6", "7-10"],
    "Satin & net", ["Mukut", "Dupatta"], ["popular", "rental"],
    [["4-6", "pink", 4, 2], ["7-10", "pink", 6, 3]], false,
  ],
  [
    "Spider-Man Costume", "superhero", 1299, 1499,
    { sale: true, rental: true }, 399, 600, "superhero",
    ["party", "school"], "boys", ["4-6", "7-10", "teen"],
    "Polyester spandex", ["Mask", "Web shooter"], ["bestseller", "rental"],
    [["4-6", "red", 6, 3], ["7-10", "red", 9, 5], ["teen", "red", 3, 2]], false,
  ],
  [
    "Superman Costume", "superhero", 1199, null,
    { sale: true, rental: true }, 399, 600, "superhero",
    ["party", "school"], "boys", ["7-10", "teen"],
    "Polyester spandex", ["Cape"], ["rental"],
    [["7-10", "blue", 5, 2], ["teen", "blue", 4, 2]], false,
  ],
  [
    "Police Uniform Costume", "police", 799, 999,
    { sale: true, rental: true }, 299, 500, "profession",
    ["school", "party"], "boys", ["4-6", "7-10", "adult"],
    "Cotton twill", ["Cap", "Badge", "Belt"], ["rental"],
    [["4-6", "khaki", 7, 4], ["7-10", "khaki", 10, 5], ["adult", "khaki", 4, 2]], false,
  ],
  [
    "Army Soldier Costume", "police", 899, null,
    { sale: true, rental: true }, 299, 500, "profession",
    ["school", "party"], "boys", ["7-10", "adult"],
    "Cotton twill", ["Cap", "Toy rifle"], ["rental"],
    [["7-10", "olive", 6, 3], ["adult", "olive", 3, 1]], false,
  ],
  [
    "Hanuman Costume", "hanuman", 1099, 1299,
    { sale: true, rental: true }, 399, 600, "mythological",
    ["festival", "school"], "boys", ["7-10", "adult"],
    "Satin & fur", ["Mukut", "Gada"], ["rental"],
    [["7-10", "orange", 4, 2], ["adult", "orange", 3, 1]], false,
  ],
  [
    "Freedom Fighter (Netaji) Costume", "independence-day", 949, null,
    { sale: true, rental: true }, 349, 500, "freedom-fighter",
    ["independence-day", "republic-day", "school"], "boys", ["7-10", "adult"],
    "Cotton", ["Cap"], ["rental"],
    [["7-10", "khaki", 5, 3], ["adult", "khaki", 2, 1]], false,
  ],
  [
    "Doctor Costume Set", "kids", 699, 849,
    { sale: true, rental: false }, null, null, "profession",
    ["school", "party"], "unisex", ["4-6", "7-10"],
    "Polyester", ["Stethoscope", "Coat"], ["sale"],
    [["4-6", "white", 8, 0], ["7-10", "white", 10, 0]], false,
  ],
  [
    "Princess Gown (Disney-style)", "girls", 1399, 1599,
    { sale: true, rental: true }, 499, 700, "cartoon",
    ["party", "annual-function"], "girls", ["4-6", "7-10"],
    "Tulle & satin", ["Tiara"], ["bestseller", "rental"],
    [["4-6", "blue", 5, 2], ["7-10", "blue", 6, 3]], false,
  ],
  [
    "Bunny Animal Costume", "kids", 599, 699,
    { sale: true, rental: true }, 249, 400, "animal",
    ["party", "school"], "unisex", ["4-6", "7-10"],
    "Fleece", ["Headband", "Tail"], ["rental"],
    [["4-6", "white", 9, 4], ["7-10", "white", 11, 5]], false,
  ],
  [
    "Rabindranath Tagore Costume", "adults", 1499, null,
    { sale: true, rental: true }, 599, 800, "historical",
    ["cultural", "annual-function"], "men", ["adult"],
    "Cotton & silk", ["Wig", "Glasses"], ["limited", "rental"],
    [["adult", "white", 3, 1]], false,
  ],
  [
    "Maharaja Costume", "adults", 1799, 1999,
    { sale: true, rental: true }, 699, 900, "historical",
    ["cultural", "festival", "party"], "men", ["adult"],
    "Velvet & brocade", ["Pagdi", "Sword"], ["rental"],
    [["adult", "maroon", 4, 2]], false,
  ],
  [
    "Rani Costume", "adults", 1699, null,
    { sale: true, rental: true }, 699, 900, "historical",
    ["cultural", "festival", "party"], "women", ["adult"],
    "Velvet & brocade", ["Jewellery set"], ["rental"],
    [["adult", "red", 4, 2]], false,
  ],
  [
    "Clown Costume", "kids", 649, null,
    { sale: true, rental: true }, 249, 400, "cartoon",
    ["party", "school"], "unisex", ["4-6", "7-10", "teen"],
    "Polyester", ["Red nose", "Wig"], ["popular", "rental"],
    [["4-6", "multi", 7, 3], ["7-10", "multi", 8, 4], ["teen", "multi", 3, 1]], false,
  ],
  // Accessories-only line (no rental, buy only).
  [
    "Krishna Mukut (Crown)", "accessories", 199, 249,
    { sale: true, rental: false }, null, null, null,
    ["janmashtami", "festival"], "unisex", ["4-6", "7-10", "adult"],
    "Metal & beads", [], ["sale"],
    [["4-6", "gold", 12, 0], ["7-10", "gold", 14, 0], ["adult", "gold", 10, 0]], false,
  ],
];

function slugify(name) {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
}

export const mockProducts = seed.map(
  (
    [
      name, category, price, compareAtPrice, fulfillment, rentalPricePerDay,
      securityDeposit, characterType, occasion, gender, ageGroup, material,
      includedItems, badges, variantRows, customAvailable = false, isActive = true,
    ],
    i
  ) => {
    const variants = variantRows.map(([size, color, stock, rentalStock]) => ({
      size, color, stock, rentalStock,
    }));
    const slug = slugify(name);
    return {
      id: String(i + 1),
      name,
      slug,
      description: `${name} — made by Balaji Fancy Dress with attention to detail, perfect for the occasion.`,
      price,
      ...(compareAtPrice ? { compareAtPrice } : {}),
      category,
      fulfillment,
      ...(fulfillment.rental ? { rentalPricePerDay, securityDeposit } : {}),
      customAvailable,
      characterType,
      occasion: remapOccasions(occasion),
      gender,
      ageGroup,
      material,
      includedItems,
      badges,
      variants,
      sizes: [...new Set(variants.map((v) => v.size))],
      colors: [...new Set(variants.map((v) => v.color))],
      images: [PRODUCT_IMAGES[slug] || IMAGES[i % IMAGES.length]],
      isActive,
      createdAt: new Date(BASE + i * DAY).toISOString(),
    };
  }
);
