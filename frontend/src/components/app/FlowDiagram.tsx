"use client";

import { eth, short } from "@/lib/chain";
import type { Dapp } from "@/lib/useDapp";
import { NetworkPill } from "./Header";

type Node = { x: number; y: number; title: string; sub: string; hot?: boolean };
const W = 150;
const H = 46;

function Box({ x, y, title, sub, hot }: Node) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect
        width={W}
        height={H}
        fill={hot ? "#ffec88" : "#2c2a2b"}
        stroke={hot ? "#ffec88" : "#fefbf633"}
      />
      <text x={10} y={19} fontSize={12} fill={hot ? "#252324" : "#fefbf6"} fontWeight={500}>
        {title}
      </text>
      <text x={10} y={34} fontSize={9.5} fill={hot ? "#252324b3" : "#fefbf680"} className="font-mono">
        {sub}
      </text>
    </g>
  );
}

function Edge({ d, label, lx, ly, hot }: { d: string; label: string; lx: number; ly: number; hot?: boolean }) {
  return (
    <g>
      <path d={d} fill="none" stroke="#fefbf659" strokeWidth={1} className={`flow-line ${hot ? "hot" : ""}`} />
      <text x={lx} y={ly} fontSize={9} fill={hot ? "#ffec88" : "#fefbf680"} className="font-mono">
        {label}
      </text>
    </g>
  );
}

export function FlowDiagram({ d }: { d: Dapp }) {
  const s = d.summary;
  const inHot = d.flash === "donation";
  const outHot = d.flash === "withdrawal";

  return (
    <section id="flow" className="scroll-mt-16 bg-night text-cream">
      <div className="mx-auto grid max-w-[1200px] gap-10 px-6 py-20 md:grid-cols-[300px_1fr]">
        <div className="flex flex-col justify-between gap-10">
          <div>
            <p className="text-[19px] leading-snug">
              Your money&apos;s path,
              <br />
              <span className="text-cream/55">drawn live from the chain.</span>
            </p>
            <div className="mt-5">
              <NetworkPill d={d} dark />
            </div>
          </div>
          <ul className="text-[15px]">
            {[
              "Anyone can donate. No sign-up needed",
              "Only the charity wallet can withdraw",
              "Every withdrawal stores a public reason",
              "Nothing can be edited or deleted",
            ].map((t) => (
              <li key={t} className="border-t border-cream/15 py-3.5">
                {t}
              </li>
            ))}
          </ul>
        </div>

        <div className="relative">
          <svg viewBox="0 0 720 320" className="h-auto w-full" role="img" aria-label="Fund flow diagram">
            <Edge d="M170 63 H227 V160 H285" label="donate()" lx={180} ly={108} hot={inHot} />
            <Edge d="M550 63 H360 V137" label="signs withdrawDonation()" lx={372} ly={56} hot={outHot} />
            <Edge d="M435 160 H492 V257 H550" label="ETH out" lx={448} ly={210} hot={outHot} />
            <Edge d="M360 183 V257 H170" label="events + history" lx={196} ly={250} hot={inHot || outHot} />

            <Box x={20} y={40} title="Donors" sub={`${s?.donorCount ?? 0} wallets · ${s?.donationCount ?? 0} gifts`} />
            <Box x={285} y={137} title="Contract vault" sub={`${eth(s?.balance, 3)} ETH held`} hot />
            <Box x={550} y={40} title="Charity" sub={short(s?.charity)} />
            <Box x={550} y={234} title="Recipients" sub={`${s?.withdrawalCount ?? 0} payouts · ${eth(s?.totalWithdrawn, 2)} ETH`} />
            <Box x={20} y={234} title="Public ledger" sub="readable by anyone" />
          </svg>
          {d.flash && (
            <div className="absolute right-0 top-0 bg-sun px-2 py-1 font-mono text-[11px] text-ink">
              new {d.flash} confirmed
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
