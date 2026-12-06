"use client";

import ReactLenis from "lenis/react";
import { useState } from "react";
import { ActionPanels } from "@/components/app/ActionPanels";
import { CharacterBand } from "@/components/app/CharacterBand";
import { FlowDiagram } from "@/components/app/FlowDiagram";
import { Header, Logo } from "@/components/app/Header";
import { Hero } from "@/components/app/Hero";
import { Audit, Ledger } from "@/components/app/Ledger";
import { TxToasts, WalletModal } from "@/components/app/Overlays";
import { Addr } from "@/components/app/primitives";
import { Link001 } from "@/components/ui/skiper-ui/skiper40";
import { CONTRACT_ADDRESS, RPC_URL } from "@/lib/chain";
import { useDapp } from "@/lib/useDapp";

export default function Home() {
  const d = useDapp();
  const [walletOpen, setWalletOpen] = useState(false);
  const openWallet = () => setWalletOpen(true);

  return (
    <ReactLenis root>
      <Header d={d} onConnect={openWallet} />

      {(d.online === false || !d.deployed) && (
        <div className="border-b-2 border-ink bg-[#ffd9d4] px-6 py-3 text-center text-[14px]">
          {d.online === false ? (
            <>
              Can&apos;t reach Ganache at <span className="font-mono">{RPC_URL}</span>. Run{" "}
              <span className="font-mono">npm run ganache</span> in <span className="font-mono">blockchain/</span>.
            </>
          ) : (
            <>
              No contract deployed yet. Run <span className="font-mono">npm run migrate</span> in{" "}
              <span className="font-mono">blockchain/</span>, then reload.
            </>
          )}
        </div>
      )}

      <main>
        <Hero d={d} />
        <FlowDiagram d={d} />
        <ActionPanels d={d} onConnect={openWallet} />
        <CharacterBand />
        <Ledger d={d} />
        <Audit d={d} />
      </main>

      <footer className="border-t border-ink/10 bg-cream">
        <div className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-6 px-6 py-10 text-[13px]">
          <Logo className="text-[15px]" />
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-ink/60">
            <span>
              Contract <Addr value={CONTRACT_ADDRESS} n={6} className="text-ink" />
            </span>
            <span className="font-mono text-[12px]">Solidity 0.8 · Truffle · Ganache · ethers v6</span>
            <Link001 href="https://skiper-ui.com" className="text-ink">
              Motion by Skiper UI
            </Link001>
          </div>
        </div>
      </footer>

      <WalletModal key={String(walletOpen)} d={d} open={walletOpen} onClose={() => setWalletOpen(false)} />
      <TxToasts d={d} />
    </ReactLenis>
  );
}
