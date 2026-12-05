"use client";

import { useState } from "react";
import { MapPin, Pencil, Plus, Star, Trash2 } from "lucide-react";
import { deleteAddress, setDefaultAddress } from "@/app/actions/addresses";
import { AddressForm } from "@/components/AddressForm";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { Button } from "@/components/ui/button";
import type { UserAddress } from "@/lib/models";
import { formatDeliveryLocation } from "@/lib/validation";

function sortedAddresses(addresses: UserAddress[]) {
  return [...addresses].sort((a, b) =>
    Number(b.is_default) - Number(a.is_default) ||
    Date.parse(b.created_at) - Date.parse(a.created_at),
  );
}

export function AddressBook({ initialAddresses, deliveryLocations }: {
  initialAddresses: UserAddress[];
  deliveryLocations: string[];
}) {
  const [addresses, setAddresses] = useState(() => sortedAddresses(initialAddresses));
  const [editingAddress, setEditingAddress] = useState<UserAddress | undefined>();
  const [addressToRemove, setAddressToRemove] = useState<UserAddress | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [busyId, setBusyId] = useState("");
  const [error, setError] = useState("");

  function openNewAddress() {
    setEditingAddress(undefined);
    setFormOpen(true);
    setError("");
  }

  function editAddress(address: UserAddress) {
    setEditingAddress(address);
    setFormOpen(true);
    setError("");
  }

  function removeAddress(address: UserAddress) {
    setError("");
    setAddressToRemove(address);
  }

  async function confirmRemoveAddress() {
    if (!addressToRemove) return;
    const address = addressToRemove;
    setBusyId(address.id);
    setError("");
    try {
      const result = await deleteAddress(address.id);
      if ("error" in result) setError(result.error);
      else setAddresses((current) => current.filter((item) => item.id !== address.id));
      setAddressToRemove(null);
    } catch {
      setError("The address could not be deleted. Please try again.");
      setAddressToRemove(null);
    } finally {
      setBusyId("");
    }
  }

  async function makeDefault(address: UserAddress) {
    setBusyId(address.id);
    setError("");
    try {
      const result = await setDefaultAddress(address.id);
      if ("error" in result) setError(result.error);
      else setAddresses((current) => sortedAddresses(current.map((item) => ({
        ...item,
        is_default: item.id === address.id,
      }))));
    } catch {
      setError("The default address could not be changed. Please try again.");
    } finally {
      setBusyId("");
    }
  }

  function onSaved(address: UserAddress) {
    setAddresses((current) => sortedAddresses([
      ...current.filter((item) => item.id !== address.id).map((item) => ({
        ...item,
        is_default: address.is_default ? false : item.is_default,
      })),
      address,
    ]));
    setFormOpen(false);
  }

  return (
    <section className="mt-10 border-t border-border pt-8" aria-labelledby="saved-addresses-title">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground">For a smoother checkout</p>
          <h2 id="saved-addresses-title" className="mt-1 font-serif text-3xl">Saved addresses</h2>
        </div>
        <Button type="button" onClick={openNewAddress} disabled={!deliveryLocations.length} className="rounded-full">
          <Plus size={17} aria-hidden="true" />
          Add new address
        </Button>
      </div>
      {!deliveryLocations.length && (
        <p role="status" className="mt-4 rounded-sm bg-amber-50 p-3 text-sm text-amber-900">
          The store has not configured delivery locations yet, so addresses cannot be added.
        </p>
      )}
      {error && <p role="alert" className="mt-4 rounded-sm bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      {addresses.length ? (
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          {addresses.map((address) => (
            <article key={address.id} className="border border-border bg-white p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2">
                  <span className="rounded-full bg-[#f4efe8] px-3 py-1 text-[10px] font-medium uppercase tracking-[0.15em] text-[#2C2520]">
                    {address.label}
                  </span>
                  {address.is_default && (
                    <span className="inline-flex items-center gap-1 text-xs text-[#80643a]">
                      <Star size={13} fill="currentColor" aria-hidden="true" />
                      Default
                    </span>
                  )}
                </div>
                <MapPin size={17} className="text-muted-foreground" aria-hidden="true" />
              </div>
              <p className="mt-4 font-medium">{address.full_name}</p>
              <p className="mt-1 whitespace-pre-line text-sm leading-6 text-muted-foreground">
                {address.address_line1}
                {address.address_line2 ? `, ${address.address_line2}` : ""}
                {"\n"}{address.delivery_location
                  ? formatDeliveryLocation(address.delivery_location)
                  : "Choose an available delivery location when editing this address."}
              </p>
              <p className="mt-2 text-sm text-muted-foreground">+91 {address.phone}</p>
              {address.email && <p className="mt-1 text-sm text-muted-foreground">{address.email}</p>}
              <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-border pt-4 text-sm">
                <button type="button" onClick={() => editAddress(address)} className="inline-flex items-center gap-1.5 underline underline-offset-4">
                  <Pencil size={14} aria-hidden="true" /> Edit
                </button>
                {!address.is_default && (
                  <button
                    type="button"
                    disabled={busyId === address.id}
                    onClick={() => void makeDefault(address)}
                    className="underline underline-offset-4 disabled:opacity-50"
                  >
                    {busyId === address.id ? "Updating…" : "Set as default"}
                  </button>
                )}
                <button
                  type="button"
                  disabled={busyId === address.id}
                  onClick={() => void removeAddress(address)}
                  className="inline-flex items-center gap-1.5 text-muted-foreground underline underline-offset-4 disabled:opacity-50"
                >
                  <Trash2 size={14} aria-hidden="true" /> Delete
                </button>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="mt-5 border border-dashed border-border bg-white/70 px-5 py-7">
          <p className="text-sm text-muted-foreground">No saved addresses yet. Add one for a quicker checkout next time.</p>
        </div>
      )}
      {formOpen && (
        <AddressForm
          key={editingAddress?.id ?? "new-address"}
          mode="dialog"
          deliveryLocations={deliveryLocations}
          address={editingAddress}
          onCancel={() => setFormOpen(false)}
          onSaved={onSaved}
        />
      )}
      {addressToRemove && (
        <ConfirmDialog
          title={`Remove your ${addressToRemove.label.toLowerCase()} address?`}
          description="This removes the address from your address book. Existing orders will not be changed."
          confirmLabel="Remove address"
          busy={busyId === addressToRemove.id}
          onConfirm={() => void confirmRemoveAddress()}
          onCancel={() => setAddressToRemove(null)}
        />
      )}
    </section>
  );
}
