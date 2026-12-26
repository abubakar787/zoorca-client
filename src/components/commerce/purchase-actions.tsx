"use client";
import Link from "next/link";
import { ShoppingBag, Heart } from "lucide-react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { primaryLink, secondaryLink } from "@/components/shared/styles";
import { useAccount } from "@/hooks/use-account";
import { useCart, addToCart } from "@/hooks/use-cart";
import { checkoutHref } from "@/lib/cart-model";
import { canShop, isDemo } from "@/lib/commerce-model";
import { getWishlistState, setWishlist } from "@/services/commerce";
import { trackActivity } from "@/services/recovery";
import type { Listing } from "@/types/catalog";

export function CartIndicator() {
  const { ready, items } = useCart();
  return <Link href="/cart" aria-label={`Shopping cart, ${ready ? items.length : 0} items`} className="relative grid size-10 shrink-0 place-items-center rounded-full border border-border hover:bg-accent">
    <ShoppingBag className="size-5" aria-hidden="true" />
    {ready && items.length > 0 && <span aria-hidden="true" className="absolute -right-1 -top-1 grid min-w-5 place-items-center rounded-full bg-primary px-1 py-0.5 text-[10px] font-bold leading-none text-primary-foreground">{items.length}</span>}
  </Link>;
}
function WishlistButton({ id }: { id: string }) {
  const session = useAccount();
  const profile = session.data;
  const client = useQueryClient();
  const allowed = !!profile && canShop(profile);
  const key = ["private", "wishlist", profile?.id, "state", id] as const;
  const state = useQuery({ queryKey: key, enabled: allowed, queryFn: ({ signal }) => getWishlistState(id, signal), retry: false });
  const lock = useRef(false);
  const [busy, setBusy] = useState(false);
  async function toggle() {
    if (lock.current || !state.data || !allowed) return;
    lock.current = true; setBusy(true);
    try {
      const result = await setWishlist(id, !state.data.saved);
      client.setQueryData(key, result);
      await client.invalidateQueries({ queryKey: ["private", "wishlist", profile?.id, "list"] });
      void client.invalidateQueries({ queryKey: ["private", "buyer-analytics", profile?.id] });
      toast.success(result.saved ? "Saved to your wishlist" : "Removed from your wishlist");
    } catch { toast.error("Could not update wishlist. Please try again."); }
    finally { lock.current = false; setBusy(false); }
  }
  if (session.isPending) return <Button variant="outline" disabled>Checking account…</Button>;
  if (session.isError) return <Link href="/account" className={secondaryLink}>Check account</Link>;
  if (!profile) return <Link href={"/login?next=" + encodeURIComponent("/listings/" + id)} className={secondaryLink}><Heart className="size-4" /> Save to wishlist</Link>;
  if (!allowed) return null;
  if (state.isError) return <Button variant="outline" onClick={() => state.refetch()}>Retry wishlist</Button>;
  return <Button type="button" variant="outline" aria-pressed={state.data?.saved ?? false} disabled={state.isPending || busy} onClick={toggle} className="min-h-11">
    <Heart className={`size-4 ${state.data?.saved ? "fill-current text-primary" : ""}`} /> {state.data?.saved ? "Saved" : "Save to wishlist"}
  </Button>;
}
export function PurchaseActions({ item }: { item: Listing }) {
  const { items, ready } = useCart();
  const account = useAccount();
  const inCart = items.some(entry => entry.id === item.id.toLowerCase());
  const blocked = !!account.data && (!canShop(account.data) || account.data.id === item.seller?.id);
  function add() {
    const result = addToCart(item.id);
    if (result === "added") { toast.success("Added to your shopping cart"); if (account.isSuccess && account.data && canShop(account.data)) trackActivity(item.id,"cart"); }
    else if (result === "exists") toast.info("Already in your shopping cart");
    else toast.error(result === "full" ? "Your cart is full (20 listings)." : "Invalid listing.");
  }
  return <section className="space-y-4 rounded-2xl border border-primary/20 bg-accent/40 p-4 sm:p-5">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <p className="font-semibold text-primary">One listing · one item</p>
      {isDemo(item.title) && <span className="rounded-full border border-primary/20 bg-card px-3 py-1 text-xs font-semibold">Demo only</span>}
    </div>
    {blocked ? <p className="text-sm text-muted-foreground">This account cannot purchase this item.</p> : <div className="grid gap-2 sm:grid-cols-2">
      {inCart ? <Link href="/cart" className={secondaryLink}><ShoppingBag className="size-4" /> View cart</Link> : <Button type="button" variant="outline" onClick={add} disabled={!ready} className="min-h-11"><ShoppingBag className="size-4" /> Add to cart</Button>}
      <Link href={checkoutHref(item.id)} className={primaryLink} onClick={()=>{if(account.isSuccess&&account.data&&canShop(account.data))trackActivity(item.id,"order_now");}}>Order now</Link>
    </div>}
    <div className="flex flex-wrap items-center gap-3"><WishlistButton key={item.id + (account.data?.id ?? "guest")} id={item.id} /><Link href="/wishlist" className="text-sm font-medium text-primary hover:underline">View wishlist</Link></div>
    <p className="text-xs leading-relaxed text-muted-foreground">Checkout requires an account. Sizes and colors describe this listing; variant stock is not supported yet. Signed-in cart and checkout activity is retained for up to seven days; follow-up requires your permission.</p>
  </section>;
}
