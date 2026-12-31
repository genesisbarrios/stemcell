"use client";

import { FormEvent, useState } from "react";
import { motion } from "motion/react";
import HeroWaveform from "./HeroWaveform";

// Full-screen "Stay in touch" signup above the reviews. Goes to the Enigma Labs
// newsletter as a "Plugins & Templates" subscriber, interest "stemcell".
const SIGNUP_URL = "https://www.enigma-labs.com/api/newsletter/subscribe";

const field =
  "font-sub w-full rounded border border-line bg-void/80 backdrop-blur-sm px-3.5 py-3 text-[13px] text-bone placeholder:text-dim/70 outline-none transition-colors focus:border-acid";
const label = "font-sub mb-1.5 block text-[10px] tracking-[0.2em] text-dim";

export default function StayInTouch() {
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [instagram, setInstagram] = useState("");
  const [phone, setPhone] = useState("");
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
          name: name.trim(),
          instagram: instagram.trim(),
          phone: phone.trim(),
          pluginsTemplates: true,
          interest: "stemcell",
          formSource: "plugin",
          website: honeypot,
          formLoadedAt,
        }),
      });
      if (!res.ok) throw new Error(String(res.status));
      setState("done");
    } catch {
      setState("error");
      setMessage("Something went wrong, try again");
    }
  }

  return (
    <section
      id="stay-in-touch"
      className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden border-t border-line px-6 py-16 md:px-10"
    >
      {/* Two drifting organisms, one each side (smaller and faded on phones) */}
      <motion.div
        aria-hidden
        className="pointer-events-none absolute left-[-14vw] top-[8%] opacity-40 md:left-[4%] md:top-1/2 md:-translate-y-1/2 md:opacity-90"
        animate={{ y: [0, -22, 0], x: [0, 10, 0], rotate: [0, 8, 0] }}
        transition={{ repeat: Infinity, duration: 7, ease: "easeInOut" }}
      >
        <HeroWaveform className="h-36 w-36 md:h-48 md:w-48 xl:h-64 xl:w-64" />
      </motion.div>
      <motion.div
        aria-hidden
        className="pointer-events-none absolute bottom-[6%] right-[-14vw] opacity-40 md:bottom-auto md:right-[4%] md:top-1/2 md:-translate-y-1/2 md:opacity-90"
        animate={{ y: [0, 20, 0], x: [0, -10, 0], rotate: [0, -10, 0] }}
        transition={{ repeat: Infinity, duration: 8.5, ease: "easeInOut", delay: 1.2 }}
      >
        <HeroWaveform className="h-32 w-32 md:h-40 md:w-40 xl:h-52 xl:w-52" />
      </motion.div>

      <div className="relative isolate w-full max-w-md">
        {/* Glow behind the form */}
        <motion.div
          aria-hidden
          className="pointer-events-none absolute left-1/2 top-1/2 -z-10 h-[130%] w-[150%] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(closest-side,rgba(63,216,240,0.32),rgba(63,216,240,0.1)_55%,transparent)] blur-2xl"
          animate={{ opacity: [0.75, 1, 0.75], scale: [0.97, 1.03, 0.97] }}
          transition={{ repeat: Infinity, duration: 6, ease: "easeInOut" }}
        />
        <p className="font-sub mb-3 text-center text-[11px] tracking-[0.25em] text-acid">
          new plugins · free tools · updates
        </p>
        <h2 className="mb-10 text-center font-display text-4xl tracking-tight text-bone md:text-5xl">
          STAY IN TOUCH
        </h2>

        {state === "done" ? (
          <p className="font-sub text-center text-sm tracking-wider text-bone">
            You&apos;re in — thanks! We&apos;ll be in touch.
          </p>
        ) : (
          <form onSubmit={submit} className="flex flex-col gap-4" noValidate>
            <div>
              <label htmlFor="sit-email" className={label}>EMAIL</label>
              <input
                id="sit-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="your@email.com"
                autoComplete="email"
                className={field}
              />
            </div>
            <div>
              <label htmlFor="sit-name" className={label}>NAME <span className="text-dim/60">(optional)</span></label>
              <input
                id="sit-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your name"
                autoComplete="name"
                className={field}
              />
            </div>
            <div>
              <label htmlFor="sit-ig" className={label}>INSTAGRAM <span className="text-dim/60">(optional)</span></label>
              <input
                id="sit-ig"
                type="text"
                value={instagram}
                onChange={(e) => setInstagram(e.target.value)}
                placeholder="@yourhandle"
                autoComplete="off"
                className={field}
              />
            </div>
            <div>
              <label htmlFor="sit-phone" className={label}>PHONE <span className="text-dim/60">(optional)</span></label>
              <input
                id="sit-phone"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+1 555 555 5555"
                autoComplete="tel"
                className={field}
              />
            </div>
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
              className="mt-2 border border-acid bg-acid px-10 py-3.5 font-display text-sm tracking-[0.25em] text-void transition-colors hover:bg-transparent hover:text-acid disabled:opacity-60"
            >
              {state === "sending" ? "..." : "SIGN UP"}
            </button>
            {state === "error" && message && <p className="text-center text-[11px] text-red-400">{message}</p>}
          </form>
        )}
      </div>
    </section>
  );
}
