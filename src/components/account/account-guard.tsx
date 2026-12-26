"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { useAccount, useAccountActions } from "@/hooks/use-account";
import type { Profile } from "@/lib/auth-model";
import { primaryLink, secondaryLink } from "@/components/shared/styles";
import { Button } from "@/components/ui/button";
import { FormError } from "./fields";
import { AccountError } from "@/services/account";

function accountProblem(error:unknown){
  if(!(error instanceof AccountError))return "The session service could not be confirmed. Try again.";
  if(error.status===0)return "Cannot reach the account API. Check your internet, server availability and allowed frontend origin.";
  if(error.status===403)return "The server denied account access (403). Check auth configuration or account restrictions.";
  if(error.status===404)return "The account API endpoint is unavailable (404). Check the backend URL and deployment.";
  if(error.status===503||error.status===504)return "The account API is temporarily unavailable. Wait briefly and retry." ;
  if(error.status===502)return "The account API returned an unexpected response (502). Check the deployed API version.";
  return "Account service returned HTTP "+error.status+". Retry after the service is available.";
}

export function AccountGuard({ path, children }: { path: string; children: (profile: Profile) => ReactNode }) {
  const account = useAccount();
  const { logout } = useAccountActions();
  const router = useRouter();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function exit() {
    setBusy(true); setError("");
    try { await logout(); router.replace("/login"); router.refresh(); }
    catch { setError("Logout could not be confirmed. Try again when the account service is available."); }
    finally { setBusy(false); }
  }
  if (account.isPending) return <section className="mx-auto max-w-xl rounded-xl border bg-card p-8" role="status">Checking account…</section>;
  if (account.isError) return <section className="mx-auto max-w-xl space-y-4 rounded-xl border bg-card p-8">
    <h1 className="font-heading text-2xl font-bold">Unable to access account</h1>
    <p className="text-sm text-muted-foreground">{accountProblem(account.error)} No protected data is shown.</p>
    <FormError message={error} />
    <div className="flex flex-wrap gap-2"><Button type="button" onClick={() => account.refetch()} disabled={account.isFetching || busy} aria-busy={account.isFetching}>{account.isFetching ? "Checking…" : "Retry"}</Button><Button type="button" variant="outline" onClick={exit} disabled={busy || account.isFetching}>{busy ? "Logging out…" : "Log out"}</Button><Link href={"/login?next="+encodeURIComponent(path)} className={secondaryLink}>Open login</Link></div>
  </section>;
  if (!account.data) return <section className="mx-auto max-w-xl space-y-4 rounded-xl border bg-card p-8">
    <h1 className="font-heading text-2xl font-bold">Log in to continue</h1>
    <p className="text-sm text-muted-foreground">This area is only available to signed-in members.</p>
    <div className="flex flex-wrap gap-2"><Link href={"/login?next=" + encodeURIComponent(path)} className={primaryLink}>Log in</Link><Link href={"/register?next=" + encodeURIComponent(path)} className={secondaryLink}>Register</Link></div>
  </section>;
  return children(account.data);
}
