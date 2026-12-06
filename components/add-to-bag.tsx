"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { normalizeCart, unitPrice } from "@/lib/commerce";
import type { CartItem, Product } from "@/lib/models";
import { Button } from "@/components/ui/button";
import { motion } from "motion/react";
import { Heart, ShoppingBag } from "lucide-react";

export function AddToBag({
  product,
  quickAdd = false,
  showPurchaseOptions = false,
}: {
  product: Product;
  quickAdd?: boolean;
  showPurchaseOptions?: boolean;
}) {
  const router = useRouter();
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);
  const [wishlisted, setWishlisted] = useState(false);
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
  function buyNow() {
    add();
    router.push("/checkout");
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
      {showPurchaseOptions ? (
        <div className="flex items-center gap-2">
          <Button
            type="button"
            className="min-w-0 flex-1 bg-[#2C2520] px-3 text-white hover:bg-[#211b17]"
            disabled={product.stock === 0}
            onClick={add}
          >
            <ShoppingBag className="h-4 w-4" aria-hidden="true" />
            {product.stock === 0 ? "Sold out" : added ? "Added to bag" : "Add to bag"}
          </Button>
          <Button
            type="button"
            variant="outline"
            className="min-w-0 flex-1 border-[#2C2520] px-3 text-[#2C2520] hover:bg-[#2C2520] hover:text-white"
            disabled={product.stock === 0}
            onClick={buyNow}
          >
            Buy it now
          </Button>
          <motion.button
            type="button"
            whileTap={{ scale: 0.88 }}
            onClick={() => setWishlisted((current) => !current)}
            aria-label={wishlisted ? `Remove ${product.name} from wishlist` : `Add ${product.name} to wishlist`}
            aria-pressed={wishlisted}
            className="flex h-12 w-12 shrink-0 items-center justify-center border border-[#d9cec4] bg-white text-[#6B2D38] transition hover:border-[#6B2D38] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#6B2D38]"
          >
            <Heart className={`h-5 w-5 ${wishlisted ? "fill-[#6B2D38]" : ""}`} aria-hidden="true" />
          </motion.button>
        </div>
      ) : (
        <Button type="button" className="w-full" disabled={product.stock === 0} onClick={add}>
          {product.stock === 0 ? "Sold out" : added ? "Added to bag" : "Add to bag — ₹" + unitPrice(product)}
        </Button>
      )}
    </div>
  );
}
