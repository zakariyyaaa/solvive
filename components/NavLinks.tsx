"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Suspense,
  useEffect,
  useRef,
  useState,
  type ComponentType,
} from "react";
import { ChevronDown } from "lucide-react";
import { MENU, MENU_PAGES } from "@/lib/nav";

type Entry = (typeof MENU)[number];

const linkClass = (active: boolean) =>
  `flex h-9 items-center gap-1.5 border px-3.5 text-sm tracking-wider uppercase transition-colors focus-visible:outline-accent focus:outline-none focus-visible:outline-1 ${
    active
      ? "bg-accent/8 text-accent border-transparent"
      : "text-ink-secondary hover:text-ink border-transparent"
  }`;

function Menu({ entry, path }: { entry: Entry; path: string }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  // Hover already opened it for a mouse, so a mouse click must not toggle it shut.
  const pointer = useRef("");
  const items = entry.items ?? [];
  const active = items.some((i) => i.href === path);

  // Close on a click outside or Escape; hover opens and closes it on its own.
  useEffect(() => {
    if (!open) return;
    const onPointer = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div
      ref={ref}
      className="relative flex h-full items-center"
      onPointerEnter={(e) => e.pointerType === "mouse" && setOpen(true)}
      onPointerLeave={(e) => e.pointerType === "mouse" && setOpen(false)}
    >
      <button
        type="button"
        aria-expanded={open}
        aria-haspopup="true"
        onPointerDown={(e) => (pointer.current = e.pointerType)}
        onClick={() => {
          if (pointer.current === "mouse") setOpen(true);
          else setOpen((o) => !o);
          pointer.current = "";
        }}
        className={linkClass(active)}
      >
        {entry.label}
        <ChevronDown
          size={14}
          className={`transition-transform duration-200 ${open ? "rotate-180" : ""}`}
        />
      </button>
      {open && (
        <ul className="bg-surface border-line-strong shadow-card absolute top-full left-0 z-30 flex w-60 flex-col border p-1.5">
          {items.map((item) => {
            const Icon = item.icon;
            const current = item.href === path;
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  onClick={() => setOpen(false)}
                  className={`focus-visible:outline-accent flex items-center gap-2.5 px-3 py-2 text-sm transition-colors focus:outline-none focus-visible:outline-1 ${
                    current
                      ? "bg-surface-pill text-accent font-semibold"
                      : "text-ink-secondary hover:bg-surface-pill hover:text-ink"
                  }`}
                >
                  <Icon size={16} className="shrink-0" />
                  {item.label}
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

function TopNavView({ path }: { path: string }) {
  return (
    <nav className="hidden h-full items-center gap-1 lg:flex" aria-label="Main">
      {MENU.map((entry) =>
        entry.items ? (
          <Menu key={entry.label} entry={entry} path={path} />
        ) : (
          <Link
            key={entry.label}
            href={entry.href ?? "/"}
            className={linkClass(entry.href === path)}
          >
            {entry.label}
          </Link>
        ),
      )}
    </nav>
  );
}

function MobileNavView({ path }: { path: string }) {
  return (
    <nav
      className="border-line bg-page flex gap-1 overflow-x-auto border-b px-3 py-2 lg:hidden"
      aria-label="Main"
    >
      {MENU_PAGES.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          className={
            path === item.href
              ? "bg-surface-pill text-accent shrink-0 px-3 py-1.5 text-sm font-medium"
              : "text-ink-secondary shrink-0 px-3 py-1.5 text-sm"
          }
        >
          {item.label}
        </Link>
      ))}
    </nav>
  );
}

// Reading the path suspends on dynamic routes, so each nav first renders with no item active.
function withPath(View: ComponentType<{ path: string }>) {
  function Current() {
    return <View path={usePathname()} />;
  }
  return function Nav() {
    return (
      <Suspense fallback={<View path="" />}>
        <Current />
      </Suspense>
    );
  };
}

export const TopNav = withPath(TopNavView);
export const MobileNav = withPath(MobileNavView);
