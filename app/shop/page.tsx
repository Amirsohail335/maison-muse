import { getCatalog } from "@/lib/data";
import { ProductCard } from "@/components/product-card";

export const metadata = { title: "Shop" };

export default async function ShopPage({ searchParams }: { searchParams: Promise<{ q?: string; category?: string; sort?: string }> }) {
  const [{ products, categories }, params] = await Promise.all([getCatalog(), searchParams]);
  const query = params.q?.trim().toLowerCase() ?? "";
  const category = params.category ?? "";
  const sort = params.sort ?? "featured";
  const filtered = products.filter((product) => product.active &&
    (!category || product.category_slug === category) &&
    (!query || `${product.name} ${product.description} ${product.category_slug}`.toLowerCase().includes(query)));
  if (sort === "price-low") filtered.sort((a, b) => (a.discount_price ?? a.price) - (b.discount_price ?? b.price));
  if (sort === "price-high") filtered.sort((a, b) => (b.discount_price ?? b.price) - (a.discount_price ?? a.price));
  if (sort === "newest") filtered.sort((a, b) => b.created_at.localeCompare(a.created_at));
  if (sort === "featured") filtered.sort((a, b) => Number(b.featured) - Number(a.featured));
  return (
    <section className="mx-auto max-w-7xl px-5 py-14 lg:px-8 lg:py-20">
      <p className="mb-2 text-xs uppercase tracking-[0.2em] text-muted-foreground">All pieces</p>
      <h1 className="font-serif text-5xl">The collection</h1>
      <form className="mt-8 grid gap-3 border-y border-border py-5 sm:grid-cols-[1fr_200px_180px_auto]">
        <input name="q" type="search" defaultValue={params.q} placeholder="Search products" className="h-11 border border-border bg-white px-3 text-sm outline-none focus:ring-2 focus:ring-ring" />
        <select name="category" defaultValue={category} className="h-11 border border-border bg-white px-3 text-sm"><option value="">All categories</option>{categories.map((item) => <option key={item.slug} value={item.slug}>{item.name}</option>)}</select>
        <select name="sort" defaultValue={sort} className="h-11 border border-border bg-white px-3 text-sm"><option value="featured">Featured</option><option value="newest">Newest</option><option value="price-low">Price: low to high</option><option value="price-high">Price: high to low</option></select>
        <button className="h-11 bg-primary px-5 text-sm text-white">Apply</button>
      </form>
      <div className="mt-12 grid grid-cols-2 gap-x-4 gap-y-10 lg:grid-cols-4">
        {filtered.map((product) => <ProductCard key={product.id} product={product} />)}
      </div>
      {!filtered.length && <p className="mt-12 text-muted-foreground">No products match your search. Try another term or category.</p>}
    </section>
  );
}
