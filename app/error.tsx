"use client";

import { Button } from "@/components/ui/button";

export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return <section className="mx-auto max-w-xl px-5 py-24 text-center"><h1 className="font-serif text-4xl">Something went wrong</h1><p className="mt-4 text-muted-foreground">Please try again or return in a moment.</p><Button className="mt-8" onClick={reset}>Try again</Button></section>;
}
