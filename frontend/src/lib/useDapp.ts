"use client";
/* eslint-disable @typescript-eslint/no-explicit-any -- EIP-1193 provider + ethers ABI boundaries are untyped */

import {
  BrowserProvider,
  Contract,
  EventLog,
  JsonRpcProvider,
  Network,
  parseEther,
  type Signer,
} from "ethers";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  CHAIN_ID,
  CONTRACT_ABI,
  CONTRACT_ADDRESS,
  GANACHE_NETWORK,
  IS_DEPLOYED,
  RPC_URL,
  readableError,
} from "./chain";

/* ---------- types ---------- */

export type Summary = {
  charity: string;
  name: string;
  purpose: string;
  goal: bigint;
  totalDonated: bigint;
  totalWithdrawn: bigint;
  balance: bigint;
  donationCount: number;
  withdrawalCount: number;
  donorCount: number;
};

export type LedgerEntry = {
  kind: "donation" | "withdrawal";
  party: string; // donor for donations, recipient for withdrawals
  amount: bigint;
  note: string; // message or reason
  timestamp: number;
  txHash: string;
  block: number;
};

export type WalletKind = "injected" | "ganache";
export type Wallet = {
  kind: WalletKind;
  address: string;
  chainId: number;
  balance?: bigint;
};

export type TxStatus = "signing" | "pending" | "confirmed" | "failed";
export type Tx = {
  id: number;
  label: string;
  status: TxStatus;
  hash?: string;
  block?: number;
  gasUsed?: bigint;
  error?: string;
};

declare global {
  interface Window {
    ethereum?: any;
  }
}

/* ---------- hook ---------- */

