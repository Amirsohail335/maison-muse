"use client";

import { useEffect, useState } from "react";
import { normalizeCart } from "@/lib/commerce";
import { discountQuoteSchema, type CartItem, type DiscountQuote } from "@/lib/models";

export function LoyaltyProgress({ userId }: { userId: string | null }) {
  const [quote, setQuote] = useState<DiscountQuote | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!userId) return;
    let active = true;
    let controller: AbortController | null = null;

    const refresh = async () => {
      controller?.abort();
      controller = new AbortController();
      let items: CartItem[];
      try {
        items = normalizeCart(JSON.parse(localStorage.getItem("maison-bag") ?? "[]"));
      } catch {
        items = [];
      }

      try {
        const response = await fetch("/api/checkout/validate-discount", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: controller.signal,
          body: JSON.stringify({ items, couponCode: null, userId }),
        });
        const result: unknown = await response.json();
        if (!response.ok) {
          const responseError = typeof result === "object" && result !== null && "error" in result
            ? String(result.error)
            : "Could not load loyalty progress.";
          throw new Error(responseError);
        }
        const parsed = discountQuoteSchema.safeParse(result);
        if (!parsed.success) throw new Error("The loyalty service returned an invalid response.");
        if (active) {
          setQuote(parsed.data);
          setError("");
        }
      } catch (requestError) {
        if (requestError instanceof DOMException && requestError.name === "AbortError") return;
        if (active) setError(requestError instanceof Error ? requestError.message : "Could not load loyalty progress.");
      }
    };

    void refresh();
    window.addEventListener("maison-bag-change", refresh);
    window.addEventListener("storage", refresh);
    return () => {
      active = false;
      controller?.abort();
      window.removeEventListener("maison-bag-change", refresh);
      window.removeEventListener("storage", refresh);
    };
  }, [userId]);

  if (!userId) {
    return <p className="text-xs text-muted-foreground">Sign in to track your fifth-item reward.</p>;
  }
  if (error) return <p role="status" className="text-xs text-red-700">{error}</p>;
  if (!quote) return <p className="text-xs text-muted-foreground">Checking your reward progress…</p>;

  const progress = quote.loyaltyProgress;
  return (
    <section className="border border-[#e8dfd5] bg-white/70 p-3" aria-label="Loyalty reward progress">
      {progress.rewardAvailable ? (
        <p className="text-sm font-medium text-primary">
          Your 50% discount on the lowest-priced item is unlocked{quote.appliedReward ? " and applied" : ""}.
        </p>
      ) : (
        <p className="text-sm">
          {progress.progress} of 4 items toward your reward. Add {4 - progress.progress} more{" "}
          {4 - progress.progress === 1 ? "item" : "items"} for 50% off your 5th piece.
        </p>
      )}
      <progress
        className="mt-2 h-2 w-full accent-[#7d3e50]"
        max={progress.requiredItems}
        value={progress.progress}
        aria-label={`${progress.progress} of 4 items toward fifth-item reward`}
      />
      <p className="mt-1 text-[11px] text-muted-foreground">
        Delivered purchases and items in your bag count toward this reward.
      </p>
    </section>
  );
}
