// lib/site.js
export const SITE_NAME = "Clothing Store";
export const SITE_TAGLINE = "Everyday styles, delivered across India.";
// Canonical base URL for sitemap/metadata. Override with SITE_URL in prod
// (Phase 8 / launch prep). Defaults to localhost for dev.
export const SITE_URL = (process.env.SITE_URL || "http://localhost:3000").replace(/\/$/, "");
