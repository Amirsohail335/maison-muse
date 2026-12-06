"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { MapPin, Truck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { indianPincodeSchema } from "@/lib/validation";

type CheckResult = { kind: "success" | "error" | "info"; message: string };

export function ProductDeliveryChecker({
  deliveryLocations,
  codEnabled,
}: {
  deliveryLocations: string[];
  codEnabled: boolean;
}) {
  const [pincode, setPincode] = useState("");
  const [result, setResult] = useState<CheckResult | null>(null);
  const deliverablePincodes = new Set(
    deliveryLocations.map((location) => location.split("|")[3]?.trim()).filter(Boolean),
  );

  function checkDelivery(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!indianPincodeSchema.safeParse(pincode).success) {
      setResult({ kind: "error", message: "Enter a valid six-digit Indian PIN code." });
      return;
    }
    if (!deliveryLocations.length) {
      setResult({ kind: "info", message: "Delivery locations are not configured yet. Please contact us to check." });
      return;
    }
    if (!deliverablePincodes.has(pincode)) {
      setResult({ kind: "error", message: "We do not currently deliver to this PIN code." });
      return;
    }
    setResult({
      kind: "success",
      message: `Delivery is available to ${pincode}. Orders dispatch within 24 hours; transit time varies by destination.`,
    });
  }

  return (
    <section className="border-y border-[#e8dfd5] py-4" aria-labelledby="delivery-check-title">
      <div className="flex items-center gap-2 text-sm font-medium text-[#2C2520]">
        <MapPin size={16} aria-hidden="true" />
        <h2 id="delivery-check-title">Check delivery availability</h2>
      </div>
      <form className="mt-3 flex gap-2" onSubmit={checkDelivery}>
        <label className="sr-only" htmlFor="product-pincode">6-digit PIN code</label>
        <input
          id="product-pincode"
          type="text"
          inputMode="numeric"
          autoComplete="postal-code"
          maxLength={6}
          value={pincode}
          onChange={(event) => {
            setPincode(event.target.value.replace(/\D/g, "").slice(0, 6));
            setResult(null);
          }}
          placeholder="Enter 6-digit PIN code"
          aria-invalid={result?.kind === "error"}
          aria-describedby="product-delivery-result"
          className="h-11 min-w-0 flex-1 border border-[#d9cec4] bg-white px-3 text-sm text-[#2C2520] outline-none transition focus:border-[#6B2D38] focus:ring-1 focus:ring-[#6B2D38]"
        />
        <Button
          type="submit"
          variant="outline"
          className="h-11 border-[#2C2520] px-4 text-[#2C2520] hover:bg-[#2C2520] hover:text-white"
        >
          Check
        </Button>
      </form>
      <div id="product-delivery-result" aria-live="polite" className="mt-2 min-h-5 text-xs">
        {result && (
          <p className={
            result.kind === "success" ? "text-emerald-800" :
              result.kind === "error" ? "text-[#6B2D38]" : "text-[#71655e]"
          }>
            {result.message}
          </p>
        )}
      </div>
      {result?.kind === "success" ? (
        <p className="mt-1 flex items-center gap-2 text-xs text-[#71655e]">
          <Truck size={14} aria-hidden="true" />
          Cash on Delivery {codEnabled ? "available" : "is not available"} in this area.
        </p>
      ) : (
        <p className="mt-1 flex items-center gap-2 text-xs text-[#71655e]">
          <Truck size={14} aria-hidden="true" />
          Orders are dispatched within 24 hours.
          <Link href="/delivery" className="underline underline-offset-2">Delivery details</Link>
        </p>
      )}
    </section>
  );
}
