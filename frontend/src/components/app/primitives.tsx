"use client";

import { Check, Copy } from "lucide-react";
import React, { useState } from "react";
import { TextRoll } from "@/components/ui/skiper-ui/skiper58";
import { short } from "@/lib/chain";
import { cn } from "@/lib/utils";

export function Label({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={cn("flex items-center gap-2 text-[13px]", className)}>
      <span className="inline-block size-1.5 bg-current" />
      {children}
    </div>
  );
}

export function Addr({ value, n = 4, className }: { value?: string; n?: number; className?: string }) {
  const [copied, setCopied] = useState(false);
  if (!value) return <span className="font-mono">—</span>;
  return (
    <button
      type="button"
      title={value}
      onClick={() => {
        navigator.clipboard?.writeText(value);
        setCopied(true);
        setTimeout(() => setCopied(false), 1200);
      }}
      className={cn("group inline-flex items-center gap-1.5 font-mono text-[12px] hover:underline", className)}
    >
      {short(value, n)}
      {copied ? (
        <Check className="size-3" />
      ) : (
        <Copy className="size-3 opacity-0 transition-opacity group-hover:opacity-60" />
      )}
    </button>
  );
}

type BtnProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "sun" | "ink" | "ghost";
  label: string;
  icon?: React.ReactNode;
};

/** Square button whose label rolls letter by letter on hover (Skiper UI TextRoll). */
export function Btn({ variant = "sun", label, icon, className, disabled, ...rest }: BtnProps) {
  return (
    <button
      {...rest}
      disabled={disabled}
      className={cn(
        "inline-flex h-11 items-center justify-center gap-2 border px-5 text-[15px] transition-colors",
        variant === "sun" && "border-ink bg-sun text-ink hover:bg-[#ffe55c]",
        variant === "ink" && "border-ink bg-ink text-cream hover:bg-black",
        variant === "ghost" && "border-current bg-transparent hover:bg-black/5",
        disabled && "pointer-events-none opacity-40",
        className,
      )}
    >
      <TextRoll className="leading-none">{label}</TextRoll>
      {icon}
    </button>
  );
}

export function Field({
  label,
  hint,
  error,
  children,
}: {
  label: string;
  hint?: React.ReactNode;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <div className="mb-1.5 flex items-baseline justify-between text-[12px]">
        <span className="font-mono uppercase tracking-wider text-muted-foreground">{label}</span>
        {hint && <span className="font-mono text-muted-foreground">{hint}</span>}
      </div>
      {children}
      {error && <div className="mt-1 text-[12px] text-bad">{error}</div>}
    </label>
  );
}

export const inputCls =
  "w-full border border-ink/20 bg-white px-3 py-2.5 text-[15px] outline-none transition-colors placeholder:text-ink/30 focus:border-ink";
