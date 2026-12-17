import { NextResponse } from "next/server";
import { createCheckoutUrl, onSale } from "@/lib/plugin";

export const runtime = "nodejs";

// Makes a one-time Square checkout link for the Stemcell plugin.
export async function POST(req: Request) {
  if (!onSale()) {
    return NextResponse.json({ error: "not_on_sale" }, { status: 503 });
  }
  try {
    const url = await createCheckoutUrl(new URL(req.url).origin);
    return NextResponse.json({ url });
  } catch (e) {
    console.error("Square checkout failed", e);
    return NextResponse.json({ error: "checkout_failed" }, { status: 502 });
  }
}

// Lets the page know whether to show the Buy button.
export async function GET() {
  return NextResponse.json({ onSale: onSale() });
}
