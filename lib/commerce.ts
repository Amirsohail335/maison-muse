import type { CartItem, Order, Product, Settings } from "./models";

export function unitPrice(product: Product) {
  return product.discount_price ?? product.price;
}

export function totals(items: CartItem[], products: Product[], settings: Settings) {
  const subtotal = Math.round(items.reduce((sum, item) => {
    const product = products.find((p) => p.id === item.productId);
    return sum + (product ? unitPrice(product) * item.quantity : 0);
  }, 0) * 100) / 100;
  const delivery = subtotal === 0 || subtotal >= settings.free_delivery_threshold ? 0 : settings.delivery_charge;
  return { subtotal, delivery, total: Math.round((subtotal + delivery) * 100) / 100 };
}

export function normalizeCart(value: unknown): CartItem[] {
  if (!Array.isArray(value)) throw new Error("Saved bag is not a valid list.");
  const merged = new Map<string, number>();
  for (const item of value) {
    if (!item || typeof item !== "object" || typeof item.productId !== "string" ||
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(item.productId) ||
      !Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > 99) {
      throw new Error("Saved bag contains an invalid item.");
    }
    merged.set(item.productId, Math.min(99, (merged.get(item.productId) ?? 0) + item.quantity));
  }
  return Array.from(merged, ([productId, quantity]) => ({ productId, quantity }));
}

export function reconcileCart(value: unknown, products: Product[]): CartItem[] {
  return normalizeCart(value).flatMap((item) => {
    const product = products.find((candidate) => candidate.id === item.productId && candidate.active);
    if (!product || product.stock < 1) return [];
    return [{ productId: product.id, quantity: Math.min(item.quantity, product.stock) }];
  });
}

export function whatsappUrl(order: Order, number: string) {
  if (!/^[1-9]\d{7,14}$/.test(number)) throw new Error("The store WhatsApp number is not configured.");
  const format = (n: number) => `INR ${n.toFixed(2)}`;
  const text = [
    "New Order", `Order: ${order.id}`, "", "Customer:", order.customer_name,
    "", "Phone:", order.phone, "", "Products:",
    ...order.order_items.map((i) => `${i.quantity} x ${i.product_name} = ${format(i.unit_price * i.quantity)}`),
    "", `Subtotal: ${format(order.subtotal)}`, `Delivery: ${format(order.delivery_charge)}`,
    `Total: ${format(order.total)}`, "", "Delivery Address:", order.address,
    "", `Payment Method: ${order.payment_method.toUpperCase()}`,
  ].join("\n");
  return `https://wa.me/${number}?text=${encodeURIComponent(text)}`;
}

export function whatsappContactUrl(number: string, message: string) {
  if (!/^[1-9]\d{7,14}$/.test(number)) return null;
  return `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
}

export function statusLabel(status: string) {
  return status.replaceAll("_", " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
}
