"use client";

import { useState, type ReactNode } from "react";

// Fades the last rows until the reader scrolls to the end, so a cut-off list reads as "more below".
export function FadeScroll({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  const [atEnd, setAtEnd] = useState(false);
  return (
    <div
      className={`fade-end overflow-y-auto overscroll-contain ${className}`}
      data-end={atEnd || undefined}
      onScroll={(e) => {
        const el = e.currentTarget;
        setAtEnd(el.scrollTop + el.clientHeight >= el.scrollHeight - 4);
      }}
    >
      {children}
    </div>
  );
}
