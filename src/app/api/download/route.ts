import { NextResponse } from "next/server";
import { fileUrl, paidOrder } from "@/lib/plugin";

export const runtime = "nodejs";

// /api/download?order_id=…&os=mac|windows → the file, for paid purchases only.
export async function GET(req: Request) {
  const url = new URL(req.url);
  const os = url.searchParams.get("os") === "windows" ? "windows" : "mac";
  const order = await paidOrder(url.searchParams.get("order_id") ?? "");
  if (!order) {
    return NextResponse.redirect(new URL("/#plugin", url.origin), 302);
  }
  const target = fileUrl(os);
  if (!target) return new NextResponse("Download not available yet. Email info@enigma-labs.com.", { status: 503 });
  return NextResponse.redirect(target, 302);
}
