import { redirect } from "next/navigation";
import { getCatalog, getUserAddresses, requireUser } from "@/lib/data";
import { CheckoutForm } from "@/components/checkout-form";

export const metadata = { title: "Checkout" };

export default async function CheckoutPage() {
  const viewer = await requireUser("/checkout");
  if (viewer.demo) redirect("/bag");
  const [{ products, settings }, addresses] = await Promise.all([getCatalog(), getUserAddresses()]);
  return <CheckoutForm products={products} settings={settings} userId={viewer.id} initialAddresses={addresses} />;
}
