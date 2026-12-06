"use client";

import { isAddress, parseEther } from "ethers";
import { CornerDownRight, Lock } from "lucide-react";
import { useMemo, useState } from "react";
import { eth, short } from "@/lib/chain";
import type { Dapp } from "@/lib/useDapp";
import { cn } from "@/lib/utils";
import { Btn, Field, inputCls, Label } from "./primitives";

const CHIPS = ["0.1", "0.5", "1", "5"];

function toWei(v: string): bigint | null {
  try {
    if (!v || Number(v) <= 0) return null;
    return parseEther(v);
  } catch {
    return null;
  }
}

export function ActionPanels({ d, onConnect }: { d: Dapp; onConnect: () => void }) {
  return (
    <section id="donate" className="scroll-mt-16 bg-cream">
      <div className="mx-auto max-w-[1200px] px-6 py-20">
        <div className="mb-10 grid gap-6 md:grid-cols-[300px_1fr] md:items-end">
          <Label>Move funds</Label>
          <p className="max-w-xl text-[19px] leading-snug">
            Donating is open to every wallet. Withdrawing is locked to the charity, and it can&apos;t happen
            without a written reason.
          </p>
        </div>
        <div className="grid gap-6 lg:grid-cols-2">
          <DonateCard d={d} onConnect={onConnect} />
          <WithdrawCard d={d} />
        </div>
      </div>
    </section>
  );
}

function DonateCard({ d, onConnect }: { d: Dapp; onConnect: () => void }) {
  const [amount, setAmount] = useState("0.5");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const wei = toWei(amount);

  const error = useMemo(() => {
    if (!amount) return undefined;
    if (!wei) return "Enter an amount above 0";
    if (d.wallet?.balance !== undefined && wei > d.wallet.balance) return "More than this wallet holds";
  }, [amount, wei, d.wallet?.balance]);

  const submit = async () => {
    if (!wei || error) return;
    setBusy(true);
    const ok = await d.donate(amount, msg.trim());
    setBusy(false);
    if (ok) setMsg("");
  };

  return (
    <div className="border-2 border-ink bg-white">
      <div className="flex items-center justify-between border-b-2 border-ink px-5 py-3">
        <span className="text-[17px]">Donate</span>
        <span className="font-mono text-[11px] text-ink/50">donate(string message) payable</span>
      </div>
      <div className="space-y-5 p-5">
        <Field
          label="Amount"
          hint={d.wallet ? `Balance ${eth(d.wallet.balance, 3)} ETH` : undefined}
          error={error}
        >
          <div className="flex border border-ink/20 focus-within:border-ink">
            <input
              inputMode="decimal"
              value={amount}
              onChange={(e) => setAmount(e.target.value.replace(/[^0-9.]/g, ""))}
              className="w-full bg-transparent px-3 py-3 font-mono text-[28px] tracking-tight outline-none"
              placeholder="0.0"
            />
            <span className="flex items-center border-l border-ink/20 px-4 font-mono text-[13px]">ETH</span>
          </div>
          <div className="mt-2 flex gap-2">
            {CHIPS.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setAmount(c)}
                className={cn(
                  "border px-3 py-1 font-mono text-[12px]",
                  amount === c ? "border-ink bg-ink text-cream" : "border-ink/20 hover:border-ink",
                )}
              >
                {c}
              </button>
            ))}
          </div>
        </Field>

        <Field label="Public message" hint={`${msg.length}/140`}>
          <input
            value={msg}
            maxLength={140}
            onChange={(e) => setMsg(e.target.value)}
            placeholder="Optional. Stored on-chain next to your address"
            className={inputCls}
          />
        </Field>

        <div className="space-y-1 border-t border-dashed border-ink/20 pt-4 font-mono text-[12px] text-ink/60">
          <Row k="To" v={`Contract vault`} />
          <Row k="Visible to" v="Everyone, forever" />
          <Row k="Network fee" v="Paid by you (Ganache gas)" />
        </div>

        {!d.wallet ? (
          <Btn label="Connect wallet to donate" className="w-full" onClick={onConnect} icon={<CornerDownRight className="size-4" />} />
        ) : d.wrongNetwork ? (
          <Btn label="Switch to Ganache" className="w-full" onClick={d.switchNetwork} />
        ) : (
          <Btn
            label={busy ? "Confirm in wallet…" : `Donate ${amount || 0} ETH`}
            className="w-full"
            disabled={!wei || !!error || busy || !d.deployed}
            onClick={submit}
            icon={<CornerDownRight className="size-4" />}
          />
        )}
      </div>
    </div>
  );
}

