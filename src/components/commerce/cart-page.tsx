"use client";
import { conditionLabel } from "@/lib/listing-condition";
import Link from "next/link";
import { useQueries } from "@tanstack/react-query";
import { useAccount } from "@/hooks/use-account";
import { canShop } from "@/lib/commerce-model";
import { trackActivity } from "@/services/recovery";
import { useCart, removeFromCart } from "@/hooks/use-cart";
import { checkoutHref } from "@/lib/cart-model";
import { getAvailableListing } from "@/services/commerce";
import { container, primaryLink, secondaryLink } from "@/components/shared/styles";
import { Button } from "@/components/ui/button";
import { CommerceHeading, EmptyCommerce, panel, Price, ProductThumb } from "./commerce-ui";

export function CartPage() {
  const { ready, items } = useCart();
  const account = useAccount();
  const queries = useQueries({ queries: items.map(item => ({
    queryKey: ["public", "cart-listing", item.id], queryFn: ({ signal }: { signal: AbortSignal }) => getAvailableListing(item.id, signal), enabled: ready, staleTime: 0, retry: false,
  })) });
  const available = queries.flatMap(query => query.isSuccess && query.data ? [query.data] : []);
  const totalMinor = available.reduce((sum, item) => sum + (item.currency === "BDT" ? Math.round(item.price * 100) : 0), 0);
  const complete = available.length === items.length && available.every(item => item.currency === "BDT");
  return <main className={`${container} min-h-[55vh] py-8 sm:py-12`}>
    <CommerceHeading title="Shopping cart" description="Save your favorite finds for up to seven days on this browser." />
    {!ready ? <p role="status" className={panel}>Loading your cart…</p> : !items.length ? <EmptyCommerce title="Your cart is empty" description="Discover something you love and add it to your cart." /> :
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-3">{items.map((entry, index) => {
          const q = queries[index]; const item = q?.data;
          return <article key={entry.id} className="flex flex-wrap items-center gap-4 rounded-2xl border bg-card p-4 motion-safe:transition-shadow hover:shadow-md">
            <ProductThumb title={item?.title ?? "Saved item"} image={item?.images[0]} />
            <div className="min-w-[140px] flex-1 space-y-1">
              {q?.isPending ? <p role="status">Checking item…</p> : q?.isError ? <><p>Could not check availability.</p><Button variant="outline" size="sm" onClick={() => q.refetch()}>Retry</Button></> : !item ? <p className="font-semibold">Listing unavailable</p> : <>
                <Link href={"/listings/" + item.id} className="font-semibold hover:text-primary">{item.title}</Link>
                <p className="text-xs text-muted-foreground">{conditionLabel(item.condition)} · Qty 1</p><p><Price amount={item.price} currency={item.currency} /></p>
              </>}
            </div><div className="flex flex-wrap items-center gap-2">
              {q?.isSuccess && item && <Link href={checkoutHref(item.id)} className={primaryLink}>Checkout</Link>}
              <Button type="button" variant="ghost" aria-label={`Remove ${item?.title ?? "item"} from cart`} onClick={() => {removeFromCart(entry.id);if(account.isSuccess&&account.data&&canShop(account.data))trackActivity(entry.id,"removed");}}>Remove</Button>
            </div>
          </article>;
        })}</div>
        <aside className={`${panel} space-y-4`}><h2 className="font-heading text-xl font-bold">Cart summary</h2>
          <div className="flex justify-between text-sm"><span>Saved listings</span><strong>{items.length}</strong></div>
          <div className="flex justify-between border-t pt-4"><span>{complete ? "Items subtotal" : "Verified BDT subtotal"}</span><Price amount={totalMinor / 100} /></div>
          {!complete && <p className="text-xs text-muted-foreground">Unavailable, unchecked or non-BDT items are excluded.</p>}
          <p className="text-sm text-muted-foreground">This is an estimate, not a combined order. Each available listing has its own checkout and server-confirmed price. Your cart does not reserve stock. Signed-in cart and checkout activity is kept for up to seven days. Removing an item withdraws its follow-up permission.</p>
          <Link href="/wishlist" className={`${secondaryLink} w-full`}>View wishlist</Link>
        </aside>
      </div>}
  </main>;
}
