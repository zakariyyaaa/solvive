import type { ReactNode } from "react";

// A folder tab that sits on a frame's top edge. The chamfer is an SVG because
// a clip-path would cut the border off the diagonal.
export function FrameTab({
  children,
  aside,
}: {
  children: ReactNode;
  aside?: ReactNode;
}) {
  return (
    <div className="flex items-end gap-3">
      <div className="relative min-w-0 pr-8">
        <div className="bg-surface border-line border-t border-l py-3 pr-3 pl-4">
          {children}
        </div>
        <svg
          aria-hidden
          viewBox="0 0 32 60"
          preserveAspectRatio="none"
          className="text-line absolute top-0 right-0 h-full w-8"
        >
          <path d="M0 0 H4 L32 22 V60 H0 Z" className="fill-surface" />
          <path
            d="M0 0.5 H4 L31.5 22 V60"
            fill="none"
            stroke="currentColor"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
      </div>
      {aside && <div className="ml-auto pb-2">{aside}</div>}
    </div>
  );
}
