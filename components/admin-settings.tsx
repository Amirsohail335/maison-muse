"use client";

import { useState, type FormEvent } from "react";
import { saveSettings } from "@/app/actions/admin";
import type { Settings } from "@/lib/models";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function AdminSettings({ settings }: { settings: Settings }) {
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    try {
      const form = new FormData(event.currentTarget);
      const result = await saveSettings({
        store_name: form.get("store_name"),
        whatsapp_number: form.get("whatsapp_number"),
        upi_id: form.get("upi_id"),
        upi_qr_url: form.get("upi_qr_url"),
        cod_enabled: form.get("cod_enabled") === "on",
        delivery_charge: form.get("delivery_charge"),
        free_delivery_threshold: form.get("free_delivery_threshold"),
        low_stock_threshold: form.get("low_stock_threshold"),
        delivery_locations: form.get("delivery_locations"),
      });
      setMessage("error" in result ? result.error : "Settings saved.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Settings save failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="border border-border bg-white p-5 sm:p-7">
      <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground">Configuration</p>
      <h2 className="mt-1 font-serif text-3xl">Store settings</h2>
      <form onSubmit={submit} className="mt-5 space-y-4">
        <label className="block text-sm">Store name<Input name="store_name" required defaultValue={settings.store_name} /></label>
        <label className="block text-sm">WhatsApp number (country code and digits)<Input name="whatsapp_number" inputMode="numeric" defaultValue={settings.whatsapp_number} /></label>
        <label className="block text-sm">UPI ID<Input name="upi_id" defaultValue={settings.upi_id} /></label>
        <label className="block text-sm">UPI QR image URL (optional)<Input name="upi_qr_url" type="url" defaultValue={settings.upi_qr_url} /></label>
        <label className="block text-sm">Delivery charge (₹)<Input name="delivery_charge" type="number" min="0" step="0.01" required defaultValue={settings.delivery_charge} /></label>
        <label className="block text-sm">Free delivery threshold (₹)<Input name="free_delivery_threshold" type="number" min="0" step="0.01" required defaultValue={settings.free_delivery_threshold} /></label>
        <label className="block text-sm">Low-stock alert threshold<Input name="low_stock_threshold" type="number" min="0" step="1" required defaultValue={settings.low_stock_threshold} /></label>
        <label className="block text-sm">
          Delivery locations (India)
          <textarea
            name="delivery_locations"
            rows={4}
            defaultValue={settings.delivery_locations.join("\n")}
            placeholder={"Yelahanka | Bengaluru | Karnataka | 560064\nWhitefield | Bengaluru | Karnataka | 560066"}
            className="mt-2 w-full rounded-sm border border-border bg-white p-3 outline-none focus:ring-2 focus:ring-ring"
          />
        </label>
        <p className="-mt-2 text-xs text-muted-foreground">
          One location per line: locality or village | city | state | six-digit PIN code. Checkout stays unavailable until at least one is configured.
        </p>
        <label className="flex items-center gap-2 text-sm"><input name="cod_enabled" type="checkbox" defaultChecked={settings.cod_enabled} />Enable cash on delivery</label>
        {message && <p role="status" className="text-sm">{message}</p>}
        <Button disabled={busy} className="w-full">{busy ? "Saving…" : "Save settings"}</Button>
      </form>
    </section>
  );
}
