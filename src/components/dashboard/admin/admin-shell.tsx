"use client";
import Link from "next/link";
import {usePathname,useRouter} from "next/navigation";
import {createContext,useContext,useState,type ReactNode} from "react";
import {Bell,ClipboardCheck,CreditCard,LayoutDashboard,Layers,LogOut,Menu,Package,ShieldCheck,ShoppingBag,Star,Store,UserRound,Users,X} from "lucide-react";
import {toast} from "sonner";
import {useQuery} from "@tanstack/react-query";
import {AccountGuard} from "@/components/account/account-guard";
import {AccountAvatar} from "@/components/account/account-avatar";
import {Button} from "@/components/ui/button";
import {useAccountActions} from "@/hooks/use-account";
import type {Profile} from "@/lib/auth-model";
import {isAdmin} from "@/lib/admin-dashboard-model";
import {getUnreadCount} from "@/services/buyer-dashboard";
export const ADMIN_ROOT="/dashboard/admin";
const nav=[
 ["","Overview",LayoutDashboard],["/users","Users",Users],["/sellers","Sellers",Store],["/applications","Seller applications",ClipboardCheck],["/listings","Listings",Package],["/categories","Categories",Layers],["/orders","Orders",ShoppingBag],["/transactions","Transactions",CreditCard],["/reviews","Reviews",Star],["/notifications","Notifications",Bell],["/profile","Profile settings",UserRound]
] as const;
const ProfileCtx=createContext<Profile|null>(null);
export function useAdminProfile(){const p=useContext(ProfileCtx);if(!p)throw Error("Admin session required");return p;}
export function AdminLoading(){return <div role="status" aria-label="Loading administration workspace" className="mx-auto grid w-full max-w-[1680px] gap-5 px-4 py-8 lg:grid-cols-[240px_minmax(0,1fr)]"><div className="hidden h-96 animate-pulse rounded-2xl bg-muted lg:block motion-reduce:animate-none"/><div className="space-y-4"><div className="h-28 animate-pulse rounded-2xl bg-muted motion-reduce:animate-none"/><div className="grid gap-3 sm:grid-cols-3">{[1,2,3].map(i=><div key={i} className="h-32 animate-pulse rounded-2xl bg-muted motion-reduce:animate-none"/>)}</div><div className="h-64 animate-pulse rounded-2xl bg-muted motion-reduce:animate-none"/></div></div>;}
export function AdminShell({children}:{children:ReactNode}){
 const path=usePathname()||ADMIN_ROOT;
 return <div className="mx-auto w-full max-w-[1680px] px-4 py-6 sm:px-8 sm:py-9"><AccountGuard path={path}>{p=>isAdmin(p)?<Workspace p={p} path={path} key={p.id}>{children}</Workspace>:<section className="mx-auto max-w-xl space-y-4 rounded-2xl border bg-card p-7"><ShieldCheck size={32}/><h1 className="font-heading text-2xl font-bold">Administrator access required</h1><p className="text-muted-foreground">This account is not authorized to use administration tools.</p><Link className="text-primary underline" href="/unauthorized">Access information</Link><p><Link className="font-semibold text-primary" href="/account">Return to your account</Link></p></section>}</AccountGuard></div>;
}
function Workspace({p,path,children}:{p:Profile;path:string;children:ReactNode}){
 const router=useRouter(),{logout}=useAccountActions();const [open,setOpen]=useState(false),[busy,setBusy]=useState(false);
 const unread=useQuery({queryKey:["private","notifications",p.id,"count"],queryFn:({signal})=>getUnreadCount(signal),staleTime:20000,retry:false,refetchInterval:60000});
 const active=nav.find(([segment])=>segment?path===ADMIN_ROOT+segment||path.startsWith(ADMIN_ROOT+segment+"/"):path===ADMIN_ROOT);
 async function exit(){setBusy(true);try{await logout();router.replace("/");router.refresh();toast.success("Logged out");}catch{toast.error("Logout failed.");}finally{setBusy(false);}}
 return <ProfileCtx.Provider value={p}><div className="mb-5 flex flex-wrap items-center justify-between gap-4 rounded-2xl border bg-card p-4 sm:px-6"><div className="flex items-center gap-3"><Button variant="outline" aria-label={open?"Close admin menu":"Open admin menu"} aria-expanded={open} aria-controls="admin-navigation" className="lg:hidden" onClick={()=>setOpen(v=>!v)}>{open?<X size={18}/>:<Menu size={18}/>}</Button><div><p className="text-xs font-semibold uppercase tracking-wider text-primary">Administration</p><h1 className="font-heading text-xl font-bold sm:text-2xl">{active?.[1]??"Admin dashboard"}</h1></div></div><div className="flex items-center gap-3"><Link href={ADMIN_ROOT+"/notifications"} aria-label={unread.data===undefined?"Notifications":unread.data+" unread notifications"} className="relative grid size-10 place-items-center rounded-xl border hover:bg-accent"><Bell size={18}/>{!!unread.data&&<span className="absolute -right-1 -top-1 rounded-full bg-primary px-1.5 text-xs text-primary-foreground">{unread.data>99?"99+":unread.data}</span>}</Link><Link href={ADMIN_ROOT+"/profile"} className="flex items-center gap-2"><AccountAvatar key={p.image??"empty"} profile={p}/><div className="hidden max-w-36 sm:block"><p className="truncate text-sm font-bold">{p.name}</p><p className="text-xs text-muted-foreground">Administrator</p></div></Link></div></div><div className="grid items-start gap-5 lg:grid-cols-[220px_minmax(0,1fr)] xl:grid-cols-[245px_minmax(0,1fr)]"><aside id="admin-navigation" className={`${open?"block":"hidden"} rounded-2xl border bg-card p-3 lg:block`}><nav className="grid gap-1" aria-label="Admin navigation">{nav.map(([segment,label,Icon])=><Link key={segment} href={ADMIN_ROOT+segment} onClick={()=>setOpen(false)} aria-current={active?.[0]===segment?"page":undefined} className={`flex min-h-11 items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-colors ${active?.[0]===segment?"bg-primary text-primary-foreground":"hover:bg-accent hover:text-primary"}`}><Icon className="size-4 shrink-0"/>{label}</Link>)}</nav><div className="mt-3 border-t pt-3"><Link href="/" className="block rounded-lg px-3 py-3 text-sm font-semibold text-primary hover:bg-accent">Open storefront</Link><button type="button" disabled={busy} onClick={exit} className="flex w-full items-center gap-3 rounded-lg px-3 py-3 text-left text-sm hover:bg-accent"><LogOut size={16}/>{busy?"Logging out…":"Log out"}</button></div></aside><main className="min-w-0 space-y-5">{children}</main></div></ProfileCtx.Provider>;
}
