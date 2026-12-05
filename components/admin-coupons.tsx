"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { saveCoupon } from "@/app/actions/admin";
import type { Coupon } from "@/lib/models";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

function localDateTime(value: string | null) {
  if (!value) return "";
  const date = new Date(value);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
}

function CouponForm({ coupon }: { coupon?: Coupon }) {
  const router = useRouter();
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    const form = new FormData(event.currentTarget);
    try {
      const result = await saveCoupon({
        id: coupon?.id,
        code: form.get("code"),
        discount_type: form.get("discount_type"),
        discount_value: form.get("discount_value"),
        min_order_amount: form.get("min_order_amount"),
        max_discount_amount: form.get("max_discount_amount"),
        usage_limit: form.get("usage_limit"),
        expires_at: form.get("expires_at")
          ? new Date(String(form.get("expires_at"))).toISOString()
          : "",
        is_active: form.get("is_active") === "on",
      });
      setMessage("error" in result ? result.error : "Coupon saved.");
      if ("success" in result) router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Coupon could not be saved.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="grid gap-4 border border-border bg-white p-5 sm:grid-cols-2">
      {coupon && <input type="hidden" name="id" value={coupon.id} />}
      <label className="text-sm">
        Coupon code
        <Input name="code" required minLength={3} maxLength={64} defaultValue={coupon?.code} placeholder="WELCOME10" readOnly={Boolean(coupon)} />
      </label>
      <label className="text-sm">
        Discount type
        <select
          name="discount_type"
          defaultValue={coupon?.discount_type ?? "percentage"}
          className="mt-2 h-12 w-full border border-border bg-white px-3"
        >
          <option value="percentage">Percentage</option>
          <option value="fixed">Fixed INR</option>
        </select>
      </label>
      <label className="text-sm">
        Discount value
        <Input name="discount_value" type="number" min="0.01" step="0.01" required defaultValue={coupon?.discount_value} />
      </label>
      <label className="text-sm">
        Minimum order (INR)
        <Input name="min_order_amount" type="number" min="0" step="0.01" required defaultValue={coupon?.min_order_amount ?? 0} />
      </label>
      <label className="text-sm">
        Maximum discount (INR, optional)
        <Input name="max_discount_amount" type="number" min="0.01" step="0.01" defaultValue={coupon?.max_discount_amount ?? ""} />
      </label>
      <label className="text-sm">
        Usage limit (optional)
        <Input name="usage_limit" type="number" min="1" step="1" defaultValue={coupon?.usage_limit ?? ""} />
      </label>
      <label className="text-sm">
        Expiry (optional)
        <Input name="expires_at" type="datetime-local" defaultValue={localDateTime(coupon?.expires_at ?? null)} />
      </label>
      <label className="flex items-center gap-2 pt-7 text-sm">
        <input name="is_active" type="checkbox" defaultChecked={coupon?.is_active ?? true} />
        Active
      </label>
      {coupon && (
        <p className="text-xs text-muted-foreground sm:col-span-2">
          Used {coupon.used_count}{coupon.usage_limit === null ? " times" : ` of ${coupon.usage_limit} uses`}
        </p>
      )}
      {message && <p role="status" className="text-sm sm:col-span-2">{message}</p>}
      <Button disabled={busy} className="sm:col-span-2">
        {busy ? "Saving…" : coupon ? "Save coupon" : "Create coupon"}
      </Button>
    </form>
  );
}

export function AdminCoupons({ coupons }: { coupons: Coupon[] }) {
  return (
    <section>
      <div>
        <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground">Promotions</p>
        <h2 className="mt-1 font-serif text-3xl">Coupon codes</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          Coupons cannot stack with an unlocked fifth-item reward. Percentage coupons can have a maximum discount.
        </p>
      </div>
      <div className="mt-5">
        <CouponForm />
      </div>
      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        {coupons.map((coupon) => <CouponForm key={coupon.id} coupon={coupon} />)}
        {!coupons.length && (
          <p className="border border-border bg-white p-5 text-sm text-muted-foreground">
            No coupons found. The migration seeds WELCOME10 and FLAT100.
          </p>
        )}
      </div>
    </section>
  );
}
