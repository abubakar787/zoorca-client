"use client";
import {useState} from "react";
import {useQuery} from "@tanstack/react-query";
import {Star,ShieldCheck} from "lucide-react";
import {Button} from "@/components/ui/button";
import {Pagination} from "@/components/commerce/commerce-ui";
import {getPublicReviews,getCommunityReviews} from "@/services/public-marketplace";
import {container} from "@/components/shared/styles";
import type {PublicReview} from "@/lib/public-marketplace-model";
function ReviewCard({review}:{review:PublicReview}){
 return <article className="space-y-3 rounded-2xl border bg-card p-5"><div className="flex flex-wrap items-center justify-between gap-2"><span className="flex items-center gap-1.5 text-xs font-semibold text-primary"><ShieldCheck className="size-4"/>{review.reviewerName}</span><span aria-label={review.rating+" out of 5 stars"} className="flex items-center gap-1 text-sm font-bold text-primary"><Star className="size-4 fill-current"/>{review.rating}/5</span></div><p className="whitespace-pre-wrap break-words text-sm leading-relaxed">{review.comment}</p></article>;
}
export function PublicReviewPanel({kind,id}:{kind:"listing"|"seller";id:string}){
 const [page,setPage]=useState(1);
 const q=useQuery({queryKey:["public","reviews",kind,id,page],queryFn:({signal})=>getPublicReviews(kind,id,page,signal),retry:false});
 return <section className="mt-10 space-y-4" aria-label="Verified buyer reviews"><h2 className="font-heading text-2xl font-bold">Verified buyer reviews</h2>
 {q.isPending?<div role="status" className="h-28 animate-pulse rounded-xl bg-muted motion-reduce:animate-none"/>:q.isError?<div role="alert" className="rounded-xl border bg-card p-4">Reviews are temporarily unavailable. <Button variant="outline" onClick={()=>q.refetch()}>Retry</Button></div>:<>
 <p className="text-sm text-muted-foreground">{q.data.summary.totalReviews?((q.data.summary.averageRating??0).toFixed(1)+"/5 · "+q.data.summary.totalReviews+" verified reviews"):"No verified buyer reviews yet."}</p>
 <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">{q.data.data.map(r=><ReviewCard key={r.id} review={r}/>)}</div>
 <Pagination page={page} totalPages={q.data.meta.totalPages} onChange={setPage}/>
 </>}
 </section>;
}
export function CommunityReviews(){
 const q=useQuery({queryKey:["public","community-reviews"],queryFn:({signal})=>getCommunityReviews(signal),retry:false});
 // Optional testimonials: don't display placeholders, fake reviews or a failed feed.
 if(!q.data?.data.length)return null;
 return <section className={container+" py-10 md:py-14"}><h2 className="font-heading text-3xl font-bold text-brand-plum">From our community</h2><div className="mt-6 grid gap-4 md:grid-cols-3">{q.data.data.map(r=><ReviewCard key={r.id} review={r}/>)}</div></section>;
}
