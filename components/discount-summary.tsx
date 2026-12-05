"use client";

import { useEffect, useState, type FormEvent } from "react";
import { totals } from "@/lib/commerce";
import type { CartItem, Product, Settings, DiscountQuote } from "@/lib/models";
import { discountQuoteSchema } from "@/lib/models";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const currency = new Intl.NumberFormat("en-IN", {
  maximumFractionDigits: 2,
});

export function DiscountSummary({
  items,
  products,
  settings,
  userId,
  onCouponCodeChange,
  onQuoteChange,
}: {
  items: CartItem[];
  products: Product[];
  settings: Settings;
  userId: string | null;
  onCouponCodeChange?: (code: string) => void;
  onQuoteChange?: (quote: DiscountQuote | null) => void;
}) {
  const [ready, setReady] = useState(false);
  const [inputCode, setInputCode] = useState("");
  const [couponCode, setCouponCode] = useState("");
  const [quote, setQuote] = useState<DiscountQuote | null>(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const fallback = totals(items, products, settings);

  useEffect(() => {
    const savedCode = localStorage.getItem("maison-coupon") ?? "";
    setInputCode(savedCode);
    setCouponCode(savedCode);
    setReady(true);
  }, []);

  useEffect(() => {
    if (ready) onCouponCodeChange?.(couponCode);
  }, [couponCode, onCouponCodeChange, ready]);

  useEffect(() => {
    if (!ready || !userId) return;
    const controller = new AbortController();
    setBusy(true);
    setError("");
    setMessage("");
    setQuote(null);
    onQuoteChange?.(null);

    void fetch("/api/checkout/validate-discount", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: controller.signal,
      body: JSON.stringify({
        items: items.map((item) => ({ productId: item.productId, quantity: item.quantity })),
        couponCode: couponCode || null,
        userId,
      }),
    })
      .then(async (response) => {
        const result: unknown = await response.json();
        if (!response.ok) {
          const responseError = typeof result === "object" && result !== null && "error" in result
            ? String(result.error)
            : "Discount validation failed.";
          throw new Error(responseError);
        }
        const parsed = discountQuoteSchema.safeParse(result);
        if (!parsed.success) throw new Error("The discount service returned an invalid response.");
        setQuote(parsed.data);
        setMessage(parsed.data.message ?? "");
        onQuoteChange?.(parsed.data);
      })
      .catch((requestError: unknown) => {
        if (requestError instanceof DOMException && requestError.name === "AbortError") return;
        setError(requestError instanceof Error ? requestError.message : "Discount validation failed.");
        onQuoteChange?.(null);
      })
      .finally(() => {
        if (!controller.signal.aborted) setBusy(false);
      });

    return () => controller.abort();
  }, [couponCode, items, onQuoteChange, ready, userId]);

  function applyCoupon(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const normalized = inputCode.trim().toUpperCase();
    if (!normalized) {
      removeCoupon();
      return;
    }
    localStorage.setItem("maison-coupon", normalized);
    setInputCode(normalized);
    setCouponCode(normalized);
  }

  function removeCoupon() {
    localStorage.removeItem("maison-coupon");
    setInputCode("");
    setCouponCode("");
    setMessage("");
    setError("");
  }

  const displaySubtotal = quote?.subtotal ?? fallback.subtotal;
  const displayDelivery = quote?.delivery ?? fallback.delivery;
  const displayDiscount = quote?.discount ?? 0;
  const displayTotal = quote?.finalTotal ?? fallback.total;
  const badge = quote?.appliedReward
    ? "50% fifth-item reward"
    : quote?.couponApplied && quote.couponCode
      ? quote.couponCode
      : null;

  return (
    <div>
      <form onSubmit={applyCoupon} className="border-b border-border pb-5">
        <label htmlFor="discount-code" className="text-sm font-medium">Coupon code</label>
        <div className="mt-2 flex gap-2">
          <Input
            id="discount-code"
            value={inputCode}
            onChange={(event) => setInputCode(event.target.value.toUpperCase())}
            placeholder="Enter code"
            maxLength={64}
            disabled={!userId || busy}
            aria-describedby="discount-message"
          />
          {busy ? (
            <Button type="button" variant="outline" disabled>Checking…</Button>
          ) : couponCode ? (
            <Button type="button" variant="outline" disabled={busy} onClick={removeCoupon}>Remove</Button>
          ) : (
            <Button type="submit" variant="outline" disabled={!userId || busy || !inputCode.trim()}>
              {busy ? "Checking…" : "Apply"}
            </Button>
          )}
        </div>
        {!userId && <p className="mt-2 text-xs text-muted-foreground">Sign in to apply coupons and use loyalty rewards.</p>}
        {(error || message) && (
          <p
            id="discount-message"
            role={error ? "alert" : "status"}
            className={`mt-2 text-xs ${error ? "text-red-700" : "text-muted-foreground"}`}
          >
            {error || message}
          </p>
        )}
      </form>

      <dl className="mt-5 space-y-3 text-sm">
        <div className="flex justify-between"><dt>Subtotal</dt><dd>₹{currency.format(displaySubtotal)}</dd></div>
        <div className="flex justify-between"><dt>Delivery</dt><dd>{displayDelivery === 0 ? "Free" : `₹${currency.format(displayDelivery)}`}</dd></div>
        {displayDiscount > 0 && (
          <div className="flex items-center justify-between gap-3 text-primary">
            <dt className="flex items-center gap-2">
              Discount
              {badge && <span className="rounded-full bg-[#f4efe8] px-2 py-1 text-[10px] uppercase tracking-wide">{badge}</span>}
            </dt>
            <dd>-₹{currency.format(displayDiscount)}</dd>
          </div>
        )}
        <div className="flex justify-between border-t border-border pt-4 text-base font-medium">
          <dt>Final total</dt><dd>₹{currency.format(displayTotal)}</dd>
        </div>
      </dl>
      {settings.free_delivery_threshold > 0 && displaySubtotal < settings.free_delivery_threshold && (
        <p className="mt-3 text-xs text-muted-foreground">
          Add ₹{currency.format(settings.free_delivery_threshold - displaySubtotal)} for free delivery.
        </p>
      )}
    </div>
  );
}
