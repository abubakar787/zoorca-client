import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { container, primaryLink } from "@/components/shared/styles";
import { siteConfig } from "@/config/site";
export const metadata: Metadata = { title: "About" };
export default function AboutPage() {
  return <main className={`${container} grid items-center gap-10 py-14 md:grid-cols-2`}>
    <div className="space-y-5"><h1 className="font-heading text-4xl font-bold text-brand-plum">About {siteConfig.name}</h1>
      <p className="leading-relaxed text-muted-foreground">{siteConfig.fullName} brings footwear and fashion together in a marketplace for new and pre-owned items. Discover products from approved sellers, give fashion a second life and explore our Cumilla store.</p>
      <Link href="/listings" className={primaryLink}>Explore listings</Link>
    </div>
    <div className="relative aspect-[1.5] overflow-hidden rounded-2xl"><Image src="/images/zoorca/hero.jpg" alt="Zoorca fashion campaign" fill sizes="(max-width:768px) 100vw,50vw" className="object-cover" /></div>
  </main>;
}
