"use client";
import Link from "next/link";
import {useRef,useState} from "react";
import {useQuery,useQueryClient} from "@tanstack/react-query";
import {ArrowUpRight,Bell,ShoppingBag,MousePointerClick,Clock,CheckCircle,ShieldCheck} from "lucide-react";
import {toast} from "sonner";
import {Button} from "@/components/ui/button";
import {panel,Pagination} from "@/components/commerce/commerce-ui";
import {dashboardDate} from "../buyer-overview";
import {useAdminProfile} from "./admin-shell";
import {Status,selectClass} from "./admin-ui";
import {stages,statusLabel,type RecoveryRow,type FollowupOutcome} from "@/lib/recovery-model";
import {getRecovery,getRecoverySummary,prepareFollowup,recordFollowup} from "@/services/recovery";

export const recoverySummaryKey=(id:string)=>["private","admin",id,"recovery-summary"] as const;
export function RecoveryNotice(){
 const p=useAdminProfile();
 const q=useQuery({queryKey:recoverySummaryKey(p.id),queryFn:({signal})=>getRecoverySummary(signal),retry:false,staleTime:45_000,refetchInterval:60_000,refetchIntervalInBackground:false});
 return <Link href="/dashboard/admin/sales-recovery" className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-primary/25 bg-accent/40 p-4 hover:border-primary"><div className="flex items-center gap-3"><span className="grid size-11 shrink-0 place-items-center rounded-xl bg-primary text-primary-foreground"><Bell size={20}/></span><div><p className="font-semibold">Sales recovery</p><p className="text-sm text-muted-foreground">{q.isPending?"Checking recent activity…":q.isError?"Recovery service unavailable":q.data.ready+" consented follow-up candidates · "+q.data.recoverable+" incomplete intents"}</p></div></div><ArrowUpRight className="size-5 text-primary"/></Link>;
}
export function AdminRecovery(){
 const p=useAdminProfile(),client=useQueryClient();
 const [page,setPage]=useState(1),[stage,setStage]=useState(""),[followup,setFollowup]=useState("");
 const prefix=["private","admin",p.id,"recovery"] as const;
 const q=useQuery({queryKey:[...prefix,page,stage,followup],queryFn:({signal})=>getRecovery(page,stage,followup,signal),retry:false,staleTime:15_000,refetchInterval:60_000,refetchIntervalInBackground:false});
 const refresh=async()=>{await client.invalidateQueries({queryKey:prefix});await client.invalidateQueries({queryKey:recoverySummaryKey(p.id)});};
 const summary=q.data?.summary;
 return <div className="space-y-5">
   <section className="rounded-2xl bg-[#35243F] p-5 text-white sm:p-7"><div className="flex flex-wrap items-center justify-between gap-4"><div><h2 className="font-heading text-3xl font-bold">Sales recovery</h2><p className="mt-2 max-w-xl text-sm text-white/75">Review incomplete purchases. Offer assistance only when permission and payment state allow it.</p></div><span className="flex items-center gap-2 rounded-xl border border-white/20 px-3 py-2 text-sm"><ShieldCheck size={18}/> Consent-controlled</span></div></section>
   {summary&&<>
     <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{([
       ["Order Now interests",summary.orderNow,MousePointerClick],["Cart interests",summary.cart,ShoppingBag],["Incomplete intents",summary.recoverable,Clock],["Verified purchases",summary.converted,CheckCircle]
     ] as const).map(([label,value,Icon])=><div key={label} className="rounded-2xl border bg-card p-4"><Icon className="size-5 text-primary"/><p className="mt-3 text-sm text-muted-foreground">{label}</p><p className="mt-1 text-2xl font-bold tabular-nums">{value}</p></div>)}</div>
     <div className="grid gap-4 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]"><section className={panel}><h3 className="font-heading text-xl font-semibold">Activity to verified purchase</h3><p className="mt-1 text-xs text-muted-foreground">Distinct signed-in account/listing pairs, not a strict sequential funnel.</p><div className="mt-4 space-y-3">{([["Tracked intents",summary.tracked],["Checkout visits",summary.checkout],["Verified paid",summary.converted]] as const).map(([label,num])=><div key={label}><div className="mb-1 flex justify-between gap-2 text-sm"><span>{label}</span><strong>{num}</strong></div><div className="h-3 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-primary motion-safe:transition-all" style={{width:(summary.tracked?Math.min(100,100*num/summary.tracked):0)+"%"}}/></div></div>)}</div><p className="mt-4 text-sm font-medium">Verified conversion: {summary.tracked?(100*summary.converted/summary.tracked).toFixed(1)+"%":"—"}</p></section>
     <section className={panel}><h3 className="font-heading text-xl font-semibold">Follow-up inbox</h3><p className="mt-3 text-3xl font-bold text-primary">{summary.ready}</p><p className="text-sm text-muted-foreground">Candidates with active permission</p><Button className="mt-4" variant="outline" onClick={()=>{setFollowup("ready");setStage("");setPage(1);}}>Show candidates</Button><p className="mt-3 text-xs text-muted-foreground">{summary.pending} payment pending / review. Don't contact these buyers about failure.</p></section></div>
     <p className="text-xs text-muted-foreground">Seven-day retention · latest {summary.tracked} distinct intents{summary.truncated?" (500-row report limit; more activity exists)":""} · refreshed {dashboardDate(summary.asOf)}. Only actual verified payments count as converted. Guests are not tracked.</p>
   </>}
   <div className={panel}><div className="flex flex-wrap items-end gap-3"><label className="min-w-[155px] flex-1 text-sm font-medium">Activity status<select className={selectClass+" mt-1"} value={stage} onChange={e=>{setStage(e.target.value);setPage(1);}}><option value="">All activity</option>{stages.map(s=><option key={s} value={s}>{statusLabel(s)}</option>)}</select></label><label className="min-w-[155px] flex-1 text-sm font-medium">Follow-up<select className={selectClass+" mt-1"} value={followup} onChange={e=>{setFollowup(e.target.value);setPage(1);}}><option value="">All</option>{["ready","new","contacted","resolved","declined"].map(s=><option key={s} value={s}>{s==="ready"?"Eligible candidates":s}</option>)}</select></label><Button variant="outline" onClick={()=>{setStage("");setFollowup("");setPage(1);}}>Clear</Button><Button variant="outline" disabled={q.isFetching} onClick={()=>q.refetch()}>Refresh</Button></div></div>
   {q.isPending?<div className={panel} role="status">Loading purchase activity…</div>:q.isError?<div className={panel} role="alert">Could not load recovery data. Check backend version and permissions. <Button variant="outline" onClick={()=>q.refetch()}>Retry</Button></div>:<>
     <p className="text-sm text-muted-foreground">{q.data.meta.total} matching intents</p>
     {!q.data.data.length?<div className={panel}><ShoppingBag className="mb-3 text-primary"/><h3 className="font-heading text-xl font-semibold">No matching activity</h3><p className="mt-1 text-sm text-muted-foreground">Real signed-in cart and checkout actions appear here. Idle activity becomes incomplete after 30 minutes.</p></div>:<div className="grid gap-4 xl:grid-cols-2">{q.data.data.map(row=><IntentCard key={row.id} row={row} refresh={refresh}/>)}</div>}
     <Pagination page={page} totalPages={q.data.meta.totalPages} onChange={setPage}/>
   </>}
 </div>;
}
function IntentCard({row,refresh}:{row:RecoveryRow;refresh:()=>Promise<void>}){
 const [prepared,setPrepared]=useState<Awaited<ReturnType<typeof prepareFollowup>>|null>(null);
 const [busy,setBusy]=useState(false),[note,setNote]=useState(""),[error,setError]=useState("");
 const lock=useRef(false);
 async function prepare(){
   if(lock.current)return;lock.current=true;setBusy(true);setError("");
   try{setPrepared(await prepareFollowup(row.id));}
   catch(e){setError(e instanceof Error?e.message:"Could not check permission");await refresh();}
   finally{lock.current=false;setBusy(false);}
 }
 async function record(outcome:FollowupOutcome){
   if(lock.current)return;lock.current=true;setBusy(true);setError("");
   try{await recordFollowup(row.id,outcome,note);setPrepared(null);setNote("");await refresh();toast.success("Follow-up recorded");}
   catch(e){setError(e instanceof Error?e.message:"Could not record follow-up");setPrepared(null);await refresh();}
   finally{lock.current=false;setBusy(false);}
 }
 const closed=row.followup==="resolved"||row.followup==="declined";
 const showPrepared=!!prepared&&row.ready;
 return <article className={panel+" space-y-4"}><div className="flex flex-wrap items-start justify-between gap-3"><div className="min-w-0"><Link href={"/listings/"+row.listingId} className="font-semibold break-words hover:text-primary">{row.title}</Link><p className="mt-1 text-xs text-muted-foreground">Last activity {dashboardDate(row.lastAt)}</p></div><Status value={statusLabel(row.stage)}/></div>
 <div className="flex flex-wrap items-center gap-2"><Status value={row.followup}/>{row.cart&&<span className="rounded-full border px-2 py-1 text-xs">Cart</span>}{row.orderNow&&<span className="rounded-full border px-2 py-1 text-xs">Order Now</span>}{row.checkout&&<span className="rounded-full border px-2 py-1 text-xs">Checkout</span>}{row.demo&&<span className="rounded-full bg-accent px-2 py-1 text-xs">Demo</span>}</div>
 <p className="text-sm text-muted-foreground">{row.consent?"Permission: "+row.channel:"No active contact permission"}{row.ready?" · eligible for recheck":""}</p>
 {row.ready&&!prepared&&<Button variant="outline" disabled={busy} onClick={prepare}>{busy?"Rechecking…":"Recheck permission & payment"}</Button>}
 {showPrepared&&prepared&&<div className="space-y-2 rounded-xl border border-primary/30 bg-accent/40 p-3"><p className="text-sm font-semibold">{prepared.demo?"Sandbox follow-up rehearsal":prepared.name}</p><p className="break-all text-sm">{prepared.demo?"Real contact hidden. Do not call or message any real person.":prepared.contact}</p><p className="text-xs text-muted-foreground">Use only the permitted channel, for this listing. Recheck before contacting if the activity changes. The application does not send a message or make a call.</p></div>}
 {!closed&&(showPrepared||row.followup==="contacted")&&<label className="block text-sm font-medium">Follow-up notes (optional)<textarea rows={2} maxLength={200} className="mt-1 block w-full rounded-lg border bg-background p-2 text-sm" value={note} onChange={e=>setNote(e.target.value)} disabled={busy} placeholder="No personal details or payment credentials"/></label>}
 {!closed&&<div className="flex flex-wrap gap-2">{showPrepared&&<Button disabled={busy} onClick={()=>record("contacted")}>{prepared?.demo?"Record simulated attempt":"Record contact attempt"}</Button>}{(showPrepared||row.followup==="contacted")&&<Button variant="outline" disabled={busy} onClick={()=>record("resolved")}>Resolve</Button>}<Button variant="ghost" disabled={busy} onClick={()=>record("declined")}>Close / no follow-up</Button></div>}
 {error&&<p role="alert" className="text-sm text-red-600">{error}</p>}
 {!!row.history.length&&<details className="border-t pt-3"><summary className="cursor-pointer text-sm font-medium">Follow-up history ({row.history.length})</summary><ol className="mt-2 space-y-2">{row.history.map((h,i)=><li key={h.at+":"+i} className="text-xs"><strong className="capitalize">{h.outcome}</strong> · {dashboardDate(h.at)}{h.note&&<p className="break-words text-muted-foreground">{h.note}</p>}</li>)}</ol></details>}
 </article>;
}
