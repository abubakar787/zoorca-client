"use client";

import { conditionLabel } from "@/lib/listing-condition";
import Image from "next/image";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import {PublicReviewPanel} from "@/components/catalog/public-review-panel";
import {publicSellerId,sellerPath} from "@/lib/public-marketplace-model";
import {recordPublicView} from "@/services/public-marketplace";
import { Button } from "@/components/ui/button";
import { container, primaryLink, secondaryLink } from "@/components/shared/styles";
import { getListing, formatPrice } from "@/services/storefront";
import { productImageUrl } from "./product-card";
import { supportLinks } from "@/config/site";
import type { Listing } from "@/types/catalog";
import { ProductShare } from "./product-share";
import { PurchaseActions } from "@/components/commerce/purchase-actions";

export function ListingDetail({ initialListing, shareUrl }: { initialListing?: Listing; shareUrl: string }) {
  const { id } = useParams<{ id: string }>();
  const [active, setActive] = useState(0);
  const query = useQuery({ queryKey: ["public", "listing", id], queryFn: ({ signal }) => getListing(id, signal), enabled: /^[a-f0-9]{24}$/i.test(id ?? ""), initialData: initialListing ? { success: true as const, data: initialListing } : undefined });
  const counted=useRef<string|null>(null);
  const currentId=query.data?.data.id;
  useEffect(()=>{if(currentId&&counted.current!==currentId){counted.current=currentId;void recordPublicView(currentId).catch(()=>{});}},[currentId]);
  if (!/^[a-f0-9]{24}$/i.test(id ?? "")) return <main className={`${container} py-16`}>Listing not found. <Link href="/listings" className={secondaryLink}>Browse products</Link></main>;
  if (query.isPending) return <main className={`${container} py-16`} aria-label="Loading listing">Loading product…</main>;
  if (query.isError) return <main className={`${container} py-16`}>This listing could not be loaded. <Button variant="outline" onClick={() => query.refetch()}>Retry</Button> <Link href="/listings" className={secondaryLink}>Browse products</Link></main>;
  const item = query.data.data;
  const images = item.images.map(productImageUrl).filter((url): url is string => !!url);
  const image = images[active] ?? images[0];
  return <main className={`${container} py-12`}>
    <Link href="/listings" className="text-sm text-primary hover:underline">← Back to listings</Link>
    <div className="mt-6 grid gap-8 md:grid-cols-2 lg:gap-14">
      <div>
        <div className="group relative overflow-hidden rounded-2xl bg-muted" style={{ aspectRatio: "1 / 1" }}>
          {image ? <Image src={image} alt={item.title} width={900} height={900} unoptimized sizes="(max-width:768px) 100vw, 50vw" style={{ width: "100%", height: "100%" }} className="object-contain transition-transform duration-500 group-hover:scale-125 motion-reduce:transform-none" /> : <p className="grid h-full place-items-center text-muted-foreground">No product image</p>}
        </div>
        <div className="mt-3 flex flex-wrap gap-2">{images.map((url, index) => <button key={index} type="button" aria-label={`View product image ${index + 1}`} aria-pressed={active === index} onClick={() => setActive(index)} className={`relative size-16 overflow-hidden rounded-lg border-2 ${active === index ? "border-primary" : "border-transparent"}`}><Image src={url} alt="" width={64} height={64} unoptimized sizes="64px" style={{ width: "100%", height: "100%" }} className="object-contain" /></button>)}</div>
      </div>
      <div className="space-y-5">
        <p className="text-sm text-primary">{item.category} · {conditionLabel(item.condition)}</p>
        <h1 className="font-heading text-3xl font-bold text-brand-plum md:text-4xl">{item.title}</h1>
        <p className="text-3xl font-bold text-primary">{formatPrice(item.price, item.currency)}</p>
        <p className="whitespace-pre-wrap leading-relaxed text-muted-foreground">{item.description}</p>
        <div className="space-y-2 border-y py-4 text-sm">
          <p><strong>Location:</strong> {item.location}</p><p><strong>Seller:</strong> {item.seller&&publicSellerId.safeParse(item.seller.id).success?<Link className="font-semibold text-primary hover:underline" href={sellerPath(item.seller.id)}>{item.seller.name} ↗</Link>:item.seller?.name??"Approved seller"}</p>
          {!!item.sizes?.length && <p><strong>Sizes:</strong> {item.sizes.join(", ")}</p>}
          {!!item.colors?.length && <p><strong>Colors:</strong> {item.colors.join(", ")}</p>}
        </div>
        <PurchaseActions key={"purchase-" + item.id} item={item} />
        <a href={supportLinks.whatsapp + "?text=" + encodeURIComponent("I am interested in " + item.title)} target="_blank" rel="noopener noreferrer" className={primaryLink}>Ask on WhatsApp</a>
        <ProductShare key={"share-" + item.id} url={shareUrl} title={item.title} />
      </div>
    </div>
    <PublicReviewPanel key={item.id} kind="listing" id={item.id}/>
  </main>;
}
