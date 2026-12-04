"use client";

import Image from "next/image";
import Link from "next/link";
import { motion } from "motion/react";
import { Heart } from "lucide-react";
import { useState } from "react";
import type { Product } from "@/lib/models";
import { unitPrice } from "@/lib/commerce";
import { AddToBag } from "@/components/add-to-bag";

export function ProductCard({ product }: { product: Product }) {
  const [liked, setLiked] = useState(false);
  const price = unitPrice(product);
  const discount = product.discount_price !== null && product.price > 0
    ? Math.min(100, Math.max(0, Math.round((1 - product.discount_price / product.price) * 100)))
    : 0;

  return (
    <motion.article
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{ duration: 0.5 }}
      className="group"
    >
      <div className="relative aspect-[4/5] overflow-hidden bg-muted">
        <Link href={`/product/${product.slug}`} className="absolute inset-0 block overflow-hidden">
          {product.images[0] ? (
            <motion.div
              whileHover={{ scale: 1.06 }}
              transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
              className="absolute inset-0"
            >
              <Image
                src={product.images[0]}
                alt={product.name}
                fill
                unoptimized
                sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
                className="object-cover"
              />
            </motion.div>
          ) : <div className="h-full" />}
          {product.stock === 0 && <span className="absolute left-3 top-3 z-10 bg-white px-3 py-1 text-xs">Sold out</span>}
          {discount > 0 && <span className="absolute right-3 top-3 z-10 bg-primary px-3 py-1 text-xs text-white">{discount}% off</span>}
        </Link>
        <motion.button
          type="button"
          whileTap={{ scale: 0.75 }}
          transition={{ type: "spring", stiffness: 500, damping: 20 }}
          onClick={() => setLiked((current) => !current)}
          aria-label={liked ? `Remove ${product.name} from wishlist` : `Add ${product.name} to wishlist`}
          aria-pressed={liked}
          className="absolute right-3 top-3 z-20 rounded-full bg-white/80 p-2 text-stone-700 backdrop-blur-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          <Heart
            aria-hidden="true"
            className={`h-4 w-4 transition-colors ${liked ? "fill-rose-600 text-rose-600" : ""}`}
          />
        </motion.button>
        <div className="absolute inset-x-0 bottom-0 z-10 translate-y-0 p-3 opacity-100 transition-all duration-300 sm:translate-y-full sm:opacity-0 sm:group-hover:translate-y-0 sm:group-hover:opacity-100 sm:group-focus-within:translate-y-0 sm:group-focus-within:opacity-100">
          <AddToBag product={product} quickAdd />
        </div>
      </div>
      <div className="pt-4">
        <Link href={`/product/${product.slug}`}><h3 className="font-serif text-lg">{product.name}</h3></Link>
        <p className="mt-1 text-sm">
          {product.discount_price && <span className="mr-2 text-muted-foreground line-through">₹{product.price}</span>}
          <span>₹{price}</span>
        </p>
      </div>
    </motion.article>
  );
}
