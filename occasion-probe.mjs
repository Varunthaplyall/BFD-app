import { getOccasions } from "./lib/catalog/categories.js";
try {
  const o = await getOccasions();
  console.log("total:", o.length);
  o.forEach((x) => console.log(JSON.stringify({ slug: x.slug || "(missing)", name: x.name, image: x.image || "(missing)" })));
  const slugs = o.map(x => x.slug);
  const dups = slugs.filter((s, i) => slugs.indexOf(s) !== i);
  console.log("duplicate slugs:", new Set(dups));
} catch (e) {
  console.error("ERROR", e.message);
}
