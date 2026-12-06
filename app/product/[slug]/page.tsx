import type { Metadata } from "next";
import Link from "next/link";
import { Check, ChevronRight, Sparkles } from "lucide-react";
import { notFound } from "next/navigation";
import { getCatalog } from "@/lib/data";
import { unitPrice } from "@/lib/commerce";
import { AddToBag } from "@/components/add-to-bag";
import { ProductImageGallery } from "@/components/product-image-gallery";
import { ProductDeliveryChecker } from "@/components/product-delivery-checker";
import { ProductDetailsAccordion } from "@/components/product-details-accordion";
import { ProductCard } from "@/components/product-card";

function isPlaceholderDescription(description: string) {
  const normalized = description.trim().replace(/\s+/g, " ");
  if (!normalized || /\b(lorem ipsum|most attractive|placeholder|test description|product description)\b/i.test(normalized)) {
    return true;
  }
  const words = normalized.toLowerCase().match(/[a-z0-9]+/g) ?? [];
  for (let phraseLength = 1; phraseLength <= Math.floor(words.length / 2); phraseLength++) {
    if (words.length % phraseLength !== 0 || words.length / phraseLength < 2) continue;
    const phrase = words.slice(0, phraseLength);
    if (words.every((word, index) => word === phrase[index % phraseLength])) return true;
  }
  return false;
}

