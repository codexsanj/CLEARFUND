/* eslint-disable @typescript-eslint/no-explicit-any -- wallet/ethers errors are untyped */
import { formatEther } from "ethers";
import deployment from "./contract.json";

export const RPC_URL = process.env.NEXT_PUBLIC_RPC_URL ?? "http://127.0.0.1:8545";
export const CHAIN_ID = Number((deployment as { chainId?: number }).chainId ?? 1337);
export const CONTRACT_ADDRESS = (deployment as { address?: string }).address ?? "";
export const CONTRACT_ABI = (deployment as { abi?: unknown[] }).abi ?? [];
export const IS_DEPLOYED = Boolean(CONTRACT_ADDRESS && CONTRACT_ABI.length);

export const GANACHE_NETWORK = {
  chainId: "0x" + CHAIN_ID.toString(16),
  chainName: "Ganache Local",
  nativeCurrency: { name: "Ether", symbol: "ETH", decimals: 18 },
  rpcUrls: [RPC_URL],
};

export const short = (addr?: string, n = 4) =>
  addr ? `${addr.slice(0, 2 + n)}…${addr.slice(-n)}` : "—";

export const eth = (wei: bigint | undefined, dp = 4) => {
  if (wei === undefined) return "—";
  const [i, f = ""] = formatEther(wei).split(".");
  const frac = f.slice(0, dp).replace(/0+$/, "");
  return `${Number(i).toLocaleString("en-US")}${frac ? "." + frac : ""}`;
};

export const timeAgo = (unix: number) => {
  const s = Math.max(0, Math.floor(Date.now() / 1000) - unix);
  if (s < 60) return `${s}s ago`;
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  return new Date(unix * 1000).toLocaleDateString();
};

/** Turn ethers / wallet / Ganache errors into one human sentence. */
export function readableError(err: unknown): string {
  const e = err as Record<string, any>;
  if (!e) return "Something went wrong";
  if (e.code === "ACTION_REJECTED" || e.code === 4001 || e.info?.error?.code === 4001)
    return "You rejected the request in your wallet.";
  if (e.reason) return e.reason;
  const blob = [e.shortMessage, e.info?.error?.message, e.error?.message, e.message]
    .filter(Boolean)
    .join(" | ");
  const m =
    blob.match(/reverted with reason string '([^']+)'/) ||
    blob.match(/revert(?:ed)?:? ([^|"\n]+)/i);
  if (m) return m[1].trim();
  if (/insufficient funds/i.test(blob)) return "This account doesn't have enough ETH for that.";
  if (/ECONNREFUSED|failed to fetch|could not detect network/i.test(blob))
    return "Can't reach Ganache. Is it running on " + RPC_URL + "?";
  return e.shortMessage ?? e.message ?? "Something went wrong";
}
