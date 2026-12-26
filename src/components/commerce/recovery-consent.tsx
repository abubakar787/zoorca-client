"use client";
import Link from "next/link";
import {useEffect,useRef,useState} from "react";
import {useQuery,useQueryClient} from "@tanstack/react-query";
import {ShieldCheck,Mail,Phone} from "lucide-react";
import {Button} from "@/components/ui/button";
import {toast} from "sonner";
import type {Profile} from "@/lib/auth-model";
import type {ContactChannel} from "@/lib/recovery-model";
import {myRecovery,setRecoveryConsent,trackActivity} from "@/services/recovery";
const key=(id:string)=>["private","recovery",id] as const;
const phoneSafe=(phone:string|null)=>!!phone&&/^\+?[0-9][0-9 ()-]{6,24}$/.test(phone);
function useMine(profile:Profile){
 return useQuery({queryKey:key(profile.id),queryFn:({signal})=>myRecovery(signal),retry:false,staleTime:0});
}
export function CheckoutRecoveryConsent({profile,listingId}:{profile:Profile;listingId:string}){
 const client=useQueryClient(),q=useMine(profile),sent=useRef(false);
 const [channel,setChannel]=useState<ContactChannel|"">(""),[busy,setBusy]=useState(false),[error,setError]=useState("");
 useEffect(()=>{if(!sent.current){sent.current=true;trackActivity(listingId,"checkout");}},[listingId]);
 const consent=q.data?.find(r=>r.listingId===listingId)?.consent;
 async function change(value:ContactChannel|null){
   if(busy)return;
   setBusy(true);setError("");
   try{await setRecoveryConsent(listingId,value);await client.invalidateQueries({queryKey:key(profile.id)});toast.success(value?"Support permission saved":"Support permission withdrawn");setChannel("");}
   catch(e){setError(e instanceof Error?e.message:"Could not update permission");}
   finally{setBusy(false);}
 }
 return <section className="space-y-3 rounded-xl border bg-card p-4">
   <div className="flex items-center gap-2 font-semibold"><ShieldCheck className="size-5 text-primary"/>Checkout assistance (optional)</div>
   <p className="text-xs leading-relaxed text-muted-foreground">Signed-in cart and checkout activity is kept for up to seven days. You can allow one follow-up for this listing if checkout is left incomplete. This is not required to buy. An admin can view only the selected profile contact after checking payment status and permission. Demo mode does not reveal real contacts.</p>
   {q.isPending?<p role="status" className="text-xs">Checking support permission…</p>:q.isError?<div className="text-sm">Permission service unavailable. <Button variant="outline" size="sm" onClick={()=>q.refetch()}>Retry</Button></div>:consent?<div className="space-y-2 rounded-lg bg-accent/50 p-3"><p className="text-sm">Support permission active by {consent.channel}. Expires {new Date(consent.expiresAt).toLocaleDateString("en-BD",{timeZone:"Asia/Dhaka"})}.</p><Button variant="outline" size="sm" disabled={busy} onClick={()=>change(null)}>Withdraw permission</Button></div>:<>
    <fieldset disabled={busy} className="space-y-2 text-sm"><legend className="font-medium">Choose how we may contact you</legend>
      <label className="flex items-start gap-2 rounded-lg border p-2.5"><input type="radio" name={"recovery-"+listingId} checked={channel==="email"} onChange={()=>setChannel("email")} className="mt-1 accent-primary"/><Mail className="mt-0.5 size-4 shrink-0"/><span className="min-w-0 break-all">Email · {profile.email}</span></label>
      <label className="flex items-start gap-2 rounded-lg border p-2.5"><input type="radio" name={"recovery-"+listingId} checked={channel==="phone"} onChange={()=>setChannel("phone")} disabled={!phoneSafe(profile.phone)} className="mt-1 accent-primary"/><Phone className="mt-0.5 size-4 shrink-0"/><span>Phone · {phoneSafe(profile.phone)?profile.phone:<Link href="/account" className="text-primary underline">Add your profile phone</Link>}</span></label>
    </fieldset>
    <Button type="button" variant="outline" disabled={!channel||busy} onClick={()=>channel&&change(channel)} className="w-full">{busy?"Saving…":"Allow follow-up for 7 days"}</Button>
   </>}
   {error&&<p role="alert" className="text-sm text-red-600">{error}</p>}
   <Link href="/account" className="text-xs font-medium text-primary underline">Manage support permissions in your account</Link>
 </section>;
}
export function RecoveryPreferences({profile}:{profile:Profile}){
 const q=useMine(profile),client=useQueryClient();
 const [busy,setBusy]=useState<string|null>(null);
 async function revoke(id:string){
   setBusy(id);try{await setRecoveryConsent(id,null);await client.invalidateQueries({queryKey:key(profile.id)});toast.success("Follow-up permission withdrawn");}
   catch{toast.error("Could not withdraw permission. Please retry.");}finally{setBusy(null);}
 }
 const active=q.data?.filter(r=>r.consent)??[];
 return <div className="space-y-3 border-t pt-5"><h3 className="font-heading text-xl font-semibold">Checkout support permissions</h3><p className="text-sm text-muted-foreground">Optional follow-up requests are scoped to a listing and expire within seven days. Withdraw at any time.</p>
   {q.isPending?<p role="status">Loading permissions…</p>:q.isError?<p className="text-sm">Could not check permissions. <Button size="sm" variant="outline" onClick={()=>q.refetch()}>Retry</Button></p>:active.length===0?<p className="text-sm text-muted-foreground">No active permissions.</p>:active.map(r=><div key={r.listingId} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border p-3"><div className="min-w-0"><p className="font-medium break-words">{r.title}</p><p className="text-xs text-muted-foreground">{r.consent?.channel} · expires {new Date(r.consent!.expiresAt).toLocaleDateString("en-BD",{timeZone:"Asia/Dhaka"})}</p></div><Button variant="outline" size="sm" disabled={busy!==null} onClick={()=>revoke(r.listingId)}>{busy===r.listingId?"Withdrawing…":"Withdraw"}</Button></div>)}
 </div>;
}
