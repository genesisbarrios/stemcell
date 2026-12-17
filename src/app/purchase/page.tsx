import type { Metadata } from "next";
import Link from "next/link";
import { downloadLink, fulfill, paidOrder } from "@/lib/plugin";
import AutoDownload from "./AutoDownload";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Thanks — stemcell plugin", robots: { index: false } };

export default async function Purchase({ searchParams }: { searchParams: Promise<{ order_id?: string }> }) {
  const { order_id = "" } = await searchParams;
  const order = await paidOrder(order_id);
  if (order) {
    try {
      await fulfill(order); // same email as the webhook's, so it's only sent once
    } catch {}
  }

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-void px-6 text-center font-display text-bone">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/logo/logo-horizontal_for-dark-bg.svg" alt="STEMCELL" className="mb-10 h-7 w-auto" />
      {order ? (
        <>
          <p className="font-sub mb-3 text-[11px] tracking-[0.25em] text-acid">payment complete</p>
          <h1 className="text-4xl leading-tight md:text-5xl">THANK YOU</h1>
          <p className="font-sub mt-4 max-w-md text-xs leading-relaxed tracking-wider text-dim">
            Your download is starting.{" "}
            {order.email ? (
              <>
                We also emailed the links to <span className="text-bone">{order.email}</span> so you can reinstall any time.
              </>
            ) : (
              <>Bookmark this page so you can reinstall any time.</>
            )}
          </p>
          <AutoDownload
            mac={downloadLink(order.orderId, "mac", "")}
            windows={downloadLink(order.orderId, "windows", "")}
          />
        </>
      ) : (
        <>
          <h1 className="text-3xl md:text-4xl">PURCHASE NOT FOUND</h1>
          <p className="font-sub mt-4 max-w-md text-xs leading-relaxed tracking-wider text-dim">
            If you were charged, check your email for the download links or write to info@enigma-labs.com.
          </p>
        </>
      )}
      <Link href="/" className="font-sub mt-10 text-[10px] tracking-[0.2em] text-dim hover:text-acid">
        ← back to stemcell
      </Link>
    </main>
  );
}
