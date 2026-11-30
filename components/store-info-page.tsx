import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowUpRight } from "lucide-react";

export function StoreInfoPage({
  eyebrow,
  title,
  description,
  children,
}: {
  eyebrow: string;
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <section className="mx-auto max-w-5xl px-5 py-12 sm:py-16 lg:px-8">
      <Link
        href="/shop"
        className="inline-flex items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-primary"
      >
        <ArrowLeft size={16} aria-hidden="true" />
        Back to shopping
      </Link>
      <header className="mt-8 border-b border-border pb-8">
        <p className="text-xs uppercase tracking-[0.22em] text-primary">{eyebrow}</p>
        <h1 className="mt-3 font-serif text-4xl sm:text-5xl">{title}</h1>
        <p className="mt-4 max-w-2xl leading-7 text-muted-foreground">{description}</p>
      </header>
      <div className="mt-8 grid gap-4 sm:grid-cols-2">{children}</div>
      <div className="mt-10 flex flex-col gap-3 border border-border bg-[#f7f3ed] p-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-serif text-xl">Find something lovely</h2>
          <p className="mt-1 text-sm text-muted-foreground">Explore pieces chosen for everyday rituals.</p>
        </div>
        <Link
          href="/shop"
          className="inline-flex w-fit items-center gap-2 rounded-full bg-[#302c29] px-5 py-3 text-sm text-white transition-colors hover:bg-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          Explore the collection <ArrowUpRight size={16} aria-hidden="true" />
        </Link>
      </div>
    </section>
  );
}

export function StoreInfoCard({ title, children }: { title: string; children: ReactNode }) {
  return (
    <article className="border border-border bg-white p-6 sm:p-7">
      <h2 className="font-serif text-xl">{title}</h2>
      <div className="mt-3 text-sm leading-6 text-muted-foreground">{children}</div>
    </article>
  );
}
