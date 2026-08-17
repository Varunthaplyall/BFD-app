// app/robots.js
// Allow crawlers on the public storefront; block authenticated and admin areas.
import { SITE_URL } from "@/lib/site.js";

export default function robots() {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/admin", "/account", "/cart", "/checkout", "/api"],
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
