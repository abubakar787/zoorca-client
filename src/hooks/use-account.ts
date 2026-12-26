"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useSyncExternalStore } from "react";
import { getProfile, signOut } from "@/services/account";
import type { Profile } from "@/lib/auth-model";

export const ACCOUNT_QUERY_KEY = ["account", "profile"] as const;
// Server HTML and the browser's hydration render must show the same session
// placeholder, even when another component has already warmed the browser cache.
const subscribeHydration = () => () => {};
const clientSnapshot = () => true;
const serverSnapshot = () => false;
export function useAccount() {
  const hydrated = useSyncExternalStore(subscribeHydration, clientSnapshot, serverSnapshot);
  const query = useQuery({
    queryKey: ACCOUNT_QUERY_KEY, queryFn: ({ signal }) => getProfile(signal),
    enabled: hydrated,
    staleTime: 20_000, retry: false, refetchOnWindowFocus: true,
  });
  return {
    data: hydrated ? query.data : undefined,
    isPending: !hydrated || query.isPending,
    isError: hydrated && query.isError,
    error: hydrated ? query.error : null,
    isSuccess: hydrated && query.isSuccess,
    isFetching: hydrated && query.isFetching,
    refetch: query.refetch,
  };
}

export function useAccountActions() {
  const client = useQueryClient();
  async function establishSession() {
    await client.cancelQueries({ queryKey: ACCOUNT_QUERY_KEY });
    // Confirm the API sees an active session and role before rendering protected UI.
    const profile = await getProfile();
    if (!profile) throw new Error("The account session could not be confirmed. Check browser cookies and try logging in again.");
    await client.cancelQueries({ queryKey: ACCOUNT_QUERY_KEY });
    client.removeQueries({ queryKey: ["private"] });
    client.setQueryData(ACCOUNT_QUERY_KEY, profile);
    return profile;
  }
  function updateCache(profile: Profile) { client.setQueryData(ACCOUNT_QUERY_KEY, profile); }
  async function logout() {
    await signOut();
    await client.cancelQueries({ queryKey: ACCOUNT_QUERY_KEY });
    await client.cancelQueries({ queryKey: ["private"] });
    client.removeQueries({ queryKey: ["private"] });
    client.setQueryData(ACCOUNT_QUERY_KEY, null);
  }
  return { establishSession, updateCache, logout };
}
