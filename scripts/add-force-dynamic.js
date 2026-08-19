// One-off helper: mark storefront/admin pages as force-dynamic so `next build`
// does NOT connect to MongoDB at build time. Safe to re-run (idempotent).
const fs = require("fs");
const path = require("path");

const pages = [
  "app/page.js",
  "app/products/page.js",
  "app/products/[slug]/page.js",
  "app/occasion/[slug]/page.js",
  "app/search/page.js",
  "app/sitemap.js",
  "app/admin/products/page.js",
  "app/admin/products/new/page.js",
  "app/admin/products/[id]/page.js",
  "app/admin/categories/page.js",
];

const exportLine = 'export const dynamic = "force-dynamic";';

let changed = 0;
for (const rel of pages) {
  const f = path.join(__dirname, "..", rel);
  if (!fs.existsSync(f)) {
    console.log("SKIP (missing):", rel);
    continue;
  }
  let s = fs.readFileSync(f, "utf8");
  if (s.includes("export const dynamic")) {
    console.log("already dynamic:", rel);
    continue;
  }
  s = exportLine + "\n\n" + s;
  fs.writeFileSync(f, s);
  changed++;
  console.log("patched:", rel);
}
console.log(`\nDone. ${changed} file(s) changed.`);
