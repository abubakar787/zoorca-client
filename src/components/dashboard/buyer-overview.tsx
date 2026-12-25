"use client";
import Link from "next/link";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ArrowUpRight, Heart, ShoppingBag, Wallet } from "lucide-react";
import { BUYER_ROOT, useBuyerProfile } from "./buyer-shell";
import { getBuyerAnalytics } from "@/services/buyer-dashboard";
import { barPercent } from "@/lib/buyer-dashboard-model";
import { Button } from "@/components/ui/button";
import { Price, panel } from "@/components/commerce/commerce-ui";
import { formatPrice } from "@/services/storefront";

export function dashboardDate(value:string) {
  const date=new Date(value);
  return Number.isNaN(date.getTime())?"Unavailable":new Intl.DateTimeFormat("en-BD",{dateStyle:"medium",timeZone:"Asia/Dhaka"}).format(date);
}
const monthLabel=(m:string)=>new Intl.DateTimeFormat("en",{month:"short",year:"2-digit",timeZone:"UTC"}).format(new Date(m+"-01T00:00:00Z"));
export function BuyerOverview(){
  const profile=useBuyerProfile();
  const [months,setMonths]=useState(6);
  const q=useQuery({queryKey:["private","buyer-analytics",profile.id,months],queryFn:({signal})=>getBuyerAnalytics(months,signal),retry:false,staleTime:0});
  return <>
    <section className="relative overflow-hidden rounded-2xl bg-[#35243F] p-6 text-white sm:p-8">
      <div className="pointer-events-none absolute -right-12 -top-20 size-64 rounded-full border-[40px] border-white/5" aria-hidden="true"/>
      <div className="relative flex flex-wrap items-center justify-between gap-5">
        <div className="min-w-0"><p className="text-sm text-white/70">Your personal shopping space</p><h2 className="mt-2 break-words font-heading text-3xl font-bold sm:text-4xl">Welcome, {profile.name.split(" ")[0]}.</h2><p className="mt-2 text-sm text-white/80">Track purchases, revisit favourites and manage your account.</p></div>
        <Link href="/listings" className="inline-flex items-center gap-2 rounded-lg bg-white px-4 py-3 text-sm font-semibold text-[#35243F] hover:bg-[#f0e6f4]">Explore listings <ArrowUpRight size={16}/></Link>
      </div>
    </section>
    <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="font-heading text-xl font-bold">Purchase overview</h2><div className="flex flex-wrap items-center gap-2"><label className="flex items-center gap-2 text-sm">Trend period<select value={months} onChange={e=>setMonths(Number(e.target.value))} className="rounded-lg border bg-card px-2 py-2"><option value={3}>3 months</option><option value={6}>6 months</option><option value={12}>12 months</option></select></label><Button variant="outline" disabled={q.isFetching} onClick={()=>q.refetch()}>Refresh</Button></div></div>
    {q.isPending?<div role="status" aria-label="Loading purchase statistics" className="space-y-4"><div className="grid gap-4 sm:grid-cols-3">{[1,2,3].map(i=><div key={i} className="h-28 animate-pulse rounded-2xl bg-muted motion-reduce:animate-none"/>)}</div><div className="h-64 animate-pulse rounded-2xl bg-muted motion-reduce:animate-none"/></div>:q.isError?<div className={panel} role="alert">Could not load your real account statistics. <Button variant="outline" onClick={()=>q.refetch()}>Retry</Button></div>:<OverviewData data={q.data}/>}
  </>;
}
function OverviewData({data}:{data:Awaited<ReturnType<typeof getBuyerAnalytics>>}){
  const {summary, monthly,recentOrders,recentReviews,orderStatusDistribution}=data;
  const metrics=[{title:"Total orders",value:summary.totalOrders,Icon:ShoppingBag,path:"/orders"},{title:"Total spent",value:formatPrice(summary.totalSpent,"BDT"),Icon:Wallet,path:"/payments"},{title:"Wishlist",value:summary.wishlistCount,Icon:Heart,path:"/wishlist"}];
  const max=Math.max(1,...monthly.map(m=>m.orders));
  const peak=Math.max(1,...orderStatusDistribution.map(v=>v.count));
  return <>
    <div className="grid gap-4 sm:grid-cols-3">{metrics.map(({title,value,Icon,path})=><Link key={path} href={BUYER_ROOT+path} className="group rounded-2xl border bg-card p-4 transition-colors hover:border-primary/50 sm:p-5"><div className="flex items-center justify-between gap-2"><span className="grid size-10 place-items-center rounded-xl bg-accent text-primary"><Icon size={19}/></span><ArrowUpRight size={16} className="text-muted-foreground group-hover:text-primary"/></div><p className="mt-4 text-xs font-semibold text-muted-foreground">{title}</p><p className="mt-1 break-words text-xl font-bold tabular-nums sm:text-2xl">{value}</p></Link>)}</div>
    <p className="text-xs text-muted-foreground">All-time totals · spending counts only currently verified paid orders. Updated {dashboardDate(data.asOf)} (BD time).</p>
    <div className="grid gap-4 xl:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
      <section className={panel}><h3 className="font-heading text-lg font-bold">Order activity</h3><p className="mb-4 text-xs text-muted-foreground">Monthly orders and verified spending</p>
        {monthly.every(m=>m.orders===0&&m.paidAmountMinor===0)&&<p className="mb-3 text-sm text-muted-foreground">No purchase activity during this period.</p>}
        <div className="space-y-3">{monthly.map(m=><div key={m.month}><div className="mb-1 flex flex-wrap items-center justify-between gap-2 text-xs"><span>{monthLabel(m.month)}</span><span className="tabular-nums">{m.orders} orders · {formatPrice(m.paidAmount,"BDT")}</span></div><div className="h-2 rounded-full bg-muted"><div className="h-full rounded-full bg-primary transition-[width] duration-500 motion-reduce:transition-none" style={{width:barPercent(m.orders,max)+"%"}}/></div></div>)}</div>
      </section>
      <section className={panel}><h3 className="font-heading text-lg font-bold">Order status</h3><p className="mb-4 text-xs text-muted-foreground">All purchases</p><div className="space-y-4">{orderStatusDistribution.map(s=><div key={s.status}><div className="mb-1 flex justify-between text-sm"><span className="capitalize">{s.status}</span><span className="tabular-nums">{s.count}</span></div><div className="h-2 rounded-full bg-muted"><div className="h-full rounded-full bg-primary/70" style={{width:barPercent(s.count,peak)+"%"}}/></div></div>)}</div></section>
    </div>
    <div className="grid gap-4 xl:grid-cols-2"><section className={panel}><div className="mb-4 flex flex-wrap items-center justify-between gap-2"><h3 className="font-heading text-lg font-bold">Recent orders</h3><Link href={BUYER_ROOT+"/orders"} className="text-sm font-semibold text-primary hover:underline">View all</Link></div>
      {recentOrders.length===0?<p className="text-sm text-muted-foreground">Your orders will appear once you start shopping.</p>:<ul className="divide-y">{recentOrders.map(o=><li key={o.id} className="py-3"><Link href={BUYER_ROOT+"/orders/"+o.id} className="flex flex-wrap justify-between gap-2 hover:text-primary"><div className="min-w-0 flex-1"><p className="break-words text-sm font-semibold">{o.title}</p><p className="text-xs text-muted-foreground">{o.orderNumber} · {dashboardDate(o.createdAt)}</p><p className="mt-1 text-xs capitalize">{o.status} · {o.verifiedPaid?"Payment verified":o.paymentStatus}</p></div><Price amount={o.amount}/></Link></li>)}</ul>}
      </section><section className={panel}><div className="mb-4 flex flex-wrap items-center justify-between gap-2"><h3 className="font-heading text-lg font-bold">Recent reviews</h3><Link href={BUYER_ROOT+"/reviews"} className="text-sm font-semibold text-primary hover:underline">View all</Link></div>{recentReviews.length===0?<p className="text-sm text-muted-foreground">After delivery, share your experience from the order page.</p>:<ul className="divide-y">{recentReviews.map(r=><li key={r.id} className="py-3"><span className="text-primary" aria-label={r.rating+" out of 5"}>{"★".repeat(r.rating)}{"☆".repeat(5-r.rating)}</span><p className="line-clamp-2 break-words text-sm">{r.comment}</p><p className="text-xs text-muted-foreground">{dashboardDate(r.createdAt)}{r.isRemoved?" · Moderated":""}</p><Link href={BUYER_ROOT+"/orders/"+r.orderId} className="text-xs font-semibold text-primary hover:underline">View order</Link></li>)}</ul>}</section></div>
  </>;
}
