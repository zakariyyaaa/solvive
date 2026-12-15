"use client";

import { useState, type ReactNode } from "react";
import { Segmented } from "./Card";

// Every view is rendered on the server; the tabs only choose which one shows.
export function WindowTabs({
  options,
  notes,
  label,
  children,
}: {
  options: string[];
  notes: ReactNode[];
  label: string;
  children: ReactNode[];
}) {
  const [active, setActive] = useState(options[0]);
  const i = Math.max(0, options.indexOf(active));
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-ink-secondary font-mono text-xs">{notes[i]}</p>
        <Segmented
          options={options}
          value={active}
          onChange={setActive}
          label={label}
        />
      </div>
      {children[i]}
    </>
  );
}
