import { BookOpen, ChartSpline, Coins, Flame, Landmark, LayoutGrid, Rocket, Shuffle, Sparkles, Wallet, Waves } from "lucide-react";

export const NAV = [
  { title: "Dashboard", items: [{ href: "/", label: "Overview", icon: LayoutGrid }] },
  { title: "Valuation", items: [{ href: "/rainbow", label: "SOL Rainbow", icon: Sparkles }] },
  {
    title: "Market",
    items: [
      { href: "/memecoin-season", label: "Memecoin Season", icon: Flame },
      { href: "/narratives", label: "Narrative Rotation", icon: Shuffle },
      { href: "/dex-dominance", label: "DEX Dominance", icon: Waves },
    ],
  },
  { title: "Positioning", items: [{ href: "/derivatives", label: "Funding & OI", icon: ChartSpline }] },
  { title: "Holders", items: [{ href: "/treasuries", label: "SOL Treasuries", icon: Landmark }] },
  { title: "Launchpads", items: [{ href: "/survival", label: "Launchpad Survival", icon: Rocket }] },
  { title: "Wallet", items: [{ href: "/bag", label: "Your bag", icon: Wallet }] },
  { title: "About", items: [{ href: "/method", label: "Method & sources", icon: BookOpen }] },
];

export const TABS = [
  { href: "/", label: "Overview" },
  { href: "/memecoin-season", label: "Market", match: ["/memecoin-season", "/narratives", "/dex-dominance"] },
  { href: "/survival", label: "Launchpads", match: ["/survival"] },
  { href: "/bag", label: "Your bag", match: ["/bag"] },
];

export const BRAND_ICON = Coins;
