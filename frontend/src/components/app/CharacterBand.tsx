"use client";

import { useScroll } from "framer-motion";
import { useRef } from "react";
import { CharacterV1 } from "@/components/ui/skiper-ui/skiper31";

/** Scroll-driven headline: letters fly in from the sides (Skiper UI · Skiper 31 CharacterV1). */
export function CharacterBand({ text = "NOTHING MOVES IN THE DARK" }: { text?: string }) {
  const ref = useRef<HTMLDivElement | null>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end end"] });
  const chars = text.split("");
  const center = Math.floor(chars.length / 2);

  return (
    <section ref={ref} className="relative h-[170vh] bg-sand">
      <div className="sticky top-0 flex h-screen flex-col items-center justify-center gap-8 overflow-hidden px-6">
        <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-ink/50">Keep scrolling</span>
        <div
          className="w-full max-w-5xl text-center text-[clamp(40px,8vw,108px)] font-semibold uppercase leading-[0.9] tracking-[-0.04em]"
          style={{ perspective: "500px" }}
        >
          {chars.map((c, i) => (
            <CharacterV1
              key={i}
              char={c}
              index={i}
              centerIndex={center}
              scrollYProgress={scrollYProgress}
              className="text-ink"
            />
          ))}
        </div>
        <p className="max-w-md text-center font-mono text-[12px] leading-relaxed text-ink/60">
          donate() · withdrawDonation() · getTotalDonations() · getDonationHistory()
          <br />
          every call is a public transaction on the ledger.
        </p>
      </div>
    </section>
  );
}
