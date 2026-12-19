"use client";

import { FormEvent, useEffect, useState } from "react";

// Reviews near the bottom of the landing page. Reviews are stored by the Enigma
// Labs backend and only show here once approved in the Enigma admin.
const REVIEWS_URL = "https://www.enigma-labs.com/api/reviews";
const PRODUCT = "stemcell";

type Review = { name: string; rating: number; text: string; createdAt: string };

function Stars({ value, className = "" }: { value: number; className?: string }) {
  const full = Math.round(value);
  return (
    <span className={`tracking-[0.15em] ${className}`} aria-label={`${value.toFixed(1)} out of 5 stars`}>
      <span className="text-acid">{"★".repeat(full)}</span>
      <span className="text-line">{"★".repeat(5 - full)}</span>
    </span>
  );
}

export default function ReviewsSection() {
  const [reviews, setReviews] = useState<Review[] | null>(null);
  const [average, setAverage] = useState<number | null>(null);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [text, setText] = useState("");
  const [honeypot, setHoneypot] = useState("");
  const [formLoadedAt] = useState(() => Date.now());
  const [state, setState] = useState<"idle" | "sending" | "done" | "error">("idle");
  const [message, setMessage] = useState("");

  useEffect(() => {
    fetch(`${REVIEWS_URL}?product=${PRODUCT}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        setReviews(data?.reviews || []);
        setAverage(typeof data?.average === "number" ? data.average : null);
      })
      .catch(() => setReviews([]));
  }, []);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!rating) return fail("Pick a star rating");
    if (!name.trim()) return fail("Add your name");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim())) return fail("Enter a valid email");
    if (text.trim().length < 3) return fail("Write a few words about it");
    setState("sending");
    setMessage("");
    try {
      const res = await fetch(REVIEWS_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          product: PRODUCT,
          name: name.trim(),
          email: email.trim(),
          rating,
          text: text.trim(),
          website: honeypot,
          formLoadedAt,
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) throw new Error(data?.message || "Something went wrong, try again");
      setState("done");
    } catch (err) {
      fail(err instanceof Error ? err.message : "Something went wrong, try again");
    }
  }

  function fail(msg: string) {
    setState("error");
    setMessage(msg);
  }

  const input =
    "w-full border border-line bg-transparent px-3 py-2.5 font-sub text-xs tracking-wider text-bone placeholder:text-dim focus:border-acid focus:outline-none";

  return (
    <section id="reviews" className="relative scroll-mt-4 border-t border-line px-6 py-16 md:px-10 lg:px-16 lg:py-20">
      <div className="mx-auto grid max-w-7xl gap-12 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] lg:gap-16">
        <div>
          <p className="font-sub mb-4 text-[11px] tracking-[0.25em] text-acid">what producers are saying</p>
          <h2 className="font-display text-4xl leading-[0.95] text-bone md:text-5xl">REVIEWS</h2>
          {average !== null && reviews && reviews.length > 0 && (
            <div className="mt-4 flex items-center gap-3 font-sub text-xs tracking-wider text-dim">
              <Stars value={average} className="text-base" />
              <span>
                {average.toFixed(1)} · {reviews.length} review{reviews.length === 1 ? "" : "s"}
              </span>
            </div>
          )}

          <div className="mt-8 space-y-4">
            {reviews === null ? (
              <div className="h-24 animate-pulse border border-line" />
            ) : reviews.length === 0 ? (
              <div className="border border-dashed border-line px-6 py-10 text-center">
                <Stars value={0} className="text-xl" />
                <p className="font-sub mt-3 text-xs tracking-wider text-bone">No reviews yet.</p>
                <p className="font-sub mt-1 text-[10px] tracking-[0.2em] text-dim">be the first to tell people what you made with it</p>
              </div>
            ) : (
              <div className="max-h-[520px] space-y-4 overflow-y-auto pr-1">
                {reviews.map((r, i) => (
                  <article key={i} className="border border-line px-5 py-4">
                    <div className="flex items-center justify-between gap-3">
                      <Stars value={r.rating} className="text-sm" />
                      <span className="font-sub text-[9px] tracking-[0.2em] text-dim">
                        {new Date(r.createdAt).toLocaleDateString(undefined, { month: "short", year: "numeric" })}
                      </span>
                    </div>
                    <p className="font-sub mt-3 whitespace-pre-line text-xs leading-relaxed tracking-wider text-bone/90">{r.text}</p>
                    <p className="font-sub mt-3 text-[10px] tracking-[0.2em] text-acid">— {r.name}</p>
                  </article>
                ))}
              </div>
            )}
          </div>
        </div>

        <div>
          <h3 className="font-display text-xl text-bone">LEAVE A REVIEW</h3>
          {state === "done" ? (
            <p className="font-sub mt-4 border border-acid px-4 py-6 text-xs tracking-wider text-acid">
              thanks! your review will show up here once it&apos;s approved.
            </p>
          ) : (
            <form onSubmit={submit} className="mt-4 space-y-3" noValidate>
              <div className="flex items-center gap-1" onMouseLeave={() => setHover(0)} role="radiogroup" aria-label="Rating">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    role="radio"
                    aria-checked={rating === n}
                    aria-label={`${n} star${n === 1 ? "" : "s"}`}
                    onClick={() => setRating(n)}
                    onMouseEnter={() => setHover(n)}
                    className={`text-2xl leading-none transition-colors ${(hover || rating) >= n ? "text-acid" : "text-line hover:text-dim"}`}
                  >
                    ★
                  </button>
                ))}
              </div>
              <input className={input} value={name} onChange={(e) => setName(e.target.value)} placeholder="name" maxLength={80} />
              <input
                className={input}
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="email (not shown)"
                maxLength={200}
              />
              <textarea
                className={`${input} min-h-[110px] resize-y`}
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="how are you using stemcell?"
                maxLength={2000}
              />
              <input
                type="text"
                tabIndex={-1}
                autoComplete="off"
                value={honeypot}
                onChange={(e) => setHoneypot(e.target.value)}
                className="hidden"
                aria-hidden="true"
              />
              <button
                type="submit"
                disabled={state === "sending"}
                className="w-full border border-acid bg-acid px-6 py-3 font-display text-sm tracking-[0.25em] text-void transition-colors hover:bg-transparent hover:text-acid disabled:opacity-60"
              >
                {state === "sending" ? "SENDING…" : "SUBMIT REVIEW"}
              </button>
              {state === "error" && message && <p className="font-sub text-[10px] tracking-[0.2em] text-red-400">{message}</p>}
              <p className="font-sub text-[9px] tracking-[0.2em] text-dim">reviews are checked before they go live</p>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
