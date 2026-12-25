"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { useAccount, useAccountActions } from "@/hooks/use-account";
import { canApply, roleLabel } from "@/lib/auth-model";
import { AccountAvatar } from "@/components/account/account-avatar";
import { primaryLink, secondaryLink } from "@/components/shared/styles";

export function AccountNavigation({ mobile = false, onNavigate }: { mobile?: boolean; onNavigate?: () => void }) {
  const session = useAccount();
  const { logout } = useAccountActions();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const desktopMenu = useRef<HTMLDetailsElement>(null);
  function navigate() { if (desktopMenu.current) desktopMenu.current.open = false; onNavigate?.(); }
  async function exit() {
    setBusy(true);
    try { await logout(); navigate(); router.replace("/"); router.refresh(); toast.success("Logged out"); }
    catch { toast.error("Could not log out. Try again."); }
    finally { setBusy(false); }
  }

  const layout = mobile ? "grid grid-cols-2 gap-3" : "hidden xl:flex items-center gap-2";
  if (session.isPending) return <div className={layout} aria-label="Checking account" role="status"><span className="inline-flex min-h-10 items-center text-xs text-muted-foreground">Checking account…</span></div>;
  if (session.isError) return <div className={layout}><Link href="/account" onClick={navigate} className={secondaryLink}>Account</Link></div>;
  if (!session.data) return <div className={layout}>
    <Link href="/login" onClick={navigate} className={secondaryLink}>Log in</Link>
    <Link href="/register" onClick={navigate} className={primaryLink}>Register</Link>
  </div>;
  const profile = session.data;
  const approvedSeller = profile.role === "seller" && profile.sellerStatus === "approved" && !profile.sellerSuspended && !profile.isBanned;
  const sellerLink = profile.role !== "admin" && (canApply(profile) || profile.sellerStatus !== null);
  const menu = <>
    <Link href={approvedSeller ? "/dashboard/seller/profile" : profile.role !== "admin" && !profile.isBanned ? "/dashboard/user/profile" : "/account"} className="block rounded-md px-3 py-2 hover:bg-accent" onClick={navigate}>Profile settings</Link>
    {profile.role !== "admin" && !profile.isBanned && <>
      <Link href="/dashboard/user" className="block rounded-md px-3 py-2 font-semibold text-primary hover:bg-accent" onClick={navigate}>Buyer dashboard</Link>
      <Link href="/dashboard/user/wishlist" className="block rounded-md px-3 py-2 hover:bg-accent" onClick={navigate}>My wishlist</Link>
      <Link href={approvedSeller ? "/dashboard/seller/purchases" : "/dashboard/user/orders"} className="block rounded-md px-3 py-2 hover:bg-accent" onClick={navigate}>My orders</Link>
      <Link href="/dashboard/user/payments" className="block rounded-md px-3 py-2 hover:bg-accent" onClick={navigate}>Payment history</Link>
      <Link href="/dashboard/user/notifications" className="block rounded-md px-3 py-2 hover:bg-accent" onClick={navigate}>Notifications</Link>
    </>}
    {approvedSeller && <><Link href="/dashboard/seller" className="block rounded-md px-3 py-2 font-semibold text-primary hover:bg-accent" onClick={navigate}>Seller dashboard</Link><Link href="/dashboard/seller/listings" className="block rounded-md px-3 py-2 hover:bg-accent" onClick={navigate}>My listings</Link><Link href="/dashboard/seller/sales" className="block rounded-md px-3 py-2 hover:bg-accent" onClick={navigate}>My sales</Link></>}
    {sellerLink && !approvedSeller && <Link href="/dashboard/user/become-seller" className="block rounded-md px-3 py-2 hover:bg-accent" onClick={navigate}>{profile.sellerStatus ? "Seller application" : "Start selling"}</Link>}
    <button type="button" disabled={busy} onClick={exit} className="w-full rounded-md px-3 py-2 text-left hover:bg-accent text-primary">{busy ? "Logging out…" : "Log out"}</button>
  </>;
  return mobile ? <div className="space-y-1 rounded-xl border bg-card p-3">
    <div className="flex items-center gap-3 border-b pb-3"><AccountAvatar key={profile.image ?? "empty"} profile={profile} /><div className="min-w-0"><p className="truncate font-semibold">{profile.name}</p><p className="text-xs text-muted-foreground">{roleLabel(profile)}</p></div></div>{menu}
  </div> : <details ref={desktopMenu} className="relative hidden xl:block">
    <summary className="flex cursor-pointer list-none items-center gap-2 rounded-lg border border-border bg-card px-2 py-1.5 [&::-webkit-details-marker]:hidden">
      <AccountAvatar key={profile.image ?? "empty"} profile={profile} /><span className="max-w-24 truncate text-sm font-semibold">{profile.name}</span><span className="text-xs text-muted-foreground" aria-hidden="true">⌄</span>
    </summary>
    <div className="absolute right-0 top-full z-50 mt-2 w-56 rounded-xl border bg-card p-2 text-sm shadow-lg">
      <p className="border-b px-3 py-2 text-xs font-semibold text-primary">{roleLabel(profile)}</p>{menu}
    </div>
  </details>;
}
