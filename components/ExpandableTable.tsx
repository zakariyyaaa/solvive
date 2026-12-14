"use client";

import { useState, type ReactNode } from "react";
import { ChevronDown, Lock } from "lucide-react";
import { UNLOCK_LEVEL } from "@/lib/levelRules";
import { useAccount } from "./Account";
import { UnlockDialog } from "./UnlockDialog";

export function ExpandableTable({
  head,
  rows,
  more,
  total,
  locked = false,
}: {
  head: ReactNode;
  rows: ReactNode;
  more: ReactNode;
  total: number;
  locked?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [gate, setGate] = useState(false);
  const { me } = useAccount();
  const shut = locked && (me?.level ?? 0) < UNLOCK_LEVEL;
  return (
    <>
      <table className="w-full table-fixed">
        {head}
        <tbody className="divide-line divide-y">{rows}</tbody>
        {open && !shut && (
          <tbody className="divide-line border-line divide-y border-t">
            {more}
          </tbody>
        )}
      </table>
      {more && (
        <button
          type="button"
          onClick={() => (shut ? setGate(true) : setOpen((o) => !o))}
          aria-expanded={open}
          className="text-ink-secondary hover:text-accent hover:border-accent border-line-strong focus-visible:outline-accent bg-surface flex h-9 w-full items-center justify-center gap-1.5 border text-sm tracking-wider uppercase transition-colors focus:outline-none focus-visible:outline-1"
        >
          {shut ? (
            <Lock size={14} aria-hidden />
          ) : (
            <ChevronDown
              size={14}
              className={`transition-transform ${open ? "rotate-180" : ""}`}
              aria-hidden
            />
          )}
          {shut
            ? `Show all ${total} (Lv ${UNLOCK_LEVEL})`
            : open
              ? "Show fewer"
              : `Show all ${total}`}
        </button>
      )}
      <UnlockDialog
        open={gate}
        onClose={() => setGate(false)}
        text="Which pump.fun tokens actually survive? Live on Solvive:"
      />
    </>
  );
}
