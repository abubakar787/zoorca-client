"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createContext, useContext, useState, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { Bell, CreditCard, Heart, LayoutDashboard, LogOut, Menu, ShoppingBag, Star, Store, UserRound, X } from "lucide-react";
import { toast } from "sonner";
import { AccountGuard } from "@/components/account/account-guard";
import { AccountAvatar } from "@/components/account/account-avatar";
import { Button } from "@/components/ui/button";
import { useAccountActions } from "@/hooks/use-account";
import { roleLabel, type Profile } from "@/lib/auth-model";
import { canShop } from "@/lib/commerce-model";
import { getUnreadCount } from "@/services/buyer-dashboard";

export const BUYER_ROOT = "/dashboard/user";
const routes = [
  { path:"", label:"Overview", Icon:LayoutDashboard },
  { path:"/orders", label:"My orders", Icon:ShoppingBag },
  { path:"/wishlist", label:"Wishlist", Icon:Heart },
  { path:"/payments", label:"Payment history", Icon:CreditCard },
  { path:"/reviews", label:"My reviews", Icon:Star },
  { path:"/notifications", label:"Notifications", Icon:Bell },
  { path:"/profile", label:"Profile settings", Icon:UserRound },
  { path:"/become-seller", label:"Become a seller", Icon:Store },
];
const ProfileContext = createContext<Profile | null>(null);
export function useBuyerProfile() {
  const profile = useContext(ProfileContext);
  if (!profile) throw new Error("Buyer dashboard requires a verified account");
  return profile;
}
export function BuyerDashboardLoading() {
  return <div role="status" aria-label="Loading buyer dashboard" className="mx-auto grid w-full max-w-[1680px] gap-5 px-4 py-8 lg:grid-cols-[240px_minmax(0,1fr)] sm:px-8">
    <div className="hidden h-80 animate-pulse rounded-2xl bg-muted lg:block motion-reduce:animate-none" />
    <div className="space-y-4"><div className="h-20 animate-pulse rounded-2xl bg-muted motion-reduce:animate-none" /><div className="grid gap-4 sm:grid-cols-3">{[1,2,3].map(n=><div key={n} className="h-32 animate-pulse rounded-2xl bg-muted motion-reduce:animate-none" />)}</div><div className="h-64 animate-pulse rounded-2xl bg-muted motion-reduce:animate-none" /></div>
  </div>;
}
export function BuyerDashboardShell({children}:{children:ReactNode}) {
  const path = usePathname();
  return <div className="mx-auto w-full max-w-[1680px] px-4 py-6 sm:px-8 sm:py-9">
    <AccountGuard path={path || BUYER_ROOT}>{profile => canShop(profile)
      ? <Workspace key={profile.id} profile={profile} path={path || BUYER_ROOT}>{children}</Workspace>
      : <section className="mx-auto max-w-lg space-y-4 rounded-2xl border bg-card p-7"><h1 className="font-heading text-2xl font-bold">Access restricted</h1><p className="text-muted-foreground">This workspace is for active shopper accounts.</p><Link className="font-semibold text-primary underline" href="/unauthorized">Access information</Link><p><Link href="/account" className="font-semibold text-primary">Return to account</Link></p></section>}</AccountGuard>
  </div>;
}
function Workspace({profile,path,children}:{profile:Profile;path:string;children:ReactNode}) {
  const [open,setOpen]=useState(false);
  const [busy,setBusy]=useState(false);
  const {logout}=useAccountActions();
  const router=useRouter();
  const unread=useQuery({queryKey:["private","notifications",profile.id,"count"],queryFn:({signal})=>getUnreadCount(signal),retry:false,staleTime:20_000,refetchInterval:60_000});
  async function exit() {
    setBusy(true);
    try {await logout(); router.replace("/");router.refresh();toast.success("Logged out");}
    catch{toast.error("Could not log out. Please try again.");}
    finally{setBusy(false);}
  }
  const active = routes.find(r => r.path ? path === BUYER_ROOT + r.path || path.startsWith(BUYER_ROOT + r.path + "/") : path === BUYER_ROOT);
  return <ProfileContext.Provider value={profile}>
    <div className="mb-5 flex flex-wrap items-center justify-between gap-4 rounded-2xl border bg-card px-4 py-4 sm:px-6">
      <div className="flex min-w-0 items-center gap-3"><Button type="button" variant="outline" className="lg:hidden" aria-expanded={open} aria-controls="buyer-nav" aria-label={open?"Close dashboard menu":"Open dashboard menu"} onClick={()=>setOpen(v=>!v)}>{open?<X size={18}/>:<Menu size={18}/>}</Button>
      <div className="min-w-0"><p className="text-xs font-semibold uppercase tracking-wider text-primary">My Zoorca</p><h1 className="truncate font-heading text-xl font-bold sm:text-2xl">{active?.label ?? "Buyer dashboard"}</h1></div></div>
      <div className="flex items-center gap-3"><Link href={BUYER_ROOT+"/notifications"} aria-label={unread.data===undefined?"Notifications":`Notifications, ${unread.data} unread`} className="relative grid size-10 place-items-center rounded-xl border hover:bg-accent"><Bell size={18}/>{!!unread.data&&<span className="absolute -right-1 -top-1 rounded-full bg-primary px-1.5 py-0.5 text-[10px] font-bold text-primary-foreground">{unread.data>99?"99+":unread.data}</span>}</Link><Link href={BUYER_ROOT+"/profile"} className="flex min-w-0 items-center gap-2"><AccountAvatar key={profile.image ?? "none"} profile={profile}/><div className="hidden max-w-40 sm:block"><p className="truncate text-sm font-semibold">{profile.name}</p><p className="truncate text-xs text-muted-foreground">{roleLabel(profile)}</p></div></Link></div>
    </div>
    <div className="grid items-start gap-5 lg:grid-cols-[220px_minmax(0,1fr)] xl:grid-cols-[250px_minmax(0,1fr)]">
      <aside id="buyer-nav" className={`${open?"block":"hidden"} min-w-0 self-start rounded-2xl border bg-card p-3 lg:block`}>
        <nav aria-label="Buyer dashboard navigation" className="grid gap-1">{routes.map(({path:segment,label,Icon})=>{
          const href=BUYER_ROOT+segment;const selected=active?.path===segment;
          return <Link key={href} href={href} aria-current={selected?"page":undefined} onClick={()=>setOpen(false)} className={`flex min-h-11 items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${selected?"bg-primary text-primary-foreground shadow-sm":"hover:bg-accent hover:text-primary"}`}><Icon className="size-4 shrink-0"/>{label}{segment==="/notifications"&&!!unread.data&&<span className="ml-auto text-xs">{unread.data}</span>}</Link>;
        })}</nav>
        <div className="mt-3 grid gap-2 border-t pt-3"><Link href="/listings" className="flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-semibold text-primary hover:bg-accent"><Store size={16}/> Continue shopping</Link>
          {profile.role==="seller"&&profile.sellerStatus==="approved"&&!profile.sellerSuspended&&<Link href="/dashboard/seller/sales" className="rounded-xl px-3 py-2 text-sm font-semibold text-primary hover:bg-accent">Seller workspace</Link>}
          <button type="button" disabled={busy} onClick={exit} className="flex min-h-11 items-center gap-3 rounded-xl px-3 text-left text-sm hover:bg-accent disabled:opacity-50"><LogOut size={16}/>{busy?"Logging out…":"Log out"}</button></div>
      </aside>
      <main className="min-w-0 space-y-5" id="buyer-content">{children}</main>
    </div>
  </ProfileContext.Provider>;
}
