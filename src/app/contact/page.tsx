import type { Metadata } from "next";
import { MapPin, Phone, Mail, MessageCircle } from "lucide-react";
import { container, primaryLink, secondaryLink } from "@/components/shared/styles";
import { siteConfig, supportLinks } from "@/config/site";
import { SocialLinks } from "@/components/layout/social-links";
export const metadata: Metadata = { title: "Contact" };

export default function ContactPage() {
  return <main className={`${container} max-w-6xl py-14`}>
    <h1 className="font-heading text-4xl font-bold text-brand-plum">Contact Zoorca</h1>
    <p className="mt-3 text-muted-foreground">Visit our store or speak with our team.</p>
    <div className="mt-8 grid gap-5 sm:grid-cols-2">
      <section className="space-y-4 rounded-xl border bg-card p-6"><MapPin className="size-6 text-primary" /><h2 className="text-lg font-semibold">Visit our store</h2><p className="text-muted-foreground">{siteConfig.support.address}</p></section>
      <section className="space-y-4 rounded-xl border bg-card p-6"><Phone className="size-6 text-primary" /><h2 className="text-lg font-semibold">Call or WhatsApp</h2><p>{siteConfig.support.phone}</p><div className="flex flex-wrap gap-2"><a href={supportLinks.call} className={secondaryLink}>Call now</a><a href={supportLinks.whatsapp} target="_blank" rel="noopener noreferrer" className={primaryLink}><MessageCircle className="size-4" />WhatsApp</a></div></section>
      <section className="space-y-4 rounded-xl border bg-card p-6"><Mail className="size-6 text-primary" /><h2 className="text-lg font-semibold">Email us</h2><a className="block break-all text-primary hover:underline" href={supportLinks.email}>{siteConfig.support.email}</a><a className="block break-all text-primary hover:underline" href={`mailto:${siteConfig.support.alternateEmail}`}>{siteConfig.support.alternateEmail}</a></section>
      <section className="space-y-4 rounded-xl bg-[#35243F] p-6 text-white"><h2 className="text-lg font-semibold">Follow Zoorca</h2><p className="text-sm text-white/80">Find us on our social channels.</p><SocialLinks /></section>
    </div>
  </main>;
}
