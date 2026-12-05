import Link from "next/link";
import Image from "next/image";
import { LogOut } from "lucide-react";
import { getCatalog, getOrders, getUserAddresses, requireUser } from "@/lib/data";
import { signOut } from "@/app/actions/auth";
import { statusLabel } from "@/lib/commerce";
import { AccountNameForm } from "@/components/account-name-form";
import { Button } from "@/components/ui/button";
import { LoyaltyProgress } from "@/components/loyalty-progress";
import { AddressBook } from "@/components/address-book";
import type { Order, UserAddress } from "@/lib/models";

export const metadata = { title: "My account" };

export default async function AccountPage({ searchParams }: { searchParams: Promise<{ notice?: string }> }) {
  const viewer = await requireUser("/account");
  const { notice } = await searchParams;
  const [orders, addresses, catalog] = await Promise.all([
    viewer.demo ? Promise.resolve([] as Order[]) : getOrders(false),
    viewer.demo ? Promise.resolve([] as UserAddress[]) : getUserAddresses(),
    getCatalog(),
  ]);
  const deliveryLocations = catalog.settings.delivery_locations;
  const productsById = new Map(catalog.products.map((product) => [product.id, product]));
  const displayName = viewer.name?.trim() || orders[0]?.customer_name.trim() || "";
  const emailName = viewer.email.split("@", 1)[0] || "there";

  return (
    <section className="mx-auto max-w-5xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
      <header className="grid min-w-0 gap-5 border-b border-border pb-7 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end sm:gap-8">
        <div className="min-w-0">
          <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground">My account</p>
          <h1 className="mt-2 break-words font-serif text-3xl leading-tight sm:text-5xl">
            Hello, {emailName}
          </h1>
          <p className="mt-3 break-all text-sm text-muted-foreground">Signed in as {viewer.email}</p>
        </div>
        <form action={signOut} className="w-full min-w-0 sm:w-auto">
          <Button variant="outline" className="min-h-12 w-full rounded-full px-6 sm:w-auto sm:min-w-32">
            <LogOut size={17} aria-hidden="true" />
            Sign out
          </Button>
        </form>
      </header>

      {notice && <p className="mt-6 rounded-sm bg-blush p-3 text-sm">{notice}</p>}
      {!viewer.demo && (
        <details className="mt-6 border border-border bg-white" open={!displayName}>
          <summary className="cursor-pointer px-4 py-3 text-sm font-medium hover:text-primary">
            {displayName ? "Edit display name" : "Add your name"}
          </summary>
          <div className="border-t border-border p-4 sm:p-5">
            <AccountNameForm initialName={displayName} />
          </div>
        </details>
      )}
      {viewer.admin && <Button asChild className="mt-6"><Link href="/admin">Open admin</Link></Button>}

      <div className="mt-8">
        <LoyaltyProgress userId={viewer.demo ? null : viewer.id} />
      </div>
      {!viewer.demo && <AddressBook initialAddresses={addresses} deliveryLocations={deliveryLocations} />}

      <div className="mt-10 flex items-end justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground">Your purchases</p>
          <h2 className="mt-1 font-serif text-3xl">My orders</h2>
        </div>
        <Link href="/shop" className="shrink-0 text-sm text-primary underline underline-offset-4">
          Shop all
        </Link>
      </div>

      {orders.length ? (
        <div className="mt-5 divide-y divide-border border-y border-border bg-white">
          {orders.map((order) => {
            const firstItem = order.order_items[0];
            const product = firstItem?.product_id ? productsById.get(firstItem.product_id) : undefined;
            return (
              <Link
                key={order.id}
                href={`/account/orders/${order.id}`}
                className="group flex min-w-0 items-center justify-between gap-4 px-2 py-5 transition-colors hover:bg-[#fbf9f6] sm:px-4"
              >
                <div className="flex min-w-0 items-center gap-3 sm:gap-4">
                  {firstItem && (
                    <div className="relative h-16 w-12 shrink-0 overflow-hidden bg-[#f4efe8]">
                      {product?.images[0]
                        ? <Image src={product.images[0]} alt="" fill unoptimized sizes="48px" className="object-cover" />
                        : <span className="flex h-full items-center justify-center px-1 text-center text-[9px] text-muted-foreground">No image</span>}
                    </div>
                  )}
                  <div className="min-w-0">
                    <p className="truncate font-medium">Order #{order.id.slice(0, 8)}</p>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {new Date(order.created_at).toLocaleDateString("en-IN")}
                    </p>
                    {firstItem && (
                      <div className="mt-2">
                        <p className="truncate text-sm">{firstItem.product_name}</p>
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          Quantity {firstItem.quantity}
                          {order.order_items.length > 1 && ` · +${order.order_items.length - 1} more item${order.order_items.length === 2 ? "" : "s"}`}
                        </p>
                      </div>
                    )}
                  </div>
                </div>
                <div className="shrink-0 text-right">
                  <p className="font-medium">₹{order.total}</p>
                  <p className="mt-1 inline-flex rounded-full bg-[#f4efe8] px-2.5 py-1 text-xs text-muted-foreground">
                    {statusLabel(order.status)}
                  </p>
                </div>
              </Link>
            );
          })}
        </div>
      ) : (
        <div className="mt-5 border border-border bg-white px-5 py-8 sm:px-8">
          <p className="text-sm text-muted-foreground">
            {viewer.demo
              ? "Demo accounts can browse the store, but real order history requires Supabase."
              : "You have not placed any orders yet."}
          </p>
          {!viewer.demo && (
            <Button asChild variant="outline" className="mt-5 rounded-full">
              <Link href="/shop">Explore the collection</Link>
            </Button>
          )}
        </div>
      )}
    </section>
  );
}
