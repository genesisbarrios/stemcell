"use client";

import { useEffect } from "react";

// Starts the right download for this computer, and offers both buttons.
export default function AutoDownload({ mac, windows }: { mac: string; windows: string }) {
  useEffect(() => {
    const isWin = /windows/i.test(navigator.userAgent);
    const key = `stemcell_dl_${mac}`;
    if (sessionStorage.getItem(key)) return; // don't re-download on refresh
    sessionStorage.setItem(key, "1");
    window.location.href = isWin ? windows : mac;
  }, [mac, windows]);

  const btn =
    "border border-acid px-6 py-3 font-display text-xs tracking-[0.25em] transition-colors";
  return (
    <div className="mt-8 flex flex-wrap justify-center gap-3">
      <a href={mac} className={`${btn} bg-acid text-void hover:bg-transparent hover:text-acid`}>MAC ↓</a>
      <a href={windows} className={`${btn} text-acid hover:bg-acid hover:text-void`}>WINDOWS ↓</a>
    </div>
  );
}
