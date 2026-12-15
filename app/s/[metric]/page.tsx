import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SHARE_CARDS } from "@/lib/shareCards";
import { Forward } from "./Forward";

export function generateStaticParams() {
  return Object.keys(SHARE_CARDS).map((metric) => ({ metric }));
}

export async function generateMetadata({
  params,
}: PageProps<"/s/[metric]">): Promise<Metadata> {
  const card = SHARE_CARDS[(await params).metric];
  return card ? { title: card.title } : {};
}

// The link X unfurls: this page carries the card's own preview image, and a
// person who opens it moves on to the page the card lives on.
export default async function SharePage({ params }: PageProps<"/s/[metric]">) {
  const card = SHARE_CARDS[(await params).metric];
  if (!card) notFound();
  return <Forward to={card.page} />;
}
