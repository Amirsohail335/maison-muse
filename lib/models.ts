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
export const couponSchema = z.object({
  id: z.string().uuid(),
  code: z.string(),
  discount_type: z.enum(["percentage", "fixed"]),
  discount_value: z.coerce.number(),
  min_order_amount: z.coerce.number(),
  max_discount_amount: z.coerce.number().nullable(),
  usage_limit: z.number().int().nullable(),
  used_count: z.number().int(),
  expires_at: z.string().nullable(),
  is_active: z.boolean(),
  created_at: z.string(),
});
export interface UserAddress {
  id: string;
  user_id: string;
  label: "Home" | "Work" | "Other";
  full_name: string;
  email: string | null;
  phone: string;
  address_line1: string;
  address_line2: string | null;
  delivery_location: string | null;
  city: string;
  state: string;
  pincode: string;
  is_default: boolean;
  created_at: string;
}
export const userAddressSchema: z.ZodType<UserAddress> = z.object({
  id: z.string().uuid(),
  user_id: z.string().uuid(),
  label: z.enum(["Home", "Work", "Other"]),
  full_name: z.string(),
  email: z.string().email().max(254).nullable(),
  phone: z.string(),
  address_line1: z.string(),
  address_line2: z.string().nullable(),
  delivery_location: z.string().nullable(),
  city: z.string(),
  state: z.string(),
  pincode: z.string(),
  is_default: z.boolean(),
  created_at: z.string(),
});
export const discountQuoteSchema = z.object({
  subtotal: z.number(),
  delivery: z.number(),
  discount: z.number(),
  finalTotal: z.number(),
  couponCode: z.string().nullable(),
  couponApplied: z.boolean(),
  appliedReward: z.literal("FIFTH_ITEM_50_OFF").nullable(),
  message: z.string().nullable(),
  loyaltyProgress: z.object({
    progress: z.number().int().min(0).max(4),
    requiredItems: z.literal(4),
    rewardAvailable: z.boolean(),
    eligibleItems: z.number().int(),
  }),
});
export const orderStatuses = ["pending", "pending_verification", "confirmed", "shipped", "delivered", "cancelled"] as const;
export const orderSchema = z.object({
  id: z.string().uuid(), user_id: z.string().uuid(), customer_name: z.string(),
  phone: z.string(), email: z.string().nullable(), address: z.string(),
  payment_method: z.enum(["upi", "whatsapp", "cod"]),
  status: z.enum(orderStatuses),
  subtotal: z.coerce.number(), delivery_charge: z.coerce.number(), total: z.coerce.number(),
  coupon_code: z.string().nullable().default(null),
  discount_amount: z.coerce.number().default(0),
  is_fifth_item_reward_used: z.boolean().default(false),
  payment_screenshot: z.string().nullable(), created_at: z.string(),
  order_items: z.array(z.object({
    product_id: z.string().uuid().nullable(), product_name: z.string(),
    quantity: z.number(), unit_price: z.coerce.number(),
  })),
});

export type Product = z.infer<typeof productSchema>;
export type Category = z.infer<typeof categorySchema>;
export type Settings = z.infer<typeof settingsSchema>;
export type Coupon = z.infer<typeof couponSchema>;
export type DiscountQuote = z.infer<typeof discountQuoteSchema>;
export type Order = z.infer<typeof orderSchema>;
export type CartItem = { productId: string; quantity: number };
export type Viewer = { id: string; email: string; name?: string; admin: boolean; demo?: boolean };
export type ActionResult = { error: string } | { success: true };
