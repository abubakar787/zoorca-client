"use client";

import Link from "next/link";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { AccountGuard } from "@/components/account/account-guard";
import { dashboardHome, type Profile } from "@/lib/auth-model";
import { primaryLink } from "@/components/shared/styles";

/** Entry route for a signed-in user or OAuth return. The account guard first
 * waits for a confirmed API session; the target workspace checks its role. */
function WorkspaceRedirect({ profile }: { profile: Profile }) {
  const router = useRouter();
  const target = dashboardHome(profile);
  useEffect(() => { router.replace(target); }, [router, target]);
  return <section className="mx-auto max-w-lg space-y-4 rounded-2xl border bg-card p-7 text-center" role="status">
    <h1 className="font-heading text-2xl font-semibold">Opening your dashboard</h1>
    <p className="text-sm text-muted-foreground">Your account has been verified.</p>
    <Link href={target} className={primaryLink}>Continue</Link>
  </section>;
}

export function DashboardEntry() {
  return <main className="min-h-[50vh] px-4 py-10">
    <AccountGuard path="/dashboard">{profile => <WorkspaceRedirect key={profile.id} profile={profile} />}</AccountGuard>
  </main>;
}
