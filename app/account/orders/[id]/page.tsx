import { notFound } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { getCatalog, getOrders, requireUser } from "@/lib/data";
import { statusLabel, whatsappUrl } from "@/lib/commerce";
import { CancelOrderButton } from "@/components/cancel-order-button";
import { OrderInvoicePrintModal } from "@/components/admin/OrderInvoicePrintModal";
import { storeConfig } from "@/lib/store-config";

export default async function OrderPage({ params }: { params: Promise<{ id: string }> }) {
  await requireUser("/account");
  const { id } = await params;
  const [orders, { products, settings }] = await Promise.all([getOrders(false), getCatalog()]);
  const order = orders.find((item) => item.id === id);
  if (!order) notFound();
  const contactUrl = settings.whatsapp_number ? whatsappUrl(order, settings.whatsapp_number) : null;
  const productsById = new Map(products.map((product) => [product.id, product]));
  return (
    <section className="mx-auto max-w-3xl px-5 py-12 lg:px-8">
      <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground">Order status</p>
      <h1 className="mt-2 font-serif text-4xl">{statusLabel(order.status)}</h1>
      <p className="mt-3 text-sm text-muted-foreground">Order #{order.id.slice(0, 8)} · {new Date(order.created_at).toLocaleDateString("en-IN")}</p>
      {order.status === "delivered" && (
        <div className="mt-4">
          <OrderInvoicePrintModal orders={[order]} seller={storeConfig} triggerLabel="Download Invoice" />
        </div>
      )}
      <div className="mt-8 divide-y divide-border border-y border-border">
        {order.order_items.map((item) => {
          const product = item.product_id ? productsById.get(item.product_id) : undefined;
          const image = product?.images[0];
          const itemDetails = (
            <div className="flex min-w-0 items-center gap-4">
              <div className="relative h-20 w-16 shrink-0 overflow-hidden bg-[#f4efe8]">
                {image
                  ? <Image src={image} alt="" fill unoptimized sizes="64px" className="object-cover" />
                  : <span className="flex h-full items-center justify-center px-1 text-center text-[10px] text-muted-foreground">Image unavailable</span>}
              </div>
              <div className="min-w-0">
                <p className={`truncate ${product?.active ? "group-hover:underline" : ""}`}>{item.product_name}</p>
                <p className="mt-1 text-sm text-muted-foreground">Quantity {item.quantity}</p>
              </div>
            </div>
          );
          return (
            <div key={`${item.product_id}-${item.product_name}`} className="flex items-center justify-between gap-4 py-4">
              {product?.active
                ? <Link href={`/product/${product.slug}`} aria-label={`View ${item.product_name} in shop`} className="group min-w-0 rounded-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary">{itemDetails}</Link>
                : itemDetails}
              <p className="shrink-0">₹{item.unit_price * item.quantity}</p>
            </div>
          );
        })}
      </div>
      <dl className="mt-8 grid grid-cols-2 gap-4 text-sm">
        <dt className="text-muted-foreground">Subtotal</dt><dd className="text-right">₹{order.subtotal}</dd>
        {order.discount_amount > 0 && (
          <>
            <dt className="text-muted-foreground">
              Discount {order.coupon_code ? `(${order.coupon_code})` : order.is_fifth_item_reward_used ? "(50% fifth-item reward)" : ""}
            </dt>
            <dd className="text-right text-primary">-₹{order.discount_amount}</dd>
          </>
        )}
        <dt className="text-muted-foreground">Delivery</dt><dd className="text-right">₹{order.delivery_charge}</dd>
        <dt className="border-t border-border pt-4 font-medium">Total</dt><dd className="border-t border-border pt-4 text-right font-medium">₹{order.total}</dd>
      </dl>
      {contactUrl && <a href={contactUrl} target="_blank" rel="noreferrer" className="mt-8 inline-flex h-12 items-center justify-center bg-primary px-6 text-sm text-white">Contact us on WhatsApp</a>}
      {(order.status === "pending" || order.status === "pending_verification") && <CancelOrderButton orderId={order.id} />}
    </section>
  );
}
