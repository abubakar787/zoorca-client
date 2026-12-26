"use client";
import Link from "next/link";
import { usePublicCategories } from "@/hooks/use-public-categories";
import {categoryPath,orderedCategories} from "@/lib/public-marketplace-model";
export function FooterCategories(){
 const q=usePublicCategories();
 return <ul className="space-y-2 text-sm text-white/85">{orderedCategories(q.data?.data??[]).slice(0,8).map(c=><li key={c.id}><Link href={categoryPath(c.slug)} className="hover:underline">{c.name}</Link></li>)}<li><Link href="/categories" className="hover:underline">All categories</Link></li></ul>;
}
