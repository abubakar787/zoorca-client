"use client";
import Link from "next/link";
import {useState} from "react";
import {useQuery} from "@tanstack/react-query";
import {container,secondaryLink} from "@/components/shared/styles";
import {Button} from "@/components/ui/button";
import {getPublicCategory,getPublicStore} from "@/services/public-marketplace";
import {getListings} from "@/services/storefront";
import {publicSlug,publicSellerId} from "@/lib/public-marketplace-model";
import {ProductCard,ProductSkeleton} from "@/components/products/product-card";
import {Pagination} from "@/components/commerce/commerce-ui";
import {PublicReviewPanel} from "./public-review-panel";
import {CategoryPicture} from "./category-picture";
import type {ListingsResponse} from "@/types/catalog";
function Loading(){return <div role="status" aria-label="Loading collection" className="grid grid-cols-2 gap-4 lg:grid-cols-4">{Array.from({length:4},(_,i)=><ProductSkeleton key={i}/>)}</div>}
function Products({data,page,onPage}:{data:Pick<ListingsResponse,"data"|"meta">;page:number;onPage:(p:number)=>void}){
 return <><p className="mb-4 text-sm text-muted-foreground">{data.meta.total} listings</p>{data.data.length?<div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 sm:gap-5">{data.data.map(l=><ProductCard key={l.id} listing={l}/>)}</div>:<p className="rounded-xl border bg-card p-8 text-muted-foreground">No available listings on this page.</p>}<Pagination page={page} totalPages={data.meta.totalPages} onChange={onPage}/></>;
}
export function CategoryCatalog({slug}:{slug:string}){
 const [page,setPage]=useState(1);
 const valid=publicSlug.safeParse(slug).success;
 const c=useQuery({queryKey:["public","category",slug],queryFn:({signal})=>getPublicCategory(slug,signal),enabled:valid,retry:false});
 const l=useQuery({queryKey:["public","category-listings",slug,page],queryFn:({signal})=>getListings(new URLSearchParams({category:slug,page:String(page),limit:"12"}),false,signal),enabled:c.isSuccess,retry:false});
 return <main className={container+" min-h-[55vh] py-10"}><Link href="/categories" className="text-sm text-primary hover:underline">← All categories</Link>
 {!valid?<p className="mt-5">Invalid category.</p>:c.isPending?<div role="status" className="mt-6 h-48 animate-pulse rounded-2xl bg-muted motion-reduce:animate-none"/>:c.isError?<div className="mt-5 rounded-xl border bg-card p-5" role="alert">This category is unavailable. <Button variant="outline" onClick={()=>c.refetch()}>Retry</Button></div>:<>
 <div className="my-6 grid overflow-hidden rounded-2xl border bg-secondary md:grid-cols-[1.5fr_1fr]"><div className="space-y-4 self-center p-6 md:p-9"><h1 className="font-heading text-3xl font-bold text-brand-plum sm:text-4xl">{c.data.data.name}</h1>{c.data.data.description&&<p className="text-muted-foreground">{c.data.data.description}</p>}<Link href={"/listings?category="+encodeURIComponent(slug)} className={secondaryLink}>Browse with filters</Link></div><div className="relative min-h-48"><CategoryPicture category={c.data.data} sizes="(max-width:768px) 100vw, 40vw"/></div></div>
 {l.isPending?<Loading/>:l.isError?<div role="alert" className="rounded-xl border p-5">Could not load listings. <Button variant="outline" onClick={()=>l.refetch()}>Retry</Button></div>:<Products data={l.data} page={page} onPage={setPage}/>}
 </>}
 </main>;
}
export function SellerCatalog({id}:{id:string}){
 const [page,setPage]=useState(1);
 const valid=publicSellerId.safeParse(id).success;
 const q=useQuery({queryKey:["public","seller-store",id,page],queryFn:({signal})=>getPublicStore(id,page,signal),enabled:valid,retry:false});
 return <main className={container+" min-h-[55vh] py-10"}><Link href="/listings" className="text-sm text-primary hover:underline">← Explore listings</Link>
 {!valid?<p className="mt-5">Invalid seller.</p>:q.isPending?<div className="mt-5"><Loading/></div>:q.isError?<div role="alert" className="mt-5 rounded-xl border bg-card p-5">This seller store is unavailable. <Button variant="outline" onClick={()=>q.refetch()}>Retry</Button></div>:<>
 <section className="my-6 rounded-2xl border bg-secondary p-7"><p className="text-sm font-semibold text-primary">Approved seller</p><h1 className="mt-2 font-heading text-4xl font-bold text-brand-plum">{q.data.seller.name}</h1></section><Products data={q.data} page={page} onPage={setPage}/><PublicReviewPanel key={id} kind="seller" id={id}/>
 </>}
 </main>;
}
