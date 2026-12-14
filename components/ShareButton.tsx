"use client";

import { Share2 } from "lucide-react";
import { Popover } from "./Popover";
import { ShareBody } from "./SharePanel";

export function ShareButton({ text, path }: { text: string; path?: string }) {
  return (
    <Popover
      label="Share"
      trigger={(open) => (
        <Share2
          size={16}
          className={`transition-colors ${open ? "text-accent" : "text-ink-muted hover:text-ink"}`}
        />
      )}
    >
      {() => <ShareBody text={text} path={path} />}
    </Popover>
  );
}
