import { getCatalog, getViewer } from "@/lib/data";
import { BagView } from "@/components/bag-view";

export const metadata = { title: "Your bag" };

export default async function BagPage() {
  const [{ products, settings }, viewer] = await Promise.all([getCatalog(), getViewer()]);
  return <BagView products={products} settings={settings} signedIn={Boolean(viewer)} />;
}

