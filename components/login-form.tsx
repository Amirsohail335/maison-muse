"use client";

import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { authenticate, demoSignIn } from "@/app/actions/auth";
import Link from "next/link";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { emailAddressSchema } from "@/lib/validation";

export function LoginForm({ next, error: initialError, demo }: { next: string; error?: string; demo: boolean }) {
  const [signup, setSignup] = useState(false);
  const [error, setError] = useState(initialError ?? "");
  const [emailError, setEmailError] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  async function submit(form: FormData) {
    setError("");
    const fullName = String(form.get("full_name") ?? "").trim();
    if (signup && (fullName.length < 2 || fullName.length > 80)) {
      setError("Enter your name (2 to 80 characters) to create an account.");
      return;
    }
    const email = emailAddressSchema.safeParse(form.get("email"));
    if (!email.success) {
      setEmailError(email.error.issues[0].message);
      return;
    }
    setEmailError("");
    const password = String(form.get("password") ?? "");
    if (password.length < 8 || password.length > 128) {
      setError("Password must be between 8 and 128 characters.");
      return;
    }
    const result = await authenticate({
      email: email.data,
      password,
      full_name: fullName,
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
      <form action={submit} noValidate className="mt-8 space-y-5">
        {signup && <label className="text-sm">Full name<Input name="full_name" autoComplete="name" required minLength={2} maxLength={80} /></label>}
        <label className="block text-sm">
          Email address
          <Input
            name="email"
            type="email"
            autoComplete="email"
            required
            maxLength={254}
            aria-invalid={Boolean(emailError)}
            aria-describedby={emailError ? "login-email-error" : undefined}
            onBlur={(event) => {
              const parsed = emailAddressSchema.safeParse(event.currentTarget.value);
              setEmailError(parsed.success ? "" : parsed.error.issues[0].message);
            }}
            onChange={() => setEmailError("")}
          />
          {emailError && <span id="login-email-error" role="alert" className="mt-1 block text-xs text-red-700">{emailError}</span>}
        </label>
        <div>
          <label htmlFor="login-password" className="block text-sm">Password</label>
          <span className="relative mt-2 block">
            <Input
              id="login-password"
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete={signup ? "new-password" : "current-password"}
              required
              minLength={8}
              maxLength={128}
              className="pr-12"
            />
            <button
              type="button"
              onClick={() => setShowPassword((visible) => !visible)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              aria-pressed={showPassword}
              className="absolute inset-y-0 right-0 inline-flex w-12 items-center justify-center text-muted-foreground hover:text-[#2C2520] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              {showPassword ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
            </button>
          </span>
        </div>
        {error && <p role="alert" className="rounded-sm bg-red-50 p-3 text-sm text-red-700">{error}</p>}
        <Button className="w-full">{signup ? "Create account" : "Sign in"}</Button>
      </form>
      {!signup && !demo && <Link href="/login/forgot-password" className="mt-4 block text-center text-sm underline">Forgot your password?</Link>}
      <button
        type="button"
        className="mt-5 w-full text-sm underline"
        onClick={() => {
          setSignup((current) => !current);
          setShowPassword(false);
          setEmailError("");
          setError("");
        }}
      >
        {signup ? "Already have an account? Sign in" : "New here? Create an account"}
      </button>
      {demo && <form action={demoSignIn} className="mt-8 border-t border-border pt-6"><input type="hidden" name="next" value={next} /><Button type="submit" variant="outline" className="w-full">Continue with demo account</Button></form>}
    </section>
  );
}
