import { z } from "zod";

export const categorySchema = z.object({
  slug: z.string(), name: z.string(), description: z.string(), image: z.string(),
});
export const productSchema = z.object({
  id: z.string().uuid(),
  slug: z.string(),
  name: z.string(),
  description: z.string(),
  category_slug: z.string(),
  price: z.coerce.number(),
  discount_price: z.coerce.number().nullable(),
  stock: z.number().int(),
  images: z.array(z.string()),
  featured: z.boolean(),
  active: z.boolean(),
  created_at: z.string(),
});
export const settingsSchema = z.object({
  id: z.number(),
  store_name: z.string(),
  whatsapp_number: z.string(),
  upi_id: z.string(),
  upi_qr_url: z.string(),
  cod_enabled: z.boolean(),
  delivery_charge: z.coerce.number(),
  free_delivery_threshold: z.coerce.number(),
  low_stock_threshold: z.number(),
  delivery_locations: z.array(z.string()).default([]),
});
export const orderStatuses = ["pending", "pending_verification", "confirmed", "shipped", "delivered", "cancelled"] as const;
export const orderSchema = z.object({
  id: z.string().uuid(), user_id: z.string().uuid(), customer_name: z.string(),
  phone: z.string(), email: z.string().nullable(), address: z.string(),
  payment_method: z.enum(["upi", "whatsapp", "cod"]),
  status: z.enum(orderStatuses),
  subtotal: z.coerce.number(), delivery_charge: z.coerce.number(), total: z.coerce.number(),
  payment_screenshot: z.string().nullable(), created_at: z.string(),
  order_items: z.array(z.object({
    product_id: z.string().uuid().nullable(), product_name: z.string(),
    quantity: z.number(), unit_price: z.coerce.number(),
  })),
});

export type Product = z.infer<typeof productSchema>;
export type Category = z.infer<typeof categorySchema>;
export type Settings = z.infer<typeof settingsSchema>;
export type Order = z.infer<typeof orderSchema>;
export type CartItem = { productId: string; quantity: number };
export type Viewer = { id: string; email: string; name?: string; admin: boolean; demo?: boolean };
export type ActionResult = { error: string } | { success: true };
