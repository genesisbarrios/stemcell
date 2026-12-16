"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { loadStripe, type Stripe } from "@stripe/stripe-js";
import { EmbeddedCheckout, EmbeddedCheckoutProvider } from "@stripe/react-stripe-js";

const publishableKey = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY;
let stripePromise: Promise<Stripe | null> | null = null;

// Stripe's embedded payment form. Mounts only once the section is near the
// screen, so a session isn't created for every page view.
export default function PluginCheckout() {
  const ref = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);
  const [onSale, setOnSale] = useState<boolean | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setNear(true);
          io.disconnect();
        }
      },
      { rootMargin: "300px" }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!near) return;
    if (!publishableKey) {
      setOnSale(false);
      return;
    }
    fetch("/api/checkout")
      .then((r) => r.json())
      .then((d) => setOnSale(Boolean(d.onSale)))
      .catch(() => setOnSale(false));
  }, [near]);

  const fetchClientSecret = useCallback(async () => {
    const res = await fetch("/api/checkout", { method: "POST" });
    const data = await res.json();
    if (!res.ok || !data.clientSecret) throw new Error("checkout unavailable");
    return data.clientSecret as string;
  }, []);

  if (onSale && publishableKey && !stripePromise) stripePromise = loadStripe(publishableKey);

  return (
    <div ref={ref} id="checkout" className="min-h-[420px] w-full">
      {onSale === null && (
        <div className="font-sub flex h-[420px] items-center justify-center border border-line text-[10px] tracking-[0.2em] text-dim">
          loading checkout…
        </div>
      )}
      {onSale === false && (
        <div className="flex h-[420px] flex-col items-center justify-center gap-3 border border-line px-6 text-center">
          <p className="font-display text-xl text-bone">COMING SOON</p>
          <p className="font-sub max-w-xs text-[10px] leading-relaxed tracking-[0.15em] text-dim">
            The plugin isn&apos;t on sale yet. Sign up at the bottom of the page and we&apos;ll email you when it drops.
          </p>
        </div>
      )}
      {onSale && stripePromise && (
        <div className="overflow-hidden rounded-md bg-white">
          <EmbeddedCheckoutProvider stripe={stripePromise} options={{ fetchClientSecret }}>
            <EmbeddedCheckout />
          </EmbeddedCheckoutProvider>
        </div>
      )}
    </div>
  );
}
