"use client";

import { ChevronDown, CornerDownRight, LogOut } from "lucide-react";
import { useState } from "react";
import { TextRoll } from "@/components/ui/skiper-ui/skiper58";
import { CHAIN_ID, eth } from "@/lib/chain";
import type { Dapp } from "@/lib/useDapp";
import { cn } from "@/lib/utils";
import { Addr } from "./primitives";

const NAV = [
  { name: "Flow", href: "#flow" },
  { name: "Donate", href: "#donate" },
  { name: "Ledger", href: "#ledger" },
  { name: "Audit", href: "#audit" },
];

export function Logo({ className }: { className?: string }) {
  return (
    <a href="#" className={cn("flex items-center gap-2 text-[19px] font-semibold tracking-tight", className)}>
      <svg viewBox="0 0 20 20" className="size-5" aria-hidden>
        <rect x="1" y="1" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" />
        <rect x="5" y="5" width="4" height="10" fill="currentColor" />
        <rect x="11" y="9" width="4" height="6" fill="currentColor" />
      </svg>
      CLEARFUND
    </a>
  );
}

export function NetworkPill({ d, dark }: { d: Dapp; dark?: boolean }) {
  const state = d.online === null ? "connecting" : d.online ? "live" : "offline";
  return (
    <div
      className={cn(
        "inline-flex items-center gap-2 border px-2.5 py-1 font-mono text-[11px]",
        dark ? "border-cream/20 text-cream/80" : "border-ink/15 text-ink/70",
      )}
    >
      <span
        className={cn(
          "size-1.5 rounded-full",
          state === "live" && "blip bg-[#3fb950]",
          state === "offline" && "bg-bad",
          state === "connecting" && "bg-smoke",
        )}
      />
      {state === "live" ? (
        <>
          Ganache · {CHAIN_ID} · #{d.block}
        </>
      ) : state === "offline" ? (
        "Ganache offline"
      ) : (
        "Connecting…"
      )}
    </div>
  );
}

export function Header({ d, onConnect }: { d: Dapp; onConnect: () => void }) {
  const [open, setOpen] = useState(false);
  return (
    <header className="sticky top-0 z-40 border-b border-ink/10 bg-cream/85 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between gap-4 px-6">
        <Logo />
        <div className="flex items-center gap-3">
          <nav className="hidden items-center bg-ink px-2 text-cream md:flex">
            {NAV.map((n) => (
              <a key={n.href} href={n.href} className="px-3 py-2.5 text-[15px]">
                <TextRoll className="leading-none">{n.name}</TextRoll>
              </a>
            ))}
          </nav>
          <div className="hidden lg:block">
            <NetworkPill d={d} />
          </div>

          {!d.wallet ? (
            <button
              onClick={onConnect}
              className="flex h-[42px] items-center gap-2 border-2 border-ink bg-sun px-4 text-[15px]"
            >
              <TextRoll className="leading-none">Connect wallet</TextRoll>
              <CornerDownRight className="size-4" />
            </button>
          ) : (
            <div className="relative">
              <button
                onClick={() => setOpen((o) => !o)}
                className={cn(
                  "flex h-[42px] items-center gap-3 border-2 border-ink px-3 text-[13px]",
                  d.wrongNetwork ? "bg-[#ffd9d4]" : "bg-white",
                )}
              >
                <span className="font-mono">{eth(d.wallet.balance, 2)} ETH</span>
                <span className="h-5 w-px bg-ink/20" />
                <span className="font-mono">
                  {d.wallet.address.slice(0, 6)}…{d.wallet.address.slice(-4)}
                </span>
                {d.isCharity && <span className="bg-ink px-1.5 py-0.5 font-mono text-[10px] text-sun">CHARITY</span>}
                <ChevronDown className="size-3.5" />
              </button>
              {open && (
                <div className="absolute right-0 top-full mt-2 w-72 border-2 border-ink bg-white p-4 text-[13px] shadow-[6px_6px_0_0_#252324]">
                  <div className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
                    {d.wallet.kind === "injected" ? "Browser wallet" : "Ganache dev account"}
                  </div>
                  <div className="mt-1">
                    <Addr value={d.wallet.address} n={8} />
                  </div>
                  <div className="mt-3 flex justify-between font-mono text-[12px]">
                    <span className="text-muted-foreground">Chain</span>
                    <span>{d.wallet.chainId}</span>
                  </div>
                  <div className="flex justify-between font-mono text-[12px]">
                    <span className="text-muted-foreground">Role</span>
                    <span>{d.isCharity ? "Charity (can withdraw)" : "Donor"}</span>
                  </div>
                  {d.wrongNetwork && (
                    <button onClick={d.switchNetwork} className="mt-3 w-full border border-ink bg-sun py-2">
                      Switch to Ganache
                    </button>
                  )}
                  <div className="mt-3 grid grid-cols-2 gap-2">
                    <button onClick={() => { setOpen(false); onConnect(); }} className="border border-ink/20 py-2 hover:border-ink">
                      Switch account
                    </button>
                    <button
                      onClick={() => { setOpen(false); d.disconnect(); }}
                      className="flex items-center justify-center gap-1.5 border border-ink/20 py-2 hover:border-ink"
                    >
                      <LogOut className="size-3.5" /> Disconnect
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
