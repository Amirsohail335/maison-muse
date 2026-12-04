"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { reconcileCart, totals, unitPrice } from "@/lib/commerce";
import type { CartItem, Product, Settings } from "@/lib/models";
import { Button } from "@/components/ui/button";

export function BagView({ products, settings, signedIn }: { products: Product[]; settings: Settings; signedIn: boolean }) {
  const [items, setItems] = useState<CartItem[]>([]);
  useEffect(() => {
    let restored: CartItem[] = [];
    try { restored = reconcileCart(JSON.parse(localStorage.getItem("maison-bag") ?? "[]"), products); } catch { restored = []; }
    setItems(restored);
    localStorage.setItem("maison-bag", JSON.stringify(restored));
    window.dispatchEvent(new Event("maison-bag-change"));
  }, [products]);
  function save(next: CartItem[]) {
    setItems(next);
    localStorage.setItem("maison-bag", JSON.stringify(next));
    window.dispatchEvent(new Event("maison-bag-change"));
  }
  const lines = items.map((item) => ({ item, product: products.find((p) => p.id === item.productId) })).filter((line) => line.product);
  const amount = totals(items, products, settings);
  if (!lines.length) return <section className="mx-auto max-w-xl px-5 py-24 text-center"><h1 className="font-serif text-5xl">Your bag is empty</h1><p className="mt-4 text-muted-foreground">Find something lovely for the everyday.</p><Button asChild className="mt-8"><Link href="/shop">Continue shopping</Link></Button></section>;
  return (
    <section className="mx-auto grid max-w-7xl gap-12 px-5 py-12 lg:grid-cols-[1fr_360px] lg:px-8">
      <div><p className="text-xs uppercase tracking-[0.2em] text-muted-foreground">Shopping bag</p><h1 className="mt-2 font-serif text-4xl">Your selections</h1>
        <div className="mt-8 divide-y divide-border border-y border-border">{lines.map(({ item, product }) => product && (
          <div key={item.productId} className="flex gap-5 py-5">
            <Link href={`/product/${product.slug}`} className="relative flex h-32 w-24 shrink-0 items-center justify-center overflow-hidden bg-muted">{product.images[0] ? <Image src={product.images[0]} alt={product.name} fill unoptimized sizes="96px" className="object-cover" /> : <span className="px-2 text-center text-xs text-muted-foreground">Image unavailable</span>}</Link>
            <div className="flex flex-1 flex-col"><Link href={`/product/${product.slug}`} className="font-serif text-xl">{product.name}</Link><p className="mt-2 text-sm">₹{unitPrice(product)}</p>
              <div className="mt-auto flex items-center justify-between"><div className="flex items-center gap-4 text-sm"><button aria-label={`Decrease ${product.name} quantity`} onClick={() => save(items.map((i) => i.productId === item.productId ? { ...i, quantity: i.quantity - 1 } : i).filter((i) => i.quantity > 0))}>−</button><span>{item.quantity}</span><button aria-label={`Increase ${product.name} quantity`} disabled={item.quantity >= Math.min(product.stock, 99)} onClick={() => save(items.map((i) => i.productId === item.productId ? { ...i, quantity: Math.min(i.quantity + 1, product.stock, 99) } : i))}>+</button></div><button className="text-xs underline" onClick={() => save(items.filter((i) => i.productId !== item.productId))}>Remove</button></div>
            </div>
          </div>
        ))}</div>
      </div>
      <aside className="h-fit border border-border bg-white p-6"><h2 className="font-serif text-2xl">Order summary</h2><div className="mt-6 space-y-3 text-sm"><div className="flex justify-between"><span>Subtotal</span><span>₹{amount.subtotal}</span></div><div className="flex justify-between"><span>Delivery</span><span>{amount.delivery === 0 ? "Free" : `₹${amount.delivery}`}</span></div><div className="mt-4 flex justify-between border-t border-border pt-4 font-medium"><span>Total</span><span>₹{amount.total}</span></div></div>
        {amount.subtotal < settings.free_delivery_threshold && <p className="mt-5 text-xs text-muted-foreground">Add ₹{settings.free_delivery_threshold - amount.subtotal} for free delivery.</p>}
        <Button asChild className="mt-6 w-full"><Link href={signedIn ? "/checkout" : "/login?next=/checkout"}>{signedIn ? "Proceed to checkout" : "Sign in to checkout"}</Link></Button>
      </aside>
    </section>
  );
}
