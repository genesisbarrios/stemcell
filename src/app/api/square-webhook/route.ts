import { createHmac, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { SITE_URL, fulfill, paidOrder } from "@/lib/plugin";

export const runtime = "nodejs";

// Square → payment.updated: once a plugin payment completes, email the
// downloads + subscribe the buyer. The order is re-checked with Square, so the
// event body is only used to find which order to look at.
//
// Square signs each event: base64(HMAC-SHA256(signature key, notification URL + raw body)).
// The URL must match the one in the Square webhook settings exactly.
const NOTIFICATION_URL = process.env.SQUARE_WEBHOOK_URL || `${SITE_URL}/api/square-webhook`;

export async function POST(req: Request) {
  const key = process.env.SQUARE_WEBHOOK_SIGNATURE_KEY;
  const sig = req.headers.get("x-square-hmacsha256-signature");
  if (!key || !sig) return NextResponse.json({ error: "unconfigured" }, { status: 400 });

  const body = await req.text();
  const expected = createHmac("sha256", key).update(NOTIFICATION_URL + body).digest();
  const given = Buffer.from(sig, "base64");
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) {
    return NextResponse.json({ error: "bad signature" }, { status: 400 });
  }

  let event: { type?: string; data?: { object?: { payment?: { status?: string; order_id?: string } } } };
  try {
    event = JSON.parse(body);
  } catch {
    return NextResponse.json({ error: "bad body" }, { status: 400 });
  }

  const payment = event.data?.object?.payment;
  if ((event.type === "payment.updated" || event.type === "payment.created") && payment?.status === "COMPLETED" && payment.order_id) {
    const order = await paidOrder(payment.order_id);
    if (order) await fulfill(order);
  }
  return NextResponse.json({ received: true });
}
