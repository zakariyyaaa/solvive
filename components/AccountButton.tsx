"use client";

import { LogOut, Wallet } from "lucide-react";
import { useAccount } from "./Account";
import { Avatar } from "./Avatar";
import { LEVELS } from "@/lib/levelRules";
import type { Me } from "@/lib/levelRules";
import { Popover } from "./Popover";
import { ConnectList, ShareActions, XpBar } from "./SharePanel";

const short = (a: string) => `${a.slice(0, 4)}…${a.slice(-4)}`;

function progress(me: Me) {
  if (!me.next) return 100;
  const from = LEVELS[me.level - 1] ?? 0;
  return ((me.clicks - from) / (me.next - from)) * 100;
}

export function AccountButton() {
  const { me, signOut } = useAccount();
  return (
    <Popover
      label={me ? "Your level" : "Connect wallet"}
      trigger={() =>
        me ? (
          <span className="border-run bg-page border-accent/25 flex h-10 items-center gap-2.5 border pr-3.5 pl-1.5">
            <Avatar address={me.address} />
            <span className="flex flex-col gap-1">
              <span className="flex items-baseline gap-2 font-mono text-xs leading-none">
                <span className="text-accent font-semibold">Lv {me.level}</span>
                <span className="text-ink-muted">
                  {me.next ? `${me.clicks}/${me.next}` : me.clicks}
                </span>
              </span>
              <span className="bg-line-strong block h-1 w-16">
                <span
                  className="bg-accent block h-full"
                  style={{ width: `${progress(me)}%` }}
                />
              </span>
            </span>
          </span>
        ) : (
          <span className="bg-accent text-ink-inverse hover:bg-accent-hover flex h-10 items-center gap-2 px-5 text-sm font-semibold transition-colors">
            <Wallet size={16} aria-hidden />
            Connect wallet
          </span>
        )
      }
    >
      {(close) =>
        me ? (
          <div className="flex flex-col gap-3 p-2.5">
            <span className="flex items-center gap-3">
              <Avatar address={me.address} className="size-10" />
              <span className="font-mono text-sm font-semibold">
                {short(me.address)}
              </span>
            </span>
            <XpBar />
            <ShareActions
              path="/"
              text="Solana's long tail, measured with CoinGecko data:"
            />
            <button
              type="button"
              onClick={async () => {
                await signOut();
                close();
              }}
              className="text-ink-muted hover:text-ink flex items-center gap-2 text-xs"
            >
              <LogOut size={12} aria-hidden />
              Sign out
            </button>
          </div>
        ) : (
          <div className="flex flex-col gap-3 p-2.5">
            <p className="text-ink-secondary text-xs">
              Sign a message to get your invite link. No transaction.
            </p>
            <ConnectList />
          </div>
        )
      }
    </Popover>
  );
}
