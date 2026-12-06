"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Check, Loader2, X } from "lucide-react";
import { useState } from "react";
import { readableError, short } from "@/lib/chain";
import type { Dapp, Tx, TxStatus } from "@/lib/useDapp";
import { cn } from "@/lib/utils";

/* ---------------- Wallet picker ---------------- */

export function WalletModal({ d, open, onClose }: { d: Dapp; open: boolean; onClose: () => void }) {
  const [err, setErr] = useState<string>();
  const [showDev, setShowDev] = useState(!d.hasInjected);

  const injected = async () => {
    setErr(undefined);
    try {
      await d.connectInjected();
      onClose();
    } catch (e) {
      setErr(readableError(e));
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink/50 p-4 backdrop-blur-sm"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <motion.div
            initial={{ y: 24, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 24, opacity: 0 }}
            transition={{ type: "spring", stiffness: 300, damping: 28 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[420px] border-2 border-ink bg-cream shadow-[8px_8px_0_0_#252324]"
          >
            <div className="flex items-center justify-between border-b-2 border-ink px-5 py-4">
              <div>
                <div className="text-[19px]">Connect a wallet</div>
                <div className="text-[12px] text-ink/60">No account or password. Your wallet signs each action.</div>
              </div>
              <button onClick={onClose} aria-label="Close" className="p-1 hover:bg-sand">
                <X className="size-5" />
              </button>
            </div>

            <div className="space-y-3 p-5">
              <button
                onClick={injected}
                className="flex w-full items-center justify-between border-2 border-ink bg-white px-4 py-3 text-left hover:bg-paper"
              >
                <div>
                  <div className="text-[15px]">MetaMask / browser wallet</div>
                  <div className="font-mono text-[11px] text-ink/50">
                    {d.hasInjected ? "Detected · will ask to add Ganache" : "Not detected in this browser"}
                  </div>
                </div>
                <span className="font-mono text-[11px]">EIP-1193</span>
              </button>

              <button
                onClick={() => setShowDev((s) => !s)}
                className="flex w-full items-center justify-between border-2 border-ink bg-white px-4 py-3 text-left hover:bg-paper"
              >
                <div>
                  <div className="text-[15px]">Ganache dev account</div>
                  <div className="font-mono text-[11px] text-ink/50">Unlocked test keys · demo without MetaMask</div>
                </div>
                <span className="font-mono text-[11px]">{d.ganacheAccounts.length} accts</span>
              </button>

              {showDev && (
                <div className="max-h-56 overflow-y-auto border border-ink/20 bg-white">
                  {d.ganacheAccounts.length === 0 && (
                    <div className="p-4 text-[13px] text-ink/60">Start Ganache to see its accounts.</div>
                  )}
                  {d.ganacheAccounts.map((a, i) => {
                    const isCharity = d.summary && a.toLowerCase() === d.summary.charity.toLowerCase();
                    return (
                      <button
                        key={a}
                        onClick={() => {
                          d.connectGanache(a);
                          onClose();
                        }}
                        className="flex w-full items-center justify-between border-b border-ink/10 px-4 py-2.5 text-left last:border-0 hover:bg-sun"
                      >
                        <span className="font-mono text-[12px]">
                          #{i} {short(a, 6)}
                        </span>
                        <span className={cn("font-mono text-[10px]", isCharity ? "bg-ink px-1.5 py-0.5 text-sun" : "text-ink/50")}>
                          {isCharity ? "CHARITY" : i >= 7 ? "vendor" : "donor"}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}

              {err && <div className="border border-bad bg-[#ffe9e6] px-3 py-2 text-[13px] text-bad">{err}</div>}
              <p className="pt-1 text-[11px] leading-relaxed text-ink/50">
                Local test network only. Ganache ETH has no real value, and its dev keys are public. Never use them on
                mainnet.
              </p>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/* ---------------- Transaction toasts ---------------- */

const STEPS: { key: TxStatus; label: string }[] = [
  { key: "signing", label: "Sign" },
  { key: "pending", label: "Mining" },
  { key: "confirmed", label: "Confirmed" },
];

export function TxToasts({ d }: { d: Dapp }) {
  return (
    <div className="pointer-events-none fixed bottom-4 right-4 z-50 flex w-[340px] flex-col gap-2">
      <AnimatePresence>
        {d.txs.map((t) => (
          <motion.div
            key={t.id}
            layout
            initial={{ x: 40, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: 40, opacity: 0 }}
            className="pointer-events-auto border-2 border-ink bg-white shadow-[4px_4px_0_0_#252324]"
          >
            <ToastBody t={t} onClose={() => d.dismissTx(t.id)} />
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}

function ToastBody({ t, onClose }: { t: Tx; onClose: () => void }) {
  const idx = t.status === "failed" ? -1 : STEPS.findIndex((s) => s.key === t.status);
  return (
    <div className="p-3.5">
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2 text-[14px]">
          {t.status === "confirmed" ? (
            <span className="flex size-5 items-center justify-center bg-sun"><Check className="size-3.5" /></span>
          ) : t.status === "failed" ? (
            <span className="flex size-5 items-center justify-center bg-bad text-cream"><X className="size-3.5" /></span>
          ) : (
            <Loader2 className="size-4 animate-spin" />
          )}
          {t.label}
        </div>
        <button onClick={onClose} aria-label="Dismiss" className="text-ink/40 hover:text-ink">
          <X className="size-4" />
        </button>
      </div>

      {t.status === "failed" ? (
        <div className="mt-2 text-[12px] text-bad">{t.error}</div>
      ) : (
        <div className="mt-3 grid grid-cols-3 gap-1">
          {STEPS.map((s, i) => (
            <div key={s.key}>
              <div className={cn("h-1", i <= idx ? "bg-ink" : "bg-sand")} />
              <div className={cn("mt-1 font-mono text-[10px]", i <= idx ? "text-ink" : "text-ink/40")}>{s.label}</div>
            </div>
          ))}
        </div>
      )}

      {(t.hash || t.block) && (
        <div className="mt-2 space-y-0.5 border-t border-dashed border-ink/20 pt-2 font-mono text-[11px] text-ink/60">
          {t.hash && <div>tx {short(t.hash, 8)}</div>}
          {t.block !== undefined && (
            <div>
              block #{t.block} · gas {t.gasUsed?.toString()}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
