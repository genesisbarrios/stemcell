import { NextResponse } from "next/server";
import { PRICE_CENTS, PRODUCT_NAME, onSale, stripe } from "@/lib/plugin";

export const runtime = "nodejs";

// Creates an Embedded Checkout session for the Stemcell plugin.
export async function POST(req: Request) {
  if (!onSale()) {
    return NextResponse.json({ error: "not_on_sale" }, { status: 503 });
  }
  const origin = new URL(req.url).origin;
  const session = await stripe().checkout.sessions.create({
    ui_mode: "embedded_page",
    mode: "payment",
    line_items: [
      {
        quantity: 1,
        price_data: {
          currency: "usd",
          unit_amount: PRICE_CENTS,
          product_data: {
            name: PRODUCT_NAME,
            description: "VST3 + AU for Mac, VST3 for Windows, plus standalone app. Instant download.",
          },
        },
      },
    ],
    metadata: { product: "stemcell-plugin" },
    payment_intent_data: { metadata: { product: "stemcell-plugin" } },
    return_url: `${origin}/purchase?session_id={CHECKOUT_SESSION_ID}`,
  });
  return NextResponse.json({ clientSecret: session.client_secret });
}

// Lets the page know whether to show the payment form.
export async function GET() {
  return NextResponse.json({ onSale: onSale() });
}
