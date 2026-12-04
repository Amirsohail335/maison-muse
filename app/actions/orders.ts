"use server";

import { z } from "zod";
import { serverClient } from "@/lib/supabase/server";
import { isDemo } from "@/lib/supabase/config";
import { checkoutSchema, formatDeliveryLocation, isDeliveryLocationAvailable } from "@/lib/validation";
import { revalidatePath } from "next/cache";

const itemsSchema = z.array(z.object({
  productId: z.string().uuid(), quantity: z.number().int().min(1).max(99),
})).min(1).max(50);

export async function placeOrder(form: FormData): Promise<{ error: string } | { id: string }> {
  if (isDemo) return { error: "Demo only. Connect Supabase to place real orders." };
  const fields = checkoutSchema.safeParse(Object.fromEntries(form));
  if (!fields.success) return { error: fields.error.issues[0].message };
  let rawItems: unknown;
  try { rawItems = JSON.parse(String(form.get("items"))); }
  catch { return { error: "Your bag could not be read. Refresh and try again." }; }
  const items = itemsSchema.safeParse(rawItems);
  const requestId = z.string().uuid().safeParse(form.get("request_id"));
  if (!items.success || !requestId.success) return { error: "Invalid bag or checkout request. Refresh and try again." };
  const db = await serverClient(true);
  const { data: { user }, error: authError } = await db.auth.getUser();
  if (authError || !user) return { error: "Your session expired. Please sign in again." };
  const { data: existingOrder, error: existingOrderError } = await db
    .from("orders")
    .select("id")
    .eq("user_id", user.id)
    .eq("request_id", requestId.data)
    .maybeSingle();
  if (existingOrderError) return { error: `Could not verify your checkout: ${existingOrderError.message}` };
  if (existingOrder) return { id: existingOrder.id };

  const { data: settings, error: settingsError } = await db
    .from("store_settings")
    .select("delivery_locations")
    .eq("id", 1)
    .maybeSingle();
  if (settingsError) return { error: `Could not verify delivery availability: ${settingsError.message}` };
  if (!settings || !Array.isArray(settings.delivery_locations)) {
    return { error: "Delivery settings are unavailable. Please contact the store." };
  }
  if (!isDeliveryLocationAvailable(fields.data.delivery_location, settings.delivery_locations)) {
    return { error: "Delivery is not available to the selected location." };
  }

  const file = form.get("screenshot");
  let screenshot: string | null = null;
  if (fields.data.payment_method === "upi") {
    if (!(file instanceof File) || file.size === 0) return { error: "Upload your UPI payment screenshot." };
    if (file.size > 5 * 1024 * 1024) return { error: "Screenshot must be no larger than 5 MB." };
    const bytes = new Uint8Array(await file.arrayBuffer());
    const png = bytes[0] === 137 && bytes[1] === 80 && bytes[2] === 78 && bytes[3] === 71 && bytes[4] === 13 && bytes[5] === 10 && bytes[6] === 26 && bytes[7] === 10;
    const jpeg = bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255;
    if ((!png && !jpeg) || (png && file.type !== "image/png") || (jpeg && file.type !== "image/jpeg")) {
      return { error: "Upload a genuine PNG or JPEG image." };
    }
    screenshot = `${user.id}/${requestId.data}.${png ? "png" : "jpg"}`;
    const { error } = await db.storage.from("payment-proofs").upload(screenshot, bytes, {
      contentType: png ? "image/png" : "image/jpeg", upsert: false,
    });
    // A previous attempt may already have uploaded the same idempotent request.
    if (error && error.message !== "The resource already exists") return { error: `Screenshot upload failed: ${error.message}` };
  }
  const { data, error } = await db.rpc("place_order", {
    p_customer_name: fields.data.customer_name,
    p_phone: fields.data.phone,
    p_email: fields.data.email || null,
    p_address: fields.data.address,
    p_delivery_location: fields.data.delivery_location,
    p_payment_method: fields.data.payment_method,
    p_items: items.data.map((i) => ({ product_id: i.productId, quantity: i.quantity })),
    p_request_id: requestId.data,
    p_payment_screenshot: screenshot,
  });
  if (error) return { error: `Order not placed: ${error.message}` };
  const id = z.string().uuid().safeParse(data);
  if (!id.success) return { error: "The order response was invalid. Check your account before retrying." };
  return { id: id.data };
}

export async function cancelOrder(id: string): Promise<{ error: string } | { success: true }> {
  const parsed = z.string().uuid().safeParse(id);
  if (!parsed.success) return { error: "Invalid order." };
  if (isDemo) return { error: "Order cancellation is unavailable in demo mode." };
  const db = await serverClient(true);
  const { data: { user }, error: authError } = await db.auth.getUser();
  if (authError || !user) return { error: "Your session expired. Please sign in again." };
  const { error } = await db.rpc("cancel_own_order", { p_order_id: parsed.data });
  if (error) return { error: error.message };
  revalidatePath("/account");
  revalidatePath(`/account/orders/${parsed.data}`);
  revalidatePath("/admin");
  return { success: true };
}
