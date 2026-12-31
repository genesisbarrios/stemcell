"use client";

import { FormEvent, useState } from "react";

// Small newsletter signup in the hero (bottom right on desktop, under the
// buttons on mobile). Goes to the
// Enigma Labs newsletter as a "Plugins & Templates" subscriber, interest "stemcell".
const SIGNUP_URL = "https://www.enigma-labs.com/api/newsletter/subscribe";

export default function CornerSignup({ className = "" }: { className?: string }) {
  const [email, setEmail] = useState("");
  const [honeypot, setHoneypot] = useState("");
  const [formLoadedAt] = useState(() => Date.now());
  const [state, setState] = useState<"idle" | "sending" | "done" | "error">("idle");
  const [message, setMessage] = useState("");

  async function submit(e: FormEvent) {
    e.preventDefault();
    const value = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value)) {
      setState("error");
      setMessage("Enter a valid email");
      return;
    }
    setState("sending");
    setMessage("");
    try {
      const res = await fetch(SIGNUP_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: value,
          pluginsTemplates: true,
          interest: "stemcell",
          formSource: "plugin",
          website: honeypot,
          formLoadedAt,
        }),
      });
      if (!res.ok) throw new Error(String(res.status));
      setState("done");
      setEmail("");
    } catch {
      setState("error");
      setMessage("Something went wrong, try again");
    }
  }

  return (
    <div className={className}>
      <div className="w-full max-w-[300px]">
        <p className="font-sub mb-1.5 text-[9px] tracking-[0.2em] text-dim">
          {state === "done" ? "you're in — thanks!" : "sign up for more free plugins"}
        </p>
        {state !== "done" && (
          <form onSubmit={submit} className="flex gap-1.5" noValidate>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="your@email.com"
              aria-label="Email"
              autoComplete="email"
              className="font-sub min-w-0 flex-1 rounded border border-line bg-transparent px-2.5 py-1.5 text-[12px] text-bone placeholder:text-dim/70 outline-none transition-colors focus:border-acid"
            />
            {/* Honeypot: hidden from people, bots fill it in */}
            <input
              type="text"
              tabIndex={-1}
              autoComplete="off"
              aria-hidden="true"
              value={honeypot}
              onChange={(e) => setHoneypot(e.target.value)}
              className="absolute -left-[9999px] h-px w-px opacity-0"
            />
            <button
              type="submit"
              disabled={state === "sending"}
              className="font-sub rounded bg-acid px-3 py-1.5 text-[9px] tracking-[0.15em] text-void transition hover:brightness-110 disabled:opacity-60"
            >
              {state === "sending" ? "..." : "SUBMIT"}
            </button>
          </form>
        )}
        {state === "error" && message && <p className="mt-1 text-[10px] text-red-400">{message}</p>}
      </div>
    </div>
  );
}
