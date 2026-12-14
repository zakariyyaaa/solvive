import { ArrowUpRight } from "lucide-react";
import type { NewsItem } from "@/lib/metrics/news";
import { FadeScroll } from "./FadeScroll";

function ago(iso: string, now: number) {
  const minutes = Math.max(0, Math.round((now - Date.parse(iso)) / 60_000));
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.round(hours / 24)}d ago`;
}

export function NewsCard({
  title,
  items,
  now,
}: {
  title: string;
  items: NewsItem[];
  now: number;
}) {
  return (
    <section className="bg-surface border-line rounded-card flex flex-col border p-1.5">
      <div className="px-3.5 pt-3 pb-3">
        <p className="font-semibold">{title}</p>
        <p className="text-ink-muted truncate text-sm">
          Latest headlines, via CoinGecko
        </p>
      </div>
      {/* The list sits absolutely inside its slot so ten headlines scroll instead of stretching the row. */}
      <div className="bg-surface-sunken border-line-strong border-hairline relative min-h-80 flex-1">
        <FadeScroll className="absolute inset-0">
          <ol className="divide-line flex flex-col divide-y">
            {items.length === 0 && (
              <li className="text-ink-muted p-4 text-sm">
                No headlines right now.
              </li>
            )}
            {items.map((item) => (
              <li key={item.url}>
                <a
                  href={item.url}
                  target="_blank"
                  rel="noreferrer"
                  className="group/item hover:bg-surface-pill flex items-center gap-3 px-4 py-2.5 transition-colors"
                >
                  {item.image ? (
                    // Publishers serve thumbnails from many hosts, so next/image's allow-list doesn't fit.
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={item.image}
                      alt=""
                      loading="lazy"
                      className="bg-surface-pill border-line size-10 shrink-0 border object-cover"
                    />
                  ) : (
                    <span className="bg-surface-pill border-line size-10 shrink-0 border" />
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm">{item.title}</p>
                    <p className="text-ink-muted mt-1 truncate text-xs">
                      {item.source} · {ago(item.postedAt, now)}
                    </p>
                  </div>
                  <ArrowUpRight
                    size={14}
                    className="text-ink-muted group-hover/item:text-accent mt-0.5 shrink-0 transition-colors"
                  />
                </a>
              </li>
            ))}
          </ol>
        </FadeScroll>
      </div>
    </section>
  );
}
