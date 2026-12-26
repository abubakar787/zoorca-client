"use client";
import Link from "next/link";
import {useSearchParams} from "next/navigation";
import {useEffect,useRef,useState,type ReactNode} from "react";
import {useQuery,useQueryClient} from "@tanstack/react-query";
import {Search} from "lucide-react";
import {toast} from "sonner";
import {Button} from "@/components/ui/button";
import {Input} from "@/components/ui/input";
import {panel,Pagination} from "@/components/commerce/commerce-ui";
import {FormError} from "@/components/account/fields";
import {ADMIN_ROOT,useAdminProfile} from "./admin-shell";
import type {Filters} from "@/services/admin-dashboard";
export const selectClass="block w-full min-w-[120px] rounded-lg border border-input bg-background px-3 py-2.5 text-sm";
export const actionClass="inline-flex items-center rounded-md border px-3 py-2 text-xs font-semibold hover:bg-accent text-primary";
export function Status({value}:{value:string}){return <span className="inline-block rounded-full bg-accent px-2.5 py-1 text-xs font-semibold capitalize text-primary">{value.replaceAll("_"," ")}</span>;}
export function AdminLink({path,children}:{path:string;children:ReactNode}){return <Link href={ADMIN_ROOT+path} className={actionClass}>{children}</Link>;}
export function Empty({text="No matching records."}:{text?:string}){return <div className={panel}><p className="text-sm text-muted-foreground">{text}</p></div>;}
export type FilterSpec={key:string;label:string;options?:string[];type?:"date"|"text";placeholder?:string;defaultValue?:string};
type ListData<T>={data:T[];meta:{page:number;limit:number;total:number;totalPages:number}};
type Column<T>={label:string;render:(value:T)=>ReactNode};
export function AdminList<T extends {id:string}>({name,description,fields,fetcher,columns,extra}:{name:string;description?:string;fields:FilterSpec[];fetcher:(page:number,filters:Filters,signal:AbortSignal)=>Promise<ListData<T>>;columns:Column<T>[];extra?:ReactNode}){
 const p=useAdminProfile();const params=useSearchParams();
 const initial=()=>Object.fromEntries(fields.map(f=>[f.key,(params.get(f.key)??f.defaultValue??"").slice(0,128)]));
 const [draft,setDraft]=useState<Filters>(initial),[filters,setFilters]=useState<Filters>(initial),[page,setPage]=useState(1);
 const q=useQuery({queryKey:["private","admin",p.id,name,page,filters],queryFn:({signal})=>fetcher(page,filters,signal),retry:false,staleTime:0});
 const [filterError,setFilterError]=useState("");
 function apply(){if(draft.from&&draft.to&&draft.from>draft.to){setFilterError("Start date must not be after end date.");return;}setFilterError("");setFilters({...draft});setPage(1);}
 return <><div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="font-heading text-2xl font-bold">{name}</h2>{description&&<p className="mt-1 text-sm text-muted-foreground">{description}</p>}</div>{extra}</div>
 {fields.length>0&&<form className={`${panel} flex flex-wrap items-end gap-3`} onSubmit={e=>{e.preventDefault();apply();}}>{fields.map(f=><label className="min-w-[135px] flex-1 text-xs font-semibold" key={f.key}>{f.label}{f.options?<select className={selectClass+" mt-1"} value={draft[f.key]??""} onChange={e=>setDraft(v=>({...v,[f.key]:e.target.value}))}><option value="">All</option>{f.options.map(option=><option key={option} value={option}>{option.replaceAll("_"," ")}</option>)}</select>:<Input type={f.type??"text"} maxLength={f.key.endsWith("Id")?128:100} value={draft[f.key]??""} placeholder={f.placeholder} onChange={e=>setDraft(v=>({...v,[f.key]:e.target.value}))} className="mt-1"/>}</label>)}<Button type="submit" variant="outline"><Search size={16}/> Apply filters</Button><Button variant="ghost" type="button" onClick={()=>{setDraft({});setFilters({});setPage(1);setFilterError("");}}>Clear</Button>{filterError&&<p className="w-full text-sm text-red-600" role="alert">{filterError}</p>}</form>}
 {q.isPending?<div className={panel} role="status"><div className="space-y-3">{[1,2,3,4].map(i=><div key={i} className="h-16 animate-pulse rounded-xl bg-muted motion-reduce:animate-none"/>)}</div></div>:q.isError?<div className={panel} role="alert">Could not load records. Check server version and permissions. <Button variant="outline" onClick={()=>q.refetch()}>Retry</Button></div>:<><div className="flex items-center justify-between gap-3 text-sm text-muted-foreground"><span>{q.data.meta.total} records</span><Button variant="outline" disabled={q.isFetching} onClick={()=>q.refetch()}>Refresh</Button></div>{q.data.data.length?<div className="overflow-x-auto rounded-2xl border bg-card"><table className="w-full min-w-max text-left text-sm"><thead className="border-b bg-muted/50"><tr>{columns.map(c=><th key={c.label} scope="col" className="whitespace-nowrap px-4 py-3 text-xs font-semibold text-muted-foreground">{c.label}</th>)}</tr></thead><tbody className="divide-y">{q.data.data.map(row=><tr key={row.id} className="align-top hover:bg-accent/30">{columns.map(c=><td key={c.label} className="max-w-xs px-4 py-4">{c.render(row)}</td>)}</tr>)}</tbody></table></div>:<Empty/>}<Pagination page={page} totalPages={q.data.meta.totalPages} onChange={setPage}/></>}
 </>;
}
export function DetailPanel<T>({id,valid,name,fetcher,children}:{id:string;valid:boolean;name:string;fetcher:(id:string,signal:AbortSignal)=>Promise<T>;children:(value:T,refresh:()=>void)=>ReactNode}){
 const p=useAdminProfile();const q=useQuery({queryKey:["private","admin",p.id,name,id],queryFn:({signal})=>fetcher(id,signal),enabled:valid,retry:false,staleTime:0});
 if(!valid)return <Empty text="Invalid record ID."/>;if(q.isPending)return <div className={panel} role="status">Loading record…</div>;if(q.isError)return <div className={panel} role="alert">Record unavailable. <Button variant="outline" onClick={()=>q.refetch()}>Retry</Button></div>;
 return <>{children(q.data,()=>{void q.refetch();})}</>;
}
export type Confirmation={title:string;description:string;reason?:boolean;maxReason?:number;label:string;perform:(reason:string)=>Promise<unknown>;success?:string};
export function useConfirmation(){
 const [confirm,setConfirm]=useState<Confirmation|null>(null);const client=useQueryClient();const admin=useAdminProfile();
 function dialog(){return confirm?<ConfirmDialog confirm={confirm} onClose={()=>setConfirm(null)} onSuccess={async(message)=>{setConfirm(null);await client.invalidateQueries({queryKey:["private","admin",admin.id]});void client.invalidateQueries({queryKey:["public"]});if(message)toast.success(message);}}/>:null;}
 return {setConfirm,dialog};
}
function ConfirmDialog({confirm,onClose,onSuccess}:{confirm:Confirmation;onClose:()=>void;onSuccess:(message?:string)=>Promise<void>}){
 const [reason,setReason]=useState(""),[busy,setBusy]=useState(false),[error,setError]=useState("");const lock=useRef(false),ref=useRef<HTMLDialogElement>(null);
 useEffect(()=>{const el=ref.current;if(el&&!el.open)el.showModal();return()=>{if(el?.open)el.close();};},[]);
 async function run(){if(lock.current)return;if(confirm.reason&&(reason.trim().length<3||reason.trim().length>(confirm.maxReason??300))){setError("Enter a valid reason.");return;}setBusy(true);lock.current=true;setError("");try{await confirm.perform(reason.trim());await onSuccess(confirm.success??"Action completed");}catch(e){setError(e instanceof Error?e.message:"Action failed. Refresh the record and try again.");}finally{lock.current=false;setBusy(false);}}
 return <dialog ref={ref} onCancel={e=>{e.preventDefault();if(!busy)onClose();}} aria-label={confirm.title} className="fixed inset-0 m-auto w-[calc(100%-2rem)] max-w-lg rounded-2xl border bg-card p-6 text-card-foreground shadow-xl backdrop:bg-black/60"><div className="space-y-4"><h2 className="font-heading text-2xl font-bold">{confirm.title}</h2><p className="text-sm text-muted-foreground">{confirm.description}</p>{confirm.reason&&<label className="block text-sm font-semibold">Reason<textarea value={reason} disabled={busy} onChange={e=>setReason(e.target.value)} maxLength={confirm.maxReason??300} rows={4} className="mt-2 block w-full rounded-lg border bg-background p-3 text-sm"/></label>}<FormError message={error}/><div className="flex flex-wrap justify-end gap-2"><Button variant="outline" disabled={busy} onClick={onClose}>Cancel</Button><Button disabled={busy||(confirm.reason&&reason.trim().length<3)} onClick={run}>{busy?"Processing…":confirm.label}</Button></div></div></dialog>;
}
