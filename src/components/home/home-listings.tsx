"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { motion, useReducedMotion } from "motion/react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getListings } from "@/services/storefront";
import { container, secondaryLink } from "@/components/shared/styles";
import { ProductCard, ProductSkeleton } from "@/components/products/product-card";

// Native scroll snap supports touch, mouse wheel/trackpad and keyboard; no extra slider library.
const arrow = "grid size-10 shrink-0 place-items-center rounded-full border bg-card text-primary hover:bg-accent disabled:opacity-35 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-ring";
export function HomeListings({ featured = false }: { featured?: boolean }) {
  const { data, isPending, isError, refetch } = useQuery({
    queryKey: ["public", "home-listings", featured],
    queryFn: ({ signal }) => getListings(new URLSearchParams({ limit: "12", sort: "newest" }), featured, signal),
  });
  const reduceMotion = useReducedMotion();
  const track = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ left: false, right: false });
  const update = useCallback(() => {
    const el = track.current;
    if (!el) return;
    setEdges({ left: el.scrollLeft > 3, right: el.scrollLeft + el.clientWidth < el.scrollWidth - 3 });
  }, []);
  useEffect(() => {
    const el = track.current;
    if (!el) return;
    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, [data, update]);
  const move = (direction: number) => {
    const el = track.current;
    if (!el) return;
    // Scroll by approximately one visible group; CSS snaps to the nearest card.
    el.scrollBy({ left: direction * el.clientWidth * 0.9, behavior: reduceMotion ? "auto" : "smooth" });
  };
  const headingId = featured ? "featured-heading" : "arrivals-heading";
  const trackId = featured ? "featured-track" : "arrivals-track";
  return <section className={`${container} py-10 md:py-14`} aria-labelledby={headingId}>
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h2 id={headingId} className="font-heading text-2xl font-bold text-brand-plum md:text-3xl">{featured ? "Featured listings" : "New arrivals"}</h2>
        <p className="mt-2 text-sm text-muted-foreground">{featured ? "Fresh finds from approved sellers. Shop new or pre-owned." : "Recently approved products. Browse what's just been listed."}</p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {!!data?.data.length && <div className="flex gap-2">
          <button type="button" className={arrow} aria-label="Previous products" aria-controls={trackId} disabled={!edges.left} onClick={()=>move(-1)}><ChevronLeft className="size-5"/></button>
          <button type="button" className={arrow} aria-label="Next products" aria-controls={trackId} disabled={!edges.right} onClick={()=>move(1)}><ChevronRight className="size-5"/></button>
        </div>}
        <Link href={featured ? "/listings?featured=true" : "/listings"} className={secondaryLink}>View all</Link>
      </div>
    </div>
    {isError ? <div role="alert" className="rounded-xl border bg-card p-6 text-sm text-muted-foreground">We could not load listings. <Button className="ml-2" variant="outline" onClick={() => refetch()}>Retry</Button></div>
      : isPending ? <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5" aria-label="Loading products">{Array.from({ length: 5 }, (_, i) => <ProductSkeleton key={i} />)}</div>
      : !data?.data.length ? <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border bg-card p-6 text-muted-foreground"><p role="status">{featured ? "No featured products are available yet." : "No public listings yet. Approved seller products will appear here."}</p><Link href={featured ? "/listings" : "/become-seller"} className={secondaryLink}>{featured ? "Browse all products" : "Start selling"}</Link></div>
      : <div id={trackId} ref={track} onScroll={update} tabIndex={0} aria-label={featured ? "Featured products carousel" : "New products carousel"}
          onKeyDown={event=> {if(event.target!==event.currentTarget)return; if(event.key==="ArrowRight"||event.key==="ArrowLeft"){event.preventDefault();move(event.key==="ArrowRight"?1:-1);}}}
          className="flex min-w-0 snap-x snap-mandatory gap-3 overflow-x-auto overscroll-x-contain pb-4 pt-2 scroll-px-1 focus-visible:outline-2 focus-visible:outline-ring sm:gap-4">
        {data.data.map((item,index) => <motion.div key={item.id}
          initial={reduceMotion ? false : { opacity: 0.65, y: 9 }}
          whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: reduceMotion ? 0 : 0.32, delay: reduceMotion ? 0 : Math.min(index,4)*0.04 }}
          className="w-[calc((100%_-_0.75rem)/2)] min-w-0 shrink-0 snap-start sm:w-[calc((100%_-_2rem)/3)] lg:w-[calc((100%_-_3rem)/4)] xl:w-[calc((100%_-_4rem)/5)]">
          <ProductCard listing={item} />
        </motion.div>)}
      </div>}
  </section>;
}
