import { z } from "zod";

export const indianPincodeSchema = z.string()
  .regex(/^[1-8]\d{5}$/, "Enter a valid six-digit Indian PIN code.");

export const deliveryLocationSchema = z.string().refine((value) => {
  const [locality, city, state, pincode, ...extra] = value.split("|");
  return extra.length === 0 &&
    [locality, city, state].every((part) => {
      const trimmed = part?.trim() ?? "";
      return trimmed.length >= 2 && trimmed.length <= 100;
    }) &&
    indianPincodeSchema.safeParse(pincode).success;
}, "Enter a locality or village, city, state (2-100 characters each), and valid six-digit Indian PIN code separated by |.");

export function formatDeliveryLocation(value: string) {
  const [locality, city, state, pincode] = value.split("|");
  return `${locality}, ${city}, ${state} - ${pincode}`;
}

export function isDeliveryLocationAvailable(location: string, allowedLocations: readonly string[]) {
  return deliveryLocationSchema.safeParse(location).success && allowedLocations.includes(location);
}

const deliveryLocationsSchema = z.preprocess(
  (value) => typeof value === "string"
    ? value.split(/\r?\n/).map((line) => line.trim()).filter(Boolean).map((line) =>
      line.split("|").map((part) => part.trim()).join("|"))
    : value,
  z.array(deliveryLocationSchema)
    .max(500, "Enter no more than 500 delivery locations.")
    .refine((locations) => new Set(locations).size === locations.length, "Remove duplicate delivery locations."),
);

export const checkoutSchema = z.object({
  customer_name: z.string().trim().min(2, "Enter your full name.").max(100),
  phone: z.string().trim().regex(/^[6-9]\d{9}$/, "Enter a valid 10-digit Indian mobile number."),
  email: z.union([
    z.string().trim().email("Enter a valid email address.").max(254, "Email addresses must be at most 254 characters."),
    z.literal(""),
  ]).default(""),
  address: z.string().trim().min(5, "Enter your street address.").max(300),
  address_id: z.preprocess((value) => value === "" ? undefined : value, z.string().uuid().optional()),
  save_address: z.preprocess((value) => value === true || value === "on" || value === "true", z.boolean()),
  delivery_location: deliveryLocationSchema,
  coupon_code: z.string().trim().max(64).optional().default(""),
  payment_method: z.enum(["upi", "whatsapp", "cod"]),
});
export type CheckoutInput = z.infer<typeof checkoutSchema>;

const formBoolean = z.preprocess(
  (value) => value === true || value === "on" || value === "true",
  z.boolean(),
);

export const addressInputSchema = z.object({
  id: z.preprocess((value) => value === "" ? undefined : value, z.string().uuid().optional()),
  label: z.enum(["Home", "Work", "Other"]).default("Home"),
  full_name: z.string().trim().min(2, "Enter your full name.").max(100),
  email: z.union([
    z.string().trim().email("Enter a valid email address.").max(254, "Email addresses must be at most 254 characters."),
    z.literal(""),
  ]).default(""),
  phone: z.string().trim().regex(/^[6-9]\d{9}$/, "Enter a valid 10-digit Indian mobile number."),
  address_line1: z.string().trim().min(2).max(80),
  address_line2: z.string().trim().max(80).optional().default(""),
  delivery_location: deliveryLocationSchema,
  is_default: formBoolean,
}).transform((address) => {
  const [, city, state, pincode] = address.delivery_location.split("|");
  return {
    ...address,
    city: city.trim(),
    state: state.trim(),
    pincode: pincode.trim(),
  };
});
export type AddressInput = z.infer<typeof addressInputSchema>;

export function formatAddressSnapshot(address: {
  address_line1: string;
  address_line2?: string | null;
}) {
  return [address.address_line1, address.address_line2].filter(Boolean).join(", ");
}

