"use client";

import { useEffect, useState } from "react";

// Buy button: makes a one-time Square checkout link and sends the buyer to
// Square's payment page. After paying they come back to /purchase.
export default function PluginCheckout() {
  const [onSale, setOnSale] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/checkout")
      .then((r) => r.json())
      .then((d) => setOnSale(Boolean(d.onSale)))
      .catch(() => setOnSale(false));
  }, []);

  const buy = async () => {
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/checkout", { method: "POST" });
      const data = await res.json();
      if (!res.ok || !data.url) throw new Error();
      window.location.href = data.url;
    } catch {
      setError("Checkout isn't available right now. Try again in a minute, or email info@enigma-labs.com.");
      setBusy(false);
    }
  };

  return (
    <div id="checkout" className="w-full">
      {onSale === null && (
        <div className="font-sub flex h-14 items-center text-[10px] tracking-[0.2em] text-dim">loading checkout…</div>
      )}
      {onSale === false && (
        <div className="flex flex-col items-start gap-2 border border-line px-6 py-5">
          <p className="font-display text-xl text-bone">COMING SOON</p>
          <p className="font-sub max-w-xs text-[10px] leading-relaxed tracking-[0.15em] text-dim">
            The plugin isn&apos;t on sale yet. Sign up at the bottom of the page and we&apos;ll email you when it drops.
          </p>
        </div>
      )}
      {onSale && (
        <>
          <button
            type="button"
            onClick={buy}
            disabled={busy}
            className="font-display w-full bg-acid px-8 py-4 text-lg tracking-[0.15em] text-void transition hover:brightness-110 disabled:opacity-60 sm:w-auto"
          >
            {busy ? "OPENING CHECKOUT…" : "BUY NOW — $9.99"}
          </button>
          <p className="font-sub mt-3 text-[9px] tracking-[0.2em] text-dim">secure checkout by square</p>
          {error && <p className="font-sub mt-3 text-[10px] tracking-wider text-red-400">{error}</p>}
        </>
      )}
    </div>
  );
}
