"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { Check, Lock, X } from "lucide-react";
import { LEVELS, UNLOCK_LEVEL } from "@/lib/levelRules";
import { useAccount } from "./Account";
import { ConnectList, ShareActions, XpBar } from "./SharePanel";

const short = (a: string) => `${a.slice(0, 4)}…${a.slice(-4)}`;

function Step({
  n,
  title,
  state,
  children,
}: {
  n: number;
  title: string;
  state: "done" | "now" | "next";
  children?: ReactNode;
}) {
  return (
    <li className="flex gap-3">
      <span
        className={`flex size-6 shrink-0 items-center justify-center font-mono text-xs ${
          state === "done"
            ? "bg-accent text-ink-inverse"
            : state === "now"
              ? "border-accent text-accent border"
              : "border-line-strong text-ink-muted border"
        }`}
      >
        {state === "done" ? <Check size={12} aria-hidden /> : n}
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-3 pt-0.5">
        <p
          className={`text-sm ${state === "next" ? "text-ink-muted" : "text-ink font-medium"}`}
        >
          {title}
        </p>
        {state === "now" && children}
      </div>
    </li>
  );
}

// The locked "Show all" opens this: connect, then share until Lv 2.
export function UnlockDialog({
  open,
  onClose,
  text,
}: {
  open: boolean;
  onClose: () => void;
  text: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const { me } = useAccount();
  const need = LEVELS[UNLOCK_LEVEL - 1];
  const unlocked = (me?.level ?? 0) >= UNLOCK_LEVEL;

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => e.target === ref.current && onClose()}
      aria-labelledby="unlock-title"
      className="backdrop:bg-page/80 anim-pop m-auto w-full max-w-md bg-transparent p-4 text-left backdrop:backdrop-blur-sm"
    >
      <div className="bg-surface border-line-strong text-ink border p-1.5">
        <div className="flex items-start gap-3 px-3.5 pt-3 pb-4">
          <span className="bg-accent/15 text-accent flex size-10 shrink-0 items-center justify-center">
            <Lock size={18} aria-hidden />
          </span>
          <div className="min-w-0 flex-1">
            <p id="unlock-title" className="text-lg font-semibold">
              {unlocked ? "Unlocked" : "Unlock full lists"}
            </p>
            <p className="text-ink-muted font-mono text-xs tracking-wider uppercase">
              Lv {UNLOCK_LEVEL} · {need} clicks · free
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="text-ink-muted hover:text-ink p-1"
          >
            <X size={16} />
          </button>
        </div>

        <div className="bg-surface-sunken border-line-strong border-hairline flex flex-col gap-5 p-5">
          {unlocked ? (
            <>
              <XpBar />
              <button
                type="button"
                onClick={onClose}
                className="bg-accent text-ink-inverse hover:bg-accent-hover h-10 text-sm font-semibold"
              >
                Show all
              </button>
            </>
          ) : (
            <ol className="flex flex-col gap-5">
              <Step
                n={1}
                title={
                  me ? `Connected · ${short(me.address)}` : "Connect wallet"
                }
                state={me ? "done" : "now"}
              >
                <ConnectList />
              </Step>
              <Step
                n={2}
                title={`Get ${need} people to open your link`}
                state={me ? "now" : "next"}
              >
                <XpBar />
                <ShareActions text={text} />
              </Step>
            </ol>
          )}
        </div>
        <p className="text-ink-muted px-3.5 pt-3 pb-2 text-xs">
          +1 XP per person who opens your link. No payment, no transaction.
        </p>
      </div>
    </dialog>
  );
}
