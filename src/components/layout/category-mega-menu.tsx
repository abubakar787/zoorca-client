"use client";

import Link from "next/link";
import { motion } from "motion/react";
import { ArrowRight, ChevronDown } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import {useQuery} from "@tanstack/react-query";
import {getPublicCategories} from "@/services/public-marketplace";
import {categoryPath,orderedCategories} from "@/lib/public-marketplace-model";
import {CategoryPicture} from "@/components/catalog/category-picture";

/**
 * Desktop category disclosure with mouse hover, click, outside press, and
 * keyboard support. Normal links keep native Tab/Shift+Tab navigation.
 * No duplicated category data or extra dependencies.
 */
export function CategoryMegaMenu({ active }: { active: boolean }) {
  const q=useQuery({queryKey:["public","categories",1],queryFn:({signal})=>getPublicCategories(1,signal)});
  const categories=orderedCategories(q.data?.data??[]).slice(0,6);
  const [open, setOpen] = useState(false);
  const [pinned, setPinned] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuId = useId();

  useEffect(() => {
    if (!open) return;
    const outside = (event: PointerEvent) => {
      if (event.target instanceof Node && !rootRef.current?.contains(event.target)) {
        setOpen(false);
        setPinned(false);
      }
    };
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, [open]);

  function close() {
    setOpen(false);
    setPinned(false);
  }

  return (
    <div ref={rootRef} className="relative"
      onPointerEnter={event => { if (event.pointerType === "mouse") setOpen(true); }}
      onPointerLeave={event => {
        if (event.pointerType === "mouse" && !pinned && !rootRef.current?.contains(document.activeElement)) close();
      }}
      onBlur={event => {
        // Close when keyboard focus moves outside the disclosure.
        if (!(event.relatedTarget instanceof Node) || !event.currentTarget.contains(event.relatedTarget)) close();
      }}
      onKeyDown={event => {
        if (event.key === "Escape" && open) {
          event.preventDefault();
          close();
          buttonRef.current?.focus();
        }
      }}>
      <button ref={buttonRef} type="button" aria-expanded={open} aria-controls={open ? menuId : undefined}
        className={`inline-flex items-center gap-1 whitespace-nowrap rounded-md py-2 font-medium outline-offset-4 transition-colors focus-visible:outline-2 focus-visible:outline-ring ${active || open ? "text-primary" : "text-foreground hover:text-primary"}`}
        onClick={() => {
          // A first click pins the hover-opened menu; a second click closes it.
          if (pinned) close();
          else { setOpen(true); setPinned(true); }
        }}>
        Categories <ChevronDown aria-hidden="true" className={`size-4 transition-transform motion-reduce:transition-none ${open ? "rotate-180" : ""}`} />
      </button>

      {open && (
        <div className="absolute right-0 top-full z-50 w-[min(620px,calc(100vw-2rem))] pt-3">
          <motion.div id={menuId} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.15 }}
            className="overflow-hidden rounded-2xl border border-border bg-card text-card-foreground shadow-2xl">
            <div className="px-5 pt-5 pb-3">
              <h2 className="font-heading text-2xl font-semibold text-brand-plum">Shop by category</h2>
            </div>
            <div className="grid grid-cols-3 gap-4 px-5 pb-5">
              {!categories.length&&<p className="col-span-3 text-sm text-muted-foreground">{q.isPending?"Loading categories…":q.isError?"Categories temporarily unavailable.":"No active categories."}</p>}
              {categories.map(item => (
                <Link key={item.slug} href={categoryPath(item.slug)} onClick={close}
                  className="group min-w-0 rounded-xl focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-4">
                  <div className="relative aspect-[1.7] overflow-hidden rounded-lg bg-muted">
                    <CategoryPicture category={item} sizes="200px"/>
                  </div>
                  <span className="mt-2 block truncate text-sm font-semibold group-hover:text-primary">{item.name}</span>
                </Link>
              ))}
            </div>
            <Link href="/categories" onClick={close} className="flex items-center justify-between border-t bg-secondary px-5 py-4 font-semibold text-primary hover:underline focus-visible:outline-2 focus-visible:outline-ring">
              View all categories <ArrowRight aria-hidden="true" className="size-4" />
            </Link>
          </motion.div>
        </div>
      )}
    </div>
  );
}

/** Mobile: native disclosure is usable by touch and keyboard without hover. */
export function MobileCategoryMenu({ onNavigate }: { onNavigate: () => void }) {
  const q=useQuery({queryKey:["public","categories",1],queryFn:({signal})=>getPublicCategories(1,signal)});
  const categories=orderedCategories(q.data?.data??[]).slice(0,8);
  return (
    <details className="group rounded-lg border border-transparent open:border-border open:bg-card">
      <summary className="flex cursor-pointer list-none items-center justify-between rounded-lg px-3 py-2.5 font-medium hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring [&::-webkit-details-marker]:hidden">
        Categories <ChevronDown aria-hidden="true" className="size-4 transition-transform group-open:rotate-180 motion-reduce:transition-none" />
      </summary>
      <div className="space-y-1 border-t p-2">
        {categories.map(item => (
          <Link key={item.slug} href={categoryPath(item.slug)} onClick={onNavigate}
            className="flex items-center gap-3 rounded-lg p-2 text-sm font-medium hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring">
            <div className="relative h-10 w-14 shrink-0 overflow-hidden rounded-md bg-muted">
              <CategoryPicture category={item} sizes="56px"/>
            </div>
            {item.name}
          </Link>
        ))}
        <Link href="/categories" onClick={onNavigate} className="flex items-center justify-between rounded-lg p-3 text-sm font-semibold text-primary hover:bg-accent">
          View all categories <ArrowRight aria-hidden="true" className="size-4" />
        </Link>
      </div>
    </details>
  );
}
