import { isDemo } from "@/lib/supabase/config";
import { getCatalog, getCoupons, getOrders, requireAdmin } from "@/lib/data";
import { AdminOrders } from "@/components/admin-orders";
import { AdminCoupons } from "@/components/admin-coupons";
import { AdminProducts } from "@/components/admin-products";
import { AdminSettings } from "@/components/admin-settings";
import { storeConfig } from "@/lib/store-config";

export const metadata = { title: "Admin" };

export default async function AdminPage() {
  await requireAdmin();
  if (isDemo) return <section className="mx-auto max-w-3xl px-5 py-20"><h1 className="font-serif text-4xl">Demo admin</h1><p className="mt-4 text-muted-foreground">Connect Supabase to manage products, settings, and orders.</p></section>;
  const [{ products, settings, categories }, orders, coupons] = await Promise.all([
    getCatalog(),
    getOrders(true),
    getCoupons(),
  ]);
  const lowStock = products.filter((product) => product.active && product.stock <= settings.low_stock_threshold);
  return (
    <section className="mx-auto max-w-7xl px-5 py-12 lg:px-8">
      <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground">Store administration</p>
      <h1 className="mt-2 font-serif text-5xl">Manage your store</h1>
      <div className="mt-8 grid gap-4 sm:grid-cols-3">
        <div className="border border-border bg-white p-5"><p className="text-sm text-muted-foreground">Orders</p><p className="mt-2 font-serif text-3xl">{orders.length}</p></div>
        <div className="border border-border bg-white p-5"><p className="text-sm text-muted-foreground">Needs attention</p><p className="mt-2 font-serif text-3xl">{orders.filter((order) => order.status === "pending" || order.status === "pending_verification").length}</p></div>
        <div className="border border-border bg-white p-5"><p className="text-sm text-muted-foreground">Low stock</p><p className="mt-2 font-serif text-3xl">{lowStock.length}</p><p className="mt-1 text-xs text-muted-foreground">{lowStock.slice(0, 3).map((product) => product.name).join(", ") || "All stocked"}</p></div>
      </div>
      <div className="mt-10 grid gap-12 xl:grid-cols-[minmax(0,1.3fr)_minmax(320px,.7fr)]">
        <AdminOrders orders={orders} seller={storeConfig} />
        <AdminSettings settings={settings} />
      </div>
      <div className="mt-14 border-t border-border pt-12">
        <AdminCoupons coupons={coupons} />
      </div>
      <div className="mt-14 border-t border-border pt-12">
        <AdminProducts products={products} categories={categories} />
      </div>
    </section>
  );
}
