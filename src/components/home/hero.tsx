"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useQueries } from "@tanstack/react-query";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ArrowUpRight, ChevronLeft, ChevronRight, ImageOff, Pause, Play, ShoppingBag } from "lucide-react";
import { collections } from "@/config/navigation";
import { getListings, formatPrice } from "@/services/storefront";
import { container, primaryLink, secondaryLink } from "@/components/shared/styles";
import { buildHeroSlides, heroContentKey, type HeroSlide } from "./hero-slides";

const SLIDE_MS = 5000;
const REFRESH_MS = 90_000;
const control = "inline-flex size-9 shrink-0 items-center justify-center rounded-full border border-primary/25 bg-card text-primary hover:bg-primary hover:text-primary-foreground focus-visible:outline-2 focus-visible:outline-ring";

// A deliberate rotation of editorial transitions. No randomness, heavy physics,
// or animation-specific dependencies; every slide settles into the same layout.
const photoMotion = [
  { opacity: 0, x: 38, y: 0, scale: 0.97, rotate: 0 },
  { opacity: 0, x: 0, y: 26, scale: 0.96, rotate: 0 },
  { opacity: 0, x: 0, y: 0, scale: 0.88, rotate: -2 },
  { opacity: 0, x: -38, y: 0, scale: 0.97, rotate: 0 },
  { opacity: 0, x: 14, y: -18, scale: 1.045, rotate: 1.5 },
];
const photoEnd = { opacity: 1, x: 0, y: 0, scale: 1, rotate: 0 };

function safePrice(price: number, currency: string) {
  try { return formatPrice(price, currency); }
  catch { return `${price.toLocaleString("en-BD")} ${currency}`; }
}

/** Render the product's real media without cropping or substituting other items. */
function HeroPhoto({ slide }: { slide: HeroSlide }) {
  const [failed, setFailed] = useState(false);
  return (
    <div className="relative isolate h-[clamp(170px,43vw,230px)] w-full min-w-0 overflow-hidden rounded-xl border border-primary/10 bg-card/90 shadow-sm md:h-[clamp(220px,23vw,310px)]">
      {failed ? (
        <div className="absolute inset-0 grid place-content-center gap-2 text-center text-xs text-muted-foreground" role="status">
          <ImageOff className="mx-auto size-8" aria-hidden="true" />
          Product image unavailable
        </div>
      ) : (
        <Image src={slide.image} alt={slide.kind === "product" ? slide.title : `${slide.category.name} collection`}
          fill unoptimized={slide.kind === "product"}
          sizes="(max-width: 767px) 94vw, (max-width: 1439px) 53vw, 720px"
          className={slide.kind === "product" ? "object-contain p-2 sm:p-3" : "object-cover"}
          onError={() => setFailed(true)} loading="eager" />
      )}
    </div>
  );
}

