"use client";

import { useState } from "react";
import { ArrowRight, Check, Copy } from "lucide-react";
import { useSolanaWallets } from "@/lib/wallets";
import { LEVELS } from "@/lib/levelRules";
import { inviteLink, useAccount } from "./Account";

function XLogo() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="14"
      height="14"
      fill="currentColor"
      aria-hidden
    >
      <path d="M18.9 2H22l-6.8 7.8L23 22h-6.1l-4.8-6.3L6.6 22H3.5l7.3-8.3L1 2h6.3l4.3 5.7Zm-1.1 18h1.7L6.3 3.9H4.5Z" />
    </svg>
  );
}

export function ConnectList() {
  const wallets = useSolanaWallets();
  const { signIn, busy, error } = useAccount();
  const [picked, setPicked] = useState<string | null>(null);
  if (!wallets.length)
    return (
      <p className="text-ink-secondary text-sm">
        No Solana wallet found.{" "}
        <a
          href="https://phantom.com/download"
          target="_blank"
          rel="noreferrer"
          className="text-accent underline"
        >
          Get Phantom
        </a>
      </p>
    );
  return (
    <div className="flex flex-col gap-1.5">
      {wallets.map((w) => {
        const mine = busy && picked === w.name;
        return (
          <button
            key={w.name}
            type="button"
            disabled={busy}
            onClick={() => {
              setPicked(w.name);
              signIn(w);
            }}
            className="group/w bg-surface-pill hover:border-accent border-line-strong flex items-center gap-3 border px-3 py-2.5 text-left text-sm transition-colors disabled:opacity-60"
          >
            {/* eslint-disable-next-line @next/next/no-img-element -- wallet icons are data URIs */}
            <img src={w.icon} alt="" className="size-6" />
            <span className="flex-1 font-medium">{w.name}</span>
            {mine ? (
              <span className="text-accent font-mono text-xs">
                Sign in wallet…
              </span>
            ) : (
              <ArrowRight
                size={14}
                className="text-ink-muted group-hover/w:text-accent transition-colors"
                aria-hidden
              />
            )}
          </button>
        );
      })}
      {error && <p className="text-dead text-xs">{error}</p>}
    </div>
  );
}

export function XpBar() {
  const { me } = useAccount();
  if (!me) return null;
  const from = LEVELS[me.level - 1] ?? 0;
  const to = me.next ?? me.clicks;
  const fill = me.next ? ((me.clicks - from) / (to - from)) * 100 : 100;
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex justify-between font-mono text-xs">
        <span className="text-accent">Lv {me.level}</span>
        <span className="text-ink-muted">
          {me.next ? `${me.clicks}/${me.next} clicks` : `${me.clicks} clicks`}
        </span>
      </div>
      <div className="bg-surface-pill h-1.5">
        <div
          className="bg-accent h-full transition-[width]"
          style={{ width: `${fill}%` }}
        />
      </div>
    </div>
  );
}

// Copy or post the current page with the signed-in wallet as ?ref=.
export function ShareActions({ path, text }: { path?: string; text: string }) {
  const { me } = useAccount();
  const [copied, setCopied] = useState(false);
  const link = () => inviteLink(me, path ?? location.pathname);
  const button =
    "border-line-strong hover:border-accent hover:text-accent flex flex-1 items-center justify-center gap-2 border px-3 py-2 text-sm transition-colors";
  return (
    <div className="flex gap-1.5">
      <button
        type="button"
        className={button}
        onClick={async () => {
          await navigator.clipboard.writeText(link());
          setCopied(true);
          setTimeout(() => setCopied(false), 1500);
        }}
      >
        {copied ? <Check size={14} /> : <Copy size={14} />}
        {copied ? "Copied" : "Copy link"}
      </button>
      <a
        className={button}
        target="_blank"
        rel="noreferrer"
        href={`https://x.com/intent/post?text=${encodeURIComponent(text)}&url=${encodeURIComponent(link())}`}
      >
        <XLogo />
        Post
      </a>
    </div>
  );
}

export function ShareBody({ text, path }: { text: string; path?: string }) {
  const { me } = useAccount();
  return (
    <div className="flex flex-col gap-3 p-2.5">
      <ShareActions text={text} path={path} />
      {me ? (
        <>
          <XpBar />
          <p className="text-ink-muted text-xs">
            +1 XP per person who opens your link.
          </p>
        </>
      ) : (
        <>
          <p className="text-ink-muted text-xs">
            Connect to earn XP from every click.
          </p>
          <ConnectList />
        </>
      )}
    </div>
  );
}
