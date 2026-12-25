"use client";
import Link from "next/link";
import {useParams} from "next/navigation";
import {useState,useRef,type FormEvent} from "react";
import {useQuery,useQueryClient} from "@tanstack/react-query";
import {toast} from "sonner";
import {SELLER_ROOT,useSellerProfile} from "./seller-shell";
import {SalesList,SaleDetail} from "@/components/commerce/seller-sales-page";
import {OrdersContent,OrderContent} from "@/components/commerce/orders-page";
import {PaymentsContent} from "@/components/commerce/payments-page";
import {ProfileEditor,PasswordEditor} from "@/components/account/account-page";
import {NotificationsContent} from "./buyer-pages";
import {panel} from "@/components/commerce/commerce-ui";
import {Button} from "@/components/ui/button";
import {Input} from "@/components/ui/input";
import {fieldClass,FormError} from "@/components/account/fields";
import {isListingId} from "@/lib/cart-model";
import {businessSchema} from "@/lib/seller-dashboard-model";
import {getSellerBusiness,updateSellerBusiness} from "@/services/seller-dashboard";
const purchase=SELLER_ROOT+"/purchases",sales=SELLER_ROOT+"/sales";
export function SellerSales(){const p=useSellerProfile();return <SalesList key={p.id} userId={p.id}/>;}
export function SellerSale(){
 const p=useSellerProfile();const {id}=useParams<{id:string}>();
 return isListingId(id)?<SaleDetail key={p.id+":"+id} userId={p.id} id={id}/>:<div className={panel}>Invalid sale. <Link href={sales} className="text-primary underline">My sales</Link></div>;
}
export function SellerPurchases(){const p=useSellerProfile();return <><p className="text-sm text-muted-foreground">Orders you placed as a buyer. <Link className="font-semibold text-primary hover:underline" href="/dashboard/user/payments">Purchase payment history</Link></p><OrdersContent key={p.id} userId={p.id} basePath={purchase}/></>;}
export function SellerPurchase(){const p=useSellerProfile();const {id}=useParams<{id:string}>();return isListingId(id)?<OrderContent key={p.id+":"+id} id={id} userId={p.id} basePath={purchase} resultPage={false}/>:<div className={panel}>Invalid purchase. <Link href={purchase} className="text-primary underline">My purchases</Link></div>;}
export function SellerPayments(){const p=useSellerProfile();return <PaymentsContent key={p.id} userId={p.id} basePath={sales} sales/>;}
export function SellerNotifications(){const p=useSellerProfile();return <NotificationsContent key={p.id} userId={p.id} sellerView/>;}
export function SellerProfile(){
 const p=useSellerProfile();const q=useQuery({queryKey:["private","seller-business",p.id],queryFn:({signal})=>getSellerBusiness(signal),retry:false,staleTime:0});
 return <div className="space-y-5">{q.isPending?<div className={panel} role="status">Loading business information…</div>:q.isError?<div className={panel} role="alert">Business settings unavailable. Check that the V8 server update is deployed. <Button variant="outline" onClick={()=>q.refetch()}>Retry</Button></div>:<BusinessEditor key={p.id} userId={p.id} initial={q.data}/>}<ProfileEditor key={p.id+":profile"} profile={p}/><PasswordEditor/></div>;
}
function BusinessEditor({userId,initial}:{userId:string;initial:{businessName:string;businessDescription:string}}){
 const client=useQueryClient(),lock=useRef(false);
 const [name,setName]=useState(initial.businessName),[description,setDescription]=useState(initial.businessDescription),[busy,setBusy]=useState(false),[error,setError]=useState("");
 async function save(e:FormEvent){
  e.preventDefault();if(lock.current)return;setError("");
  const input=businessSchema.safeParse({businessName:name,businessDescription:description});
  if(!input.success){setError("Enter a business name (2–100 characters) and description (10–1000 characters). Use plain text.");return;}
  lock.current=true;setBusy(true);
  try{const data=await updateSellerBusiness(input.data);client.setQueryData(["private","seller-business",userId],data);setName(data.businessName);setDescription(data.businessDescription);toast.success("Business information updated");}
  catch(e){setError(e instanceof Error?e.message:"Could not update business information.");}
  finally{lock.current=false;setBusy(false);}
 }
 return <section className={panel}><h2 className="font-heading text-2xl font-bold">Business information</h2><p className="mb-5 mt-2 text-sm text-muted-foreground">Update business details without altering your original reviewed application or account approval.</p><form onSubmit={save} className="space-y-4"><label className={fieldClass}>Business name<Input required minLength={2} maxLength={100} disabled={busy} value={name} onChange={e=>setName(e.target.value)}/></label><label className={fieldClass}>Business description<textarea required minLength={10} maxLength={1000} rows={5} disabled={busy} className="w-full rounded-lg border bg-background p-3 text-sm" value={description} onChange={e=>setDescription(e.target.value)}/></label><FormError message={error}/><Button type="submit" disabled={busy}>{busy?"Saving…":"Save business details"}</Button></form></section>;
}
