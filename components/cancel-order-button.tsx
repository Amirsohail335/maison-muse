"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { cancelOrder } from "@/app/actions/orders";
import { Button } from "@/components/ui/button";

export function CancelOrderButton({ orderId }: { orderId: string }) {
  const router = useRouter();
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function cancel() {
    if (!window.confirm("Cancel this order? This cannot be undone.")) return;
    setBusy(true);
    setMessage("");
    try {
      const result = await cancelOrder(orderId);
      if ("error" in result) setMessage(result.error);
      else router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "The order could not be cancelled.");
    } finally {
      setBusy(false);
    }
  }

  return <div className="mt-8"><Button variant="outline" disabled={busy} onClick={cancel}>{busy ? "Cancelling…" : "Cancel order"}</Button>{message && <p role="status" className="mt-3 text-sm text-red-700">{message}</p>}</div>;
}
