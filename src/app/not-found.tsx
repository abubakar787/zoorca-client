import Link from "next/link";
import { ArrowLeft, Phone, SearchX, ShoppingBag } from "lucide-react";
import { container, primaryLink, secondaryLink } from "@/components/shared/styles";
import { siteConfig, supportLinks } from "@/config/site";

export default function NotFound() {
  return (
    <main className={`${container} py-10 sm:py-16 lg:py-20`}>
      <section className="mx-auto grid max-w-4xl overflow-hidden rounded-3xl border bg-card shadow-sm md:grid-cols-[.85fr_1.15fr]" aria-labelledby="not-found-heading">
        <div className="relative grid min-h-[200px] place-items-center overflow-hidden bg-accent p-7 md:min-h-[340px]">
          <div className="absolute inset-5 rounded-full border border-primary/15" aria-hidden="true" />
          <div className="absolute inset-11 rounded-full border border-primary/10" aria-hidden="true" />
          <div className="relative flex flex-col items-center gap-1">
            <span className="grid size-14 place-items-center rounded-full bg-card text-primary shadow-sm"><SearchX className="size-7" aria-hidden="true" /></span>
            <p className="font-heading text-7xl font-bold leading-none tracking-tight text-primary sm:text-8xl">404</p>
            <p className="text-sm font-semibold text-primary">ZOORCA</p>
          </div>
        </div>
        <div className="flex flex-col justify-center p-6 sm:p-10">
          <h1 id="not-found-heading" className="font-heading text-3xl font-bold text-brand-plum sm:text-4xl">Page not found.</h1>
          <p className="mt-3 max-w-lg text-sm leading-relaxed text-muted-foreground sm:text-base">This page may have moved, expired or been removed. Find your next favourite piece in the Zoorca collection.</p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link href="/" className={primaryLink}><ArrowLeft className="size-4" aria-hidden="true" />Back to home</Link>
            <Link href="/listings" className={secondaryLink}><ShoppingBag className="size-4" aria-hidden="true" />Browse listings</Link>
          </div>
          <p className="mt-6 border-t pt-4 text-sm text-muted-foreground">Still need help? <a href={supportLinks.call} className="inline-flex items-center gap-1 font-semibold text-primary underline underline-offset-4"><Phone className="size-3.5" aria-hidden="true" />{siteConfig.support.phone}</a></p>
        </div>
      </section>
    </main>
  );
}
