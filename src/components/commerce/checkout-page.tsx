"use client";
import { conditionLabel } from "@/lib/listing-condition";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FormError, fieldClass } from "@/components/account/fields";
import { container, secondaryLink } from "@/components/shared/styles";
import { checkoutHref, isListingId } from "@/lib/cart-model";
import { checkoutSchema, sandboxCheckout, isDemo, type Shipping } from "@/lib/commerce-model";
import type { Profile } from "@/lib/auth-model";
import { createOrder, getAvailableListing, recoverCheckoutRequest } from "@/services/commerce";
import { removeFromCart } from "@/hooks/use-cart";
import type { Listing } from "@/types/catalog";
import { CheckoutRecoveryConsent } from "./recovery-consent";
import { checkoutAttemptKey, checkoutStorage, readCheckoutAttempt, writeCheckoutAttempt, clearCheckoutAttempt } from "@/lib/checkout-attempt";
import { panel, Price, ProductThumb, ProtectedCommerce } from "./commerce-ui";

function ShippingForm({ item, profile, retryId }: { item: Listing; profile: Profile; retryId?:string }) {
  const enabled=sandboxCheckout&&isDemo(item.title)&&item.currency==="BDT"&&item.seller?.id!==profile.id;
  const router = useRouter();
  const client = useQueryClient();
  const lock = useRef(false);
  const storageKey=checkoutAttemptKey(profile.id,[item.id]);
  const attempt = useRef<string | null>(retryId??null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  // PII remains in the form, not in localStorage or the cart.
  const [fields, setFields] = useState({ name: profile.name, phone: profile.phone ?? "", addressLine: profile.address ?? "", district: "", upazila: "", postalCode: "" });
  const [acknowledged, setAcknowledged] = useState(false);
  const [uncertain, setUncertain] = useState(false);
  function finish(order:{id:string;status:string}) {
    // Do not remove available items for a cancelled/refunded replay.
    if (order.status!=="cancelled"&&order.status!=="refunded")removeFromCart(item.id);
    void client.invalidateQueries({ queryKey: ["private", "orders", profile.id] });
    void client.invalidateQueries({ queryKey: ["public"] });
    router.replace("/orders/" + order.id);
    if(attempt.current)clearCheckoutAttempt(checkoutStorage(),storageKey,attempt.current);
  }
  async function checkReservation() {
    if(lock.current||!attempt.current)return;
    lock.current=true;setBusy(true);setError("");
    try {
      const original=await recoverCheckoutRequest(attempt.current);
      if(original){finish(original);return;}
      // A missing result isn't a guarantee that the original POST stopped.
      // Keep its UUID; any retry will use exactly the same request key.
      setUncertain(false);
      setError("No reservation has been found yet. If you retry, use the same delivery details and checkout reference.");
    } catch {setError("Unable to check the original reservation. Please try Check reservation again or open My orders.");}
    finally {lock.current=false;setBusy(false);}
  }
  function change(key: keyof typeof fields, value: string) { setFields(old => ({ ...old, [key]: value })); }
  async function reserve(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (lock.current || uncertain || !enabled || !acknowledged) return;
    setError("");
    const raw = { ...fields, upazila: fields.upazila.trim() || undefined, postalCode: fields.postalCode.trim() || undefined };
    const shipping = checkoutSchema.shape.shippingAddress.safeParse(raw);
    if (!shipping.success) {
      const issue = shipping.error.issues[0];
      setError("Check " + issue.path.join(" ") + ": " + issue.message); return;
    }
    const address: Shipping = shipping.data;
    lock.current = true; setBusy(true);
    let persisted=false;
    try {
      // Store the UUID *before* any POST. Reuse it even if a response is lost.
      if(!attempt.current)attempt.current=crypto.randomUUID();
      persisted=writeCheckoutAttempt(checkoutStorage(),storageKey,attempt.current);
      const order = await createOrder({ listingId: item.id, shippingAddress: address, requestId: attempt.current });
      finish(order);
    } catch {
      if(!attempt.current){setError("Could not prepare the checkout reference. No reservation was sent; please try again.");return;}
      setUncertain(true);
      setError("We could not confirm the reservation. Check the original request before retrying. Do not start a second payment." + (persisted?"":" This browser could not save the retry reference; keep this tab open or check My orders."));
    } finally { lock.current = false; setBusy(false); }
  }
  return <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
    <form className={`${panel} space-y-5`} onSubmit={reserve}>
      <div><h2 className="font-heading text-2xl font-bold">Delivery information</h2><p className="mt-1 text-sm text-muted-foreground">Use sample delivery information for this demo.</p></div>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className={fieldClass}>Recipient name<Input required maxLength={100} autoComplete="shipping name" value={fields.name} onChange={e => change("name", e.target.value)} disabled={busy || uncertain} /></label>
        <label className={fieldClass}>Bangladesh mobile number<Input required type="tel" autoComplete="shipping tel" maxLength={14} value={fields.phone} onChange={e => change("phone", e.target.value)} disabled={busy || uncertain} /></label>
        <label className={`${fieldClass} sm:col-span-2`}>Street / house address<Input required maxLength={300} autoComplete="shipping street-address" value={fields.addressLine} onChange={e => change("addressLine", e.target.value)} disabled={busy || uncertain} /></label>
        <label className={fieldClass}>District<Input required maxLength={80} autoComplete="shipping address-level1" value={fields.district} onChange={e => change("district", e.target.value)} disabled={busy || uncertain} /></label>
        <label className={fieldClass}>Upazila (optional)<Input maxLength={80} value={fields.upazila} onChange={e => change("upazila", e.target.value)} disabled={busy || uncertain} /></label>
        <label className={fieldClass}>Postal code (optional)<Input inputMode="numeric" maxLength={4} autoComplete="shipping postal-code" value={fields.postalCode} onChange={e => change("postalCode", e.target.value)} disabled={busy || uncertain} /></label>
      </div>
      {!enabled ? <p className="rounded-lg border border-primary/20 bg-accent p-3 text-sm">Demo reservations are disabled for this listing or environment. No order will be submitted.</p> : <label className="flex items-start gap-2 rounded-lg border bg-accent/40 p-3 text-sm"><input type="checkbox" checked={acknowledged} onChange={e => setAcknowledged(e.target.checked)} disabled={busy || uncertain} className="mt-1 size-4 accent-primary" />I understand this is a test reservation in the demo database, not a real purchase. Any payment must use sandbox test methods only.</label>}
      {retryId&&<p className="rounded-lg border bg-accent/40 p-3 text-sm">Previous checkout reference restored. If you retry, enter the same delivery details. A changed request cannot create a second reservation with that reference.</p>}
      <FormError message={error} />
      <div className="flex flex-wrap gap-3"><Button type="submit" disabled={!enabled || !acknowledged || busy || uncertain} className="min-h-11">{busy ? "Reserving…" : "Continue to payment"}</Button>{uncertain&&<Button type="button" variant="outline" disabled={busy} onClick={()=>void checkReservation()}>{busy?"Checking…":"Check reservation"}</Button>}<Link href="/orders" className={secondaryLink}>My orders</Link></div>
    </form>
    <aside className={`${panel} space-y-4`}><h2 className="font-heading text-xl font-bold">Order summary</h2>
      <div className="flex items-center gap-3"><ProductThumb image={item.images[0]} title={item.title} /><div className="min-w-0"><p className="font-semibold">{item.title}</p><p className="text-xs text-muted-foreground">Qty 1 · {conditionLabel(item.condition)}</p></div></div>
      <div className="flex justify-between border-t pt-4"><span>Listing price</span><Price amount={item.price} currency={item.currency} /></div>
      <p className="text-sm text-muted-foreground">The backend checks availability and determines the final amount. A reservation is not a completed payment. On the next screen you can choose a sandbox payment method.</p>
      <CheckoutRecoveryConsent key={profile.id+item.id} profile={profile} listingId={item.id}/>
    </aside>
  </div>;
}

function CheckoutListings({ids,profile,retryId,onCheck}:{ids:string[];profile:Profile;retryId?:string;onCheck?:()=>void}) {
  const id=ids[0];
  const query=useQuery({queryKey:["public","checkout-listing",id],queryFn:({signal})=>getAvailableListing(id,signal),staleTime:0,retry:false,refetchOnWindowFocus:false});
  if(query.isPending)return <section className={panel} role="status">Verifying listing…</section>;
  if(query.isError)return <section className={panel}>Could not verify the listing. <Button variant="outline" onClick={()=>void query.refetch()}>Retry</Button> {onCheck&&<Button variant="outline" onClick={onCheck}>Check previous reservation</Button>}</section>;
  if(!query.data)return <section className={panel}>This listing is unavailable. Check <Link className="text-primary underline" href="/orders">My orders</Link>. {onCheck&&<Button variant="outline" onClick={onCheck}>Check previous reservation</Button>}</section>;
  return <ShippingForm item={query.data} profile={profile} retryId={retryId}/>;
}
// Recovery precedes product availability checks: an already reserved product
// is intentionally hidden from public search, but its owner can resume it.
function CheckoutContent({ids,profile}:{ids:string[];profile:Profile}) {
  const key=checkoutAttemptKey(profile.id,ids);
  const [retryId,setRetryId]=useState<string|null|undefined>(undefined);
  useEffect(()=>setRetryId(readCheckoutAttempt(checkoutStorage(),key)),[key]);
  const lookup=useQuery({
    queryKey:["private","orders",profile.id,"checkout-recovery",retryId],
    queryFn:({signal})=>recoverCheckoutRequest(retryId!,signal),
    enabled:typeof retryId==="string",retry:false,staleTime:0,refetchOnWindowFocus:false,
  });
  if(retryId===undefined||(retryId&&lookup.isPending))return <section className={panel} role="status">Checking previous checkout…</section>;
  if(retryId&&lookup.isError)return <section className={`${panel} space-y-3`}><h2 className="font-heading text-xl font-bold">Previous reservation not confirmed</h2><p className="text-sm text-muted-foreground">We could not check your saved checkout reference. Your payment or order status has not been changed.</p><div className="flex flex-wrap gap-3"><Button variant="outline" disabled={lookup.isFetching} onClick={()=>void lookup.refetch()}>Check again</Button><Link href="/orders" className={secondaryLink}>My orders</Link></div></section>;
  if(retryId&&lookup.data){
    const found=lookup.data;
    const open=()=>{
      if(found.status!=="cancelled"&&found.status!=="refunded")ids.forEach(id=>removeFromCart(id));
      clearCheckoutAttempt(checkoutStorage(),key,retryId);
    };
    return <section className={`${panel} space-y-3`}><h2 className="font-heading text-2xl font-bold">Your previous order was found</h2><p className="text-sm text-muted-foreground">No new reservation or payment has been created. Open the existing order to see its verified status.</p><div className="flex flex-wrap gap-3"><Link href={"/orders/"+found.id} className={secondaryLink} onClick={open}>View existing order</Link><Link href="/orders" className={secondaryLink}>My orders</Link></div></section>;
  }
  return <CheckoutListings ids={ids} profile={profile} retryId={retryId??undefined} onCheck={retryId?()=>void lookup.refetch():undefined}/>;
}
export function CheckoutPage() {
  const params=useSearchParams();
  const id=params.get("listingId");
  if(!isListingId(id))return <main className={`${container} py-12`}><section className={panel}>Choose an available listing first. <Link href="/cart" className={secondaryLink}>Return to cart</Link></section></main>;
  return <ProtectedCommerce title="Checkout" path={checkoutHref(id)}>{profile=><CheckoutContent key={profile.id+id} ids={[id.toLowerCase()]} profile={profile}/>}</ProtectedCommerce>;
}
