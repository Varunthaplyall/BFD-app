import { getProducts, getFilterFacets } from "@/lib/catalog/products.js";
import { parseCatalogSearchParams } from "@/lib/catalog/params.js";
import ProductGrid from "@/components/ProductGrid.js";
import FilterSidebar from "./_components/FilterSidebar.js";
import SortControl from "./_components/SortControl.js";
import Pagination from "./_components/Pagination.js";

export const metadata = { title: "Shop" };

export default async function ProductsPage({ searchParams }) {
  const current = parseCatalogSearchParams(await searchParams);
  const [facets, products] = await Promise.all([getFilterFacets(), getProducts(current)]);
  const { items, total, page, totalPages } = products;
  const normalized = { ...current, page };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Shop</h1>
        <SortControl current={normalized} />
      </div>
      <div className="flex flex-col gap-8 sm:flex-row">
        <FilterSidebar facets={facets} current={normalized} />
        <div className="flex-1">
          {total === 0 ? (
            <p className="py-16 text-center text-zinc-500">No products match your filters.</p>
          ) : (
            <>
              <ProductGrid products={items} />
              <Pagination current={normalized} totalPages={totalPages} />
            </>
          )}
        </div>
      </div>
    </div>
  );
}
