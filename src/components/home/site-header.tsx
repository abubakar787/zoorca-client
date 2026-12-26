"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, Search, X, Phone, MapPin } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { siteConfig, supportLinks } from "@/config/site";
import { navigation } from "@/config/navigation";
import { container, primaryLink, secondaryLink } from "@/components/shared/styles";
import { BangladeshClock } from "../layout/bangladesh-clock";
import { ThemeToggle } from "../layout/theme-toggle";
import { SocialLinks } from "../layout/social-links";
import { CategoryMegaMenu, MobileCategoryMenu } from "./category-mega-menu";

export function SiteHeader() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  // This is the guest header. Session-aware account navigation follows in the auth phase.
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-card/95 backdrop-blur">
      <div className="bg-[#35243F] text-white text-xs">
        <div className={`${container} flex min-h-10 flex-wrap items-center justify-between gap-x-3 gap-y-1 py-1.5`}>
          <BangladeshClock />
          <span className="hidden items-center gap-1.5 lg:flex"><MapPin className="size-3.5" />Kandir Par, Cumilla</span>
          <div className="flex items-center gap-3">
            <a className="inline-flex items-center gap-1.5 hover:underline" href={supportLinks.call}><Phone className="size-3.5" /><span className="hidden sm:inline">{siteConfig.support.phone}</span><span className="sm:hidden">Call</span></a>
            <div className="hidden xl:block"><SocialLinks /></div>
          </div>
        </div>
      </div>
      <div className={`${container} flex min-h-[88px] items-center justify-between gap-3 py-3`}>
        {/* Original Z mark, with a responsive text lockup for the horizontal navbar. */}
        <Link href="/" aria-label={siteConfig.fullName + " home"} className="flex shrink-0 items-center gap-2.5">
          <span className="grid size-11 place-items-center rounded-lg bg-white p-1.5 sm:size-12">
            <Image src={siteConfig.brand.mark} alt="" width={953} height={680} className="h-auto w-full" priority />
          </span>
          <span className="flex flex-col leading-none">
            <span className="text-lg font-bold tracking-[.12em] text-primary sm:text-xl">{siteConfig.name.toUpperCase()}</span>
            <span className="mt-1.5 text-[9px] font-semibold tracking-[.08em] text-muted-foreground">FASHION &amp; FOOTWEAR</span>
          </span>
        </Link>
        <form className="hidden min-w-0 flex-1 items-center gap-1 lg:flex" action="/listings" method="get">
          <Input name="q" aria-label="Search fashion and footwear" placeholder="Search fashion, footwear and moreâ€¦" maxLength={100} className="bg-background" />
          <Button type="submit" variant="ghost" size="icon" aria-label="Search"><Search className="size-5" /></Button>
        </form>
        <nav aria-label="Main navigation" className="hidden items-center gap-4 text-sm font-medium xl:flex">
          {navigation.map(item => item.href === "/categories"
            ? <CategoryMegaMenu key={item.href} active={pathname === item.href} />
            : <Link key={item.href} href={item.href}
              aria-current={pathname === item.href ? "page" : undefined}
              className={pathname === item.href ? "text-primary" : "text-foreground hover:text-primary"}>{item.label}</Link>)}
        </nav>
        <div className="flex items-center gap-1.5 sm:gap-2">
          <ThemeToggle />
          <Link href="/login" className={`${secondaryLink} hidden xl:inline-flex`}>Log in</Link>
          <Link href="/register" className={`${primaryLink} hidden xl:inline-flex`}>Register</Link>
          <Button variant="ghost" size="icon" className="xl:hidden" type="button"
            onClick={() => setOpen(v => !v)} aria-expanded={open} aria-controls="mobile-navigation" aria-label={open ? "Close navigation" : "Open navigation"}>
            {open ? <X className="size-5" /> : <Menu className="size-5" />}
          </Button>
        </div>
      </div>
      {open && <div id="mobile-navigation" className={`${container} max-h-[65dvh] space-y-4 overflow-y-auto border-t py-4 xl:hidden`}>
        <form action="/listings" method="get" className="flex gap-2">
          <Input name="q" maxLength={100} placeholder="Search products" aria-label="Search products" />
          <Button type="submit" aria-label="Search"><Search className="size-4" /></Button>
        </form>
        <nav aria-label="Mobile navigation" className="grid gap-1">
          {navigation.map(item => item.href === "/categories"
            ? <MobileCategoryMenu key={item.href} onNavigate={() => setOpen(false)} />
            : <Link key={item.href} href={item.href} onClick={() => setOpen(false)} className="rounded-lg px-3 py-2.5 hover:bg-accent">{item.label}</Link>)}
        </nav>
        <div className="grid grid-cols-2 gap-3">
          <Link href="/login" onClick={() => setOpen(false)} className={secondaryLink}>Log in</Link>
          <Link href="/register" onClick={() => setOpen(false)} className={primaryLink}>Register</Link>
        </div>
      </div>}
    </header>
  );
}

