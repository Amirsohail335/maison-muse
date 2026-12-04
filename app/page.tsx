import Image from "next/image";
import Link from "next/link";
import { getCatalog } from "@/lib/data";
import { ProductCard } from "@/components/product-card";
import { FadeIn } from "@/components/FadeIn";
import { HeroSection } from "@/components/hero-section";

export default async function HomePage() {
  const { products, categories } = await getCatalog();
  const featured = products.filter((p) => p.featured && p.active).slice(0, 4);
  return (
    <>
      <HeroSection />
      <section className="mx-auto max-w-7xl px-5 py-16 lg:px-8 lg:py-24">
        <FadeIn className="mb-10 flex items-end justify-between"><div><p className="mb-2 text-xs uppercase tracking-[0.2em] text-muted-foreground">Curated for you</p><h2 className="font-serif text-4xl">Shop by mood</h2></div></FadeIn>
        <FadeIn delay={0.1}>
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {categories.map((category) => (
              <Link key={category.slug} href={`/category/${category.slug}`} className="group relative aspect-[3/4] overflow-hidden">
                <Image src={category.image} alt={category.name} fill unoptimized sizes="(max-width: 1024px) 50vw, 25vw" className="object-cover transition duration-700 group-hover:scale-105" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/55 to-transparent" />
                <div className="absolute bottom-5 left-5 text-white"><h3 className="font-serif text-2xl">{category.name}</h3><p className="mt-1 text-xs">{category.description}</p></div>
              </Link>
            ))}
          </div>
        </FadeIn>
      </section>
      <section className="bg-[#f3ede4]">
        <div className="mx-auto max-w-7xl px-5 py-16 lg:px-8 lg:py-24">
          <FadeIn className="mb-10 flex items-end justify-between"><h2 className="font-serif text-4xl">Most loved</h2><Link href="/shop" className="border-b border-foreground pb-1 text-sm">View all</Link></FadeIn>
          <FadeIn delay={0.1}>
            <div className="grid grid-cols-2 gap-x-4 gap-y-10 lg:grid-cols-4">{featured.map((product) => <ProductCard key={product.id} product={product} />)}</div>
          </FadeIn>
        </div>
      </section>
    </>
  );
}
