"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Menu, Search, ShoppingBag, X } from "lucide-react";
import type { Category, Product, Settings, Viewer } from "@/lib/models";
import { CartDrawer } from "@/components/cart-drawer";

export function Header({
  storeName,
  categories,
  products,
  settings,
  viewer,
  freeDeliveryThreshold,
  codEnabled,
}: {
  storeName: string;
  categories: Category[];
  products: Product[];
  settings: Settings;
  viewer: Viewer | null;
  freeDeliveryThreshold: number;
  codEnabled: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [bagOpen, setBagOpen] = useState(false);
  const [count, setCount] = useState(0);
  const firstName = viewer?.name?.trim().split(/\s+/)[0];
  const closeBag = useCallback(() => setBagOpen(false), []);
  useEffect(() => {
    const read = () => {
      try { setCount(JSON.parse(localStorage.getItem("maison-bag") ?? "[]").reduce((n: number, i: { quantity: number }) => n + i.quantity, 0)); }
      catch { setCount(0); }
    };
    read();
    window.addEventListener("storage", read);
    window.addEventListener("maison-bag-change", read);
    return () => {
      window.removeEventListener("storage", read);
      window.removeEventListener("maison-bag-change", read);
    };
  }, []);
  return (
    <>
      <header className="sticky top-0 z-50 border-b border-border bg-background/95 backdrop-blur">
        <div className="flex min-h-8 flex-wrap items-center justify-center gap-x-2 bg-[#302c29] px-4 py-1.5 text-center text-[10px] font-medium tracking-[0.12em] text-white sm:text-xs">
          <span>
            {freeDeliveryThreshold === 0
              ? "Free Shipping on All Orders"
              : `Free Shipping on Orders Above ₹${new Intl.NumberFormat("en-IN", { maximumFractionDigits: 2 }).format(freeDeliveryThreshold)}`}
          </span>
          {codEnabled && (
            <>
              <span aria-hidden="true">•</span>
              <span>Cash on Delivery Available</span>
            </>
          )}
        </div>
        <div className="mx-auto flex h-20 max-w-7xl items-center justify-between px-5 lg:px-8">
          <button type="button" className="lg:hidden" onClick={() => setOpen(!open)} aria-label="Toggle menu">{open ? <X /> : <Menu />}</button>
          <Link href="/" className="font-serif text-xl tracking-[0.18em] sm:text-2xl">{storeName}</Link>
          <nav className="hidden items-center gap-7 lg:flex">
            <Link href="/shop" className="text-sm">Shop</Link>
            {categories.map((category) => <Link key={category.slug} href={`/category/${category.slug}`} className="text-sm">{category.name}</Link>)}
          </nav>
          <div className="flex items-center gap-4">
            <Link href="/shop" className="inline-flex" aria-label="Search products">
              <Search size={20} aria-hidden="true" />
            </Link>
            {viewer && (
              <Link
                href={viewer.admin ? "/admin" : "/account"}
                aria-label={viewer.name ? `${viewer.name}'s account` : "Account"}
                className="hidden max-w-28 truncate text-sm sm:block"
                title={viewer.name ?? "Account"}
              >
                {firstName ?? "Account"}
              </Link>
            )}
            <button
              type="button"
              className="relative"
              aria-label={`Shopping bag with ${count} ${count === 1 ? "item" : "items"}`}
              aria-expanded={bagOpen}
              aria-controls="cart-drawer"
              onClick={() => setBagOpen(true)}
            >
              <ShoppingBag size={22} aria-hidden="true" />
              {count > 0 && <span aria-hidden="true" className="absolute -right-3 -top-3 flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1 text-xs text-white">{count}</span>}
            </button>
          </div>
        </div>
        {open && (
          <nav className="border-t border-border bg-background px-5 py-5 lg:hidden">
            <Link href="/shop" className="block py-2" onClick={() => setOpen(false)}>Shop all</Link>
            {categories.map((category) => <Link key={category.slug} href={`/category/${category.slug}`} className="block py-2" onClick={() => setOpen(false)}>{category.name}</Link>)}
            <Link href="/account" className="block py-2" onClick={() => setOpen(false)}>
              {firstName ? `Hi, ${firstName}` : "Account"}
            </Link>
          </nav>
        )}
      </header>
      <CartDrawer
        open={bagOpen}
        onClose={closeBag}
        products={products}
        settings={settings}
        signedIn={Boolean(viewer && !viewer.demo)}
        userId={viewer && !viewer.demo ? viewer.id : null}
      />
    </>
  );
}

