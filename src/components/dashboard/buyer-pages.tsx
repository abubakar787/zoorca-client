"use client";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useState, useRef, useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Bell, Check, Star } from "lucide-react";
import { toast } from "sonner";
import { BUYER_ROOT, useBuyerProfile } from "./buyer-shell";
import { dashboardDate } from "./buyer-overview";
import { OrdersContent, OrderContent } from "@/components/commerce/orders-page";
import { WishlistContent } from "@/components/commerce/wishlist-page";
import { PaymentsContent } from "@/components/commerce/payments-page";
import { ProfileEditor, PasswordEditor } from "@/components/account/account-page";
import { ApplicationContent } from "@/components/account/seller-application";
import { Button } from "@/components/ui/button";
import { panel, Pagination } from "@/components/commerce/commerce-ui";
import { isListingId } from "@/lib/cart-model";
import { getMyReviews, getNotifications, markAllNotificationsRead, markNotificationRead } from "@/services/buyer-dashboard";
import { notificationHref, type NotificationFilter } from "@/lib/buyer-dashboard-model";

const ordersPath=BUYER_ROOT+"/orders";
export function BuyerOrders(){const p=useBuyerProfile();return <OrdersContent key={p.id} userId={p.id} basePath={ordersPath}/>;}
export function BuyerOrder(){const p=useBuyerProfile();const {id}=useParams<{id:string}>();return isListingId(id)?<OrderContent key={p.id+":"+id} userId={p.id} id={id} basePath={ordersPath} resultPage={false}/>:<div className={panel}>Invalid order ID. <Link href={ordersPath} className="text-primary underline">My orders</Link></div>;}
export function BuyerWishlist(){const p=useBuyerProfile();return <WishlistContent key={p.id} userId={p.id}/>;}
export function BuyerPayments(){const p=useBuyerProfile();return <PaymentsContent key={p.id} userId={p.id} basePath={ordersPath}/>;}
export function BuyerProfile(){const p=useBuyerProfile();return <div className="space-y-5"><ProfileEditor key={p.id} profile={p}/><PasswordEditor/></div>;}
export function BuyerApplication(){
  const p=useBuyerProfile();const router=useRouter();
  const approved=p.role==="seller"&&p.sellerStatus==="approved"&&!p.sellerSuspended;
  // Approved sellers enter their own workspace.
  useEffect(()=>{if(approved)router.replace("/dashboard/seller");},[approved,router]);
  if(approved)return <div className={panel} role="status">Opening your approved seller workspace… <Link href="/dashboard/seller" className="text-primary underline">Continue</Link></div>;
  return <div className="space-y-4"><p className="text-sm text-muted-foreground">Submit your verification document and business details. Seller operations require admin approval.</p><ApplicationContent key={p.id} profile={p}/></div>;
}

