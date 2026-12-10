import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { Shell } from "@/components/Shell";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: "Survival: Solana long-tail metrics", template: "%s · Survival" },
  description:
    "On-chain and market metrics for Solana's long tail: SOL rainbow, memecoin season, narrative rotation, DEX dominance, funding, treasuries and launchpad survival. Data by CoinGecko.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="h-full font-sans">
        <Shell>{children}</Shell>
      </body>
    </html>
  );
}
