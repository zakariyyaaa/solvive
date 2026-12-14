import type { ReactNode } from "react";

// Sits inside a Suspense boundary, so it mounts together with the streamed
// content and its entrance plays the moment the fallback is swapped out.
export function Reveal({ children }: { children: ReactNode }) {
  return <div className="anim-enter">{children}</div>;
}
