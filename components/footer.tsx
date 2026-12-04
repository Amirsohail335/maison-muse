import Link from "next/link";
import { ArrowUp, ArrowUpRight, Gem, MessageCircle, PackageCheck, RotateCcw, ShieldCheck } from "lucide-react";
import { whatsappContactUrl } from "@/lib/commerce";
import type { Category } from "@/lib/models";
import { FadeIn } from "@/components/FadeIn";

const trustItems = [
  { icon: Gem, title: "Handpicked Quality", detail: "Tarnish-resistant / Skin-safe" },
  { icon: RotateCcw, title: "Easy 7-Day Returns", detail: "Start a return within 7 days" },
  { icon: ShieldCheck, title: "Secure UPI & COD Payments", detail: "Pay by UPI or cash on delivery" },
  { icon: PackageCheck, title: "Dispatched in 24 Hours", detail: "Orders dispatched within 24 hours" },
];

const footerLinkClassName =
  "text-sm text-[#615852] transition-colors hover:text-primary hover:underline hover:underline-offset-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary";

export function Footer({
  storeName,
  categories,
  whatsappNumber,
}: {
  storeName: string;
  categories: Category[];
  whatsappNumber: string;
}) {
  const supportUrl = whatsappContactUrl(whatsappNumber, "Hi, I have a question about my order.");

  return (
    <>
      <section aria-label="Store promises" className="mt-20 border-y border-[#e8dfd5] bg-[#f7f3ed] py-10 sm:py-12">
        <div className="mx-auto max-w-7xl px-5 lg:px-8">
          <div className="mb-7 flex items-center justify-center gap-4">
            <span aria-hidden="true" className="h-px w-8 bg-[#cdb7ae] sm:w-12" />
            <h2 className="text-[10px] font-medium uppercase tracking-[0.3em] text-primary sm:text-xs">
              The Mahira Promise
            </h2>
            <span aria-hidden="true" className="h-px w-8 bg-[#cdb7ae] sm:w-12" />
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {trustItems.map(({ icon: Icon, title, detail }) => (
              <article
                key={title}
                className="group flex min-h-40 flex-col items-center justify-center rounded-sm border border-[#e8dfd5] bg-white px-4 py-6 text-center shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-[#cdb7ae] hover:shadow-lg motion-reduce:transform-none motion-reduce:transition-none"
              >
                <span className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-[#f4efe8] text-primary transition-colors duration-300 group-hover:bg-primary group-hover:text-white">
                  <Icon aria-hidden="true" className="h-5 w-5" strokeWidth={1.7} />
                </span>
                <h3 className="font-serif text-base">{title}</h3>
                <p className="mt-1.5 text-xs leading-5 text-muted-foreground">{detail}</p>
              </article>
            ))}
          </div>
        </div>
      </section>
      <footer className="border-t border-[#e7ddd3] bg-[#f4efe8]">
        <div className="mx-auto grid max-w-7xl gap-x-10 gap-y-10 px-5 py-12 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1.2fr] lg:gap-12 lg:px-8">
          <FadeIn className="col-span-2 lg:col-span-1">
            <Link href="/" className="inline-block font-serif text-2xl tracking-wide text-[#302823]">
              {storeName}
            </Link>
            <p className="mt-3 max-w-xs text-sm leading-6 text-muted-foreground">
              Thoughtfully chosen pieces for everyday rituals.
            </p>
            <Link href="/shop" className={`mt-5 inline-flex items-center gap-1 ${footerLinkClassName}`}>
              Explore all pieces <ArrowUpRight size={16} aria-hidden="true" />
            </Link>
          </FadeIn>

          <FadeIn delay={0.1}>
            <nav aria-label="Shop">
              <h2 className="mb-4 text-xs font-medium uppercase tracking-[0.2em]">Shop</h2>
              <ul className="space-y-3">
                <li><Link href="/shop" className={footerLinkClassName}>All pieces</Link></li>
                {categories.map((category) => (
                  <li key={category.slug}>
                    <Link href={`/category/${category.slug}`} className={footerLinkClassName}>
                      {category.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          </FadeIn>

          <FadeIn delay={0.2}>
            <nav aria-label="Customer information">
              <h2 className="mb-4 text-xs font-medium uppercase tracking-[0.2em]">Help & information</h2>
              <ul className="space-y-3">
                <li><Link href="/delivery" className={footerLinkClassName}>Delivery</Link></li>
                <li><Link href="/returns" className={footerLinkClassName}>Returns</Link></li>
                <li><Link href="/privacy" className={footerLinkClassName}>Privacy</Link></li>
              </ul>
            </nav>
          </FadeIn>

          <FadeIn delay={0.3}>
            <div>
              <h2 className="font-serif text-xl">Need a hand?</h2>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">
                Questions about a piece or an order? We&apos;re happy to help.
              </p>
              {supportUrl ? (
                <a
                  href={supportUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-4 inline-flex items-center gap-2 rounded-full bg-[#302c29] px-4 py-2.5 text-sm text-white transition-colors hover:bg-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                >
                  <MessageCircle size={16} aria-hidden="true" />
                  Chat with us
                </a>
              ) : (
                <p className="mt-4 text-sm text-muted-foreground">
                  WhatsApp support is not configured yet.
                </p>
              )}
            </div>
          </FadeIn>
        </div>

        <div className="border-t border-[#e7ddd3]">
          <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-5 py-5 text-xs text-muted-foreground sm:flex-row lg:px-8">
            <p>© {new Date().getFullYear()} {storeName}. All rights reserved.</p>
            <Link href="#top" className={`inline-flex items-center gap-1 ${footerLinkClassName}`}>
              Back to top <ArrowUp size={14} aria-hidden="true" />
            </Link>
          </div>
        </div>
      </footer>
    </>
  );
}
