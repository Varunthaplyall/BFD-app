// lib/site.js
export const SITE_NAME = "Balaji Fancy Dress";
export const SITE_TAGLINE = "Rent or buy costumes for every celebration — made to order in India.";
export const SITE_URL = (process.env.SITE_URL || "http://localhost:3000").replace(/\/$/, "");

// Occasions surfaced across the storefront (Phase 15). These map to the product
// `occasion` facet so occasion landing pages and the homepage can filter the
// catalog without a bespoke data source.
export const OCCASIONS = [
  { slug: "navratri", name: "Navratri & Garba", blurb: "Dandiya ready — vibrant ghagra chaniya and Krishna sets." },
  { slug: "diwali", name: "Diwali", blurb: "Festive ethnic wear for the season of lights." },
  { slug: "school-function", name: "School Functions", blurb: "Annual day, fancy dress competitions and more." },
  { slug: "halloween", name: "Halloween", blurb: "Spooky, fun costumes for parties and trick-or-treat." },
  { slug: "birthday", name: "Birthday Parties", blurb: "Themed costumes for the star of the day." },
  { slug: "themed-party", name: "Themed Parties", blurb: "Bollywood, retro, superhero — you name it." },
];

export function getOccasion(slug) {
  return OCCASIONS.find((o) => o.slug === slug);
}
