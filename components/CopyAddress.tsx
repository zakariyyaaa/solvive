"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";

export function CopyAddress({ address }: { address: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      title={address}
      onClick={() =>
        navigator.clipboard.writeText(address).then(() => {
          setCopied(true);
          setTimeout(() => setCopied(false), 1500);
        })
      }
      className="bg-surface-pill text-ink-secondary hover:text-ink inline-flex items-center gap-1.5 px-2 font-mono text-xs leading-6 transition-colors"
    >
      {address.slice(0, 6)}…{address.slice(-6)}
      {copied ? (
        <Check size={12} className="text-alive" aria-label="Copied" />
      ) : (
        <Copy size={12} aria-label="Copy address" />
      )}
    </button>
  );
}
