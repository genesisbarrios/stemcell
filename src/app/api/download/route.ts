import { NextResponse } from "next/server";
import { fileUrl, paidSession } from "@/lib/plugin";

export const runtime = "nodejs";

// /api/download?session_id=cs_...&os=mac|windows → the zip, for paid purchases only.
export async function GET(req: Request) {
  const url = new URL(req.url);
  const os = url.searchParams.get("os") === "windows" ? "windows" : "mac";
  const session = await paidSession(url.searchParams.get("session_id") ?? "");
  if (!session) {
    return NextResponse.redirect(new URL("/#plugin", url.origin), 302);
  }
  const target = fileUrl(os);
  if (!target) return new NextResponse("Download not available yet. Email info@enigma-labs.com.", { status: 503 });
  return NextResponse.redirect(target, 302);
}
