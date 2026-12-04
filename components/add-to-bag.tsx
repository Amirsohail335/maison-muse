"use client";

import { useEffect, useState } from "react";
import { normalizeCart, unitPrice } from "@/lib/commerce";
import type { CartItem, Product } from "@/lib/models";
import { Button } from "@/components/ui/button";
import { motion } from "motion/react";
import { ShoppingBag } from "lucide-react";

export function AddToBag({ product, quickAdd = false }: { product: Product; quickAdd?: boolean }) {
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);
  useEffect(() => {
    const syncAdded = () => {
      try {
        const items = normalizeCart(JSON.parse(localStorage.getItem("maison-bag") ?? "[]"));
        setAdded(items.some((item) => item.productId === product.id));
      } catch {
        setAdded(false);
      }
    };
    syncAdded();
    window.addEventListener("storage", syncAdded);
    window.addEventListener("maison-bag-change", syncAdded);
    return () => {
      window.removeEventListener("storage", syncAdded);
      window.removeEventListener("maison-bag-change", syncAdded);
    };
  }, [product.id]);
  function add() {
    let items: CartItem[] = [];
    try { items = normalizeCart(JSON.parse(localStorage.getItem("maison-bag") ?? "[]")); } catch {}
    const existing = items.find((item) => item.productId === product.id);
    if (existing) existing.quantity = Math.min(99, product.stock, existing.quantity + quantity);
    else items.push({ productId: product.id, quantity: Math.min(99, quantity, product.stock) });
    localStorage.setItem("maison-bag", JSON.stringify(items));
    window.dispatchEvent(new Event("maison-bag-change"));
  }
  if (quickAdd) {
    return (
      <motion.div whileTap={{ scale: 0.96 }}>
        <Button
          className="w-full bg-[#FAF7F2]/95 py-2.5 text-xs uppercase tracking-wider text-[#2C2520] shadow-sm backdrop-blur-md transition-colors hover:bg-[#2C2520] hover:text-white"
          disabled={product.stock === 0}
          onClick={add}
        >
          <ShoppingBag className="h-3.5 w-3.5" aria-hidden="true" />
          {product.stock === 0 ? "Sold out" : added ? "Added to bag" : "Quick add"}
        </Button>
      </motion.div>
    );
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
