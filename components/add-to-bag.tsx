"use client";

import { useState } from "react";
import { normalizeCart, unitPrice } from "@/lib/commerce";
import type { CartItem, Product } from "@/lib/models";
import { Button } from "@/components/ui/button";

export function AddToBag({ product }: { product: Product }) {
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);
  function add() {
    let items: CartItem[] = [];
    try { items = normalizeCart(JSON.parse(localStorage.getItem("maison-bag") ?? "[]")); } catch {}
    const existing = items.find((item) => item.productId === product.id);
    if (existing) existing.quantity = Math.min(product.stock, existing.quantity + quantity);
    else items.push({ productId: product.id, quantity: Math.min(quantity, product.stock) });
    localStorage.setItem("maison-bag", JSON.stringify(items));
    window.dispatchEvent(new Event("maison-bag-change"));
    setAdded(true);
  }
  return (
    <div>
      <div className="mb-6 flex items-center justify-between border-y border-border py-3">
        <span className="text-sm">Quantity</span>
        <div className="flex items-center gap-5"><button onClick={() => setQuantity(Math.max(1, quantity - 1))} aria-label="Decrease quantity">−</button><span>{quantity}</span><button onClick={() => setQuantity(Math.min(product.stock, quantity + 1))} aria-label="Increase quantity">+</button></div>
      </div>
      <Button className="w-full" disabled={product.stock === 0} onClick={add}>{product.stock === 0 ? "Sold out" : added ? "Added to bag" : "Add to bag — ₹" + unitPrice(product)}</Button>
    </div>
  );
}
