import { describe, expect, it } from "vitest";
import {
  addressInputSchema,
  addressMatchesDeliveryLocation,
  checkoutSchema,
  couponInputSchema,
  emailAddressSchema,
  formatAddressSnapshot,
  isDeliveryLocationAvailable,
  settingsInputSchema,
} from "./validation";

const yelahanka = "Yelahanka|Bengaluru|Karnataka|560064";

const checkoutInput = {
  customer_name: "A Customer",
  phone: "9876543210",
  email: "",
  address: "12 Market Road",
  delivery_location: yelahanka,
  payment_method: "cod",
};

const settingsInput = {
  store_name: "Mahira & Muse",
  whatsapp_number: "",
  upi_id: "",
  upi_qr_url: "",
  cod_enabled: true,
  delivery_charge: 29,
  free_delivery_threshold: 199,
  low_stock_threshold: 5,
  delivery_locations: "Yelahanka | Bengaluru | Karnataka | 560064\nWhitefield | Bengaluru | Karnataka | 560066",
};

describe("email validation", () => {
  it("trims valid email addresses and rejects malformed or overlong values", () => {
    expect(emailAddressSchema.parse(" customer@example.com ")).toBe("customer@example.com");
    expect(emailAddressSchema.safeParse("customer@").success).toBe(false);
    expect(emailAddressSchema.safeParse(`${"a".repeat(250)}@example.com`).success).toBe(false);
  });
});

describe("delivery validation", () => {
  it("accepts Indian mobile numbers and a configured delivery location", () => {
    expect(checkoutSchema.parse(checkoutInput).save_address).toBe(false);
    expect(checkoutSchema.parse({ ...checkoutInput, email: undefined }).email).toBe("");
    expect(checkoutSchema.safeParse({ ...checkoutInput, phone: "1234567890" }).success).toBe(false);
    expect(checkoutSchema.safeParse({ ...checkoutInput, address_id: "not-an-id" }).success).toBe(false);
    expect(checkoutSchema.safeParse({
      ...checkoutInput,
      delivery_location: "Yelahanka|Bengaluru|Karnataka|900001",
    }).success).toBe(false);
  });

  it("allows only exact configured locations", () => {
    expect(isDeliveryLocationAvailable(yelahanka, [yelahanka])).toBe(true);
    expect(isDeliveryLocationAvailable("Yelahanka|Bengaluru|Karnataka|560065", [yelahanka])).toBe(false);
    expect(isDeliveryLocationAvailable("Yelahanka|Bengaluru|Karnataka|900001", ["Yelahanka|Bengaluru|Karnataka|900001"])).toBe(false);
    expect(isDeliveryLocationAvailable(yelahanka, [])).toBe(false);
  });

  it("derives saved address location from the selected configured locality", () => {
    const address = {
      label: "Home",
      full_name: "A Customer",
      email: "customer@example.com",
      phone: "9876543210",
      address_line1: "12 Market Road",
      address_line2: "Yelahanka",
      delivery_location: yelahanka,
      is_default: "on",
    };
    const parsed = addressInputSchema.parse(address);
    expect(parsed.is_default).toBe(true);
    expect(addressInputSchema.safeParse({ ...address, phone: "1234567890" }).success).toBe(false);
    expect(addressInputSchema.safeParse({ ...address, email: "invalid-email" }).success).toBe(false);
    expect(parsed.email).toBe("customer@example.com");
    expect(addressInputSchema.safeParse({
      ...address,
      delivery_location: "Yelahanka|Bengaluru|Karnataka|900001",
    }).success).toBe(false);
    expect(parsed).toMatchObject({
      city: "Bengaluru",
      state: "Karnataka",
      pincode: "560064",
      delivery_location: yelahanka,
    });
    expect(formatAddressSnapshot(parsed)).toBe("12 Market Road, Yelahanka");
    expect(addressMatchesDeliveryLocation(parsed, yelahanka)).toBe(true);
    expect(addressMatchesDeliveryLocation(parsed, "Yelahanka|Bengaluru|Karnataka|560066")).toBe(false);
    const maximumAddress = addressInputSchema.parse({
      ...address,
      address_line1: "A".repeat(80),
      address_line2: "B".repeat(80),
    });
    expect(formatAddressSnapshot(maximumAddress).length).toBeLessThanOrEqual(300);
  });

  it("normalizes and validates one admin delivery location per line", () => {
    expect(settingsInputSchema.parse(settingsInput).delivery_locations).toEqual([
      "Yelahanka|Bengaluru|Karnataka|560064",
      "Whitefield|Bengaluru|Karnataka|560066",
    ]);
    expect(settingsInputSchema.safeParse({
      ...settingsInput,
      delivery_locations: "Yelahanka|Bengaluru|Karnataka|560064\nYelahanka | Bengaluru | Karnataka | 560064",
    }).success).toBe(false);
    expect(settingsInputSchema.safeParse({
      ...settingsInput,
      delivery_locations: "Yelahanka|Bengaluru|Karnataka|900001",
    }).success).toBe(false);
    expect(settingsInputSchema.safeParse({
      ...settingsInput,
      delivery_locations: "Yelahanka|Bengaluru|Karnataka",
    }).success).toBe(false);
  });

  it("normalizes coupon codes and enforces percentage discount limits", () => {
    const coupon = {
      code: " welcome10 ",
      discount_type: "percentage",
      discount_value: "10",
      min_order_amount: "0",
      max_discount_amount: "200",
      usage_limit: "",
      expires_at: "",
      is_active: true,
    };
    expect(couponInputSchema.parse(coupon)).toMatchObject({
      code: "WELCOME10",
      discount_type: "percentage",
      discount_value: 10,
      max_discount_amount: 200,
      usage_limit: null,
      expires_at: null,
    });
    expect(couponInputSchema.safeParse({ ...coupon, discount_value: "101" }).success).toBe(false);
    expect(couponInputSchema.safeParse({ ...coupon, code: "bad code" }).success).toBe(false);
  });
});
