"use server";

import { z } from "zod";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { serverClient } from "@/lib/supabase/server";
import { isDemo } from "@/lib/supabase/config";
import { safeNext } from "@/lib/validation";

const credentials = z.object({ email: z.string().email().max(254), password: z.string().min(8).max(128) });

export async function sendPasswordReset(input: unknown): Promise<{ error: string } | { message: string }> {
  const parsed = z.object({ email: z.string().email().max(254) }).safeParse(input);
  if (!parsed.success) return { error: "Enter a valid email address." };
  if (isDemo) return { error: "Password reset is available after connecting Supabase." };
  const site = process.env.NEXT_PUBLIC_SITE_URL;
  if (!site) return { error: "The store owner must configure NEXT_PUBLIC_SITE_URL before password recovery." };
  const { error } = await (await serverClient(true)).auth.resetPasswordForEmail(parsed.data.email, {
    redirectTo: `${new URL(site).origin}/auth/callback?next=/account/password`,
  });
  if (error) return { error: error.message };
  return { message: "If an account exists for that email, a password reset link is on its way." };
}

export async function updatePassword(input: unknown): Promise<{ error: string } | { success: true }> {
  const parsed = z.object({ password: z.string().min(8).max(128), confirmation: z.string() })
    .refine((value) => value.password === value.confirmation, { message: "Passwords do not match." })
    .safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  if (isDemo) return { error: "Password reset is available after connecting Supabase." };
  const { data: { user }, error } = await (await serverClient(true)).auth.updateUser({ password: parsed.data.password });
  if (error) return { error: error.message };
  if (!user) return { error: "Your reset link has expired. Request a new one." };
  return { success: true };
}

export async function authenticate(input: { email: string; password: string; signup: boolean; next: string }): Promise<{ error: string } | { message: string } | void> {
  const parsed = credentials.safeParse(input);
  if (!parsed.success) return { error: "Enter a valid email and a password of at least 8 characters." };
  if (isDemo) return { error: "Authentication is not connected. Use the demo preview below, or configure Supabase." };
  const db = await serverClient(true);
  if (input.signup) {
    const site = process.env.NEXT_PUBLIC_SITE_URL;
    if (!site) return { error: "The store owner must configure NEXT_PUBLIC_SITE_URL before account registration." };
    const { data, error } = await db.auth.signUp({
      ...parsed.data,
      options: { emailRedirectTo: `${new URL(site).origin}/auth/callback?next=${encodeURIComponent(safeNext(input.next))}` },
    });
    if (error) return { error: error.message };
    if (!data.session) return { message: "Check your email to confirm your account, then sign in." };
  } else {
    const { error } = await db.auth.signInWithPassword(parsed.data);
    if (error) return { error: error.message };
  }
  redirect(safeNext(input.next));
}

export async function demoSignIn(form: FormData) {
  if (!isDemo) return;
  (await cookies()).set("maison-demo", "shopper", {
    httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 86400,
  });
  redirect(safeNext(String(form.get("next") ?? "/account")));
}

export async function signOut() {
  if (isDemo) (await cookies()).delete("maison-demo");
  else {
    const { error } = await (await serverClient(true)).auth.signOut();
    if (error) throw new Error(`Sign out failed: ${error.message}`);
  }
  redirect("/");
}
