"use client";

import { motion } from "motion/react";
import PluginCheckout from "./PluginCheckout";

const features = [
  "The same stemcell — same look, same controls — inside your DAW",
  "VST3 + AU on Mac (Apple Silicon and Intel), VST3 on Windows, plus a standalone app",
  "Play grains from your MIDI keyboard and automate every knob",
  "Drop in any sample or record straight from your track",
  "Saves with your project — your sound and settings come back when you reopen it",
];

// Second landing section: description + payment form on the left, plugin image on the right.
export default function PluginSection() {
  return (
    <section id="plugin" className="relative scroll-mt-4 border-t border-line px-6 py-16 md:px-10 lg:px-16 lg:py-24">
      <div className="mx-auto grid max-w-7xl items-center gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.45fr)] lg:gap-14">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-80px" }}
          transition={{ duration: 0.5 }}
        >
          <p className="font-sub mb-4 text-[11px] tracking-[0.25em] text-acid">vst3 · au · standalone</p>
          <h2 className="font-display text-4xl leading-[0.95] text-bone md:text-5xl">
            STEMCELL
            <br />
            <span className="text-acid">PLUGIN</span>
          </h2>
          <p className="font-sub mt-6 max-w-md text-xs leading-relaxed tracking-wider text-dim lg:text-sm">
            Everything you love about stemcell in the browser, now in your DAW. Shred any sound into grains
            and play it like an instrument, right next to the rest of your session.
          </p>
          <ul className="font-sub mt-6 space-y-2.5 text-[11px] leading-relaxed tracking-wider text-bone/90">
            {features.map((f) => (
              <li key={f} className="flex gap-3">
                <span className="text-acid">◆</span>
                <span>{f}</span>
              </li>
            ))}
          </ul>
          <div className="mt-8 flex items-baseline gap-3">
            <span className="font-display text-4xl text-bone">$9.99</span>
            <span className="font-sub text-[10px] tracking-[0.2em] text-dim">one-time · mac + windows · instant download</span>
          </div>
          <p className="font-sub mt-2 text-[9px] tracking-[0.2em] text-dim">
            no account needed · download links are emailed to you · the web version stays free
          </p>
          <div className="mt-8">
            <PluginCheckout />
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-80px" }}
          transition={{ duration: 0.5, delay: 0.1 }}
          className="order-first flex justify-center lg:order-none"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/stemcell-synth.png"
            alt="The stemcell plugin interface"
            width={3024}
            height={1500}
            className="w-full max-w-none border border-line shadow-[0_0_80px_-20px_rgba(63,216,240,0.4)] lg:scale-[1.04]"
          />
        </motion.div>
      </div>
    </section>
  );
}
