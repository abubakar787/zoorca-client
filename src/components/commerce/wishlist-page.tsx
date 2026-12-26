"use client";
import Link from "next/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, useRef } from "react";
import { toast } from "sonner";
import { getWishlist, setWishlist } from "@/services/commerce";
import { trackActivity } from "@/services/recovery";
import { addToCart } from "@/hooks/use-cart";
import { Button } from "@/components/ui/button";
import { checkoutHref } from "@/lib/cart-model";
import { primaryLink } from "@/components/shared/styles";
import { EmptyCommerce, panel, Pagination, Price, ProductThumb, ProtectedCommerce } from "./commerce-ui";
export function WishlistContent({ userId }: { userId: string }) {
  const [page, setPage] = useState(1);
  const [busy, setBusy] = useState<string | null>(null);
  const lock = useRef(false);
  const client = useQueryClient();
  const key = ["private", "wishlist", userId, "list"] as const;
  const query = useQuery({ queryKey: [...key, page], queryFn: ({ signal }) => getWishlist(page, signal), retry: false });
  async function remove(id: string) {
    if (lock.current) return;
    lock.current = true; setBusy(id);
    try {
      const result = await setWishlist(id, false);
      client.setQueryData(["private", "wishlist", userId, "state", id], result);
      await client.invalidateQueries({ queryKey: key });
      void client.invalidateQueries({ queryKey: ["private", "buyer-analytics", userId] });
      if (query.data?.data.length === 1 && page > 1) setPage(page - 1);
      toast.success("Removed from wishlist");
    } catch { toast.error("Could not remove item."); }
    finally { lock.current = false; setBusy(null); }
  }
  if (query.isPending) return <div className={panel} role="status">Loading saved items…</div>;
  if (query.isError) return <div className={panel}>Could not load wishlist. <Button variant="outline" onClick={() => query.refetch()}>Retry</Button></div>;
  if (!query.data.meta.total) return <EmptyCommerce title="Save what you love" description="Your favorites will be available here when you sign in, even on another device." />;
  return <><p className="mb-4 text-sm text-muted-foreground">{query.data.meta.total} saved listings</p><div className="grid gap-4 lg:grid-cols-2">{query.data.data.map(row => {
    const item = row.available ? row.listing : null;
    return <article key={row.listingId} className="flex flex-wrap items-center gap-4 rounded-2xl border bg-card p-4">
      <ProductThumb image={item?.imageUrl} title={item?.title ?? "Unavailable listing"} />
      <div className="min-w-[130px] flex-1 space-y-2">{item ? <><Link className="font-semibold hover:text-primary" href={"/listings/" + item.id}>{item.title}</Link><p><Price amount={item.price} currency={item.currency} /></p></> : <p className="font-semibold">Listing unavailable</p>}
        <div className="flex flex-wrap gap-2">{item && <><Button variant="outline" onClick={() => { const r = addToCart(item.id); r === "added" ? (trackActivity(item.id,"cart"),toast.success("Added to cart")) : r === "exists" ? toast.info("Already in cart") : toast.error("Could not add item to cart"); }}>Add to cart</Button><Link href={checkoutHref(item.id)} className={primaryLink} onClick={()=>trackActivity(item.id,"order_now")}>Order now</Link></>}
          <Button variant="ghost" disabled={busy !== null} onClick={() => remove(row.listingId)}>{busy === row.listingId ? "Removing…" : "Remove"}</Button></div>
      </div>
    </article>;
  })}</div><Pagination page={page} totalPages={query.data.meta.totalPages} onChange={setPage} /></>;
}
export function WishlistPage() { return <ProtectedCommerce title="My wishlist" path="/wishlist">{profile => <WishlistContent key={profile.id} userId={profile.id} />}</ProtectedCommerce>; }
