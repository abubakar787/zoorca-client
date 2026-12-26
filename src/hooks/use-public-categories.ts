"use client";

import { useSyncExternalStore } from "react";
import { useQuery } from "@tanstack/react-query";
import { categoryQueryView } from "@/lib/category-query-state";
import { getPublicCategories } from "@/services/public-marketplace";

const subscribe = () => () => {};
const getClientSnapshot = () => true;
const getServerSnapshot = () => false;

/** Every category consumer starts with the same snapshot during SSR/hydration.
 * After hydration, reuse the existing browser cache and normal query updates.
 */
export function usePublicCategories(page = 1) {
  const hydrated = useSyncExternalStore(subscribe, getClientSnapshot, getServerSnapshot);
  const query = useQuery({
    queryKey: ["public", "categories", page],
    queryFn: ({ signal }) => getPublicCategories(page, signal),
    enabled: hydrated,
  });
  return { ...categoryQueryView(hydrated, query), refetch: query.refetch };
}