export function useDapp() {
  const readProvider = useMemo(
    () =>
      new JsonRpcProvider(RPC_URL, Network.from(CHAIN_ID), {
        staticNetwork: Network.from(CHAIN_ID),
        pollingInterval: 1000,
      }),
    [],
  );
  const readContract = useMemo(
    () => (IS_DEPLOYED ? new Contract(CONTRACT_ADDRESS, CONTRACT_ABI as any, readProvider) : null),
    [readProvider],
  );

  const [online, setOnline] = useState<boolean | null>(null);
  const [block, setBlock] = useState<number>();
  const [summary, setSummary] = useState<Summary>();
  const [ledger, setLedger] = useState<LedgerEntry[]>([]);
  const [historyCount, setHistoryCount] = useState<number>();
  const [ganacheAccounts, setGanacheAccounts] = useState<string[]>([]);
  const [wallet, setWallet] = useState<Wallet>();
  const [txs, setTxs] = useState<Tx[]>([]);
  const [flash, setFlash] = useState<LedgerEntry["kind"] | null>(null);

  const lastBlock = useRef<number>(-1);
  const lastCount = useRef<number>(-1);
  const txId = useRef(0);

  /* ----- reading chain state ----- */

  const refresh = useCallback(async () => {
    if (!readContract) return;
    const s = await readContract.getSummary();
    const summary: Summary = {
      charity: s[0],
      name: s[1],
      purpose: s[2],
      goal: s[3],
      totalDonated: s[4],
      totalWithdrawn: s[5],
      balance: s[6],
      donationCount: Number(s[7]),
      withdrawalCount: Number(s[8]),
      donorCount: Number(s[9]),
    };

    // Events give us tx hash + block number; the history getters are the
    // contract's own record. We read both and show whether they agree.
    const [dLogs, wLogs, history] = await Promise.all([
      readContract.queryFilter("DonationReceived", 0, "latest"),
      readContract.queryFilter("FundsWithdrawn", 0, "latest"),
      readContract.getDonationHistory(),
    ]);
    const toEntry = (kind: LedgerEntry["kind"]) => (l: any) => {
      const ev = l as EventLog;
      return {
        kind,
        party: ev.args[0] as string,
        amount: ev.args[1] as bigint,
        note: ev.args[2] as string,
        timestamp: Number(ev.args[3]),
        txHash: ev.transactionHash,
        block: ev.blockNumber,
      } satisfies LedgerEntry;
    };
    const entries = [...dLogs.map(toEntry("donation")), ...wLogs.map(toEntry("withdrawal"))].sort(
      (a, b) => b.block - a.block || b.timestamp - a.timestamp,
    );

    const count = entries.length;
    if (lastCount.current >= 0 && count > lastCount.current && entries[0]) {
      setFlash(entries[0].kind);
      setTimeout(() => setFlash(null), 2200);
    }
    lastCount.current = count;

    setSummary(summary);
    setLedger(entries);
    setHistoryCount((history as unknown[]).length);
  }, [readContract]);

  // Poll the block number; refetch whenever a new block lands.
  useEffect(() => {
    let alive = true;
    const tick = async () => {
      try {
        const n = await readProvider.getBlockNumber();
        if (!alive) return;
        setOnline(true);
        setBlock(n);
        if (n !== lastBlock.current) {
          lastBlock.current = n;
          await refresh();
        }
      } catch {
        if (alive) setOnline(false);
      }
    };
    tick();
    const id = setInterval(tick, 1500);
    return () => {
      alive = false;
      clearInterval(id);
    };
  }, [readProvider, refresh]);

  // Ganache's unlocked dev accounts (for demoing without MetaMask)
  useEffect(() => {
    if (!online) return;
    readProvider
      .send("eth_accounts", [])
      .then((a: string[]) => setGanacheAccounts(a))
      .catch(() => {});
  }, [online, readProvider]);

  // Keep the connected wallet's balance fresh
  useEffect(() => {
    if (!wallet?.address) return;
    readProvider
      .getBalance(wallet.address)
      .then((b) => setWallet((w) => (w && w.address === wallet.address ? { ...w, balance: b } : w)))
      .catch(() => {});
  }, [block, wallet?.address, readProvider]);

  /* ----- wallets ----- */

  const hasInjected = typeof window !== "undefined" && Boolean(window.ethereum);

  const connectInjected = useCallback(async () => {
    if (!window.ethereum) throw new Error("No browser wallet found. Install MetaMask.");
    const accounts: string[] = await window.ethereum.request({ method: "eth_requestAccounts" });
    const chainHex: string = await window.ethereum.request({ method: "eth_chainId" });
    setWallet({ kind: "injected", address: accounts[0], chainId: parseInt(chainHex, 16) });
  }, []);

  const connectGanache = useCallback((address: string) => {
    setWallet({ kind: "ganache", address, chainId: CHAIN_ID });
  }, []);

  const disconnect = useCallback(() => setWallet(undefined), []);

  useEffect(() => {
    const eth = typeof window !== "undefined" ? window.ethereum : undefined;
    if (!eth?.on) return;
    const onAccounts = (a: string[]) =>
      setWallet((w) => (w?.kind === "injected" ? (a[0] ? { ...w, address: a[0] } : undefined) : w));
    const onChain = (hex: string) =>
      setWallet((w) => (w?.kind === "injected" ? { ...w, chainId: parseInt(hex, 16) } : w));
    eth.on("accountsChanged", onAccounts);
    eth.on("chainChanged", onChain);
    return () => {
      eth.removeListener?.("accountsChanged", onAccounts);
      eth.removeListener?.("chainChanged", onChain);
    };
  }, []);

  const switchNetwork = useCallback(async () => {
    if (!window.ethereum) return;
    try {
      await window.ethereum.request({
        method: "wallet_switchEthereumChain",
        params: [{ chainId: GANACHE_NETWORK.chainId }],
      });
    } catch (e: any) {
      if (e?.code === 4902 || /Unrecognized chain/i.test(e?.message ?? "")) {
        await window.ethereum.request({ method: "wallet_addEthereumChain", params: [GANACHE_NETWORK] });
      } else throw e;
    }
  }, []);

  const wrongNetwork = wallet?.kind === "injected" && wallet.chainId !== CHAIN_ID;
  const isCharity =
    !!wallet && !!summary && wallet.address.toLowerCase() === summary.charity.toLowerCase();

  /* ----- writing ----- */

  const getSigner = useCallback(async (): Promise<Signer> => {
    if (!wallet) throw new Error("Connect a wallet first.");
    if (wallet.kind === "ganache") return readProvider.getSigner(wallet.address);
    return new BrowserProvider(window.ethereum).getSigner();
  }, [wallet, readProvider]);

  const patchTx = (id: number, p: Partial<Tx>) =>
    setTxs((list) => list.map((t) => (t.id === id ? { ...t, ...p } : t)));

  const send = useCallback(
    async (label: string, fn: (c: Contract) => Promise<any>) => {
      const id = ++txId.current;
      setTxs((l) => [{ id, label, status: "signing" as const }, ...l].slice(0, 5));
      try {
        if (wrongNetwork) throw new Error("Switch your wallet to Ganache first.");
        const signer = await getSigner();
        const c = new Contract(CONTRACT_ADDRESS, CONTRACT_ABI as any, signer);
        const tx = await fn(c);
        patchTx(id, { status: "pending", hash: tx.hash });
        const rcpt = await tx.wait();
        patchTx(id, { status: "confirmed", block: rcpt.blockNumber, gasUsed: rcpt.gasUsed });
        setTimeout(() => setTxs((l) => l.filter((t) => t.id !== id)), 7000);
        await refresh();
        return true;
      } catch (err) {
        patchTx(id, { status: "failed", error: readableError(err) });
        return false;
      }
    },
    [getSigner, refresh, wrongNetwork],
  );

  const donate = useCallback(
    (amountEth: string, message: string) =>
      send(`Donate ${amountEth} ETH`, (c) => c.donate(message, { value: parseEther(amountEth) })),
    [send],
  );

  const withdraw = useCallback(
    (to: string, amountEth: string, reason: string) =>
      send(`Withdraw ${amountEth} ETH`, (c) => c.withdrawDonation(to, parseEther(amountEth), reason)),
    [send],
  );

  const dismissTx = (id: number) => setTxs((l) => l.filter((t) => t.id !== id));

  return {
    deployed: IS_DEPLOYED,
    online,
    block,
    summary,
    ledger,
    historyCount,
    flash,
    wallet,
    ganacheAccounts,
    hasInjected,
    wrongNetwork,
    isCharity,
    txs,
    connectInjected,
    connectGanache,
    disconnect,
    switchNetwork,
    donate,
    withdraw,
    dismissTx,
  };
}

export type Dapp = ReturnType<typeof useDapp>;
