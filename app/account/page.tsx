import Link from "next/link";
import { getOrders, requireUser } from "@/lib/data";
import { signOut } from "@/app/actions/auth";
import { statusLabel } from "@/lib/commerce";
import { Button } from "@/components/ui/button";

export const metadata = { title: "My account" };

export default async function AccountPage({ searchParams }: { searchParams: Promise<{ notice?: string }> }) {
  const viewer = await requireUser("/account");
  const { notice } = await searchParams;
  const orders = viewer.demo ? [] : await getOrders(false);
  return (
    <section className="mx-auto max-w-5xl px-5 py-12 lg:px-8">
      <div className="flex items-center justify-between"><div><p className="text-xs uppercase tracking-[0.2em] text-muted-foreground">My account</p><h1 className="mt-2 font-serif text-4xl">Hello, {viewer.email}</h1></div><form action={signOut}><Button variant="outline" size="sm">Sign out</Button></form></div>
      {notice && <p className="mt-6 rounded-sm bg-blush p-3 text-sm">{notice}</p>}
      {viewer.admin && <Button asChild className="mt-6"><Link href="/admin">Open admin</Link></Button>}
      <h2 className="mt-12 font-serif text-3xl">My orders</h2>
      {orders.length ? <div className="mt-5 divide-y divide-border border-y border-border">{orders.map((order) => <Link key={order.id} href={`/account/orders/${order.id}`} className="flex items-center justify-between py-5"><div><p className="font-medium">Order #{order.id.slice(0, 8)}</p><p className="mt-1 text-sm text-muted-foreground">{new Date(order.created_at).toLocaleDateString("en-IN")}</p></div><div className="text-right"><p>₹{order.total}</p><p className="mt-1 text-xs text-muted-foreground">{statusLabel(order.status)}</p></div></Link>)}</div> :
        <p className="mt-5 border-y border-border py-8 text-sm text-muted-foreground">{viewer.demo ? "Demo accounts can browse the store, but real order history requires Supabase." : "You have not placed any orders yet."}</p>}
    </section>
  );
}
