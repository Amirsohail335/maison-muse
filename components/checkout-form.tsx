"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { reconcileCart, totals } from "@/lib/commerce";
import type { CartItem, Product, Settings } from "@/lib/models";
import { formatDeliveryLocation, isDeliveryLocationAvailable } from "@/lib/validation";
import { placeOrder } from "@/app/actions/orders";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

export function CheckoutForm({ products, settings }: { products: Product[]; settings: Settings }) {
  const router = useRouter();
  const [items, setItems] = useState<CartItem[]>([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [requestId, setRequestId] = useState("");
  const [deliveryLocation, setDeliveryLocation] = useState("");
  useEffect(() => {
    let restored: CartItem[] = [];
    try { restored = reconcileCart(JSON.parse(localStorage.getItem("maison-bag") ?? "[]"), products); } catch { restored = []; }
    setItems(restored);
    localStorage.setItem("maison-bag", JSON.stringify(restored));
    window.dispatchEvent(new Event("maison-bag-change"));
    setRequestId(sessionStorage.getItem("maison-order-request") ?? "");
  }, [products]);
  const amount = totals(items, products, settings);
  const deliveryAvailable = isDeliveryLocationAvailable(deliveryLocation, settings.delivery_locations);
  async function submit(form: FormData) {
    setError("");
    const submittedLocation = String(form.get("delivery_location") ?? "");
    if (!isDeliveryLocationAvailable(submittedLocation, settings.delivery_locations)) {
      setError(settings.delivery_locations.length
        ? "Select one of the available delivery locations."
        : "The store has not configured any delivery locations yet.");
      return;
    }
    setBusy(true);
    form.set("items", JSON.stringify(items));
    const activeRequestId = requestId || sessionStorage.getItem("maison-order-request") || crypto.randomUUID();
    setRequestId(activeRequestId);
    sessionStorage.setItem("maison-order-request", activeRequestId);
    form.set("request_id", activeRequestId);
    try {
      const result = await placeOrder(form);
      if ("error" in result) setError(result.error);
      else {
        localStorage.removeItem("maison-bag");
        sessionStorage.removeItem("maison-order-request");
        setRequestId("");
        window.dispatchEvent(new Event("maison-bag-change"));
        router.push(`/account/orders/${result.id}`);
      }
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "The order could not be placed. Please try again.");
    } finally {
      setBusy(false);
    }
  }
  if (!items.length) return <section className="mx-auto max-w-xl px-5 py-20 text-center"><h1 className="font-serif text-4xl">Your bag is empty</h1></section>;
  return (
    <section className="mx-auto grid max-w-6xl gap-12 px-5 py-12 lg:grid-cols-[1fr_380px] lg:px-8">
      <form action={submit}><h1 className="font-serif text-4xl">Delivery details</h1>
        {settings.delivery_locations.length === 0 && (
          <p role="status" className="mt-5 rounded-sm bg-amber-50 p-3 text-sm text-amber-900">
            Delivery locations have not been configured yet. Please contact the store.
          </p>
        )}
        <div className="mt-8 grid gap-5 sm:grid-cols-2">
          <label className="sm:col-span-2 text-sm">Full name<Input name="customer_name" required minLength={2} /></label>
          <label className="text-sm">Mobile number (India, 10 digits)<Input name="phone" inputMode="numeric" autoComplete="tel-national" required pattern="[6-9][0-9]{9}" /></label>
          <label className="text-sm">Email (optional)<Input name="email" type="email" /></label>
          <label className="sm:col-span-2 text-sm">Street address<Input name="address" autoComplete="address-line1" required minLength={5} maxLength={300} /></label>
          <label className="text-sm">
            Delivery location
            <select
              name="delivery_location"
              required
              value={deliveryLocation}
              onChange={(event) => setDeliveryLocation(event.target.value)}
              className="mt-2 flex h-12 w-full rounded-sm border border-border bg-white px-3 text-base outline-none focus:ring-2 focus:ring-ring"
            >
              <option value="">Select an available location</option>
              {settings.delivery_locations.map((location) => (
                <option key={location} value={location}>{formatDeliveryLocation(location)}</option>
              ))}
            </select>
          </label>
          <div className="text-sm">
            Country
            <p className="mt-2 flex h-12 items-center rounded-sm border border-border bg-muted px-3">India</p>
          </div>
        </div>
        <h2 className="mt-10 font-serif text-3xl">Payment</h2>
        <div className="mt-5 space-y-3">
          {settings.upi_id && <label className="flex gap-3 border border-border bg-white p-4"><input type="radio" name="payment_method" value="upi" required />UPI transfer to {settings.upi_id}</label>}
          {settings.whatsapp_number && <label className="flex gap-3 border border-border bg-white p-4"><input type="radio" name="payment_method" value="whatsapp" required={!settings.upi_id} />Confirm by WhatsApp</label>}
          {settings.cod_enabled && <label className="flex gap-3 border border-border bg-white p-4"><input type="radio" name="payment_method" value="cod" required={!settings.upi_id && !settings.whatsapp_number} />Cash on delivery</label>}
        </div>
        {settings.upi_id && settings.upi_qr_url && <div className="mt-4"><p className="mb-2 text-sm">Scan to pay with UPI</p><Image src={settings.upi_qr_url} alt="Store UPI QR code" width={180} height={180} unoptimized className="border border-border" /></div>}
        {!settings.upi_id && !settings.whatsapp_number && !settings.cod_enabled && <p className="mt-5 rounded-sm bg-amber-50 p-3 text-sm text-amber-900">The store has not configured a payment method yet. Please contact the store before placing an order.</p>}
        {settings.upi_id && <label className="mt-5 block text-sm">UPI payment screenshot (required when paying by UPI)<Input name="screenshot" type="file" accept="image/png,image/jpeg" /></label>}
        {error && <p className="mt-5 rounded-sm bg-red-50 p-3 text-sm text-red-700">{error}</p>}
        <Button className="mt-7 w-full" disabled={busy || !deliveryAvailable || (!settings.upi_id && !settings.whatsapp_number && !settings.cod_enabled)}>{busy ? "Placing order…" : `Place order · ₹${amount.total}`}</Button>
      </form>
      <aside className="h-fit border border-border bg-white p-6"><h2 className="font-serif text-2xl">Order summary</h2><div className="mt-5 space-y-3 text-sm"><div className="flex justify-between"><span>Subtotal</span><span>₹{amount.subtotal}</span></div><div className="flex justify-between"><span>Delivery</span><span>₹{amount.delivery}</span></div><div className="flex justify-between border-t border-border pt-4 text-base font-medium"><span>Total</span><span>₹{amount.total}</span></div></div></aside>
    </section>
  );
}