function productDescription(description: string) {
  return isPlaceholderDescription(description)
    ? "A thoughtfully chosen piece to bring a polished finishing touch to everyday moments and special occasions."
    : description.trim();
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const { products } = await getCatalog();
  const product = products.find((item) => item.slug === slug);
  return { title: product?.name ?? "Product" };
}

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { products, categories, settings } = await getCatalog();
  const product = products.find((item) => item.slug === slug && item.active);
  if (!product) notFound();
  const category = categories.find((item) => item.slug === product.category_slug);
  const categoryName = category?.name ?? product.category_slug.replaceAll("-", " ");
  const currentPrice = unitPrice(product);
  const discountPercentage = product.discount_price !== null
    ? Math.round(((product.price - currentPrice) / product.price) * 100)
    : 0;
  const relatedProducts = [
    ...products.filter((item) => item.active && item.id !== product.id && item.category_slug === product.category_slug),
    ...products.filter((item) => item.active && item.id !== product.id && item.category_slug !== product.category_slug),
  ].slice(0, 4);
  const highlights = product.category_slug.toLowerCase().includes("jewel")
    ? ["Tarnish-resistant finish", "Skin-safe, thoughtfully selected pieces", "Easy to style from day to evening"]
    : ["Thoughtfully selected by Mahira & Muse", "Easy to style for everyday or occasion wear", "A polished finishing touch for your wardrobe"];
  const detailItems = [
    {
      id: "dimensions-material",
      title: "Dimensions & Material",
      content: "Exact dimensions and material details are not included in this listing. Please contact our team if you need specific measurements or composition details before ordering.",
    },
    {
      id: "jewellery-care",
      title: "Jewellery Care",
      content: "Keep jewellery away from water, perfume, lotions and harsh chemicals. Store it dry in a pouch or box, and gently wipe with a soft cloth after wear.",
    },
    {
      id: "shipping-returns",
      title: "Shipping & 7-Day Returns",
      content: "Orders are dispatched within 24 hours; transit time varies by destination. Contact us within 7 days of receiving your order to start a return request, and wait for our team to confirm the next steps before shipping an item back.",
    },
  ];

  return (
    <div className="mx-auto max-w-6xl px-6 py-8 sm:py-10">
      <nav aria-label="Breadcrumb" className="mb-7 flex flex-wrap items-center gap-2 text-xs text-[#71655e]">
        <Link href="/" className="transition-colors hover:text-[#6B2D38]">Home</Link>
        <ChevronRight size={13} aria-hidden="true" />
        <Link href={category ? `/category/${category.slug}` : "/shop"} className="capitalize transition-colors hover:text-[#6B2D38]">
          {categoryName}
        </Link>
        <ChevronRight size={13} aria-hidden="true" />
        <span aria-current="page" className="text-[#2C2520]">{product.name}</span>
      </nav>

      <div className="grid items-start gap-8 lg:grid-cols-12 lg:gap-12">
        <div className="lg:col-span-7">
          <ProductImageGallery key={product.id} images={product.images} productName={product.name} />
        </div>

        <div className="space-y-6 lg:sticky lg:top-28 lg:col-span-5 lg:self-start">
          <div>
            <p className="text-[11px] uppercase tracking-[0.24em] text-[#71655e]">{categoryName}</p>
            <h1 className="mt-3 font-serif text-4xl leading-tight text-[#2C2520] sm:text-5xl">{product.name}</h1>
          </div>

          <div>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
              <span className="font-serif text-2xl text-[#2C2520]">₹{currentPrice}</span>
              {product.discount_price !== null && (
                <span className="text-sm text-[#8b7e76] line-through">₹{product.price}</span>
              )}
              {discountPercentage > 0 && (
                <span className="rounded-full bg-[#6B2D38] px-3 py-1 text-[10px] font-semibold tracking-[0.12em] text-white">
                  {discountPercentage}% OFF
                </span>
              )}
            </div>
            <p className="mt-1 text-xs text-[#71655e]">Inclusive of all taxes</p>
          </div>

          <div className="space-y-3">
            {productDescription(product.description).split(/\n{2,}/).map((paragraph, index) => (
              <p key={`${index}-${paragraph}`} className="text-sm leading-6 text-[#625851]">{paragraph}</p>
            ))}
            <ul className="space-y-2 pt-1">
              {highlights.map((highlight) => (
                <li key={highlight} className="flex items-start gap-2.5 text-sm text-[#4e443e]">
                  <Check size={16} className="mt-0.5 shrink-0 text-[#6B2D38]" aria-hidden="true" />
                  {highlight}
                </li>
              ))}
            </ul>
          </div>

          {product.stock > 0 && product.stock <= 5 && (
            <p className="inline-flex items-center gap-2 rounded-full border border-[#ead5d6] bg-[#fbf2f1] px-3 py-1.5 text-xs font-medium text-[#6B2D38]" role="status">
              <span className="h-2 w-2 rounded-full bg-[#6B2D38] motion-safe:animate-pulse" aria-hidden="true" />
              Only {product.stock} left
            </p>
          )}

          <AddToBag product={product} showPurchaseOptions />

          <ProductDeliveryChecker
            deliveryLocations={settings.delivery_locations}
            codEnabled={settings.cod_enabled}
          />

          <div className="flex gap-3 border border-[#eaded2] bg-[#f7f1e9] p-4 text-sm text-[#2C2520]">
            <Sparkles size={18} className="mt-0.5 shrink-0 text-[#6B2D38]" aria-hidden="true" />
            <p>
              Buy 4 products and unlock 50% off your 5th item.
              <span className="mt-1 block text-xs text-[#71655e]">The reward applies to the lowest-priced eligible item.</span>
            </p>
          </div>

          <ProductDetailsAccordion items={detailItems} />
        </div>
      </div>

      {relatedProducts.length > 0 && (
        <section className="mt-20 border-t border-[#e8dfd5] pt-12" aria-labelledby="pair-it-with">
          <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-[10px] uppercase tracking-[0.25em] text-[#71655e]">A considered pairing</p>
              <h2 id="pair-it-with" className="mt-2 font-serif text-3xl text-[#2C2520]">Pair It With</h2>
            </div>
            <Link href="/shop" className="text-xs font-medium uppercase tracking-[0.12em] text-[#6B2D38] underline underline-offset-4">
              Explore the collection
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
            {relatedProducts.map((relatedProduct) => (
              <ProductCard key={relatedProduct.id} product={relatedProduct} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
