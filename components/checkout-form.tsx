"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { reconcileCart, totals } from "@/lib/commerce";
import type { CartItem, DiscountQuote, Product, Settings, UserAddress } from "@/lib/models";
import { addressInputSchema, addressMatchesDeliveryLocation, formatAddressSnapshot, formatDeliveryLocation, isDeliveryLocationAvailable } from "@/lib/validation";
import { deleteAddress } from "@/app/actions/addresses";
import { placeOrder } from "@/app/actions/orders";
import { AddressForm, type AddressDraft } from "@/components/AddressForm";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { DiscountSummary } from "@/components/discount-summary";

function sortedAddresses(addresses: UserAddress[]) {
  return [...addresses].sort((a, b) =>
    Number(b.is_default) - Number(a.is_default) ||
    Date.parse(b.created_at) - Date.parse(a.created_at),
  );
}

export function CheckoutForm({ products, settings, userId, initialAddresses }: {
  products: Product[];
  settings: Settings;
  userId: string;
  initialAddresses: UserAddress[];
}) {
  const router = useRouter();
  const [items, setItems] = useState<CartItem[]>([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [requestId, setRequestId] = useState("");
  const [couponCode, setCouponCode] = useState("");
  const [discountQuote, setDiscountQuote] = useState<DiscountQuote | null>(null);
  const [addresses, setAddresses] = useState(() => sortedAddresses(initialAddresses));
  const [addressActionId, setAddressActionId] = useState("");
  const [addressToRemove, setAddressToRemove] = useState<UserAddress | null>(null);
  const preferredAddress = initialAddresses.find((address) => address.is_default) ?? initialAddresses[0];
  const [selectedAddressId, setSelectedAddressId] = useState(
    () => preferredAddress?.id ?? "",
  );
  const [checkoutEmail, setCheckoutEmail] = useState(() => preferredAddress?.email ?? "");
  const [draftAddress, setDraftAddress] = useState<AddressDraft>({
    label: "Home",
    full_name: "",
    email: "",
    phone: "",
    address_line1: "",
    address_line2: "",
    delivery_location: "",
    city: "",
    state: "",
    pincode: "",
    is_default: true,
  });
  const [addressFormOpen, setAddressFormOpen] = useState(false);
  const [editingAddress, setEditingAddress] = useState<UserAddress | undefined>();

  useEffect(() => {
    let restored: CartItem[] = [];
    try { restored = reconcileCart(JSON.parse(localStorage.getItem("maison-bag") ?? "[]"), products); } catch { restored = []; }
    setItems(restored);
    localStorage.setItem("maison-bag", JSON.stringify(restored));
    window.dispatchEvent(new Event("maison-bag-change"));
    setRequestId(sessionStorage.getItem("maison-order-request") ?? "");
  }, [products]);

  const amount = totals(items, products, settings);
  const selectedAddress = addresses.find((address) => address.id === selectedAddressId);
  const currentAddress = selectedAddress ?? draftAddress;
  const deliveryLocation = selectedAddress
    ? selectedAddress.delivery_location ?? ""
    : draftAddress.delivery_location;
  const deliveryAvailable = isDeliveryLocationAvailable(deliveryLocation, settings.delivery_locations) &&
    addressMatchesDeliveryLocation(currentAddress, deliveryLocation);

  function openNewAddress() {
    setEditingAddress(undefined);
    setAddressFormOpen(true);
  }

  function openEditAddress(address: UserAddress) {
    setEditingAddress(address);
    setAddressFormOpen(true);
  }

  function onAddressSaved(address: UserAddress) {
    setAddresses((current) => sortedAddresses([
      ...current.filter((item) => item.id !== address.id).map((item) => ({
        ...item,
        is_default: address.is_default ? false : item.is_default,
      })),
      address,
    ]));
    setSelectedAddressId(address.id);
    setCheckoutEmail(address.email ?? "");
    setAddressFormOpen(false);
  }

  async function confirmRemoveAddress() {
    if (!addressToRemove) return;
    const address = addressToRemove;
    setAddressActionId(address.id);
    setError("");
    try {
      const result = await deleteAddress(address.id);
      if ("error" in result) {
        setError(result.error);
        setAddressToRemove(null);
        return;
      }
      const remainingAddresses = sortedAddresses(addresses.filter((item) => item.id !== address.id));
      setAddresses(remainingAddresses);
      if (selectedAddressId === address.id) {
        const nextAddress = remainingAddresses.find((item) => item.is_default) ?? remainingAddresses[0];
        setSelectedAddressId(nextAddress?.id ?? "");
        setCheckoutEmail(nextAddress?.email ?? "");
      }
      setAddressToRemove(null);
    } catch {
      setError("The address could not be removed. Please try again.");
      setAddressToRemove(null);
    } finally {
      setAddressActionId("");
    }
  }

  async function submit(form: FormData) {
    setError("");
    if (addresses.length && !selectedAddress) {
      setError("Choose a saved address or add a new one to continue.");
      return;
    }
    if (!addresses.length) {
      const parsedAddress = addressInputSchema.safeParse(draftAddress);
      if (!parsedAddress.success) {
        setError(parsedAddress.error.issues[0].message);
        return;
      }
    }
    const submittedLocation = String(form.get("delivery_location") ?? "");
    if (
      !isDeliveryLocationAvailable(submittedLocation, settings.delivery_locations) ||
      submittedLocation !== deliveryLocation ||
      !addressMatchesDeliveryLocation(currentAddress, submittedLocation)
    ) {
      setError("Choose one of the store's configured delivery locations.");
      return;
    }

    setBusy(true);
    form.set("items", JSON.stringify(items));
    form.set("coupon_code", couponCode);
    if (selectedAddress) {
      form.set("customer_name", selectedAddress.full_name);
      form.set("phone", selectedAddress.phone);
      form.set("address", formatAddressSnapshot(selectedAddress));
      form.set("address_id", selectedAddress.id);
      form.set("delivery_location", selectedAddress.delivery_location ?? "");
      form.set("email", checkoutEmail);
      form.set("save_address", "false");
    } else {
      form.delete("address_id");
      form.set("customer_name", draftAddress.full_name);
      form.set("phone", draftAddress.phone);
      form.set("address", formatAddressSnapshot(draftAddress));
    }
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

  if (!items.length) {
    return <section className="mx-auto max-w-xl px-5 py-20 text-center"><h1 className="font-serif text-4xl">Your bag is empty</h1></section>;
  }

  return (
    <section className="mx-auto grid max-w-6xl gap-12 px-5 py-12 lg:grid-cols-[1fr_380px] lg:px-8">
      <form action={submit}>
        <h1 className="font-serif text-4xl">Delivery details</h1>
        <input type="hidden" name="coupon_code" value={couponCode} />
        {settings.delivery_locations.length === 0 && (
          <p role="status" className="mt-5 rounded-sm bg-amber-50 p-3 text-sm text-amber-900">
            Delivery locations have not been configured yet. Please contact the store.
          </p>
        )}

        {addresses.length ? (
          <section className="mt-8" aria-labelledby="checkout-addresses-title">
            <div className="flex items-end justify-between gap-4">
              <div>
                <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground">Address book</p>
                <h2 id="checkout-addresses-title" className="mt-1 font-serif text-2xl">Choose a delivery address</h2>
              </div>
              <Button type="button" variant="outline" size="sm" onClick={openNewAddress} disabled={!settings.delivery_locations.length || addressActionId !== ""} className="shrink-0">
                <Plus size={15} aria-hidden="true" /> Add new
              </Button>
            </div>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {addresses.map((address) => (
                <article key={address.id} className={`border bg-white p-4 transition-colors ${selectedAddressId === address.id ? "border-[#2C2520] ring-1 ring-[#2C2520]" : "border-border"}`}>
                  <label className="flex cursor-pointer gap-3">
                    <input
                      type="radio"
                      name="saved_address_selector"
                      value={address.id}
                      checked={selectedAddressId === address.id}
                      onChange={() => {
                        setSelectedAddressId(address.id);
                        setCheckoutEmail(address.email ?? "");
                      }}
                      className="mt-1 h-4 w-4 accent-[#2C2520]"
                    />
                    <span className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-center gap-2">
                        <span className="rounded-full bg-[#f4efe8] px-2.5 py-1 text-[10px] font-medium uppercase tracking-[0.15em] text-[#2C2520]">
                          {address.label}
                        </span>
                        {address.is_default && <span className="text-[11px] text-[#80643a]">Default</span>}
                      </span>
                      <span className="mt-2 block font-medium">{address.full_name}</span>
                      <span className="mt-1 block whitespace-pre-line text-sm leading-5 text-muted-foreground">
                        {address.address_line1}{address.address_line2 ? `, ${address.address_line2}` : ""}
                        {"\n"}{address.delivery_location
                          ? formatDeliveryLocation(address.delivery_location)
                          : "Edit this address to choose an available delivery location."}
                      </span>
                      <span className="mt-1 block text-sm text-muted-foreground">+91 {address.phone}</span>
                      {address.email && <span className="mt-1 block text-sm text-muted-foreground">{address.email}</span>}
                    </span>
                  </label>
                  <div className="ml-7 mt-3 flex flex-wrap gap-4">
                    <button type="button" onClick={() => openEditAddress(address)} disabled={addressActionId !== ""} className="inline-flex items-center gap-1 text-xs underline underline-offset-4 disabled:opacity-50">
                      <Pencil size={12} aria-hidden="true" /> Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setError("");
                        setAddressToRemove(address);
                      }}
                      disabled={addressActionId !== ""}
                      aria-label={`Remove ${address.label} address`}
                      className="inline-flex items-center gap-1 text-xs text-muted-foreground underline underline-offset-4 disabled:opacity-50"
                    >
                      <Trash2 size={12} aria-hidden="true" />
                      {addressActionId === address.id ? "Removing…" : "Remove"}
                    </button>
                  </div>
                </article>
              ))}
            </div>
            {selectedAddress && (
              <>
                <input type="hidden" name="customer_name" value={selectedAddress.full_name} />
                <input type="hidden" name="phone" value={selectedAddress.phone} />
                <input type="hidden" name="address" value={formatAddressSnapshot(selectedAddress)} />
                <input type="hidden" name="address_id" value={selectedAddress.id} />
                <input type="hidden" name="delivery_location" value={selectedAddress.delivery_location ?? ""} />
              </>
            )}
            {selectedAddress && !deliveryAvailable && (
              <p role="status" className="mt-4 rounded-sm bg-amber-50 p-3 text-sm text-amber-900">
                This address does not match a current delivery location. Edit it and choose an available location.
              </p>
            )}
          </section>
        ) : (
          <section className="mt-8">
            <p className="mb-4 text-sm text-muted-foreground">Add your first delivery address. It will be saved as your default.</p>
            <AddressForm mode="inline" deliveryLocations={settings.delivery_locations} onDraftChange={setDraftAddress} />
          </section>
        )}

        {addresses.length > 0 && (
          <div className="mt-6 grid gap-5 sm:grid-cols-2">
            <label className="block text-sm">
              Email address (optional)
              <Input
                name="email"
                type="email"
                autoComplete="email"
                value={checkoutEmail}
                onChange={(event) => setCheckoutEmail(event.target.value)}
              />
            </label>
          </div>
        )}

        <h2 className="mt-10 font-serif text-3xl">Payment</h2>
        <div className="mt-5 space-y-3">
          {settings.upi_id && <label className="flex gap-3 border border-border bg-white p-4"><input type="radio" name="payment_method" value="upi" required />UPI transfer to {settings.upi_id}</label>}
          {settings.whatsapp_number && <label className="flex gap-3 border border-border bg-white p-4"><input type="radio" name="payment_method" value="whatsapp" required={!settings.upi_id} />Confirm by WhatsApp</label>}
          {settings.cod_enabled && <label className="flex gap-3 border border-border bg-white p-4"><input type="radio" name="payment_method" value="cod" required={!settings.upi_id && !settings.whatsapp_number} />Cash on delivery</label>}
        </div>
        {settings.upi_id && settings.upi_qr_url && (
          <div className="mt-4">
            <p className="mb-2 text-sm">Scan to pay with UPI</p>
            <Image src={settings.upi_qr_url} alt="Store UPI QR code" width={180} height={180} unoptimized className="border border-border" />
          </div>
        )}
        {!settings.upi_id && !settings.whatsapp_number && !settings.cod_enabled && (
          <p className="mt-5 rounded-sm bg-amber-50 p-3 text-sm text-amber-900">The store has not configured a payment method yet. Please contact the store before placing an order.</p>
        )}
        {settings.upi_id && <label className="mt-5 block text-sm">UPI payment screenshot (required when paying by UPI)<Input name="screenshot" type="file" accept="image/png,image/jpeg" /></label>}
        {error && <p role="alert" className="mt-5 rounded-sm bg-red-50 p-3 text-sm text-red-700">{error}</p>}
        <Button className="mt-7 w-full" disabled={busy || !deliveryAvailable || (!settings.upi_id && !settings.whatsapp_number && !settings.cod_enabled)}>
          {busy ? "Placing order…" : `Place order · ₹${discountQuote?.finalTotal ?? amount.total}`}
        </Button>
      </form>

      <aside className="h-fit border border-border bg-white p-6">
        <h2 className="font-serif text-2xl">Order summary</h2>
        <div className="mt-5">
          <DiscountSummary
            items={items}
            products={products}
            settings={settings}
            userId={userId}
            onCouponCodeChange={setCouponCode}
            onQuoteChange={setDiscountQuote}
          />
        </div>
      </aside>
      {addressFormOpen && (
        <AddressForm
          key={editingAddress?.id ?? "new-checkout-address"}
          mode="dialog"
          deliveryLocations={settings.delivery_locations}
          address={editingAddress}
          onCancel={() => setAddressFormOpen(false)}
          onSaved={onAddressSaved}
        />
      )}
      {addressToRemove && (
        <ConfirmDialog
          title={`Remove your ${addressToRemove.label.toLowerCase()} address?`}
          description="This removes the address from your address book. Existing orders will not be changed."
          confirmLabel="Remove address"
          busy={addressActionId === addressToRemove.id}
          onConfirm={() => void confirmRemoveAddress()}
          onCancel={() => setAddressToRemove(null)}
        />
      )}
    </section>
  );
}
