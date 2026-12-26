import Image from "next/image";
import Link from "next/link";
import { Mail, MapPin, Phone } from "lucide-react";
import { navigation } from "@/config/navigation";
import {FooterCategories} from "@/components/catalog/footer-categories";
import { siteConfig, supportLinks } from "@/config/site";
import { container } from "@/components/shared/styles";
import { SocialLinks } from "./social-links";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {InstallApp} from "@/components/pwa/install-app";

export function SiteFooter() {
  return (
    <footer className="mt-auto bg-[#35243F] text-white">
      <div className={`${container} grid gap-9 py-12 sm:grid-cols-2 xl:grid-cols-[1.3fr_0.7fr_1.15fr_1fr]`}>
        <div className="space-y-4">
          <Link href="/" className="inline-block overflow-hidden rounded-xl bg-white">
            <Image src={siteConfig.brand.wordmark} alt="Zoorca Fashion" width={336} height={324} className="h-auto w-28" />
          </Link>
          <p className="text-sm leading-relaxed text-white/80">{siteConfig.description}</p>
          <SocialLinks />
          <InstallApp/>
        </div>
        <div>
          <h2 className="mb-4 text-base font-semibold">Shop</h2>
          <FooterCategories/>
        </div>
        <div>
          <h2 className="mb-4 font-semibold">Contact & support</h2>
          <address className="space-y-3 text-sm not-italic leading-relaxed text-white/85">
            <p className="flex gap-2"><MapPin className="mt-0.5 size-4 shrink-0" />{siteConfig.support.address}</p>
            <a className="flex gap-2 hover:underline" href={supportLinks.call}><Phone className="size-4 shrink-0" />{siteConfig.support.phone}</a>
            <a className="flex gap-2 break-all hover:underline" href={supportLinks.email}><Mail className="size-4 shrink-0" />{siteConfig.support.email}</a>
            <a className="block break-all hover:underline" href={`mailto:${siteConfig.support.alternateEmail}`}>{siteConfig.support.alternateEmail}</a>
          </address>
        </div>
        <div>
          <h2 className="mb-4 font-semibold">Explore Zoorca</h2>
          <ul className="mb-5 space-y-2 text-sm text-white/85">{navigation.slice(1).map(item => <li key={item.href}><Link href={item.href} className="hover:underline">{item.label}</Link></li>)}{[{href:"/terms",label:"Terms"},{href:"/privacy",label:"Privacy"},{href:"/return-policy",label:"Returns & payment support"}].map(item=><li key={item.href}><Link href={item.href} className="hover:underline">{item.label}</Link></li>)}</ul>
          {/* Newsletter backend is not present yet. Do not accept an email or fabricate a successful signup. */}
          <h2 className="font-semibold">Newsletter</h2>
          <div className="mt-3 flex max-w-xs flex-col gap-2">
            <Input type="email" disabled placeholder="Email address" aria-label="Newsletter email (not available yet)" className="bg-white text-slate-900" />
            <Button type="button" variant="secondary" disabled>Subscribe</Button>
          </div>
          <p className="mt-2 text-xs text-white/75">Email signup will open soon.</p>
        </div>
      </div>
      <div className="border-t border-white/15">
        <div className={`${container} flex flex-wrap items-center justify-between gap-3 pt-5 pb-28 text-xs text-white/75 sm:pb-20`}>
          <span>© {siteConfig.fullName}. All rights reserved.</span>
          <span>Developed by: <a href="https://www.anastechsolutions.com" target="_blank" rel="noopener noreferrer" className="font-semibold text-white underline-offset-4 hover:underline">www.anastechsolutions.com</a></span>
          <a href={siteConfig.support.website} target="_blank" rel="noopener noreferrer" className="hover:underline">zoorcafashion.com</a>
        </div>
      </div>
    </footer>
  );
}
