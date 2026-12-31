"use client";

import { motion } from "motion/react";
import ParticleCanvas from "./ParticleCanvas";
import HeroWaveform from "./HeroWaveform";
import CornerSignup from "./CornerSignup";
import PluginSection from "./PluginSection";
import ReviewsSection from "./ReviewsSection";
import StayInTouch from "./StayInTouch";

export default function Landing({ onStart }: { onStart: () => void }) {
  return (
    <div className="bg-void font-display">
      <div className="relative h-[100svh] min-h-[560px] overflow-hidden lg:h-auto lg:min-h-screen">
        <ParticleCanvas className="absolute inset-0 h-full w-full opacity-60" />
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_30%,#0b0b0a_85%)]" />

        <div className="relative z-10 flex h-full flex-col lg:min-h-screen">
          <header className="flex items-center justify-between border-b border-line px-6 py-4 md:px-10">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/logo/logo-horizontal_for-dark-bg.svg"
              alt="STEMCELL"
              className="h-7 w-auto"
            />
            <div className="font-sub hidden text-[10px] tracking-[0.2em] text-dim sm:block">
              experimental granular instrument — v0.1
            </div>
          </header>

          <main className="relative flex min-h-0 flex-1 flex-col px-6 pt-2.5 pb-4 md:px-10 lg:justify-center lg:px-16 lg:py-10">
            <motion.p
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              className="font-sub mb-4 text-[11px] tracking-[0.25em] text-acid"
            >
              turn any sound into a playable instrument
            </motion.p>
            <motion.h1
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.08 }}
              className="font-display text-[8vw] leading-[0.95] tracking-tight text-bone sm:text-[7vw] lg:max-w-[70%] lg:text-[4rem]"
            >
              <span className="lg:hidden">
                EVERY SOUND
                <br />
                IS AN
                <br />
                <span className="text-acid">INSTRUMENT</span>
              </span>
              <span className="hidden lg:inline">
                EVERY SOUND IS AN
                <br />
                <span className="text-acid">INSTRUMENT</span>
              </span>
            </motion.h1>
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.25 }}
              className="font-sub mt-3 max-w-md text-[11px] leading-relaxed tracking-wider text-dim lg:mt-6 lg:text-sm"
            >
              Capture it. Break it apart. Play it differently. stemcell shreds
              audio into grains and rebuilds it under your fingers.
            </motion.p>

            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.4 }}
              className="my-3 flex min-h-0 flex-1 items-center justify-center lg:hidden"
            >
              <HeroWaveform className="aspect-square h-full max-h-[30vh]" />
            </motion.div>

            <div className="pointer-events-none absolute right-[5%] top-1/2 hidden -translate-y-1/2 lg:block">
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1, y: [0, -14, 0] }}
                transition={{
                  opacity: { delay: 0.5, duration: 0.6 },
                  y: { repeat: Infinity, duration: 5, ease: "easeInOut" },
                }}
              >
                <HeroWaveform className="h-48 w-48 xl:h-64 xl:w-64" />
              </motion.div>
            </div>

            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.35 }}
              className="mt-4 lg:mt-14"
            >
              <div className="flex flex-col gap-2.5 sm:flex-row sm:gap-3">
                <a
                  href="#plugin"
                  onClick={(e) => {
                    e.preventDefault();
                    document
                      .getElementById("plugin")
                      ?.scrollIntoView({ behavior: "smooth" });
                  }}
                  className="whitespace-nowrap border border-bone bg-bone px-6 py-3 text-center font-display sm:px-10 sm:py-4 text-sm tracking-[0.2em] sm:tracking-[0.25em] text-void transition-colors hover:bg-transparent hover:text-bone"
                >
                  BUY PLUGIN
                </a>
                <button
                  onClick={onStart}
                  className="group relative whitespace-nowrap border border-acid bg-acid px-6 py-3 font-display sm:px-10 sm:py-4 text-sm tracking-[0.2em] sm:tracking-[0.25em] text-void transition-colors hover:bg-transparent hover:text-acid"
                >
                  FREE IN BROWSER →
                </button>
              </div>
              <div className="font-sub mt-2 text-[9px] tracking-[0.2em] text-dim lg:mt-4">
                no account · no upload · everything stays in your browser
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.5 }}
              className="mt-3 lg:absolute lg:bottom-8 lg:right-16 lg:mt-0"
            >
              <CornerSignup className="lg:flex lg:justify-end" />
            </motion.div>
          </main>
        </div>
      </div>

      <PluginSection />

      <StayInTouch />

      <ReviewsSection />

      <div className="relative">
        <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-line px-6 py-3 md:px-10">
          <div className="flex items-center gap-2.5 font-sub text-[9px] tracking-[0.2em] text-dim">
            developed by
            <a
              href="https://www.enigma-labs.com/tools"
              target="_blank"
              rel="noreferrer"
              aria-label="Enigma Labs"
              className="block transition-opacity hover:opacity-80"
            >
              <img
                src="/enigma-labs.png"
                width={400}
                height={100}
                alt="Enigma Labs"
                className="h-[26px] w-auto"
              />
            </a>
          </div>
          <div className="flex items-center gap-4 text-dim">
            <a
              href="https://www.instagram.com/_enigmalabs/"
              target="_blank"
              rel="noreferrer"
              aria-label="Instagram"
              className="transition-colors hover:text-acid"
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="h-4 w-4"
              >
                <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
                <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
              </svg>
            </a>
            <a
              href="https://www.tiktok.com/@_enigmalabs"
              target="_blank"
              rel="noreferrer"
              aria-label="TikTok"
              className="transition-colors hover:text-acid"
            >
              <svg viewBox="0 0 24 24" fill="currentColor" className="h-4 w-4">
                <path d="M12.53.02C13.84 0 15.14.01 16.44 0c.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z" />
              </svg>
            </a>
            <a
              href="https://www.enigma-labs.com"
              target="_blank"
              rel="noreferrer"
              aria-label="Website"
              className="transition-colors hover:text-acid"
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="h-4 w-4"
              >
                <circle cx="12" cy="12" r="10" />
                <path d="M2 12h20" />
                <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
              </svg>
            </a>
            <a
              href="mailto:info@enigma-labs.com"
              aria-label="Email"
              className="transition-colors hover:text-acid"
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="h-4 w-4"
              >
                <rect width="20" height="16" x="2" y="4" rx="2" />
                <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
              </svg>
            </a>
          </div>
        </footer>
      </div>
    </div>
  );
}
