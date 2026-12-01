"use client";

import { useState } from "react";
import { authenticate, demoSignIn } from "@/app/actions/auth";
import Link from "next/link";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

export function LoginForm({ next, error: initialError, demo }: { next: string; error?: string; demo: boolean }) {
  const [signup, setSignup] = useState(false);
  const [error, setError] = useState(initialError ?? "");
  async function submit(form: FormData) {
    setError("");
    const result = await authenticate({
      email: String(form.get("email")),
      password: String(form.get("password")),
      full_name: String(form.get("full_name") ?? ""),
      signup,
      next,
    });
    if (result && "error" in result) setError(result.error);
    if (result && "message" in result) setError(result.message);
  }
  return (
    <section className="mx-auto max-w-md px-5 py-16">
      <h1 className="font-serif text-5xl">{signup ? "Create account" : "Welcome back"}</h1>
      <p className="mt-3 text-sm text-muted-foreground">{signup ? "Save your details for a smoother checkout." : "Sign in to view orders and manage your account."}</p>
      <form action={submit} className="mt-8 space-y-5">
        {signup && <label className="text-sm">Full name<Input name="full_name" autoComplete="name" required minLength={2} maxLength={80} /></label>}
        <label className="text-sm">Email address<Input name="email" type="email" required /></label>
        <label className="text-sm">Password<Input name="password" type="password" required minLength={8} /></label>
        {error && <p className="rounded-sm bg-red-50 p-3 text-sm text-red-700">{error}</p>}
        <Button className="w-full">{signup ? "Create account" : "Sign in"}</Button>
      </form>
      {!signup && !demo && <Link href="/login/forgot-password" className="mt-4 block text-center text-sm underline">Forgot your password?</Link>}
      <button className="mt-5 w-full text-sm underline" onClick={() => setSignup(!signup)}>{signup ? "Already have an account? Sign in" : "New here? Create an account"}</button>
      {demo && <form action={demoSignIn} className="mt-8 border-t border-border pt-6"><input type="hidden" name="next" value={next} /><Button type="submit" variant="outline" className="w-full">Continue with demo account</Button></form>}
    </section>
  );
}
