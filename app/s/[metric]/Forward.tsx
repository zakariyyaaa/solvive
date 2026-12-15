"use client";

import Link from "next/link";
import { useEffect } from "react";

// Client-side so link crawlers stay here and read this page's preview image;
// ?ref= rides along so the referral still counts where the visitor lands.
export function Forward({ to }: { to: string }) {
  useEffect(() => {
    location.replace(to + location.search);
  }, [to]);
  return (
    <p className="text-ink-muted p-8 text-center font-mono text-sm">
      Opening{" "}
      <Link href={to} className="text-accent underline">
        Solvive
      </Link>
      …
    </p>
  );
}
