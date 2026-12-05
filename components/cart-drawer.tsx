"use client";

import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import { reconcileCart, totals, unitPrice } from "@/lib/commerce";
import type { CartItem, Product, Settings } from "@/lib/models";
import { Button } from "@/components/ui/button";
import { LoyaltyProgress } from "@/components/loyalty-progress";

export function CartDrawer({
  open,
  onClose,
  products,
  settings,
  signedIn,
  userId,
}: {
  open: boolean;
  onClose: () => void;
  products: Product[];
  settings: Settings;
  signedIn: boolean;
  userId: string | null;
}) {
  const [items, setItems] = useState<CartItem[]>([]);
  const panelRef = useRef<HTMLElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;

    const readItems = () => {
      try {
        setItems(reconcileCart(JSON.parse(localStorage.getItem("maison-bag") ?? "[]"), products));
      } catch {
        setItems([]);
      }
    };
    readItems();
    window.addEventListener("storage", readItems);
    window.addEventListener("maison-bag-change", readItems);
    return () => {
      window.removeEventListener("storage", readItems);
      window.removeEventListener("maison-bag-change", readItems);
    };
  }, [open, products]);

  useEffect(() => {
    if (!open) return;

    const previouslyFocused = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeButtonRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
        return;
      }
      if (event.key !== "Tab") return;

      const focusable = panelRef.current?.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled])',
      );
      if (!focusable?.length) {
        event.preventDefault();
        return;
      }
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
      if (previouslyFocused instanceof HTMLElement) previouslyFocused.focus();
    };
  }, [open, onClose]);

  function save(nextItems: CartItem[]) {
    setItems(nextItems);
    localStorage.setItem("maison-bag", JSON.stringify(nextItems));
    window.dispatchEvent(new Event("maison-bag-change"));
  }

  function changeQuantity(product: Product, item: CartItem, difference: number) {
    const quantity = item.quantity + difference;
    if (quantity < 1) {
      save(items.filter((current) => current.productId !== item.productId));
      return;
    }
    save(items.map((current) => current.productId === item.productId
      ? { ...current, quantity: Math.min(quantity, product.stock, 99) }
      : current));
  }

  const lines = items.flatMap((item) => {
    const product = products.find((candidate) => candidate.id === item.productId);
    return product ? [{ item, product }] : [];
  });
  const count = items.reduce((sum, item) => sum + item.quantity, 0);
  const amount = totals(items, products, settings);

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            aria-hidden="true"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 z-[60] bg-black/40 backdrop-blur-sm"
          />
          <motion.aside
            id="cart-drawer"
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="cart-drawer-title"
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", damping: 28, stiffness: 260 }}
            className="fixed inset-y-0 right-0 z-[70] flex w-full max-w-md flex-col bg-[#FAF7F2] p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-stone-200 pb-4">
              <h2 id="cart-drawer-title" className="font-serif text-xl text-stone-900">
                Your Bag ({count})
              </h2>
              <button
                ref={closeButtonRef}
                type="button"
                onClick={onClose}
                aria-label="Close shopping bag"
                className="p-1 text-stone-600 hover:text-stone-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
            <div className="pt-4">
              <LoyaltyProgress userId={userId} />
            </div>

            {lines.length ? (
              <div className="flex-1 overflow-y-auto py-5">
                <ul className="divide-y divide-stone-200">
                  {lines.map(({ item, product }) => (
                    <li key={item.productId} className="flex gap-4 py-4 first:pt-0">
                      <Link
                        href={`/product/${product.slug}`}
                        onClick={onClose}
                        className="relative h-24 w-20 shrink-0 overflow-hidden bg-muted"
                      >
                        {product.images[0] ? (
                          <Image
                            src={product.images[0]}
                            alt={product.name}
                            fill
                            unoptimized
                            sizes="80px"
                            className="object-cover"
                          />
                        ) : (
                          <span className="flex h-full items-center justify-center px-2 text-center text-xs text-muted-foreground">
                            Image unavailable
                          </span>
                        )}
                      </Link>
                      <div className="flex min-w-0 flex-1 flex-col">
                        <Link href={`/product/${product.slug}`} onClick={onClose} className="font-serif">
                          {product.name}
                        </Link>
                        <p className="mt-1 text-sm">₹{unitPrice(product)}</p>
                        <div className="mt-auto flex items-center gap-3 text-sm">
                          <button
                            type="button"
                            aria-label={`Decrease ${product.name} quantity`}
                            onClick={() => changeQuantity(product, item, -1)}
                          >
                            −
                          </button>
                          <span>{item.quantity}</span>
                          <button
                            type="button"
                            aria-label={`Increase ${product.name} quantity`}
                            disabled={item.quantity >= Math.min(product.stock, 99)}
                            onClick={() => changeQuantity(product, item, 1)}
                          >
                            +
                          </button>
                          <button
                            type="button"
                            className="ml-auto text-xs underline"
                            onClick={() => save(items.filter((current) => current.productId !== item.productId))}
                          >
                            Remove
                          </button>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            ) : (
              <div className="flex flex-1 flex-col items-center justify-center text-center">
                <p className="font-serif text-2xl">Your bag is empty</p>
                <p className="mt-2 text-sm text-muted-foreground">Find something lovely for the everyday.</p>
                <Button asChild className="mt-6">
                  <Link href="/shop" onClick={onClose}>Continue shopping</Link>
                </Button>
              </div>
            )}

            {lines.length > 0 && (
              <div className="border-t border-stone-200 pt-4">
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between"><span>Subtotal</span><span>₹{amount.subtotal}</span></div>
                  <div className="flex justify-between"><span>Delivery</span><span>{amount.delivery === 0 ? "Free" : `₹${amount.delivery}`}</span></div>
                  <div className="flex justify-between border-t border-stone-200 pt-3 font-medium"><span>Total</span><span>₹{amount.total}</span></div>
                </div>
                {amount.subtotal < settings.free_delivery_threshold && (
                  <p className="mt-3 text-xs text-muted-foreground">
                    Add ₹{settings.free_delivery_threshold - amount.subtotal} for free delivery.
                  </p>
                )}
                <Button asChild className="mt-5 w-full">
                  <Link href={signedIn ? "/checkout" : "/login?next=/checkout"} onClick={onClose}>
                    {signedIn ? "Proceed to checkout" : "Sign in to checkout"}
                  </Link>
                </Button>
                <Link href="/bag" onClick={onClose} className="mt-3 block text-center text-sm underline">
                  View full bag
                </Link>
              </div>
            )}
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
