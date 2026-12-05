import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { serverClient } from "./supabase/server";
import { isDemo } from "./supabase/config";
import { categories, demoProducts, demoSettings } from "./demo";
import {
  categorySchema,
  couponSchema,
  orderSchema,
  productSchema,
  settingsSchema,
  userAddressSchema,
  type Coupon,
  type UserAddress,
  type Viewer,
} from "./models";

export const getCatalog = cache(async () => {
  if (isDemo) return { products: demoProducts, categories, settings: demoSettings };
  const db = await serverClient();
  const [products, cats, settings] = await Promise.all([
    db.from("products").select("*").order("created_at", { ascending: false }),
    db.from("categories").select("*").order("name"),
    db.from("store_settings").select("*").eq("id", 1).single(),
  ]);
  if (products.error || cats.error || settings.error) {
    throw new Error(`Catalog unavailable: ${products.error?.message ?? cats.error?.message ?? settings.error?.message}`);
  }
  return {
    products: z.array(productSchema).parse(products.data),
    categories: z.array(categorySchema).parse(cats.data),
    settings: settingsSchema.parse(settings.data),
  };
});

export const getViewer = cache(async (): Promise<Viewer | null> => {
  if (isDemo) {
    return (await cookies()).get("maison-demo")?.value === "shopper"
      ? { id: "demo", email: "shopper@example.com", name: "Demo Shopper", admin: false, demo: true }
      : null;
  }
  const db = await serverClient();
  const { data: { user }, error } = await db.auth.getUser();
  if (error && error.name !== "AuthSessionMissingError") {
    if (error.status !== 400 && error.status !== 401 && error.status !== 403) throw new Error(`Authentication unavailable: ${error.message}`);
  }
  if (!user) return null;
  const { data, error: roleError } = await db.from("profiles").select("role").eq("id", user.id).single();
  if (roleError) throw new Error(`Unable to verify your account: ${roleError.message}`);
  const metadataName = user.user_metadata?.full_name ?? user.user_metadata?.name;
  let name = typeof metadataName === "string" ? metadataName.trim() : "";
  if (!name) {
    const { data: latestOrder, error: nameError } = await db
      .from("orders")
      .select("customer_name")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (nameError) throw new Error(`Unable to load your account name: ${nameError.message}`);
    name = latestOrder?.customer_name?.trim() ?? "";
  }
  return { id: user.id, email: user.email ?? "", name: name || undefined, admin: data.role === "admin" };
});

export async function requireUser(next = "/checkout") {
  const viewer = await getViewer();
  if (!viewer) redirect(`/login?next=${encodeURIComponent(next)}`);
  return viewer;
}

export async function requireAdmin() {
  const viewer = await getViewer();
  if (!viewer) redirect("/login?next=/admin");
  if (!viewer.admin) redirect("/account?notice=Admin+access+is+required.");
  return viewer;
}

export async function getOrders(admin = false) {
  if (isDemo) return [];
  const viewer = admin ? await requireAdmin() : await requireUser("/account");
  const db = await serverClient();
  let query = db.from("orders").select("*, order_items(*)").order("created_at", { ascending: false });
  if (!admin) query = query.eq("user_id", viewer.id);
  const { data, error } = await query;
  if (error) throw new Error(`Unable to load orders: ${error.message}`);
  return z.array(orderSchema).parse(data);
}

export async function getUserAddresses(): Promise<UserAddress[]> {
  if (isDemo) return [];
  const db = await serverClient();
  const { data: { user }, error: authError } = await db.auth.getUser();
  if (authError || !user) throw new Error("Unable to load saved addresses: your session has expired.");
  const { data, error } = await db
    .from("user_addresses")
    .select("*")
    .eq("user_id", user.id)
    .order("is_default", { ascending: false })
    .order("created_at", { ascending: false });
  if (error) throw new Error(`Unable to load saved addresses: ${error.message}`);
  return z.array(userAddressSchema).parse(data);
}

export async function getCoupons(): Promise<Coupon[]> {
  if (isDemo) return [];
  await requireAdmin();
  const db = await serverClient();
  const { data, error } = await db.from("coupons").select("*").order("created_at", { ascending: false });
  if (error) throw new Error(`Unable to load coupons: ${error.message}`);
  return z.array(couponSchema).parse(data);
}
