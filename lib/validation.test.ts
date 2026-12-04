import { describe, expect, it } from "vitest";
import {
  checkoutSchema,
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

describe("delivery validation", () => {
  it("accepts Indian mobile numbers and a configured delivery location", () => {
    expect(checkoutSchema.safeParse(checkoutInput).success).toBe(true);
    expect(checkoutSchema.safeParse({ ...checkoutInput, phone: "1234567890" }).success).toBe(false);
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
});