export function BuyerReviews(){
  const p=useBuyerProfile();
  const [page,setPage]=useState(1);
  const q=useQuery({queryKey:["private","reviews",p.id,"list",page],queryFn:({signal})=>getMyReviews(page,signal),retry:false,staleTime:0});
  if(q.isPending)return <div className={panel} role="status">Loading your reviews…</div>;
  if(q.isError)return <div className={panel} role="alert">Could not load reviews. <Button variant="outline" onClick={()=>q.refetch()}>Retry</Button></div>;
  return <><div className="flex flex-wrap items-center justify-between gap-2"><p className="text-sm text-muted-foreground">{q.data.meta.total} reviews</p><Link href={ordersPath} className="font-semibold text-sm text-primary hover:underline">Review a delivered order</Link></div>
    {!q.data.data.length&&<div className={panel}><Star className="mb-3 text-primary"/><h2 className="font-heading text-xl font-bold">No reviews on this page</h2><p className="mt-2 text-sm text-muted-foreground">Open a delivered order to leave a review. Each eligible order can be reviewed once.</p></div>}
    <div className="grid gap-4 xl:grid-cols-2">{q.data.data.map(r=><article key={r.id} className={panel}><p className="text-lg text-primary" aria-label={r.rating+" out of 5 stars"}>{"★".repeat(r.rating)}{"☆".repeat(5-r.rating)}</p><p className="mt-2 whitespace-pre-wrap break-words">{r.comment}</p><p className="mt-2 text-xs text-muted-foreground">{dashboardDate(r.createdAt)} · {r.isRemoved?"Removed by moderation":"Submitted"}</p><Link href={ordersPath+"/"+r.orderId} className="mt-3 inline-block text-sm font-semibold text-primary hover:underline">View order</Link></article>)}</div><Pagination page={page} totalPages={q.data.meta.totalPages} onChange={setPage}/></>;
}
export function BuyerNotifications(){const p=useBuyerProfile();return <NotificationsContent key={p.id} userId={p.id}/>;}
export function NotificationsContent({userId,sellerView=false,adminView=false}:{userId:string;sellerView?:boolean;adminView?:boolean}){
  const client=useQueryClient();
  const [page,setPage]=useState(1);const [filter,setFilter]=useState<NotificationFilter>("all");
  const [busy,setBusy]=useState<string|null>(null);const lock=useRef(false);
  const key=["private","notifications",userId] as const;
  const q=useQuery({queryKey:[...key,"list",page,filter],queryFn:({signal})=>getNotifications(page,filter,signal),retry:false,staleTime:0});
  async function read(id?:string){
    if(lock.current)return;lock.current=true;setBusy(id??"all");
    try{
      if(id)await markNotificationRead(id);else await markAllNotificationsRead();
      if(filter==="unread")setPage(1);
      await client.invalidateQueries({queryKey:key});
      toast.success(id?"Marked as read":"All notifications marked as read");
    }catch{toast.error("Could not update notifications. Try again.");}
    finally{lock.current=false;setBusy(null);}
  }
  return <><div className="flex flex-wrap items-center justify-between gap-3"><div className="flex flex-wrap gap-1" aria-label="Notification filter">{(["all","unread","read"] as const).map(v=><Button key={v} type="button" variant={filter===v?"default":"outline"} aria-pressed={filter===v} onClick={()=>{setFilter(v);setPage(1);}} className="capitalize">{v}</Button>)}</div><Button variant="outline" disabled={busy!==null||!q.data?.meta.unreadCount} onClick={()=>read()}><Check size={16}/>{busy==="all"?"Updating…":"Mark all as read"}</Button></div>
    {q.isPending?<div className={panel} role="status">Loading notifications…</div>:q.isError?<div className={panel} role="alert">Could not load notifications. <Button variant="outline" onClick={()=>q.refetch()}>Retry</Button></div>:<>
      <p className="text-sm text-muted-foreground">{q.data.meta.total} notifications · {q.data.meta.unreadCount} unread</p>
      {!q.data.data.length&&<div className={panel}><Bell className="mb-3 text-primary"/><h2 className="font-heading text-xl font-bold">You're all caught up</h2><p className="mt-2 text-sm text-muted-foreground">{adminView?"Administration notices will appear here when the server sends them.":"Updates about purchases, payments and your seller application will appear here."}</p></div>}
      <div className="space-y-3">{q.data.data.map(n=>{const href=adminView?(n.resourceId&&n.resourceType==="order"?"/dashboard/admin/orders/"+n.resourceId:n.resourceId&&n.resourceType==="listing"?"/dashboard/admin/listings/"+n.resourceId:n.resourceId&&n.resourceType==="sellerApplication"?"/dashboard/admin/applications/"+n.resourceId:null):sellerView&&n.resourceId&&n.resourceType==="listing"&&n.type==="listing_moderation"?"/dashboard/seller/listings/"+n.resourceId+"/edit":sellerView&&n.resourceId&&n.resourceType==="order"&&["paid_order_received","order_delivered"].includes(n.type)?"/dashboard/seller/sales/"+n.resourceId:notificationHref(n);return <article key={n.id} className={`flex flex-wrap items-start gap-3 rounded-2xl border p-4 ${n.isRead?"bg-card":"border-primary/30 bg-accent/50"}`}><div className="grid size-10 shrink-0 place-items-center rounded-xl bg-card text-primary"><Bell size={18}/></div><div className="min-w-[160px] flex-1 space-y-1"><p className="font-semibold">{n.title}{!n.isRead&&<span className="ml-2 rounded-full bg-primary px-2 py-0.5 text-[10px] text-primary-foreground">New</span>}</p><p className="break-words text-sm">{n.message}</p><p className="text-xs text-muted-foreground">{dashboardDate(n.createdAt)}</p>{href&&<Link href={href} className="inline-block text-sm font-semibold text-primary hover:underline">View details</Link>}</div>{!n.isRead&&<Button variant="outline" size="sm" disabled={busy!==null} onClick={()=>read(n.id)}>{busy===n.id?"Updating…":"Mark read"}</Button>}</article>;})}</div><Pagination page={page} totalPages={q.data.meta.totalPages} onChange={setPage}/>
    </>}</>;
}
