"use client";
import Image from "next/image";
import Link from "next/link";
import { ShoppingBag, ImageOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { container, primaryLink, secondaryLink } from "@/components/shared/styles";
import { productImageUrl } from "@/components/products/product-card";
import { formatPrice } from "@/services/storefront";
import type { Profile } from "@/lib/auth-model";
import { canShop } from "@/lib/commerce-model";
import type { ReactNode } from "react";
import { AccountGuard } from "@/components/account/account-guard";

export const panel = "rounded-2xl border border-border bg-card p-5 sm:p-7";
export function CommerceHeading({ title, description }: { title: string; description?: string }) {
  return <div className="mb-7 flex flex-wrap items-end justify-between gap-4"><div>
    <Link href="/listings" className="mb-3 inline-block text-sm font-medium text-primary hover:underline">← Continue shopping</Link>
    <h1 className="font-heading text-3xl font-bold text-brand-plum sm:text-4xl">{title}</h1>
    {description && <p className="mt-2 text-sm text-muted-foreground">{description}</p>}
  </div><Link href="/cart" className={secondaryLink}><ShoppingBag className="size-4" /> Your cart</Link></div>;
}
export function ProtectedCommerce({ path, title, children }: { path: string; title: string; children: (profile: Profile) => ReactNode }) {
  return <main className={`${container} min-h-[50vh] py-8 sm:py-12`}><CommerceHeading title={title} />
    <AccountGuard path={path}>{profile => canShop(profile) ? children(profile) : <div className={panel}>This page is available to buyer and seller accounts. <Link href="/account" className="text-primary underline">Return to account</Link></div>}</AccountGuard>
  </main>;
}
export function ProductThumb({ image, title }: { image?: string | null; title: string }) {
  const src = productImageUrl(image ?? undefined);
  return <div className="grid size-24 shrink-0 place-items-center overflow-hidden rounded-xl bg-muted sm:size-28">
    {src ? <Image src={src} alt={title} width={112} height={112} unoptimized className="h-full w-full object-contain" /> : <ImageOff className="size-6 text-muted-foreground" aria-label="No image" />}
  </div>;
}
export function EmptyCommerce({ title, description }: { title: string; description: string }) {
  return <div className={`${panel} py-12 text-center`}><ShoppingBag className="mx-auto mb-4 size-10 text-primary" /><h2 className="font-heading text-2xl font-bold">{title}</h2><p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">{description}</p><Link href="/listings" className={`${primaryLink} mt-5`}>Explore products</Link></div>;
}
export function Pagination({ page, totalPages, onChange }: { page: number; totalPages: number; onChange: (page: number) => void }) {
  if (totalPages <= 1 && page === 1) return null;
  return <nav aria-label="Pagination" className="mt-5 flex items-center justify-center gap-3">
    <Button variant="outline" disabled={page <= 1} onClick={() => onChange(page - 1)}>Previous</Button><span className="text-sm">Page {page} / {Math.max(1, totalPages)}</span><Button variant="outline" disabled={page >= totalPages} onClick={() => onChange(page + 1)}>Next</Button>
  </nav>;
}
export function Price({ amount, currency = "BDT" }: { amount: number; currency?: string }) {
  return <span className="font-bold tabular-nums text-primary">{formatPrice(amount, currency)}</span>;
}
