"use client";

import { useState } from "react";
import { changeOrderStatus, paymentProofUrl } from "@/app/actions/admin";
import { statusLabel } from "@/lib/commerce";
import type { Order } from "@/lib/models";
import { Button } from "@/components/ui/button";

const statuses = ["pending", "pending_verification", "confirmed", "shipped", "delivered", "cancelled"] as const;

export function AdminOrders({ orders }: { orders: Order[] }) {
  const [values, setValues] = useState<Record<string, string>>({});
  const [messages, setMessages] = useState<Record<string, string>>({});
  const [proofs, setProofs] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState<string | null>(null);

  async function update(order: Order) {
    const status = values[order.id] ?? order.status;
    setBusy(order.id);
    try {
      const result = await changeOrderStatus(order.id, status);
      setMessages({ ...messages, [order.id]: "error" in result ? result.error : "Order updated." });
    } catch (error) {
      setMessages({ ...messages, [order.id]: error instanceof Error ? error.message : "Order update failed." });
    } finally {
      setBusy(null);
    }
  }

  async function viewProof(order: Order) {
    if (!order.payment_screenshot) return;
    setMessages({ ...messages, [order.id]: "" });
    try {
      const result = await paymentProofUrl(order.payment_screenshot);
      if ("error" in result) setMessages({ ...messages, [order.id]: result.error });
      else setProofs({ ...proofs, [order.id]: result.url });
    } catch (error) {
      setMessages({ ...messages, [order.id]: error instanceof Error ? error.message : "Could not load payment proof." });
    }
  }

  return (
    <section>
      <h2 className="font-serif text-3xl">Orders ({orders.length})</h2>
      <div className="mt-5 divide-y divide-border border-y border-border">
        {orders.map((order) => (
          <article key={order.id} className="py-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div><p className="font-medium">{order.customer_name}</p><p className="mt-1 text-sm text-muted-foreground">#{order.id.slice(0, 8)} · {new Date(order.created_at).toLocaleString("en-IN")}</p></div>
              <div className="text-right">
                <p className="font-medium">₹{order.total}</p>
                {order.discount_amount > 0 && (
                  <p className="mt-1 text-xs text-primary">
                    -₹{order.discount_amount} {order.coupon_code ?? (order.is_fifth_item_reward_used ? "5th-item reward" : "discount")}
                  </p>
                )}
              </div>
            </div>
            <div className="mt-4 grid gap-4 text-sm sm:grid-cols-2">
              <div><p><span className="text-muted-foreground">Phone:</span> {order.phone}</p><p className="mt-1"><span className="text-muted-foreground">Email:</span> {order.email || "Not provided"}</p><p className="mt-1"><span className="text-muted-foreground">Payment:</span> {order.payment_method.toUpperCase()}</p></div>
              <p className="whitespace-pre-line"><span className="text-muted-foreground">Address:</span> {order.address}</p>
            </div>
            <ul className="mt-4 space-y-1 text-sm">{order.order_items.map((item, index) => <li key={`${order.id}-${index}`} className="flex justify-between"><span>{item.quantity} × {item.product_name}</span><span>₹{item.unit_price * item.quantity}</span></li>)}</ul>
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <select aria-label={`Status for order ${order.id}`} value={values[order.id] ?? order.status} onChange={(event) => setValues({ ...values, [order.id]: event.target.value })} className="h-10 border border-border bg-white px-3 text-sm">
                {statuses.map((status) => <option key={status} value={status}>{statusLabel(status)}</option>)}
              </select>
              <Button size="sm" variant="outline" disabled={busy === order.id} onClick={() => update(order)}>{busy === order.id ? "Updating…" : "Update status"}</Button>
              {order.payment_screenshot && <Button size="sm" variant="outline" onClick={() => viewProof(order)}>View payment proof</Button>}
              {proofs[order.id] && <a className="text-sm underline" href={proofs[order.id]} target="_blank" rel="noreferrer">Open signed proof</a>}
            </div>
            {messages[order.id] && <p role="status" className="mt-3 text-sm">{messages[order.id]}</p>}
          </article>
        ))}
        {!orders.length && <p className="py-8 text-sm text-muted-foreground">No orders yet.</p>}
      </div>
    </section>
  );
}
