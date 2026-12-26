"use client";
import { LISTING_CONDITIONS, conditionLabel, isListingCondition, type ListingCondition } from "@/lib/listing-condition";
import Link from "next/link";
import {useParams,useRouter} from "next/navigation";
import {useEffect,useRef,useState,type FormEvent} from "react";
import {useQuery,useQueryClient} from "@tanstack/react-query";
import {ArrowDown,ArrowUp,ImagePlus,Package,Plus,Search,Trash2} from "lucide-react";
import {toast} from "sonner";
import {SELLER_ROOT,useSellerProfile} from "./seller-shell";
import {dashboardDate} from "./buyer-overview";
import {Button} from "@/components/ui/button";
import {Input} from "@/components/ui/input";
import {fieldClass,FormError} from "@/components/account/fields";
import {panel,Pagination,Price,ProductThumb} from "@/components/commerce/commerce-ui";
import {imageError} from "@/lib/auth-model";
import {isListingId} from "@/lib/cart-model";
import {canArchiveListing,canEditListing,listingChanges,listingInputSchema,parseAttributes,sellerStatusSchema,type SellerListing} from "@/lib/seller-dashboard-model";
import {archiveSellerListing,createSellerListing,getActiveCategories,getSellerListing,getSellerListings,updateSellerListing,uploadProductImage} from "@/services/seller-dashboard";
const root=SELLER_ROOT+"/listings";
const selectClass="block w-full rounded-lg border border-input bg-background px-3 py-2.5 text-sm";
function Status({item}:{item:SellerListing}){return <div className="flex flex-wrap items-center gap-1.5 text-xs"><span className="rounded-full bg-accent px-2.5 py-1 font-semibold capitalize text-primary">{item.isArchived?"Archived":item.status}</span>{item.isReserved&&<span className="rounded-full border px-2 py-1">Reserved</span>}{item.isFeatured&&<span className="rounded-full border px-2 py-1">Featured</span>}</div>;}
export function SellerListings(){
 const p=useSellerProfile(),client=useQueryClient();
 const [search,setSearch]=useState(""),[term,setTerm]=useState(""),[page,setPage]=useState(1),[status,setStatus]=useState(""),[archived,setArchived]=useState(false),[confirm,setConfirm]=useState<SellerListing|null>(null),[busy,setBusy]=useState(false);
 const lock=useRef(false);const dialog=useRef<HTMLDialogElement>(null);const parsed=sellerStatusSchema.safeParse(status);
 useEffect(()=>{const el=dialog.current;if(confirm&&el&&!el.open)el.showModal();return()=>{if(el?.open)el.close();};},[confirm]);
 const key=["private","seller-listings",p.id] as const;
 const q=useQuery({queryKey:[...key,"list",page,term,status,archived],queryFn:({signal})=>getSellerListings({page,q:term,status:parsed.success?parsed.data:undefined,archived},signal),retry:false,staleTime:0});
 async function archive(){
  if(!confirm||!canArchiveListing(confirm)||lock.current)return;lock.current=true;setBusy(true);
  try{await archiveSellerListing(confirm.id);setConfirm(null);if(q.data?.data.length===1&&page>1)setPage(page-1);await client.invalidateQueries({queryKey:key});void client.invalidateQueries({queryKey:["private","seller-analytics",p.id]});void client.invalidateQueries({queryKey:["public"]});toast.success("Listing archived; historical orders are preserved");}catch(e){toast.error(e instanceof Error?e.message:"Could not archive listing.");void q.refetch();}finally{lock.current=false;setBusy(false);}
 }
 return <><div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="font-heading text-2xl font-bold">Your catalogue</h2><p className="mt-1 text-sm text-muted-foreground">Manage products and review their publication status.</p></div><Link href={root+"/create"} className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground"><Plus size={16}/> Create listing</Link></div>
 <form className={`${panel} flex flex-wrap items-end gap-3`} onSubmit={e=>{e.preventDefault();setTerm(search.trim());setPage(1);}}>
 <label className="min-w-[180px] flex-1 text-xs font-semibold">Search products<Input value={search} maxLength={100} onChange={e=>setSearch(e.target.value)} placeholder="Title or description" className="mt-1"/></label><Button type="submit" variant="outline"><Search size={15}/> Search</Button><label className="text-xs font-semibold">Status<select className={selectClass+" mt-1"} disabled={archived} value={status} onChange={e=>{setStatus(e.target.value);setPage(1);}}><option value="">All statuses</option>{["pending","active","rejected","sold"].map(v=><option key={v} value={v}>{v}</option>)}</select></label><label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={archived} onChange={e=>{setArchived(e.target.checked);setStatus("");setPage(1);}}/> Archived</label></form>
 {q.isPending?<div role="status" className="grid gap-3">{[1,2,3].map(i=><div key={i} className="h-28 animate-pulse rounded-2xl bg-muted motion-reduce:animate-none"/>)}</div>:q.isError?<div className={panel} role="alert">Unable to load listings. <Button variant="outline" onClick={()=>q.refetch()}>Retry</Button></div>:<>
 <div className="flex justify-between gap-3 text-sm text-muted-foreground"><span>{q.data.meta.total} listings</span><Button variant="outline" disabled={q.isFetching} onClick={()=>q.refetch()}>Refresh</Button></div>
 {!q.data.data.length&&<div className={panel}><Package className="mb-3 text-primary"/><h3 className="font-heading text-xl font-bold">No listings found</h3><p className="mt-2 text-sm text-muted-foreground">Try another filter or create your first listing.</p></div>}
 <div className="space-y-3">{q.data.data.map(item=><article key={item.id} className="flex flex-wrap items-center gap-4 rounded-2xl border bg-card p-4"><ProductThumb image={item.images[0]} title={item.title}/><div className="min-w-[150px] flex-1 space-y-2"><h3 className="break-words font-semibold">{item.title}</h3><p className="text-xs text-muted-foreground">{item.category??"Category unavailable"} · {dashboardDate(item.createdAt)} · {item.views} views</p><Status item={item}/>{item.moderationReason&&<p className="break-words text-xs text-muted-foreground">{item.moderationReason}</p>}</div><Price amount={item.price}/><div className="flex flex-wrap gap-2"><Link href={root+"/"+item.id+"/edit"} className="rounded-lg border px-3 py-2 text-sm font-semibold hover:bg-accent">{canEditListing(item)?"Edit":"Details"}</Link>{canArchiveListing(item)&&<Button type="button" variant="outline" disabled={busy} onClick={()=>setConfirm(item)}><Trash2 size={15}/> Archive</Button>}</div></article>)}</div><Pagination page={page} totalPages={q.data.meta.totalPages} onChange={setPage}/></>}
 {confirm&&<dialog ref={dialog} aria-label="Confirm archive" onCancel={e=>{e.preventDefault();if(!busy)setConfirm(null);}} className="fixed inset-0 m-auto w-[calc(100%-2rem)] max-w-md rounded-2xl border bg-card p-6 text-card-foreground shadow-xl backdrop:bg-black/60"><div className="space-y-4"><h2 className="font-heading text-2xl font-bold">Archive this listing?</h2><p className="break-words">{confirm.title}</p><p className="text-sm text-muted-foreground">This removes the product from public browsing. Prior orders and records are preserved.</p><div className="flex flex-wrap justify-end gap-2"><Button variant="outline" disabled={busy} onClick={()=>setConfirm(null)}>Keep listing</Button><Button disabled={busy} onClick={archive}>{busy?"Archiving…":"Confirm archive"}</Button></div></div></dialog>}
 </>;
}
export function SellerCreateListing(){const p=useSellerProfile();return <ListingEditor key={p.id} userId={p.id}/>;}
export function SellerEditListing(){
 const p=useSellerProfile();const {id}=useParams<{id:string}>();
 const q=useQuery({queryKey:["private","seller-listings",p.id,"detail",id],queryFn:({signal})=>getSellerListing(id,signal),enabled:isListingId(id),retry:false,staleTime:0,refetchOnWindowFocus:false});
 if(!isListingId(id))return <div className={panel}>Invalid listing. <Link href={root} className="text-primary underline">My listings</Link></div>;
 if(q.isPending)return <div className={panel} role="status">Loading listing…</div>;
 if(q.isError||q.data.sellerId!==p.id)return <div className={panel}>Listing unavailable or access denied. <Button variant="outline" onClick={()=>q.refetch()}>Retry</Button></div>;
 return <ListingEditor key={p.id+":"+id+":"+q.data.revision} userId={p.id} item={q.data}/>;
}
type Media={id:string;url:string};
function ListingEditor({userId,item}:{userId:string;item?:SellerListing}){
 const router=useRouter(),client=useQueryClient(),lock=useRef(false);
 const [title,setTitle]=useState(item?.title??""),[description,setDescription]=useState(item?.description??""),[category,setCategory]=useState(item?.categoryId??""),[condition,setCondition]=useState<ListingCondition>(item?.condition??"new"),[price,setPrice]=useState(item?String(item.price):""),[location,setLocation]=useState(item?.location??""),[sizes,setSizes]=useState(item?.sizes.join(", ")??""),[colors,setColors]=useState(item?.colors.join(", ")??"");
 const [media,setMedia]=useState<Media[]>(()=>item?item.mediaIds.map((id,i)=>({id,url:item.images[i]})):[]);
 const [uploading,setUploading]=useState(false),[saving,setSaving]=useState(false),[error,setError]=useState("");
 const cats=useQuery({queryKey:["public","seller-category-options"],queryFn:({signal})=>getActiveCategories(signal),retry:false,staleTime:30000});
 const readonly=!!item&&!canEditListing(item),busy=saving||uploading;
 const available=cats.data?.some(c=>c.id===category)??false;
 async function add(files:File[]){
  if(lock.current||readonly||!files.length)return;if(media.length+files.length>8){setError("Select no more than 8 images in total.");return;}
  const invalid=files.map(imageError).find(Boolean);if(invalid){setError(invalid);return;}
  lock.current=true;setUploading(true);setError("");
  try{for(const file of files){const image=await uploadProductImage(file);setMedia(prev=>[...prev,image]);}toast.success("Images uploaded");}
  catch{setError("An image could not be uploaded. Successful uploads are kept; select only the remaining images to retry.");}
  finally{lock.current=false;setUploading(false);}
 }
 function move(index:number,delta:number){setMedia(prev=>{const next=[...prev],target=index+delta;if(target<0||target>=next.length)return prev;[next[index],next[target]]=[next[target],next[index]];return next;});}
 async function save(e:FormEvent){
  e.preventDefault();if(lock.current||readonly)return;setError("");
  if(!available){setError("Select an active category.");return;}
  const parsed=listingInputSchema.safeParse({title,description,categoryId:category,condition,price:price.trim()?Number(price):NaN,location,mediaIds:media.map(m=>m.id),sizes:parseAttributes(sizes),colors:parseAttributes(colors)});
  if(!parsed.success){setError(parsed.error.issues.map(v=>v.path.join(".")+": "+v.message).join("; "));return;}
  const change=item?listingChanges(item,parsed.data):parsed.data;
  if(item&&!Object.keys(change).length){toast.info("No changes to save");return;}
  lock.current=true;setSaving(true);
  try{if(item)await updateSellerListing(item.id,change);else await createSellerListing(parsed.data);toast.success(item?"Listing updated and submitted for review":"Listing submitted for admin approval");void client.invalidateQueries({queryKey:["private","seller-listings",userId]});void client.invalidateQueries({queryKey:["private","seller-analytics",userId]});void client.invalidateQueries({queryKey:["public"]});router.push(root);}
  catch(e){setError((e instanceof Error?e.message:"Could not save listing.")+" Check My listings before retrying if the connection was interrupted.");}
  finally{lock.current=false;setSaving(false);}
 }
 return <><Link href={root} className="text-sm font-semibold text-primary hover:underline">← My listings</Link><div className="flex flex-wrap items-center justify-between gap-3"><h2 className="font-heading text-2xl font-bold">{item?(readonly?"Listing details":"Edit listing"):"Create a listing"}</h2>{item&&<Status item={item}/>}</div>
 {readonly?<p className="rounded-xl border bg-accent/50 p-4 text-sm">This listing is archived, sold or reserved. Its details are preserved and cannot be edited.</p>:<p className="text-sm text-muted-foreground">New and updated listings require administrator approval before publication.</p>}
 {item?.moderationReason&&<p className="rounded-xl border p-4 text-sm">Moderation: {item.moderationReason}</p>}
 <form onSubmit={save} className="grid gap-4 xl:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]"><section className={`${panel} space-y-4`}><h3 className="font-heading text-lg font-bold">Product information</h3>
 <fieldset disabled={busy||readonly} className="space-y-4"><label className={fieldClass}>Title<Input value={title} onChange={e=>setTitle(e.target.value)} required minLength={3} maxLength={150}/></label><label className={fieldClass}>Description<textarea className={selectClass} required minLength={10} maxLength={5000} rows={6} value={description} onChange={e=>setDescription(e.target.value)}/></label>
 <div className="grid gap-3 sm:grid-cols-2"><label className={fieldClass}>Category<select className={selectClass} required value={category} onChange={e=>setCategory(e.target.value)} disabled={cats.isPending||cats.isError}><option value="">Select category</option>{category&&!available&&<option value={category} disabled>{item?.category??"Previous category"} (unavailable)</option>}{cats.data?.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label><label className={fieldClass}>Condition<select className={selectClass} value={condition} onChange={e=>{if(isListingCondition(e.target.value))setCondition(e.target.value)}}>{LISTING_CONDITIONS.map(value => <option key={value} value={value}>{conditionLabel(value)}</option>)}</select></label><label className={fieldClass}>Price (BDT)<Input type="number" min="0.01" max="10000000" step="0.01" required value={price} onChange={e=>setPrice(e.target.value)}/></label><label className={fieldClass}>Location<Input required minLength={2} maxLength={120} value={location} onChange={e=>setLocation(e.target.value)}/></label></div>
 <label className={fieldClass}>Sizes (comma separated)<Input value={sizes} onChange={e=>setSizes(e.target.value)} placeholder="39, 40, 41"/></label><label className={fieldClass}>Colors (comma separated)<Input value={colors} onChange={e=>setColors(e.target.value)} placeholder="Black, Brown"/></label></fieldset>
 {cats.isError&&<div role="alert" className="text-sm">Categories unavailable. <Button type="button" variant="outline" onClick={()=>cats.refetch()}>Retry</Button></div>}</section>
 <section className={`${panel} space-y-4`}><div className="flex items-center justify-between"><h3 className="font-heading font-bold text-lg">Product photos</h3><span className="text-xs text-muted-foreground">{media.length}/8</span></div><p className="text-xs text-muted-foreground">First image is the cover. JPEG, PNG or WebP, up to 4 MB each. Upload your own product photos.</p>
 <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-1 2xl:grid-cols-2">{media.map((m,i)=><div key={m.id} className="flex items-center gap-2 rounded-xl border p-2"><ProductThumb title={title||"Product photo"} image={m.url}/><div className="min-w-0 flex-1"><p className="text-xs font-semibold">{i===0?"Cover":"Image "+(i+1)}</p>{!readonly&&<div className="mt-2 flex flex-wrap gap-1"><button type="button" disabled={busy||i===0} onClick={()=>move(i,-1)} aria-label="Move image earlier" className="rounded border p-1.5 disabled:opacity-30"><ArrowUp size={15}/></button><button type="button" disabled={busy||i===media.length-1} onClick={()=>move(i,1)} aria-label="Move image later" className="rounded border p-1.5 disabled:opacity-30"><ArrowDown size={15}/></button><button type="button" disabled={busy} onClick={()=>setMedia(prev=>prev.filter(v=>v.id!==m.id))} aria-label="Remove image" className="rounded border p-1.5"><Trash2 size={15}/></button></div>}</div></div>)}</div>
 {!readonly&&<label className={`block rounded-xl border-2 border-dashed border-primary/25 p-4 text-center ${busy||media.length>=8?"opacity-50":"cursor-pointer hover:bg-accent"}`}><ImagePlus className="mx-auto mb-2 text-primary"/><span className="text-sm font-semibold">{uploading?"Uploading photos…":"Upload images"}</span><Input type="file" multiple accept="image/jpeg,image/png,image/webp" aria-label="Upload product images" disabled={busy||media.length>=8} className="mt-3 h-auto max-w-full py-2" onChange={e=>{const files=Array.from(e.currentTarget.files??[]);e.currentTarget.value="";void add(files);}}/></label>}
 <FormError message={error}/>{!readonly&&<Button type="submit" disabled={busy||!available||!media.length} className="w-full">{saving?"Saving…":item?"Save & submit for review":"Submit for approval"}</Button>}</section></form></>;
}