function WithdrawCard({ d }: { d: Dapp }) {
  const [to, setTo] = useState("");
  const [amount, setAmount] = useState("");
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const wei = toWei(amount);
  const vault = d.summary?.balance ?? 0n;
  const locked = !d.isCharity;

  const errors = {
    to: to && !isAddress(to) ? "Not a valid address" : undefined,
    amount: amount && !wei ? "Enter an amount above 0" : wei && wei > vault ? "More than the vault holds" : undefined,
  };
  const valid = isAddress(to) && !!wei && wei <= vault && reason.trim().length > 0;

  const submit = async () => {
    if (!valid) return;
    setBusy(true);
    const ok = await d.withdraw(to, amount, reason.trim());
    setBusy(false);
    if (ok) {
      setAmount("");
      setReason("");
    }
  };

  return (
    <div className="relative border-2 border-ink bg-white">
      <div className="flex items-center justify-between border-b-2 border-ink bg-ink px-5 py-3 text-cream">
        <span className="text-[17px]">Withdraw</span>
        <span className="font-mono text-[11px] text-cream/50">withdrawDonation(to, amount, reason)</span>
      </div>

      <div className={cn("space-y-5 p-5", locked && "pointer-events-none select-none opacity-30 blur-[1px]")}>
        <Field label="Recipient" error={errors.to}>
          <input value={to} onChange={(e) => setTo(e.target.value.trim())} placeholder="0x… vendor or project wallet" className={cn(inputCls, "font-mono text-[13px]")} />
          {d.ganacheAccounts.length > 3 && (
            <div className="mt-2 flex flex-wrap gap-2">
              {d.ganacheAccounts.slice(7, 10).map((a, i) => (
                <button key={a} type="button" onClick={() => setTo(a)} className="border border-ink/20 px-2 py-1 font-mono text-[11px] hover:border-ink">
                  Vendor {i + 1} · {short(a, 3)}
                </button>
              ))}
            </div>
          )}
        </Field>
        <Field
          label="Amount"
          error={errors.amount}
          hint={
            <button type="button" className="underline" onClick={() => setAmount(eth(vault, 18).replace(/,/g, ""))}>
              Max {eth(vault, 3)}
            </button>
          }
        >
          <input inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value.replace(/[^0-9.]/g, ""))} placeholder="0.0" className={cn(inputCls, "font-mono")} />
        </Field>
        <Field label="Public reason (required)" hint={`${reason.length}/200`}>
          <textarea
            value={reason}
            maxLength={200}
            rows={2}
            onChange={(e) => setReason(e.target.value)}
            placeholder="e.g. Paid AquaPure for 4 school water filters, invoice #1042"
            className={cn(inputCls, "resize-none")}
          />
        </Field>
        <Btn
          variant="ink"
          label={busy ? "Confirm in wallet…" : `Withdraw ${amount || 0} ETH`}
          className="w-full"
          disabled={!valid || busy || d.wrongNetwork}
          onClick={submit}
        />
      </div>

      {locked && (
        <div className="absolute inset-0 top-[50px] flex flex-col items-center justify-center gap-3 bg-white/75 p-8 text-center">
          <div className="flex size-11 items-center justify-center border-2 border-ink bg-sun">
            <Lock className="size-5" />
          </div>
          <div className="text-[17px]">Only the charity wallet can withdraw</div>
          <p className="max-w-xs text-[13px] text-ink/60">
            The contract checks <span className="font-mono">msg.sender == {short(d.summary?.charity)}</span>.
            Anyone else&apos;s attempt is rejected on-chain. Connect as the charity to try it.
          </p>
        </div>
      )}
    </div>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex justify-between">
      <span>{k}</span>
      <span className="text-ink">{v}</span>
    </div>
  );
}
