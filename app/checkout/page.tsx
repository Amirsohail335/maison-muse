import { redirect } from "next/navigation";
import { getCatalog, requireUser } from "@/lib/data";
import { CheckoutForm } from "@/components/checkout-form";

export const metadata = { title: "Checkout" };

export default async function CheckoutPage() {
  const viewer = await requireUser("/checkout");
  if (viewer.demo) redirect("/bag");
  const { products, settings } = await getCatalog();
  return <CheckoutForm products={products} settings={settings} />;
}
