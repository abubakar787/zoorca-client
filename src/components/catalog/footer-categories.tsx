"use client";
import Link from "next/link";
import {useQuery} from "@tanstack/react-query";
import {getPublicCategories} from "@/services/public-marketplace";
import {categoryPath,orderedCategories} from "@/lib/public-marketplace-model";
export function FooterCategories(){
 const q=useQuery({queryKey:["public","categories",1],queryFn:({signal})=>getPublicCategories(1,signal)});
 return <ul className="space-y-2 text-sm text-white/85">{orderedCategories(q.data?.data??[]).slice(0,8).map(c=><li key={c.id}><Link href={categoryPath(c.slug)} className="hover:underline">{c.name}</Link></li>)}<li><Link href="/categories" className="hover:underline">All categories</Link></li></ul>;
}
