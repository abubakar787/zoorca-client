"use client";
import Link from "next/link";
import {usePathname,useRouter} from "next/navigation";
import {createContext,useContext,useState,type ReactNode} from "react";
import {useQuery} from "@tanstack/react-query";
import {Bell,ChevronRight,CreditCard,LayoutDashboard,LogOut,Menu,Package,Plus,ShoppingBag,Truck,UserRound,X} from "lucide-react";
import {toast} from "sonner";
import {AccountGuard} from "@/components/account/account-guard";
import {AccountAvatar} from "@/components/account/account-avatar";
import {ApplicationContent} from "@/components/account/seller-application";
import {Button} from "@/components/ui/button";
import {useAccountActions} from "@/hooks/use-account";
import {type Profile,roleLabel} from "@/lib/auth-model";
import {isApprovedSeller} from "@/lib/seller-dashboard-model";
import {getUnreadCount} from "@/services/buyer-dashboard";

export const SELLER_ROOT="/dashboard/seller";
const nav=[
 {path:"",label:"Overview",Icon:LayoutDashboard},
 {path:"/listings",label:"My listings",Icon:Package},
 {path:"/listings/create",label:"Create listing",Icon:Plus},
 {path:"/sales",label:"My sales",Icon:Truck},
 {path:"/payments",label:"Sales transactions",Icon:CreditCard},
 {path:"/purchases",label:"My purchases",Icon:ShoppingBag},
 {path:"/notifications",label:"Notifications",Icon:Bell},
 {path:"/profile",label:"Profile settings",Icon:UserRound},
];
const ProfileContext=createContext<Profile|null>(null);
export function useSellerProfile(){const p=useContext(ProfileContext);if(!p)throw Error("Seller workspace requires an approved session");return p;}
export function SellerDashboardLoading(){return <div role="status" aria-label="Loading seller workspace" className="mx-auto grid max-w-[1680px] gap-4 px-4 py-8 lg:grid-cols-[240px_minmax(0,1fr)]"><div className="hidden h-96 animate-pulse rounded-2xl bg-muted motion-reduce:animate-none lg:block"/><div className="space-y-4"><div className="h-24 animate-pulse rounded-2xl bg-muted motion-reduce:animate-none"/><div className="grid gap-3 sm:grid-cols-3">{[1,2,3].map(i=><div key={i} className="h-32 animate-pulse rounded-2xl bg-muted motion-reduce:animate-none"/>)}</div><div className="h-64 animate-pulse rounded-2xl bg-muted motion-reduce:animate-none"/></div></div>;}
export function SellerDashboardShell({children}:{children:ReactNode}){
 const path=usePathname()||SELLER_ROOT;
 return <div className="mx-auto w-full max-w-[1680px] px-4 py-6 sm:px-8 sm:py-9"><AccountGuard path={path}>{p=>isApprovedSeller(p)?<SellerWorkspace key={p.id} p={p} path={path}>{children}</SellerWorkspace>:<RestrictedSeller key={p.id} p={p}/>}</AccountGuard></div>;
}
function RestrictedSeller({p}:{p:Profile}){
 const pending=p.sellerStatus==="pending",rejected=p.sellerStatus==="rejected";
 return <main className="mx-auto max-w-2xl space-y-5 rounded-2xl border bg-card p-6"><h1 className="font-heading text-3xl font-bold">{pending?"Application under review":rejected?"Seller application status":p.sellerSuspended?"Seller access suspended":"Approved sellers only"}</h1><p className="text-sm text-muted-foreground">Seller operations are available only after administrator approval and while your account remains active.</p>{!p.isBanned&&!p.sellerSuspended&&p.role!=="admin"&&(pending||rejected)?<ApplicationContent profile={p}/>:null}<div className="flex flex-wrap gap-3">{p.role!=="admin"&&!p.isBanned&&<Link href="/dashboard/user" className="rounded-lg border px-4 py-2 text-sm font-semibold">Buyer dashboard</Link>}{p.role==="buyer"&&!p.isBanned&&!p.sellerSuspended&&!pending&&<Link href="/dashboard/user/become-seller" className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground">Become a seller</Link>}<Link href="/account" className="rounded-lg border px-4 py-2 text-sm font-semibold">My account</Link></div></main>;
}
function SellerWorkspace({p,path,children}:{p:Profile;path:string;children:ReactNode}){
 const [open,setOpen]=useState(false),[busy,setBusy]=useState(false);
 const router=useRouter();const {logout}=useAccountActions();
 const q=useQuery({queryKey:["private","notifications",p.id,"count"],queryFn:({signal})=>getUnreadCount(signal),retry:false,staleTime:20000,refetchInterval:60000});
 const active=[...nav].sort((a,b)=>b.path.length-a.path.length).find(r=>r.path?path===SELLER_ROOT+r.path||path.startsWith(SELLER_ROOT+r.path+"/"):path===SELLER_ROOT);
 async function exit(){setBusy(true);try{await logout();router.replace("/");router.refresh();toast.success("Logged out");}catch{toast.error("Logout failed. Try again.");}finally{setBusy(false);}}
 return <ProfileContext.Provider value={p}><div className="mb-5 flex flex-wrap items-center justify-between gap-4 rounded-2xl border bg-card p-4 sm:px-6">
   <div className="flex min-w-0 items-center gap-3"><Button variant="outline" className="lg:hidden" aria-expanded={open} aria-controls="seller-navigation" aria-label={open?"Close navigation":"Open navigation"} onClick={()=>setOpen(v=>!v)}>{open?<X size={18}/>:<Menu size={18}/>}</Button><div><p className="text-xs font-semibold uppercase tracking-wide text-primary">Seller workspace</p><h1 className="font-heading text-xl font-bold sm:text-2xl">{active?.label??"Seller dashboard"}</h1></div></div>
   <div className="flex items-center gap-3"><Link href={SELLER_ROOT+"/notifications"} aria-label={q.data===undefined?"Notifications":q.data+" unread notifications"} className="relative grid size-10 place-items-center rounded-xl border hover:bg-accent"><Bell size={18}/>{!!q.data&&<span className="absolute -right-1 -top-1 rounded-full bg-primary px-1.5 text-[10px] font-bold text-primary-foreground">{q.data>99?"99+":q.data}</span>}</Link><Link href={SELLER_ROOT+"/profile"} className="flex items-center gap-2"><AccountAvatar key={p.image??"none"} profile={p}/><div className="hidden max-w-40 sm:block"><p className="truncate text-sm font-semibold">{p.name}</p><p className="text-xs text-muted-foreground">{roleLabel(p)}</p></div></Link></div>
 </div><div className="grid items-start gap-5 lg:grid-cols-[220px_minmax(0,1fr)] xl:grid-cols-[250px_minmax(0,1fr)]"><aside id="seller-navigation" className={`${open?"block":"hidden"} rounded-2xl border bg-card p-3 lg:block`}><nav aria-label="Seller dashboard navigation" className="grid gap-1">{nav.map(({path:segment,label,Icon})=><Link key={segment} href={SELLER_ROOT+segment} onClick={()=>setOpen(false)} aria-current={active?.path===segment?"page":undefined} className={`flex min-h-11 items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-colors ${active?.path===segment?"bg-primary text-primary-foreground":"hover:bg-accent hover:text-primary"}`}><Icon className="size-4 shrink-0"/>{label}{segment==="/notifications"&&!!q.data&&<span className="ml-auto">{q.data}</span>}</Link>)}</nav><div className="mt-3 space-y-1 border-t pt-3"><Link href="/dashboard/user" className="flex items-center justify-between gap-2 rounded-xl px-3 py-3 text-sm font-semibold text-primary hover:bg-accent">Buyer workspace<ChevronRight size={15}/></Link><button type="button" onClick={exit} disabled={busy} className="flex min-h-11 w-full items-center gap-3 rounded-xl px-3 text-left text-sm hover:bg-accent disabled:opacity-50"><LogOut size={16}/>{busy?"Logging out…":"Log out"}</button></div></aside><main className="min-w-0 space-y-5">{children}</main></div></ProfileContext.Provider>;
}
