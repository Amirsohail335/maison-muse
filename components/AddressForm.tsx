"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { AnimatePresence, motion } from "motion/react";
import { X } from "lucide-react";
import { upsertAddress } from "@/app/actions/addresses";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { UserAddress } from "@/lib/models";
import { addressInputSchema, formatAddressSnapshot, formatDeliveryLocation, type AddressInput } from "@/lib/validation";

export type AddressDraft = Omit<AddressInput, "id">;

type AddressFormProps =
  | { mode: "inline"; deliveryLocations: string[]; onDraftChange: (address: AddressDraft) => void }
  | { mode: "dialog"; deliveryLocations: string[]; address?: UserAddress; onSaved: (address: UserAddress) => void; onCancel: () => void };

const emptyAddress: AddressDraft = {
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
};

function draftFromAddress(address: UserAddress | undefined, deliveryLocations: string[]): AddressDraft {
  if (!address) return { ...emptyAddress, is_default: false };
  return {
    label: address.label,
    full_name: address.full_name,
    email: address.email ?? "",
    phone: address.phone,
    address_line1: address.address_line1,
    address_line2: address.address_line2 ?? "",
    delivery_location: address.delivery_location && deliveryLocations.includes(address.delivery_location)
      ? address.delivery_location
      : "",
    city: address.city,
    state: address.state,
    pincode: address.pincode,
    is_default: address.is_default,
  };
}

