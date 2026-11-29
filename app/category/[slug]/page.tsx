import { notFound } from "next/navigation";
import { getCatalog } from "@/lib/data";
import { ProductCard } from "@/components/product-card";

export default async function CategoryPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { categories, products } = await getCatalog();
  const category = categories.find((item) => item.slug === slug);
  if (!category) notFound();
  const matches = products.filter((p) => p.category_slug === slug && p.active);
  return (
    <section className="mx-auto max-w-7xl px-5 py-14 lg:px-8 lg:py-20">
      <p className="mb-2 text-xs uppercase tracking-[0.2em] text-muted-foreground">{category.description}</p>
      <h1 className="font-serif text-5xl">{category.name}</h1>
      {matches.length ? <div className="mt-12 grid grid-cols-2 gap-x-4 gap-y-10 lg:grid-cols-4">{matches.map((product) => <ProductCard key={product.id} product={product} />)}</div> :
        <p className="mt-12 text-muted-foreground">New pieces are coming soon.</p>}
    </section>
  );
}

