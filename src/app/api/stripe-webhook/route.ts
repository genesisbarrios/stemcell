import { NextResponse } from "next/server";
import type Stripe from "stripe";
import { fulfill, stripe } from "@/lib/plugin";

export const runtime = "nodejs";

// Stripe → checkout.session.completed: email the downloads + subscribe the buyer.
export async function POST(req: Request) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  const sig = req.headers.get("stripe-signature");
  if (!secret || !sig) return NextResponse.json({ error: "unconfigured" }, { status: 400 });

  let event: Stripe.Event;
  try {
    event = stripe().webhooks.constructEvent(await req.text(), sig, secret);
  } catch {
    return NextResponse.json({ error: "bad signature" }, { status: 400 });
  }

  if (event.type === "checkout.session.completed" || event.type === "checkout.session.async_payment_succeeded") {
    const session = event.data.object as Stripe.Checkout.Session;
    if (session.payment_status === "paid" && session.metadata?.product === "stemcell-plugin") {
      await fulfill(session);
    }
  }
  return NextResponse.json({ received: true });
}