export function AddressForm(props: AddressFormProps) {
  const onDraftChange = props.mode === "inline" ? props.onDraftChange : undefined;
  const onCancel = props.mode === "dialog" ? props.onCancel : undefined;
  const [draft, setDraft] = useState<AddressDraft>(() =>
    props.mode === "dialog" ? draftFromAddress(props.address, props.deliveryLocations) : emptyAddress,
  );
  const draftRef = useRef(draft);
  const dialogRef = useRef<HTMLElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!onCancel) return;
    const previouslyFocused = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeButtonRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onCancel();
        return;
      }
      if (event.key !== "Tab") return;
      const focusable = dialogRef.current?.querySelectorAll<HTMLElement>(
        'button:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])',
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
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", onKeyDown);
      if (previouslyFocused instanceof HTMLElement) previouslyFocused.focus();
    };
  }, [onCancel]);

  function update<K extends keyof AddressDraft>(key: K, value: AddressDraft[K]) {
    const nextDraft = { ...draftRef.current, [key]: value };
    draftRef.current = nextDraft;
    setDraft(nextDraft);
    onDraftChange?.(nextDraft);
  }

  function chooseDeliveryLocation(location: string) {
    const [, city = "", state = "", pincode = ""] = location.split("|");
    const nextDraft = {
      ...draftRef.current,
      delivery_location: location,
      city: city.trim(),
      state: state.trim(),
      pincode: pincode.trim(),
    };
    draftRef.current = nextDraft;
    setDraft(nextDraft);
    onDraftChange?.(nextDraft);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    if (props.mode !== "dialog") return;
    event.preventDefault();
    setError("");
    const parsed = addressInputSchema.safeParse({
      ...draft,
      id: props.address?.id,
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0].message);
      return;
    }
    setBusy(true);
    try {
      const result = await upsertAddress(parsed.data);
      if ("error" in result) setError(result.error);
      else props.onSaved(result.address);
    } catch {
      setError("The address could not be saved. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  const isInline = props.mode === "inline";
  const fieldName = isInline ? "customer_name" : "full_name";
  const addressFields = (
    <>
      {isInline && (
        <>
          <input type="hidden" name="address" value={formatAddressSnapshot(draft)} />
          <input type="hidden" name="is_default" value="true" />
        </>
      )}
      <div>
        <p className="mb-2 text-sm font-medium">Address label</p>
        <div className="flex flex-wrap gap-2">
          {(["Home", "Work", "Other"] as const).map((label) => (
            <label key={label} className="cursor-pointer">
              <input
                type="radio"
                name="label"
                value={label}
                checked={draft.label === label}
                onChange={() => update("label", label)}
                className="peer sr-only"
              />
              <span className="inline-flex rounded-full border border-border px-4 py-2 text-xs uppercase tracking-wider transition-colors peer-checked:border-[#2C2520] peer-checked:bg-[#2C2520] peer-checked:text-[#FAF7F2]">
                {label}
              </span>
            </label>
          ))}
        </div>
      </div>
      <label className="block text-sm">
        Full name
        <Input
          name={fieldName}
          autoComplete="name"
          required
          minLength={2}
          maxLength={100}
          value={draft.full_name}
          onChange={(event) => update("full_name", event.target.value)}
        />
      </label>
      <label className="block text-sm">
        Phone number
        <span className="mt-2 flex h-12 items-center rounded-sm border border-border bg-white focus-within:ring-2 focus-within:ring-ring">
          <span className="border-r border-border px-3 text-sm text-muted-foreground">+91</span>
          <input
            type="tel"
            name="phone"
            autoComplete="tel-national"
            inputMode="numeric"
            pattern="[6-9][0-9]{9}"
            maxLength={10}
            required
            value={draft.phone}
            onChange={(event) => update("phone", event.target.value)}
            className="h-full min-w-0 flex-1 bg-transparent px-3 text-base outline-none"
          />
        </span>
      </label>
      <label className="block text-sm">
        Email address (optional)
        <Input
          name="email"
          type="email"
          autoComplete="email"
          value={draft.email}
          onChange={(event) => update("email", event.target.value)}
        />
      </label>
      <label className="block text-sm sm:col-span-2">
        House / Flat / Building
        <Input
          name="address_line1"
          autoComplete="address-line1"
          required
          minLength={2}
          maxLength={80}
          value={draft.address_line1}
          onChange={(event) => update("address_line1", event.target.value)}
        />
      </label>
      <label className="block text-sm sm:col-span-2">
        Area / Street / Landmark
        <Input
          name="address_line2"
          autoComplete="address-line2"
          maxLength={80}
          value={draft.address_line2}
          onChange={(event) => update("address_line2", event.target.value)}
        />
      </label>
      <label className="block text-sm sm:col-span-2">
        Delivery location
        <select
          name="delivery_location"
          required
          value={draft.delivery_location}
          onChange={(event) => chooseDeliveryLocation(event.target.value)}
          className="mt-2 flex h-12 w-full rounded-sm border border-border bg-white px-3 text-base outline-none focus:ring-2 focus:ring-ring"
        >
          <option value="">Choose an available locality, city, state, and PIN code</option>
          {props.deliveryLocations.map((location) => (
            <option key={location} value={location}>{formatDeliveryLocation(location)}</option>
          ))}
        </select>
      </label>
      {!isInline && (
        <label className="flex cursor-pointer items-center gap-3 text-sm sm:col-span-2">
          <input
            type="checkbox"
            name="is_default"
            checked={draft.is_default}
            onChange={(event) => update("is_default", event.target.checked)}
            className="h-4 w-4 accent-[#2C2520]"
          />
          Make this my default address
        </label>
      )}
      {isInline && (
        <label className="flex cursor-pointer items-center gap-3 rounded-sm bg-[#FAF7F2] p-3 text-sm sm:col-span-2">
          <input type="checkbox" name="save_address" defaultChecked className="h-4 w-4 accent-[#2C2520]" />
          Save this address for future orders
        </label>
      )}
    </>
  );

  if (isInline) {
    return <div className="grid gap-5 sm:grid-cols-2">{addressFields}</div>;
  }
  if (!onCancel) return null;

  return (
    <AnimatePresence>
      <motion.div
        className="fixed inset-0 z-[80] flex items-end justify-center bg-black/40 p-0 backdrop-blur-sm sm:items-center sm:p-5"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onMouseDown={(event) => {
          if (event.target === event.currentTarget) onCancel();
        }}
      >
        <motion.section
          role="dialog"
          aria-modal="true"
          aria-labelledby="address-form-title"
          ref={dialogRef}
          tabIndex={-1}
          initial={{ y: 24, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 24, opacity: 0 }}
          transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
          className="max-h-[92vh] w-full max-w-2xl overflow-y-auto bg-[#FAF7F2] p-5 shadow-2xl sm:p-8"
        >
          <div className="mb-6 flex items-start justify-between border-b border-stone-200 pb-4">
            <div>
              <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground">Address book</p>
              <h2 id="address-form-title" className="mt-1 font-serif text-3xl">
                {props.address ? "Edit address" : "Add an address"}
              </h2>
            </div>
            <button ref={closeButtonRef} type="button" onClick={onCancel} aria-label="Close address form" className="rounded-full p-2 hover:bg-white">
              <X size={20} aria-hidden="true" />
            </button>
          </div>
          <form onSubmit={submit}>
            <div className="grid gap-5 sm:grid-cols-2">{addressFields}</div>
            {error && <p role="alert" className="mt-5 rounded-sm bg-red-50 p-3 text-sm text-red-700">{error}</p>}
            <div className="mt-7 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <Button type="button" variant="outline" onClick={onCancel}>Cancel</Button>
              <Button type="submit" disabled={busy}>
                {busy ? "Saving address…" : "Save address"}
              </Button>
            </div>
          </form>
        </motion.section>
      </motion.div>
    </AnimatePresence>
  );
}
