import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { siteConfig } from "@/config/site";

export function AuthShell({ title, description, children }: { title: string; description: string; children: ReactNode }) {
  return <main className="mx-auto w-full max-w-[1240px] px-4 py-8 sm:px-8 lg:py-14">
    <div className="grid overflow-hidden rounded-3xl border border-border bg-card shadow-sm lg:grid-cols-[0.88fr_1.12fr]">
      <aside className="relative hidden min-h-[620px] overflow-hidden bg-[#35243f] text-white lg:block">
        <Image src="/images/zoorca/hero.jpg" alt="Zoorca fashion collection" width={900} height={1000}
          className="absolute inset-0 h-full w-full object-cover" sizes="(min-width:1024px) 44vw, 0px" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#24172e] via-[#35243f]/25 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 p-10">
          <Link href="/" aria-label="Zoorca home" className="mb-5 inline-flex items-center gap-3 rounded-lg bg-white px-3 py-2 text-[#70448b]">
            <Image src={siteConfig.brand.mark} alt="" width={36} height={26} className="h-auto w-9" />
            <span className="text-sm font-bold tracking-widest">ZOORCA</span>
          </Link>
          <h2 className="font-heading text-4xl font-semibold leading-tight">Style has a second story.</h2>
          <p className="mt-3 max-w-sm text-sm leading-relaxed text-white/90">Discover new and pre-owned fashion from our community of sellers.</p>
        </div>
      </aside>
      <section className="p-6 sm:p-10 lg:px-14 lg:py-12">
        <div className="mx-auto max-w-[460px]">
          <h1 className="font-heading text-3xl font-bold text-brand-plum sm:text-4xl">{title}</h1>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{description}</p>
          <div className="mt-7">{children}</div>
        </div>
      </section>
    </div>
  </main>;
}
