import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { getCatalog } from "@/lib/data";
import { unitPrice } from "@/lib/commerce";
import { AddToBag } from "@/components/add-to-bag";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const { products } = await getCatalog();
  const product = products.find((item) => item.slug === slug);
  return { title: product?.name ?? "Product" };
}

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { products } = await getCatalog();
  const product = products.find((item) => item.slug === slug && item.active);
  if (!product) notFound();
  return (
    <section className="mx-auto grid max-w-7xl gap-10 px-5 py-10 lg:grid-cols-[1.1fr_.9fr] lg:px-8 lg:py-16">
      <div className="grid gap-3 sm:grid-cols-2">
        {product.images.length ? product.images.map((image, index) => <div key={`${image}-${index}`} className="relative aspect-[4/5] overflow-hidden bg-muted"><Image src={image} alt={`${product.name} ${index + 1}`} fill unoptimized sizes="(max-width: 1024px) 50vw, 40vw" className="object-cover" /></div>) : <div className="flex aspect-[4/5] items-center justify-center bg-muted text-sm text-muted-foreground">Image unavailable</div>}
      </div>
      <div className="lg:sticky lg:top-32 lg:self-start lg:px-8">
        <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground">{product.category_slug}</p>
        <h1 className="mt-3 font-serif text-4xl sm:text-5xl">{product.name}</h1>
        <p className="mt-5 font-serif text-xl">{product.discount_price && <span className="mr-3 text-base text-muted-foreground line-through">₹{product.price}</span>}₹{unitPrice(product)}</p>
        <div className="mt-8 space-y-4 text-sm leading-7 text-muted-foreground">{product.description.split("\n\n").map((paragraph) => <p key={paragraph}>{paragraph}</p>)}</div>
        <div className="mt-8"><AddToBag product={product} /></div>
        {product.stock > 0 && product.stock <= 5 && <p className="mt-4 text-sm text-primary">Only {product.stock} left</p>}
      </div>
    </section>
  );
}