/** Keep one data-driven hero slide per category, then a second round of new posts. */
export function Hero() {
  const reduceMotion = useReducedMotion();
  const sectionRef = useRef<HTMLElement | null>(null);
  const queries = useQueries({
    queries: collections.map(category => ({
      queryKey: ["public", "hero-latest", category.slug],
      queryFn: ({ signal }: { signal: AbortSignal }) => getListings(
        new URLSearchParams({ category: category.slug, sort: "newest", limit: "6" }), false, signal
      ),
      staleTime: 60_000,
      refetchInterval: REFRESH_MS,
      refetchIntervalInBackground: false,
      retry: 1,
    })),
  });
  const slides = buildHeroSlides(queries.map(q => q.data?.data ?? []));
  const [slotKey, setSlotKey] = useState("footwear:0");
  const [paused, setPaused] = useState(false);
  const [stageHovered, setStageHovered] = useState(false);
  const [stageFocused, setStageFocused] = useState(false);
  const [visible, setVisible] = useState(true);
  const [onScreen, setOnScreen] = useState(true);
  // Manual controls restart the countdown; they no longer permanently pause.
  const [turn, setTurn] = useState(0);
  const activeIndex = Math.max(0, slides.findIndex(slide => slide.key === slotKey));
  const slide = slides[activeIndex]!;
  const nextKey = slides[(activeIndex + 1) % slides.length]!.key;
  const contentKey = heroContentKey(slide);
  const animation = photoMotion[activeIndex % photoMotion.length]!;
  const rotating = !reduceMotion && !paused && !stageHovered && !stageFocused && visible && onScreen;

  // Stop off-screen/hidden slides to reduce CPU and network work.
  useEffect(() => {
    const update = () => setVisible(document.visibilityState === "visible");
    document.addEventListener("visibilitychange", update);
    const el = sectionRef.current;
    const observer = el && typeof IntersectionObserver !== "undefined"
      ? new IntersectionObserver(([entry]) => setOnScreen(!!entry?.isIntersecting), { threshold: 0.15 })
      : null;
    if (el && observer) observer.observe(el);
    return () => {
      document.removeEventListener("visibilitychange", update);
      observer?.disconnect();
    };
  }, []);
  useEffect(() => {
    if (!rotating) return;
    const timer = window.setTimeout(() => setSlotKey(nextKey), SLIDE_MS);
    return () => window.clearTimeout(timer);
  }, [rotating, nextKey, contentKey, turn]);

  const select = (key: string) => {
    setSlotKey(key);
    setTurn(value => value + 1);
  };
  const move = (direction: number) => select(slides[(activeIndex + direction + slides.length) % slides.length]!.key);
  const allRequestsFailed = queries.every(query => query.isError && !query.data);

  return (
    <section ref={sectionRef} aria-label="Latest products by category" aria-roledescription="carousel"
      className="relative isolate overflow-hidden border-b border-primary/10 bg-secondary">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_90%_0%,var(--primary)_0%,transparent_70%)] opacity-[.07]" />
      <div className={`${container} py-4 sm:py-5 lg:py-6`}>
        {/* Categories and browse link share a compact row, instead of stacking
            extra large labels above the product. */}
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 sm:mb-4">
          <div className="flex min-w-0 flex-wrap items-center gap-1.5" role="group" aria-label="Choose a category slide">
            {collections.map(category => {
              const selected = slide.category.slug === category.slug;
              return (
                <button key={category.slug} type="button" onClick={() => select(`${category.slug}:0`)}
                  aria-pressed={selected}
                  className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-ring ${selected ? "border-primary bg-primary text-primary-foreground" : "border-primary/20 bg-card/80 text-primary hover:bg-accent"}`}>
                  {category.name}
                </button>
              );
            })}
          </div>
          <Link href="/listings" className="inline-flex items-center gap-1.5 whitespace-nowrap text-xs font-semibold text-primary hover:underline sm:text-sm">
            Browse all <ArrowUpRight className="size-3.5" aria-hidden="true" />
          </Link>
        </div>

        {/* Pause only for interaction with changing media/content. The stable
            category and arrow buttons don't stop automatic rotation indefinitely. */}
        <div aria-live={rotating ? "off" : "polite"} className="min-w-0"
          onMouseEnter={() => setStageHovered(true)} onMouseLeave={() => setStageHovered(false)}
          onFocusCapture={() => setStageFocused(true)} onBlurCapture={event => {
            if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setStageFocused(false);
          }}>
          <AnimatePresence mode="wait" initial={false}>
            <motion.div key={contentKey} role="group" aria-roledescription="slide"
              aria-label={`${activeIndex + 1} of ${slides.length}, ${slide.category.name}`}
              initial={reduceMotion ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={reduceMotion ? { opacity: 1 } : { opacity: 0 }}
              transition={{ duration: reduceMotion ? 0 : 0.18 }}
              className="grid min-w-0 items-center gap-3 md:grid-cols-[0.9fr_1.1fr] md:gap-8 lg:gap-12">
              <motion.div
                initial={reduceMotion ? false : { opacity: 0, x: activeIndex % 2 === 0 ? -16 : 16, y: activeIndex % 3 === 0 ? 8 : 0 }}
                animate={{ opacity: 1, x: 0, y: 0 }}
                transition={{ duration: reduceMotion ? 0 : 0.42, ease: "easeOut" }}
                className="order-2 min-w-0 space-y-2.5 md:order-1 md:py-2">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-medium text-primary">
                  {slide.kind === "product" && <span>{slide.condition === "new" ? "New condition" : "Pre-owned"}</span>}
                  {slide.kind === "product" && slide.demo && <span className="rounded-full border border-primary/20 bg-card px-2 py-0.5">Demo listing</span>}
                </div>
                <h1 title={slide.title} className="line-clamp-2 break-words font-heading text-[clamp(1.7rem,3.15vw,3rem)] font-bold leading-[1.12] tracking-tight text-brand-plum">{slide.title}</h1>
                {slide.kind === "product" ? (
                  <>
                    <div className="flex flex-wrap items-baseline gap-2">
                      <p className="text-xl font-bold text-primary sm:text-2xl">{safePrice(slide.price, slide.currency)}</p>
                      {slide.demo && <span className="text-xs text-muted-foreground">Sample price</span>}
                    </div>
                    {slide.seller && <p className="line-clamp-1 text-xs text-muted-foreground">Listed by {slide.seller}</p>}
                    {slide.demo && <p className="text-xs text-muted-foreground">Demonstration only; not real inventory.</p>}
                  </>
                ) : (
                  <p className="max-w-lg text-sm leading-relaxed text-muted-foreground sm:text-base">{slide.description}</p>
                )}
                <div className="flex flex-wrap gap-2 pt-1">
                  {slide.kind === "product" && <Link href={slide.orderHref} className={primaryLink}>
                    <ShoppingBag className="size-4" aria-hidden="true" /> {slide.demo ? "Order Now (Demo)" : "Order Now"}
                  </Link>}
                  <Link href={slide.categoryHref} className={slide.kind === "product" ? secondaryLink : primaryLink}>
                    Browse Category <ArrowUpRight className="size-4" aria-hidden="true" />
                  </Link>
                </div>
              </motion.div>
              <motion.div initial={reduceMotion ? false : animation} animate={photoEnd}
                transition={{ duration: reduceMotion ? 0 : 0.68, ease: [0.2, 0.75, 0.25, 1] }}
                className="order-1 min-w-0 md:order-2">
                <HeroPhoto key={contentKey + ":" + slide.image} slide={slide} />
              </motion.div>
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Controls remain stationary while the product content animates. */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1" role="group" aria-label="Slide indicators">
            {slides.map((item, i) => (
              <button key={item.key} type="button" onClick={() => select(item.key)}
                aria-label={`Show slide ${i + 1}, ${item.category.name}`}
                aria-current={item.key === slide.key ? "true" : undefined}
                className="inline-flex min-h-9 items-center px-1 focus-visible:outline-2 focus-visible:outline-ring">
                <span className={`h-1.5 rounded-full transition-all ${item.key === slide.key ? "w-6 bg-primary" : "w-2.5 bg-primary/25"}`} />
              </button>
            ))}
          </div>
          <div className="flex items-center gap-1.5">
            <span className="mr-1 text-xs font-medium tabular-nums text-muted-foreground">{activeIndex + 1} / {slides.length}</span>
            <button className={control} type="button" onClick={() => move(-1)} aria-label="Previous product slide"><ChevronLeft className="size-4" /></button>
            {!reduceMotion && <button className={control} type="button" onClick={() => setPaused(value => !value)}
              aria-label={paused ? "Resume slideshow" : "Pause slideshow"}>
              {paused ? <Play className="size-3.5" /> : <Pause className="size-3.5" />}
            </button>}
            <button className={control} type="button" onClick={() => move(1)} aria-label="Next product slide"><ChevronRight className="size-4" /></button>
          </div>
        </div>
        {!reduceMotion && <div aria-hidden="true" className="mt-1.5 h-0.5 overflow-hidden rounded-full bg-primary/10">
          {rotating && <motion.div key={contentKey + ":" + turn} className="h-full origin-left bg-primary/75"
            initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ duration: SLIDE_MS / 1000, ease: "linear" }} />}
        </div>}
        {allRequestsFailed && <p role="status" className="mt-2 text-xs text-muted-foreground">Latest listings are temporarily unavailable. Browse the collections above.</p>}
      </div>
    </section>
  );
}
