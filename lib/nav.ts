import {
  BookOpen,
  ChartSpline,
  Coins,
  Flame,
  Landmark,
  LayoutGrid,
  Rocket,
  Shuffle,
  Sparkles,
  Users,
  Wallet,
  Waves,
} from "lucide-react";

export const NAV = [
  {
    title: "Dashboard",
    items: [{ href: "/", label: "Overview", icon: LayoutGrid }],
  },
  {
    title: "Valuation",
    items: [{ href: "/rainbow", label: "Rainbow Chart", icon: Sparkles }],
  },
  {
    title: "Market",
    items: [
      { href: "/memecoin-season", label: "Memecoin Season", icon: Flame },
      { href: "/narratives", label: "Narrative Rotation", icon: Shuffle },
      { href: "/dex-dominance", label: "DEX Dominance", icon: Waves },
    ],
  },
  {
    title: "Positioning",
    items: [{ href: "/derivatives", label: "Funding & OI", icon: ChartSpline }],
  },
  {
    title: "Holders",
    items: [{ href: "/treasuries", label: "SOL Treasuries", icon: Landmark }],
  },
  {
    title: "Launchpads",
    items: [{ href: "/survival", label: "Launchpad Survival", icon: Rocket }],
  },
  {
    title: "Crowd",
    items: [{ href: "/community", label: "Community", icon: Users }],
  },
  {
    title: "Wallet",
    items: [{ href: "/bag", label: "Your bag", icon: Wallet }],
  },
  {
    title: "About",
    items: [{ href: "/method", label: "Method & sources", icon: BookOpen }],
  },
];

// The top navbar: a plain link, or a menu of pages. Launchpad Survival and Your
// bag are left out on purpose: the footer and the top-bar search reach them.
export const MENU: {
  label: string;
  href?: string;
  items?: { href: string; label: string; icon: typeof Rocket }[];
}[] = [
  { label: "Overview", href: "/" },
  {
    label: "Market",
    items: [
      { href: "/memecoin-season", label: "Memecoin Season", icon: Flame },
      { href: "/narratives", label: "Narrative Rotation", icon: Shuffle },
      { href: "/dex-dominance", label: "DEX Dominance", icon: Waves },
      { href: "/rainbow", label: "Rainbow Chart", icon: Sparkles },
    ],
  },
  {
    label: "Positioning",
    items: [
      { href: "/derivatives", label: "Funding & OI", icon: ChartSpline },
      { href: "/treasuries", label: "SOL Treasuries", icon: Landmark },
    ],
  },
  { label: "Community", href: "/community" },
  { label: "Method", href: "/method" },
];

export const BRAND_ICON = Coins;

const MENU_HREFS = new Set(
  MENU.flatMap((m) => m.items?.map((i) => i.href) ?? [m.href]),
);

// The mobile strip shows the navbar's pages, plus Your bag: the top-bar wallet
// search that reaches it is hidden on small screens.
export const MENU_PAGES = NAV.flatMap((g) => g.items).filter(
  (i) => MENU_HREFS.has(i.href) || i.href === "/bag",
);
