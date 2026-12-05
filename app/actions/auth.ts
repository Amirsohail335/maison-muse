"use server";

import { z } from "zod";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { serverClient } from "@/lib/supabase/server";
import { isDemo } from "@/lib/supabase/config";
import { emailAddressSchema, safeNext } from "@/lib/validation";

const credentials = z.object({ email: emailAddressSchema, password: z.string().min(8).max(128) });
const displayName = z.string().trim().min(2).max(80);

export async function sendPasswordReset(input: unknown): Promise<{ error: string } | { message: string }> {
  const parsed = z.object({ email: emailAddressSchema }).safeParse(input);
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

export async function authenticate(input: { email: string; password: string; full_name?: string; signup: boolean; next: string }): Promise<{ error: string } | { message: string } | void> {
  const parsed = credentials.safeParse(input);
  if (!parsed.success) {
    const email = emailAddressSchema.safeParse(input.email);
    if (!email.success) return { error: email.error.issues[0].message };
    return { error: "Password must be between 8 and 128 characters." };
  }
  if (isDemo) return { error: "Authentication is not connected. Use the demo preview below, or configure Supabase." };
  const db = await serverClient(true);
  if (input.signup) {
    const name = displayName.safeParse(input.full_name);
    if (!name.success) return { error: "Enter your name (2 to 80 characters) to create an account." };
    const site = process.env.NEXT_PUBLIC_SITE_URL;
    if (!site) return { error: "The store owner must configure NEXT_PUBLIC_SITE_URL before account registration." };
    const { data, error } = await db.auth.signUp({
      ...parsed.data,
      options: {
        data: { full_name: name.data },
        emailRedirectTo: `${new URL(site).origin}/auth/callback?next=${encodeURIComponent(safeNext(input.next))}`,
      },
    });
    if (error) return { error: error.message };
    if (!data.session) return { message: "Check your email to confirm your account, then sign in." };
  } else {
    const { error } = await db.auth.signInWithPassword(parsed.data);
    if (error) return { error: error.message };
  }
  redirect(safeNext(input.next));
}

export async function updateDisplayName(input: unknown): Promise<{ error: string } | { success: true }> {
  const parsed = z.object({ full_name: displayName }).safeParse(input);
  if (!parsed.success) return { error: "Enter a name between 2 and 80 characters." };
  if (isDemo) return { error: "Demo account names cannot be changed." };

  const db = await serverClient(true);
  const { data: { user }, error: authError } = await db.auth.getUser();
  if (authError || !user) return { error: "Your session expired. Please sign in again." };
  const { error } = await db.auth.updateUser({ data: { full_name: parsed.data.full_name } });
  if (error) return { error: `Name could not be saved: ${error.message}` };

  revalidatePath("/");
  revalidatePath("/account");
  return { success: true };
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
