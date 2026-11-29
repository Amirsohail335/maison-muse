import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return <section className="mx-auto max-w-xl px-5 py-24 text-center"><p className="text-xs uppercase tracking-[0.2em] text-muted-foreground">404</p><h1 className="mt-3 font-serif text-5xl">This page wandered off</h1><Button asChild className="mt-8"><Link href="/">Return home</Link></Button></section>;
}
