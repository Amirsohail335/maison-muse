"use client";

import Image from "next/image";
import Link from "next/link";
import type { Product } from "@/lib/models";
import { unitPrice } from "@/lib/commerce";

export function ProductCard({ product }: { product: Product }) {
  const price = unitPrice(product);
  return (
    <article className="group">
      <Link href={`/product/${product.slug}`} className="relative block aspect-[4/5] overflow-hidden bg-muted">
        {product.images[0] ? (
          <Image src={product.images[0]} alt={product.name} fill unoptimized sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw" className="object-cover transition duration-700 group-hover:scale-[1.03]" />
        ) : <div className="h-full" />}
        {product.stock === 0 && <span className="absolute left-3 top-3 bg-white px-3 py-1 text-xs">Sold out</span>}
        {product.discount_price && <span className="absolute right-3 top-3 bg-primary px-3 py-1 text-xs text-white">Sale</span>}
      </Link>
      <div className="pt-4">
        <Link href={`/product/${product.slug}`}><h3 className="font-serif text-lg">{product.name}</h3></Link>
        <p className="mt-1 text-sm">
          {product.discount_price && <span className="mr-2 text-muted-foreground line-through">₹{product.price}</span>}
          <span>₹{price}</span>
        </p>
      </div>
    </article>
  );
}
