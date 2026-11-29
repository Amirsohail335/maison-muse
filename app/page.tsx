import Image from "next/image";
import Link from "next/link";
import { getCatalog } from "@/lib/data";
import { ProductCard } from "@/components/product-card";
import { Button } from "@/components/ui/button";

export default async function HomePage() {
  const { products, categories } = await getCatalog();
  const featured = products.filter((p) => p.featured && p.active).slice(0, 4);
  return (
    <>
      <section className="relative min-h-[520px] overflow-hidden sm:min-h-[620px]">
        <Image src="https://images.unsplash.com/photo-1490481651871-ab68de25d43d?auto=format&fit=crop&w=1800&q=90" alt="Woman in timeless clothing" fill priority sizes="100vw" className="object-cover" />
        <div className="absolute inset-0 bg-black/25" />
        <div className="absolute bottom-12 left-5 max-w-lg text-white sm:bottom-20 sm:left-12 lg:left-[8%]">
          <p className="mb-4 text-xs uppercase tracking-[0.28em]">New everyday collection</p>
          <h1 className="font-serif text-5xl leading-none sm:text-7xl">Made for<br />the in-between.</h1>
          <Button asChild className="mt-8 bg-white text-foreground hover:bg-white/90"><Link href="/shop">Explore the collection</Link></Button>
        </div>
      </section>
      <section className="mx-auto max-w-7xl px-5 py-16 lg:px-8 lg:py-24">
        <div className="mb-10 flex items-end justify-between"><div><p className="mb-2 text-xs uppercase tracking-[0.2em] text-muted-foreground">Curated for you</p><h2 className="font-serif text-4xl">Shop by mood</h2></div></div>
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {categories.map((category) => (
            <Link key={category.slug} href={`/category/${category.slug}`} className="group relative aspect-[3/4] overflow-hidden">
              <Image src={category.image} alt={category.name} fill unoptimized sizes="(max-width: 1024px) 50vw, 25vw" className="object-cover transition duration-700 group-hover:scale-105" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/55 to-transparent" />
              <div className="absolute bottom-5 left-5 text-white"><h3 className="font-serif text-2xl">{category.name}</h3><p className="mt-1 text-xs">{category.description}</p></div>
            </Link>
          ))}
        </div>
      </section>
      <section className="bg-[#f3ede4]">
        <div className="mx-auto max-w-7xl px-5 py-16 lg:px-8 lg:py-24">
          <div className="mb-10 flex items-end justify-between"><h2 className="font-serif text-4xl">Most loved</h2><Link href="/shop" className="border-b border-foreground pb-1 text-sm">View all</Link></div>
          <div className="grid grid-cols-2 gap-x-4 gap-y-10 lg:grid-cols-4">{featured.map((product) => <ProductCard key={product.id} product={product} />)}</div>
        </div>
      </section>
    </>
  );
}
