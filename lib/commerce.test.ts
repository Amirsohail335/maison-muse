import { describe, expect, it } from "vitest";
import { normalizeCart, reconcileCart, totals } from "./commerce";
import { demoProducts, demoSettings } from "./demo";

describe("commerce helpers", () => {
  it("normalizes and merges a saved bag", () => {
    const id = demoProducts[0].id;
    expect(normalizeCart([
      { productId: id, quantity: 2 },
      { productId: id, quantity: 3 },
    ])).toEqual([{ productId: id, quantity: 5 }]);
  });

  it("calculates subtotal and free delivery", () => {
    expect(totals([{ productId: demoProducts[0].id, quantity: 2 }], demoProducts, demoSettings))
      .toEqual({ subtotal: 3798, delivery: 0, total: 3798 });
  });

  it("removes unavailable products and caps quantities to current stock", () => {
    const product = demoProducts[0];
    expect(reconcileCart([
      { productId: product.id, quantity: 99 },
      { productId: "00000000-0000-4000-8000-000000000099", quantity: 1 },
    ], demoProducts)).toEqual([{ productId: product.id, quantity: product.stock }]);
  });
});
