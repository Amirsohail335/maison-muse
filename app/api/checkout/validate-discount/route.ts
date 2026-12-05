import { NextResponse } from "next/server";
import { z } from "zod";
import { discountQuoteSchema } from "@/lib/models";
import { serverClient } from "@/lib/supabase/server";
import { isDemo } from "@/lib/supabase/config";

const requestSchema = z.object({
  items: z.array(z.object({
    productId: z.string().uuid(),
    quantity: z.number().int().min(1).max(99),
  })).max(50),
  couponCode: z.string().trim().max(64).nullable().optional(),
  userId: z.string().uuid().optional(),
});

export async function POST(request: Request) {
  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json({ error: "Request body must be valid JSON." }, { status: 400 });
  }

  const parsed = requestSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 });
  }
  if (isDemo) {
    return NextResponse.json({ error: "Discount validation requires a connected store account." }, { status: 503 });
  }

  const db = await serverClient();
  const { data: { user }, error: authError } = await db.auth.getUser();
  if (
    authError &&
    authError.name !== "AuthSessionMissingError" &&
    authError.status !== 400 &&
    authError.status !== 401 &&
    authError.status !== 403
  ) {
    return NextResponse.json({ error: "Could not verify your account." }, { status: 500 });
  }
  if (!user) {
    return NextResponse.json({ error: "Sign in to validate coupons and loyalty rewards." }, { status: 401 });
  }
  if (parsed.data.userId && parsed.data.userId !== user.id) {
    return NextResponse.json({ error: "The requested account does not match your session." }, { status: 403 });
  }

  const { data, error } = await db.rpc("validate_checkout_discount", {
    p_items: parsed.data.items.map((item) => ({
      product_id: item.productId,
      quantity: item.quantity,
    })),
    p_coupon_code: parsed.data.couponCode?.trim().toUpperCase() || null,
  });
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
  const quote = discountQuoteSchema.safeParse(data);
  if (!quote.success) {
    return NextResponse.json({ error: "The discount service returned an invalid response." }, { status: 500 });
  }
  return NextResponse.json(quote.data);
}
