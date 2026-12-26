"use client";

import { conditionLabel } from "@/lib/listing-condition";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { ArrowUpRight, ImageOff, ShoppingBag, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { type AiProduct } from "@/types/catalog";
import { productImageUrl } from "@/components/products/product-card";
import { formatPrice } from "@/services/storefront";
import { getAvailableListing } from "@/services/commerce";
import type { useAccount } from "@/hooks/use-account";
import { addToCart, type useCart } from "@/hooks/use-cart";
import { canShop, isDemo } from "@/lib/commerce-model";
import { checkoutHref } from "@/lib/cart-model";
import { trackActivity } from "@/services/recovery";

export function AiProductCard({ product, language, onNavigate, account, cart }: {
  product: AiProduct; language: "en" | "bn"; onNavigate: () => void;
  account: ReturnType<typeof useAccount>; cart: ReturnType<typeof useCart>;
}) {
  const bn = language === "bn";
  const router = useRouter();
  const lock = useRef(false);
  const [busy, setBusy] = useState(false);
  const [unavailable, setUnavailable] = useState(false);
  const [failedImage, setFailedImage] = useState(false);
  const image = productImageUrl(product.imageUrl ?? undefined);
  const inCart = cart.items.some(x => x.id.toLowerCase() === product.id.toLowerCase());
  const blocked = !!account.data && !canShop(account.data);
  const href = "/listings/" + product.id;

  // A recommendation is not a reservation. Verify current listing and session
  // before either action; the checkout still performs its own server-side checks.
  async function purchase(action: "cart" | "order_now") {
    if (lock.current || blocked || unavailable || !cart.ready) return;
    lock.current = true;
    setBusy(true);
    try {
      const [fresh, session] = await Promise.all([getAvailableListing(product.id), account.refetch()]);
      if (!session.isSuccess) throw new Error("Account check failed");
      if (!fresh) {
        setUnavailable(true);
        toast.error(bn ? "পণ্যটি এখন পাওয়া যাচ্ছে না।" : "This product is no longer available.");
        return;
      }
      if (session.data && (!canShop(session.data) || session.data.id === fresh.seller?.id)) {
        toast.error(bn ? "এই অ্যাকাউন্ট থেকে পণ্যটি কেনা যাবে না।" : "This account cannot purchase this item.");
        return;
      }
      if (action === "cart") {
        const result = addToCart(fresh.id);
        if (result === "added") {
          toast.success(bn ? "কার্টে যোগ হয়েছে।" : "Added to your cart.");
          if (session.data && canShop(session.data)) trackActivity(fresh.id, "cart");
        } else if (result === "exists") toast.info(bn ? "আগেই কার্টে আছে।" : "Already in your cart.");
        else toast.error(bn ? "কার্টে যোগ করা যায়নি।" : "Could not add to cart (cart limit: 20).");
      } else {
        if (session.data && canShop(session.data)) trackActivity(fresh.id, "order_now");
        onNavigate();
        router.push(checkoutHref(fresh.id));
      }
    } catch {
      toast.error(bn ? "পণ্যের বর্তমান তথ্য যাচাই করা যায়নি। আবার চেষ্টা করুন।" : "Unable to verify availability or account. Please retry.");
    } finally {
      setBusy(false);
      lock.current = false;
    }
  }

  const actionClass = "flex min-h-10 items-center justify-center gap-1 rounded-lg px-2 py-2 text-xs font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";
  return <article className="overflow-hidden rounded-2xl border border-border bg-card p-3 shadow-sm">
    <div className="flex min-w-0 gap-3">
      <Link href={href} onClick={onNavigate} className="relative grid size-[84px] shrink-0 place-items-center overflow-hidden rounded-xl bg-muted" aria-label={product.title}>
        {image && !failedImage ? <Image src={image} alt={product.title} fill sizes="84px" unoptimized onError={() => setFailedImage(true)} className="object-cover" /> : <ImageOff className="size-6 text-muted-foreground" aria-hidden="true" />}
      </Link>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
          <span className="rounded-full bg-accent px-2 py-0.5 font-semibold text-primary">{conditionLabel(product.condition, bn ? "bn" : "en")}</span>
          {isDemo(product.title) && <span className="rounded-full border border-border px-2 py-0.5 text-muted-foreground">Demo</span>}
        </div>
        <Link href={href} onClick={onNavigate} className="mt-1 block break-words text-sm font-semibold leading-snug hover:text-primary">{product.title}</Link>
        <p className="mt-1 font-semibold text-primary">{formatPrice(product.price, product.currency)}</p>
        <p className="mt-0.5 truncate text-[11px] text-muted-foreground">{[product.category, product.location].filter(Boolean).join(" · ")}</p>
      </div>
    </div>
    {(product.sizes.length > 0 || product.colors.length > 0) && <div className="mt-2 space-y-1 text-xs text-muted-foreground">
      {product.sizes.length > 0 && <p className="break-words">{bn ? "সাইজ" : "Sizes"}: {product.sizes.join(", ")}</p>}
      {product.colors.length > 0 && <p className="break-words">{bn ? "রং" : "Colors"}: {product.colors.join(", ")}</p>}
    </div>}
    <div className="mt-3 flex flex-wrap items-stretch gap-1.5">
      <Link href={href} onClick={onNavigate} className={actionClass + " flex-1 border border-border hover:bg-accent"}>{bn ? "বিস্তারিত" : "Details"} <ArrowUpRight className="size-3" /></Link>
      {!blocked && !unavailable && <>
        {inCart ? <Link href="/cart" onClick={onNavigate} className={actionClass + " flex-1 border border-primary/30 text-primary"}>{bn ? "কার্ট" : "View cart"}</Link> :
          <button type="button" disabled={busy || !cart.ready || !account.isSuccess} onClick={() => void purchase("cart")} className={actionClass + " flex-1 border border-primary/30 text-primary hover:bg-accent"}><ShoppingBag className="size-3.5" />{bn ? "কার্টে" : "Add to cart"}</button>}
        <button type="button" disabled={busy || !cart.ready || !account.isSuccess} onClick={() => void purchase("order_now")} className={actionClass + " flex-1 bg-primary text-primary-foreground hover:opacity-90"}>{busy && <Loader2 className="size-3 animate-spin" />}{bn ? "অর্ডার" : "Order now"}</button>
      </>}
    </div>
    {(blocked || unavailable || account.isError) && <p className="mt-2 text-xs text-muted-foreground">{unavailable ? (bn ? "এখন আর পাওয়া যাচ্ছে না।" : "No longer available.") : account.isError ? (bn ? "অ্যাকাউন্ট যাচাইয়ের জন্য পণ্যের পেজ খুলুন।" : "Open details to check your account.") : (bn ? "এই অ্যাকাউন্ট থেকে অর্ডার করা যাবে না।" : "Purchases are disabled for this account.")}</p>}
  </article>;
}
