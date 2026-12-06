"use client";

import { motion } from "framer-motion";
import { eth } from "@/lib/chain";
import type { Dapp } from "@/lib/useDapp";
import { Addr, Label } from "./primitives";

export function Hero({ d }: { d: Dapp }) {
  const s = d.summary;
  const pct = s && s.goal > 0n ? Math.min(100, Number((s.totalDonated * 10000n) / s.goal) / 100) : 0;

  return (
    <>
      <section className="bg-paper">
        <div className="mx-auto grid max-w-[1200px] gap-10 px-6 pb-16 pt-20 md:grid-cols-[1.1fr_1fr] md:items-end">
          <div>
            <Label className="mb-6 text-ink/70">{s?.name ?? "Fundraiser"}</Label>
            <h1 className="text-[clamp(44px,7vw,84px)] font-normal leading-[0.95] tracking-[-0.04em]">
              Every wei,
              <br />
              accounted for.
            </h1>
          </div>
          <div className="text-[19px] leading-snug md:pb-2">
            <p>
              <span className="bg-sun/70 px-1">{s?.purpose ?? "A fundraising purpose registered on-chain"}.</span>{" "}
              Donations go into a public contract
              vault. The charity can only move money out with a written reason, and that reason is stored on the
              blockchain forever.
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-[12px] text-ink/60">
              <span>
                Charity <Addr value={s?.charity} className="text-ink" />
              </span>
              <span>Goal {eth(s?.goal, 2)} ETH</span>
            </div>
          </div>
        </div>
      </section>

      <section className="border-y border-ink/10 bg-cream">
        <div className="mx-auto max-w-[1200px] px-6">
          <div className="grid grid-cols-2 md:grid-cols-4">
            <Stat value={eth(s?.totalDonated, 3)} unit="ETH" label="raised (getTotalDonations)" />
            <Stat value={eth(s?.totalWithdrawn, 3)} unit="ETH" label="withdrawn with a reason" />
            <Stat value={eth(s?.balance, 3)} unit="ETH" label="sitting in the vault" highlight />
            <Stat value={s ? String(s.donorCount) : "—"} unit="" label={`donors · ${s?.donationCount ?? 0} gifts`} />
          </div>
          <div className="border-t border-ink/10 py-5">
            <div className="mb-2 flex justify-between font-mono text-[12px] text-ink/60">
              <span>Progress to goal</span>
              <span>{pct.toFixed(1)}%</span>
            </div>
            <div className="h-2 w-full bg-sand">
              <motion.div
                className="h-full bg-ink"
                initial={{ width: 0 }}
                animate={{ width: `${pct}%` }}
                transition={{ type: "spring", stiffness: 60, damping: 18 }}
              />
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

function Stat({ value, unit, label, highlight }: { value: string; unit: string; label: string; highlight?: boolean }) {
  return (
    <div className="border-ink/10 py-7 pr-4 [&:not(:first-child)]:md:border-l [&:not(:first-child)]:md:pl-6">
      <div className="flex items-baseline gap-1.5">
        <motion.span
          key={value}
          initial={{ y: 8, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          className={`text-[34px] leading-none tracking-[-0.03em] ${highlight ? "bg-sun px-1" : ""}`}
        >
          {value}
        </motion.span>
        {unit && <span className="font-mono text-[12px] text-ink/50">{unit}</span>}
      </div>
      <div className="mt-2 text-[13px] text-ink/60">{label}</div>
    </div>
  );
}
