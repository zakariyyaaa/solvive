import type { Metadata } from "next";
import { Geist_Mono } from "next/font/google";
import { Shell } from "@/components/Shell";
import { AccountProvider } from "@/components/Account";
import "./globals.css";

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

// Share images need absolute URLs. On Vercel the production domain is known;
// NEXT_PUBLIC_SITE_URL overrides it for any other host.
const site =
  process.env.NEXT_PUBLIC_SITE_URL ??
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : "http://localhost:3002");

export const metadata: Metadata = {
  metadataBase: new URL(site),
  twitter: { card: "summary_large_image" },
  title: {
    default: "Solvive: who survives on Solana",
    template: "%s · Solvive",
  },
  description:
    "On-chain and market metrics for Solana's long tail: SOL rainbow, memecoin season, narrative rotation, DEX dominance, funding, treasuries and launchpad survival. Data by CoinGecko.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${geistMono.variable} h-full antialiased`}>
      <body className="h-full font-sans">
        <AccountProvider>
          <Shell>{children}</Shell>
        </AccountProvider>
      </body>
    </html>
  );
}
