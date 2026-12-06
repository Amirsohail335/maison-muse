import type { Order } from "@/lib/models";

const smallNumberWords = [
  "Zero", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine",
  "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen",
  "Seventeen", "Eighteen", "Nineteen",
];
const tensWords = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];

function integerToWords(value: number): string {
  if (value < 20) return smallNumberWords[value];
  if (value < 100) {
    const remainder = value % 10;
    return `${tensWords[Math.floor(value / 10)]}${remainder ? ` ${smallNumberWords[remainder]}` : ""}`;
  }
  if (value < 1_000) {
    const remainder = value % 100;
    return `${integerToWords(Math.floor(value / 100))} Hundred${remainder ? ` and ${integerToWords(remainder)}` : ""}`;
  }
  const scales = [
    [10_000_000, "Crore"],
    [100_000, "Lakh"],
    [1_000, "Thousand"],
  ] as const;
  for (const [scale, label] of scales) {
    if (value >= scale) {
      const remainder = value % scale;
      return `${integerToWords(Math.floor(value / scale))} ${label}${remainder ? ` ${integerToWords(remainder)}` : ""}`;
    }
  }
  return "";
}

export function amountInWords(amount: number): string {
  const totalPaise = Math.round(Math.abs(amount) * 100);
  const rupees = Math.floor(totalPaise / 100);
  const paise = totalPaise % 100;
  const rupeeWords = integerToWords(rupees);
  return `Rupees ${rupeeWords}${paise ? ` and ${integerToWords(paise)} Paise` : ""} Only`;
}

export function formatInvoiceCurrency(amount: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function shortOrderId(id: string): string {
  return id.replaceAll("-", "").slice(0, 8).toUpperCase();
}

export function formatInvoiceDate(value: string): string {
  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeZone: "Asia/Kolkata",
  }).format(new Date(value));
}

export function invoiceYear(value: string): string {
  return new Intl.DateTimeFormat("en-IN", {
    year: "numeric",
    timeZone: "Asia/Kolkata",
  }).format(new Date(value));
}

export function invoiceAddress(address: string): string {
  return address.replace(/,\s*India\s*$/i, "").trim();
}

export function invoicePincode(address: string): string | null {
  return address.match(/\b[1-8]\d{5}\b/)?.[0] ?? null;
}

export function paymentMethodLabel(method: Order["payment_method"]): string {
  if (method === "upi") return "UPI";
  if (method === "whatsapp") return "WhatsApp";
  return "Cash on Delivery (COD)";
}

export function invoicePaymentStatus(order: Pick<Order, "payment_method" | "status" | "total">) {
  if (order.status === "cancelled") {
    return { label: "CANCELLED — DO NOT SHIP", kind: "cancelled" as const };
  }
  if (order.payment_method === "cod") {
    return { label: `CASH ON DELIVERY — COLLECT ${formatInvoiceCurrency(order.total)}`, kind: "due" as const };
  }
  if (["confirmed", "shipped", "delivered"].includes(order.status)) {
    return { label: "PAID (PREPAID)", kind: "paid" as const };
  }
  return { label: "PAYMENT VERIFICATION PENDING", kind: "pending" as const };
}
