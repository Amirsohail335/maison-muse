"use client";

import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "motion/react";
import { X } from "lucide-react";
import type { Order } from "@/lib/models";
import type { StoreInvoiceConfig } from "@/lib/store-config";
import {
  amountInWords,
  formatInvoiceCurrency,
  formatInvoiceDate,
  invoiceAddress,
  invoicePaymentStatus,
  invoicePincode,
  invoiceYear,
  paymentMethodLabel,
  shortOrderId,
} from "@/lib/invoice-utils";
import { Button } from "@/components/ui/button";

function InvoiceSheet({ order, seller }: { order: Order; seller: StoreInvoiceConfig }) {
  const shortId = shortOrderId(order.id);
  const payment = invoicePaymentStatus(order);
  const pincode = invoicePincode(order.address);
  const address = invoiceAddress(order.address);
  const discountLabel = order.coupon_code
    ? `Discount (${order.coupon_code})`
    : order.is_fifth_item_reward_used ? "Discount (Loyalty 5th Item 50% Off)" : "Discount";
  const sellerAddress = [seller.addressLine1, seller.city, seller.state, seller.pincode]
    .filter(Boolean)
    .join(", ");
  const supportTelephone = seller.supportPhone.replace(/[^\d+]/g, "");
  const paymentBadgeStyles = {
    paid: "border-black bg-black text-white",
    due: "border-black bg-white text-black",
    pending: "border-black bg-white text-black",
    cancelled: "border-black bg-black text-white",
  }[payment.kind];

  return (
    <article className="invoice-page mx-auto max-w-[190mm] bg-white p-2 text-black sm:p-6">
      <header className="flex items-start justify-between gap-6">
        <div>
          <p className="font-serif text-2xl font-semibold">{seller.brandName}</p>
          <p className="mt-1 text-sm">{seller.legalName}</p>
        </div>
        <div className="text-right text-xs">
          <p className="font-semibold uppercase tracking-wide">Order ID</p>
          <p className="mt-1 text-base font-bold">#MM-{shortId}</p>
          <p className="mt-1">Order Date: {formatInvoiceDate(order.created_at)}</p>
        </div>
      </header>

      <div className={`mt-4 inline-flex max-w-full border-2 px-3 py-2 text-sm font-bold ${paymentBadgeStyles}`}>
        {payment.label}
      </div>

      <div className="mt-5 grid gap-5 border-y border-black py-4 sm:grid-cols-2">
        <section>
          <h2 className="text-xs font-bold uppercase tracking-wider">Deliver To</h2>
          <p className="mt-2 text-lg font-bold">{order.customer_name}</p>
          <p className="mt-1 whitespace-pre-line text-sm leading-5">{address}</p>
          <p className="mt-3 text-xs font-semibold uppercase tracking-wider">PIN Code</p>
          <p className="text-2xl font-bold tracking-[0.18em]">{pincode ?? "Not available"}</p>
          <a className="mt-2 inline-block text-base font-bold underline" href={`tel:+91${order.phone}`}>
            +91 {order.phone}
          </a>
        </section>
        <section>
          <h2 className="text-xs font-bold uppercase tracking-wider">From (Seller)</h2>
          <p className="mt-2 font-bold">{seller.brandName}</p>
          <p className="text-sm">{seller.legalName}</p>
          {sellerAddress && <p className="mt-1 whitespace-pre-line text-sm leading-5">{sellerAddress}, India</p>}
          {seller.supportPhone && (
            <p className="mt-2 text-sm">
              Support: <a className="font-semibold underline" href={`tel:${supportTelephone}`}>{seller.supportPhone}</a>
            </p>
          )}
          {seller.supportEmail && <p className="mt-1 text-sm">{seller.supportEmail}</p>}
        </section>
      </div>

      <div className="my-4 flex items-center gap-3 text-[10px] font-medium uppercase tracking-[0.2em] text-neutral-500">
        <span className="flex-1 border-t border-dashed border-neutral-500" />
        Fold / paste on outer packet
        <span className="flex-1 border-t border-dashed border-neutral-500" />
      </div>

      <section>
        <div className="flex items-end justify-between gap-4">
          <div>
            <h1 className="font-serif text-xl font-bold">Bill of Supply / Retail Invoice</h1>
            {seller.gstin.trim() && <p className="mt-1 text-xs">GSTIN: {seller.gstin}</p>}
          </div>
          <div className="text-right text-xs leading-5">
            <p><span className="font-semibold">Invoice No:</span> INV-{invoiceYear(order.created_at)}-{shortId}</p>
            <p><span className="font-semibold">Invoice Date:</span> {formatInvoiceDate(order.created_at)}</p>
            <p><span className="font-semibold">Payment Method:</span> {paymentMethodLabel(order.payment_method)}</p>
            <p><span className="font-semibold">Payment Status:</span> {payment.label}</p>
          </div>
        </div>

        <table className="mt-5 w-full border-collapse text-left text-xs">
          <thead>
            <tr className="border-y-2 border-black">
              <th className="py-2 pr-2">#</th>
              <th className="py-2 pr-2">Item Description</th>
              <th className="py-2 px-2 text-right">Qty</th>
              <th className="py-2 px-2 text-right">Unit Price (₹)</th>
              <th className="py-2 pl-2 text-right">Amount (₹)</th>
            </tr>
          </thead>
          <tbody>
            {order.order_items.map((item, index) => (
              <tr key={`${item.product_id}-${index}`} className="border-b border-neutral-300">
                <td className="py-2 pr-2">{index + 1}</td>
                <td className="py-2 pr-2">{item.product_name}</td>
                <td className="py-2 px-2 text-right">{item.quantity}</td>
                <td className="py-2 px-2 text-right">{formatInvoiceCurrency(item.unit_price)}</td>
                <td className="py-2 pl-2 text-right">{formatInvoiceCurrency(item.unit_price * item.quantity)}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="ml-auto mt-5 w-full max-w-xs text-sm">
          <div className="flex justify-between gap-4 py-1"><span>Subtotal</span><span>{formatInvoiceCurrency(order.subtotal)}</span></div>
          {order.discount_amount > 0 && (
            <div className="flex justify-between gap-4 py-1">
              <span>{discountLabel}</span><span>-{formatInvoiceCurrency(order.discount_amount)}</span>
            </div>
          )}
          <div className="flex justify-between gap-4 py-1">
            <span>Delivery / Shipping Charges</span>
            <span>{order.delivery_charge === 0 ? "FREE" : formatInvoiceCurrency(order.delivery_charge)}</span>
          </div>
          <div className="mt-2 flex justify-between gap-4 border-t-2 border-black py-2 text-base font-bold">
            <span>Grand Total (₹)</span><span>{formatInvoiceCurrency(order.total)}</span>
          </div>
          <p className="text-right text-xs italic">{amountInWords(order.total)}</p>
        </div>
      </section>

      <footer className="mt-6 border-t border-black pt-3 text-center text-xs leading-5">
        Thank you for shopping with {seller.brandName}. For exchanges or queries within 7 days, contact us on WhatsApp at{" "}
        {seller.supportPhone}.
        {seller.supportEmail && <span className="block">Email: {seller.supportEmail}</span>}
      </footer>
    </article>
  );
}

export function OrderInvoicePrintModal({
  orders,
  seller,
  triggerLabel,
}: {
  orders: Order[];
  seller: StoreInvoiceConfig;
  triggerLabel?: string;
}) {
  const [open, setOpen] = useState(false);
  const dialogId = useId();
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.body.classList.add("invoice-print-mode");
    closeRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.body.classList.remove("invoice-print-mode");
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <>
      <Button type="button" variant="outline" size="sm" onClick={() => setOpen(true)}>
        {triggerLabel ?? "Print Invoice"}
      </Button>
      {open && typeof document !== "undefined" && createPortal(
        <AnimatePresence>
          {open && (
            <motion.div
              className="invoice-modal-overlay fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-3 sm:p-6"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onMouseDown={(event) => {
                if (event.target === event.currentTarget) setOpen(false);
              }}
            >
              <motion.section
                role="dialog"
                aria-modal="true"
                aria-labelledby={`${dialogId}-title`}
                className="invoice-modal-panel max-h-[95vh] w-full max-w-5xl overflow-y-auto bg-[#FAF7F2] p-4 shadow-2xl sm:p-6"
                initial={{ y: 12, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                exit={{ y: 12, opacity: 0 }}
              >
                <div className="invoice-screen-only mb-5 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 id={`${dialogId}-title`} className="font-serif text-2xl">Printable invoice & delivery slip</h2>
                    <p className="mt-1 text-xs text-muted-foreground">Choose “Save as PDF” in the print dialog to download a PDF.</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button type="button" onClick={() => window.print()}>Print Invoice</Button>
                    <button
                      ref={closeRef}
                      type="button"
                      onClick={() => setOpen(false)}
                      aria-label="Close invoice preview"
                      className="rounded-full p-2 text-stone-600 hover:bg-white"
                    >
                      <X size={20} aria-hidden="true" />
                    </button>
                  </div>
                </div>
                <div id="printable-invoice">
                  {orders.map((order) => <InvoiceSheet key={order.id} order={order} seller={seller} />)}
                </div>
              </motion.section>
            </motion.div>
          )}
        </AnimatePresence>,
        document.body,
      )}
    </>
  );
}
