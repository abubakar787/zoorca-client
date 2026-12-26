"use client";
import Link from "next/link";
import {useState} from "react";
import {useQuery} from "@tanstack/react-query";
import {Button} from "@/components/ui/button";
import {container,secondaryLink} from "@/components/shared/styles";
import {getPublicCategories} from "@/services/public-marketplace";
import {categoryPath,orderedCategories} from "@/lib/public-marketplace-model";
import {CategoryPicture} from "@/components/catalog/category-picture";
import {Pagination} from "@/components/commerce/commerce-ui";

export function CategoryGrid({showHeading=true}:{showHeading?:boolean}){
 const [page,setPage]=useState(1);
 const q=useQuery({queryKey:["public","categories",page],queryFn:({signal})=>getPublicCategories(page,signal)});
 const categories=orderedCategories(q.data?.data??[]);
 const visible=showHeading?categories.slice(0,5):categories;
 return <section className={container+" py-10 md:py-14"}>
  {showHeading&&<div className="mb-6 flex flex-wrap items-end justify-between gap-3"><div><h2 className="font-heading text-3xl font-bold text-brand-plum">Shop by category</h2><p className="mt-2 text-sm text-muted-foreground">Find a style that feels like you.</p></div><Link href="/categories" className={secondaryLink}>View all</Link></div>}
  {q.isPending?<div role="status" aria-label="Loading categories" className="grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-5">{Array.from({length:5},(_,i)=><div key={i} className="aspect-[1.6] animate-pulse rounded-xl bg-muted motion-reduce:animate-none"/>)}</div>:q.isError?<div role="alert" className="rounded-xl border bg-card p-5">Categories are temporarily unavailable. <Button variant="outline" onClick={()=>q.refetch()}>Retry</Button></div>:visible.length===0?<p className="rounded-xl border bg-card p-5 text-muted-foreground">No active categories on this page.</p>:<div className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 xl:grid-cols-5">{visible.map(category=><Link key={category.id} href={categoryPath(category.slug)} className="group flex min-w-0 flex-col"><div className="relative aspect-[1.86] overflow-hidden rounded-xl bg-muted"><CategoryPicture category={category}/></div><h3 className="mt-3 font-semibold group-hover:text-primary">{category.name}</h3>{!showHeading&&category.description&&<p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{category.description}</p>}</Link>)}</div>}
  {!showHeading&&q.data&&<Pagination page={page} totalPages={q.data.meta.totalPages} onChange={setPage}/>}
 </section>;
}
