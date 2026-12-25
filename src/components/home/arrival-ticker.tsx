"use client";

import Link from "next/link";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Pause, Play } from "lucide-react";
import { getTicker, formatPrice, safeLocalHref } from "@/services/storefront";

function label(update: Awaited<ReturnType<typeof getTicker>>["data"][number]) {
  if (update.kind === "announcement") return update.message;
  let price: string;
  try { price = formatPrice(update.price, update.currency); }
  catch { price = `${update.price.toLocaleString("en-BD")} ${update.currency}`; }
  return `${update.title} — ${price}`;
}

/** Mounted once in the root layout, so the real feed is present on every page. */
export function ArrivalTicker() {
  const [paused, setPaused] = useState(false);
  const { data, isError, isPending } = useQuery({
    queryKey: ["public", "product-updates"],
    queryFn: ({ signal }) => getTicker(signal),
    staleTime: 30_000,
    refetchInterval: 30_000,
    refetchIntervalInBackground: false,
  });
  const updates = data?.data ?? [];
  const looping = updates.length >= 2 && !paused;
  // Assignment UPD-01: no mock announcements and no empty strip.
  if (!updates.length && !isError && !isPending) return null;
  // Keep all original links keyboard-accessible. The repeated visual copy is
  // omitted from assistive technology and has no additional tab stops.
  return (
    <section aria-label="Zoorca latest arrivals and announcements"
      className="flex min-h-9 w-full min-w-0 items-center gap-2.5 overflow-hidden bg-[#35243F] px-4 text-xs text-white sm:gap-4 sm:px-8 lg:px-12">
      <Link href="/listings" className="shrink-0 py-2 font-bold tracking-[.12em] hover:underline sm:text-xs">LATEST ARRIVALS</Link>
      {updates.length > 0 ? (
        <div className={`zoorca-global-ticker-window min-w-0 flex-1 ${looping ? "zoorca-global-ticker-running" : ""}`}>
          <div className="zoorca-global-ticker-track">
            <div className="zoorca-global-ticker-group">
              {updates.map(update => (
                <Link key={`${update.kind}:${update.id}`} href={safeLocalHref(update.href)}
                  className="whitespace-nowrap py-2 hover:underline focus-visible:outline-2 focus-visible:outline-white">
                  {label(update)}
                </Link>
              ))}
            </div>
            {looping && (
              <div className="zoorca-global-ticker-group zoorca-global-ticker-copy" aria-hidden="true">
                {updates.map(update => <Link key={`${update.kind}:${update.id}`} href={safeLocalHref(update.href)}
                  tabIndex={-1} onMouseDown={event => event.preventDefault()} className="whitespace-nowrap py-2 hover:underline">{label(update)}</Link>)}
              </div>
            )}
          </div>
        </div>
      ) : (
        <Link href="/listings" className="min-w-0 flex-1 truncate py-2 hover:underline">
          {isError ? "Explore the product catalog" : "Discover new and pre-owned fashion"}
        </Link>
      )}
      {updates.length >= 2 && <button type="button"
        className="zoorca-global-ticker-control grid size-8 shrink-0 place-items-center rounded-full text-white/90 hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-white"
        aria-label={paused ? "Resume arrival marquee" : "Pause arrival marquee"}
        onClick={() => setPaused(p => !p)}>
        {paused ? <Play className="size-3.5" aria-hidden="true" /> : <Pause className="size-3.5" aria-hidden="true" />}
      </button>}
    </section>
  );
}
