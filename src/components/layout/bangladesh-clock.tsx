"use client";

import { useSyncExternalStore } from "react";
import { Clock3 } from "lucide-react";
import { siteConfig } from "@/config/site";

// Stable external clock snapshots avoid server/browser date hydration mismatches.
const formatter = new Intl.DateTimeFormat("en-BD", {
  timeZone: siteConfig.timeZone, weekday: "long", day: "numeric", month: "short",
  year: "numeric", hour: "numeric", minute: "2-digit", second: "2-digit", hour12: true,
});
const subscribe = (notify: () => void) => {
  const timer = window.setInterval(notify, 1_000);
  return () => window.clearInterval(timer);
};
const getSnapshot = () => formatter.format(new Date());
const getServerSnapshot = () => "Bangladesh time";

export function BangladeshClock() {
  const date = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  return <span className="inline-flex items-center gap-1.5 tabular-nums"><Clock3 className="size-3.5" aria-hidden="true" />{date} <span className="hidden sm:inline">BD time</span></span>;
}