export function addressMatchesDeliveryLocation(
  address: { city: string; state: string; pincode: string; delivery_location?: string | null },
  location: string,
) {
  const [, city, state, pincode, ...extra] = location.split("|");
  return address.delivery_location === location &&
    extra.length === 0 &&
    city?.trim().toLocaleLowerCase("en-IN") === address.city.trim().toLocaleLowerCase("en-IN") &&
    state?.trim().toLocaleLowerCase("en-IN") === address.state.trim().toLocaleLowerCase("en-IN") &&
    pincode?.trim() === address.pincode;
}

const nullableMoney = z.preprocess(
  (value) => value === "" || value === null ? null : Number(value),
  z.number().positive().nullable(),
);
const nullableUsageLimit = z.preprocess(
  (value) => value === "" || value === null ? null : Number(value),
  z.number().int().positive().nullable(),
);
const nullableExpiry = z.preprocess((value) => {
  if (value === "" || value === null) return null;
  if (typeof value !== "string") return value;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toISOString();
}, z.string().datetime().nullable());

export const couponInputSchema = z.object({
  id: z.string().uuid().optional(),
  code: z.string().trim().min(3).max(64).transform((value) => value.toUpperCase())
    .refine((value) => /^[A-Z0-9_-]+$/.test(value), "Use letters, numbers, hyphens, or underscores in coupon codes."),
  discount_type: z.enum(["percentage", "fixed"]),
  discount_value: z.coerce.number().positive().max(10000000),
  min_order_amount: z.coerce.number().min(0).max(10000000),
  max_discount_amount: nullableMoney,
  usage_limit: nullableUsageLimit,
  expires_at: nullableExpiry,
  is_active: z.boolean(),
}).refine((coupon) => coupon.discount_type !== "percentage" || coupon.discount_value <= 100, {
  message: "Percentage discounts cannot exceed 100%.",
  path: ["discount_value"],
});

const imageUrl = z.string().url().refine((value) => value.startsWith("https://"), "Use an HTTPS image URL.");
export const productInputSchema = z.object({
  id: z.string().uuid().optional(),
  name: z.string().trim().min(2).max(150),
  slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use lowercase words separated by hyphens.").max(150),
  description: z.string().trim().min(10).max(5000),
  category_slug: z.string().min(1),
  price: z.coerce.number().positive().max(10000000),
  discount_price: z.preprocess((v) => v === "" || v === null ? null : Number(v), z.number().nonnegative().nullable()),
  stock: z.coerce.number().int().min(0).max(1000000),
  images: z.array(imageUrl).min(1).max(8),
  featured: z.boolean(),
  active: z.boolean(),
}).refine((p) => p.discount_price === null || p.discount_price < p.price, {
  message: "Discount price must be less than the regular price.", path: ["discount_price"],
});
export const settingsInputSchema = z.object({
  store_name: z.string().trim().min(2).max(80),
  whatsapp_number: z.string().trim().refine((value) => value === "" || /^[1-9]\d{7,14}$/.test(value), "Use country code and number, digits only."),
  upi_id: z.string().trim().refine((value) => value === "" || /^[a-zA-Z0-9._-]+@[a-zA-Z0-9.-]+$/.test(value), "Enter a valid UPI ID."),
  upi_qr_url: z.union([imageUrl, z.literal("")]),
  cod_enabled: z.boolean(),
  delivery_charge: z.coerce.number().min(0).max(10000),
  free_delivery_threshold: z.coerce.number().min(0).max(10000000),
  low_stock_threshold: z.coerce.number().int().min(0).max(10000),
  delivery_locations: deliveryLocationsSchema,
});
export const categoryInputSchema = z.object({
  slug: z.string().trim().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use lowercase words separated by hyphens.").max(80),
  name: z.string().trim().min(2).max(80),
  description: z.string().trim().max(200),
  image: imageUrl,
});

export function safeNext(value: string | null | undefined) {
  return value?.startsWith("/") && !value.startsWith("//") && !value.includes("\\") ? value : "/account";
}
