"use server";

import { revalidatePath } from "next/cache";
import type { User } from "@supabase/supabase-js";
import { z } from "zod";
import { addressInputSchema, isDeliveryLocationAvailable } from "@/lib/validation";
import { userAddressSchema, type UserAddress } from "@/lib/models";
import { serverClient } from "@/lib/supabase/server";
import { isDemo } from "@/lib/supabase/config";

type AddressActionResult = { error: string } | { address: UserAddress };
type ActionResult = { error: string } | { success: true };
type AuthenticatedDatabase =
  | { ok: false; error: string }
  | { ok: true; db: Awaited<ReturnType<typeof serverClient>>; user: User };

async function authenticatedDatabase(): Promise<AuthenticatedDatabase> {
  const db = await serverClient(true);
  const { data: { user }, error } = await db.auth.getUser();
  if (error) return { ok: false, error: `Could not verify your account: ${error.message}` };
  if (!user) return { ok: false, error: "Your session expired. Please sign in again." };
  return { ok: true, db, user };
}

export async function upsertAddress(input: unknown): Promise<AddressActionResult> {
  const parsed = addressInputSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  if (isDemo) return { error: "Saved addresses require a connected Supabase account." };
  const auth = await authenticatedDatabase();
  if (!auth.ok) return { error: auth.error };

  const { data: settings, error: settingsError } = await auth.db
    .from("store_settings")
    .select("delivery_locations")
    .eq("id", 1)
    .maybeSingle();
  if (settingsError) return { error: `Could not verify delivery locations: ${settingsError.message}` };
  if (!settings || !Array.isArray(settings.delivery_locations)) {
    return { error: "Delivery locations are unavailable. Please contact the store." };
  }
  if (!isDeliveryLocationAvailable(parsed.data.delivery_location, settings.delivery_locations)) {
    return { error: "Choose one of the store's configured delivery locations." };
  }

  const { id, ...address } = parsed.data;
  const values = {
    ...address,
    email: address.email || null,
    address_line2: address.address_line2 || null,
  };
  const result = id
    ? await auth.db.from("user_addresses").update(values).eq("id", id).eq("user_id", auth.user.id).select("*").maybeSingle()
    : await auth.db.from("user_addresses").insert({ ...values, user_id: auth.user.id }).select("*").maybeSingle();

  if (result.error) {
    return { error: result.error.code === "23505" ? "This address could not be made the only default. Please try again." : result.error.message };
  }
  if (!result.data) return { error: "The address could not be found or saved." };

  const addressResult = userAddressSchema.safeParse(result.data);
  if (!addressResult.success) return { error: "The saved address returned an invalid response." };
  revalidatePath("/account");
  revalidatePath("/checkout");
  return { address: addressResult.data };
}

export async function deleteAddress(id: string): Promise<ActionResult> {
  const parsedId = z.string().uuid().safeParse(id);
  if (!parsedId.success) return { error: "Invalid address." };
  if (isDemo) return { error: "Saved addresses require a connected Supabase account." };
  const auth = await authenticatedDatabase();
  if (!auth.ok) return { error: auth.error };

  const { data, error } = await auth.db
    .from("user_addresses")
    .delete()
    .eq("id", parsedId.data)
    .eq("user_id", auth.user.id)
    .select("id")
    .maybeSingle();
  if (error) return { error: error.message };
  if (!data) return { error: "The address could not be found." };
  revalidatePath("/account");
  revalidatePath("/checkout");
  return { success: true };
}

export async function setDefaultAddress(id: string): Promise<ActionResult> {
  const parsedId = z.string().uuid().safeParse(id);
  if (!parsedId.success) return { error: "Invalid address." };
  if (isDemo) return { error: "Saved addresses require a connected Supabase account." };
  const auth = await authenticatedDatabase();
  if (!auth.ok) return { error: auth.error };

  const { data, error } = await auth.db
    .from("user_addresses")
    .update({ is_default: true })
    .eq("id", parsedId.data)
    .eq("user_id", auth.user.id)
    .select("id")
    .maybeSingle();
  if (error) return { error: error.message };
  if (!data) return { error: "The address could not be found." };
  revalidatePath("/account");
  revalidatePath("/checkout");
  return { success: true };
}
