"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getViewer } from "@/lib/data";
import { serverClient } from "@/lib/supabase/server";
import { isDemo } from "@/lib/supabase/config";
import { categoryInputSchema, couponInputSchema, productInputSchema, settingsInputSchema } from "@/lib/validation";
import { orderStatuses, type ActionResult } from "@/lib/models";

async function adminDatabase() {
  if (isDemo) throw new Error("Demo admin is read-only. Configure Supabase to manage the store.");
  const viewer = await getViewer();
  if (!viewer?.admin) throw new Error("Admin access is required.");
  return serverClient(true);
}

export async function saveProduct(input: unknown): Promise<ActionResult> {
  const parsed = productInputSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const db = await adminDatabase();
  const { id, ...values } = parsed.data;
  const { data, error } = id
    ? await db.from("products").update(values).eq("id", id).select("id").maybeSingle()
    : await db.from("products").insert(values).select("id").maybeSingle();
  if (error) return { error: error.message };
  if (!data) return { error: "The product could not be found or saved." };
  revalidatePath("/", "layout");
  revalidatePath("/admin");
  return { success: true };
}

export async function saveCategory(input: unknown): Promise<ActionResult> {
  const parsed = categoryInputSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const db = await adminDatabase();
  const { error } = await db.from("categories").upsert(parsed.data, { onConflict: "slug" });
  if (error) return { error: error.message };
  revalidatePath("/", "layout");
  revalidatePath("/admin");
  return { success: true };
}

export async function saveSettings(input: unknown): Promise<ActionResult> {
  const parsed = settingsInputSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const db = await adminDatabase();
  const { data, error } = await db.from("store_settings").update(parsed.data).eq("id", 1).select("id").maybeSingle();
  if (error) return { error: error.message };
  if (!data) return { error: "Store settings are missing. Run the Supabase setup SQL again." };
  revalidatePath("/", "layout");
  revalidatePath("/admin");
  return { success: true };
}

export async function saveCoupon(input: unknown): Promise<ActionResult> {
  const parsed = couponInputSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const db = await adminDatabase();
  const { id, ...values } = parsed.data;
  if (id) {
    const { data: existing, error: existingError } = await db
      .from("coupons")
      .select("code")
      .eq("id", id)
      .maybeSingle();
    if (existingError) return { error: existingError.message };
    if (!existing) return { error: "The coupon could not be found." };
    if (existing.code !== values.code) return { error: "Coupon codes cannot be changed after creation; create a new code instead." };
  }
  const { data, error } = id
    ? await db.from("coupons").update(values).eq("id", id).select("id").maybeSingle()
    : await db.from("coupons").insert(values).select("id").maybeSingle();
  if (error) return { error: error.code === "23505" ? "A coupon with that code already exists." : error.message };
  if (!data) return { error: "The coupon could not be found or saved." };
  revalidatePath("/admin");
  return { success: true };
}

export async function changeOrderStatus(id: string, status: string): Promise<ActionResult> {
  const parsed = z.object({ id: z.string().uuid(), status: z.enum(orderStatuses) }).safeParse({ id, status });
  if (!parsed.success) return { error: "Invalid order or status." };
  const db = await adminDatabase();
  const { error } = await db.rpc("set_order_status", { p_order_id: parsed.data.id, p_status: parsed.data.status });
  if (error) return { error: error.message };
  revalidatePath("/", "layout");
  revalidatePath("/admin");
  revalidatePath("/account");
  return { success: true };
}

export async function paymentProofUrl(path: string): Promise<{ error: string } | { url: string }> {
  const db = await adminDatabase();
  const { data, error } = await db.storage.from("payment-proofs").createSignedUrl(path, 60);
  if (error) return { error: error.message };
  return { url: data.signedUrl };
}
