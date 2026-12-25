"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { getProfile, signOut } from "@/services/account";
import type { Profile } from "@/lib/auth-model";

export const ACCOUNT_QUERY_KEY = ["account", "profile"] as const;
export function useAccount() {
  return useQuery({
    queryKey: ACCOUNT_QUERY_KEY, queryFn: ({ signal }) => getProfile(signal),
    staleTime: 20_000, retry: false, refetchOnWindowFocus: true,
  });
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
