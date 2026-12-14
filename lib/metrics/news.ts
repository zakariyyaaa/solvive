import "server-only";
import { cacheLife } from "next/cache";
import { coingecko } from "../coingecko";

type Article = {
  title: string;
  url: string;
  image: string | null;
  author: string;
  posted_at: string;
  type: string;
  source_name: string;
  related_coin_ids: string[];
};

export type NewsItem = {
  title: string;
  url: string;
  image: string | null;
  source: string;
  postedAt: string;
};

export async function getCoinNews(
  coinId: string,
  limit = 6,
): Promise<NewsItem[]> {
  "use cache: remote";
  cacheLife("minutes");
  const articles = await coingecko<Article[]>("/news", { coin_id: coinId });
  const seen = new Set<string>();
  return articles
    .filter((a) => {
      // Wire stories often run twice under slightly different headlines from the same source.
      const key = `${a.source_name}:${a.title.slice(0, 40)}`;
      if (seen.has(key) || seen.has(a.url)) return false;
      seen.add(key);
      seen.add(a.url);
      return true;
    })
    .slice(0, limit)
    .map((a) => ({
      title: a.title,
      url: a.url,
      image: a.image || null,
      source: a.source_name,
      postedAt: a.posted_at,
    }));
}
