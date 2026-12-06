"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Check, X } from "lucide-react";
import { useState } from "react";
import { eth, timeAgo } from "@/lib/chain";
import type { Dapp, LedgerEntry } from "@/lib/useDapp";
import { cn } from "@/lib/utils";
import { Addr, Label } from "./primitives";

type Tab = "all" | "donation" | "withdrawal";

export function Ledger({ d }: { d: Dapp }) {
  const [tab, setTab] = useState<Tab>("all");
  const rows = d.ledger.filter((r) => tab === "all" || r.kind === tab);
  const counts = {
    all: d.ledger.length,
    donation: d.ledger.filter((r) => r.kind === "donation").length,
    withdrawal: d.ledger.filter((r) => r.kind === "withdrawal").length,
  };

  return (
    <section id="ledger" className="scroll-mt-16 border-t border-ink/10 bg-cream">
      <div className="mx-auto max-w-[1200px] px-6 py-20">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-6">
          <div>
            <Label className="mb-4">Public ledger</Label>
            <h2 className="text-[40px] leading-none tracking-[-0.03em]">Where every ETH went</h2>
          </div>
          <div className="flex border-2 border-ink">
            {(["all", "donation", "withdrawal"] as Tab[]).map((t) => (
              <button
                key={t}
                onClick={() => setTab(t)}
                className={cn(
                  "px-4 py-2 text-[14px] capitalize",
                  tab === t ? "bg-ink text-cream" : "hover:bg-sand",
                )}
              >
                {t === "all" ? "All" : t + "s"}
                <span className="ml-2 font-mono text-[11px] opacity-60">{counts[t]}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto border-2 border-ink bg-white">
          <table className="w-full min-w-[860px] text-left text-[14px]">
            <thead>
              <tr className="border-b-2 border-ink font-mono text-[11px] uppercase tracking-wider text-ink/60">
                <th className="px-4 py-3 font-normal">Type</th>
                <th className="px-4 py-3 font-normal">Wallet</th>
                <th className="px-4 py-3 text-right font-normal">Amount</th>
                <th className="px-4 py-3 font-normal">Message / reason</th>
                <th className="px-4 py-3 font-normal">Block</th>
                <th className="px-4 py-3 font-normal">Tx</th>
                <th className="px-4 py-3 text-right font-normal">When</th>
              </tr>
            </thead>
            <tbody>
              <AnimatePresence initial={false}>
                {rows.map((r) => (
                  <LedgerRow key={r.txHash + r.kind} r={r} />
                ))}
              </AnimatePresence>
              {rows.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-4 py-14 text-center text-ink/50">
                    {d.online === false
                      ? "Can't reach Ganache, so there's no ledger to show."
                      : "Nothing here yet. Make the first donation above."}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}

function LedgerRow({ r }: { r: LedgerEntry }) {
  const isIn = r.kind === "donation";
  return (
    <motion.tr
      layout
      initial={{ backgroundColor: "#ffec88", opacity: 0 }}
      animate={{ backgroundColor: "#ffffff", opacity: 1 }}
      transition={{ duration: 1.2 }}
      className="border-b border-ink/10 last:border-0"
    >
      <td className="px-4 py-3">
        <span
          className={cn(
            "inline-block px-2 py-0.5 font-mono text-[11px]",
            isIn ? "bg-sun text-ink" : "bg-ink text-cream",
          )}
        >
          {isIn ? "IN ↓" : "OUT ↑"}
        </span>
      </td>
      <td className="px-4 py-3">
        <span className="mr-1 text-[12px] text-ink/50">{isIn ? "from" : "to"}</span>
        <Addr value={r.party} />
      </td>
      <td className={cn("px-4 py-3 text-right font-mono", !isIn && "text-bad")}>
        {isIn ? "+" : "−"}
        {eth(r.amount, 4)} ETH
      </td>
      <td className="max-w-[280px] truncate px-4 py-3" title={r.note}>
        {r.note || <span className="text-ink/30">—</span>}
      </td>
      <td className="px-4 py-3 font-mono text-[12px]">#{r.block}</td>
      <td className="px-4 py-3">
        <Addr value={r.txHash} n={5} />
      </td>
      <td className="px-4 py-3 text-right font-mono text-[12px] text-ink/60">{timeAgo(r.timestamp)}</td>
    </motion.tr>
  );
}

export function Audit({ d }: { d: Dapp }) {
  const s = d.summary;
  const events = d.ledger.filter((r) => r.kind === "donation").length;
  const withdrawals = d.ledger.filter((r) => r.kind === "withdrawal");
  const checks = [
    {
      ok: !!s && s.balance === s.totalDonated - s.totalWithdrawn,
      title: "Vault balance = raised − withdrawn",
      detail: s
        ? `${eth(s.balance)} = ${eth(s.totalDonated)} − ${eth(s.totalWithdrawn)} ETH`
        : "waiting for chain…",
    },
    {
      ok: d.historyCount !== undefined && d.historyCount === events,
      title: "getDonationHistory() matches the event log",
      detail: `${d.historyCount ?? "?"} stored records · ${events} DonationReceived events`,
    },
    {
      ok: withdrawals.every((w) => w.note.trim().length > 0),
      title: "Every withdrawal has a public reason",
      detail: `${withdrawals.length} withdrawals checked`,
    },
  ];

  return (
    <section id="audit" className="scroll-mt-16 bg-night text-cream">
      <div className="mx-auto grid max-w-[1200px] gap-10 px-6 py-20 md:grid-cols-[300px_1fr]">
        <div>
          <Label className="mb-4 text-cream/70">Self-audit</Label>
          <p className="text-[19px] leading-snug">
            Don&apos;t trust the page.
            <br />
            <span className="text-cream/55">These numbers are recomputed from the chain on every block.</span>
          </p>
        </div>
        <div className="grid gap-px bg-cream/15 md:grid-cols-3">
          {checks.map((c) => (
            <div key={c.title} className="bg-night p-5">
              <div
                className={cn(
                  "mb-4 flex size-8 items-center justify-center",
                  c.ok ? "bg-sun text-ink" : "bg-bad text-cream",
                )}
              >
                {c.ok ? <Check className="size-4" /> : <X className="size-4" />}
              </div>
              <div className="text-[15px]">{c.title}</div>
              <div className="mt-2 font-mono text-[11px] text-cream/55">{c.detail}</div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
