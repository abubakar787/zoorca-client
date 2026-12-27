import Link from "next/link";
import { ArrowRight, Check, Phone, ShoppingBag } from "lucide-react";
import type { CSSProperties } from "react";
import type { Order } from "@/lib/commerce-model";
import { formatPrice } from "@/services/storefront";
import { siteConfig, supportLinks } from "@/config/site";
import { primaryLink, secondaryLink } from "@/components/shared/styles";
import { paymentResultState } from "@/lib/payment-result-state";
import styles from "./payment-celebration.module.css";

export function PaymentCelebration({ order, basePath }: { order: Order; basePath: string }) {
  // Defense in depth: never celebrate an unverified, failed or refunded payment.
  if (paymentResultState(order) !== "success") return null;
  return (
    <section className="overflow-hidden rounded-3xl border border-primary/20 bg-gradient-to-b from-accent/80 to-card px-4 py-7 text-center sm:px-8 sm:py-10" aria-labelledby="payment-success-title">
      <div className={styles.flower} aria-hidden="true">
        <span className={styles.halo} />
        {Array.from({ length: 8 }, (_, i) => (
          <span key={i} className={styles.petal} style={{ "--angle": `${i * 45}deg`, "--delay": `${i * 55}ms` } as CSSProperties} />
        ))}
        <span className={styles.center}><Check className="size-8" strokeWidth={2.5} /></span>
      </div>
      <div role="status" className="mt-3">
        <h2 id="payment-success-title" className="font-heading text-3xl font-bold text-brand-plum sm:text-4xl">Congratulations!</h2>
        <p className="mt-2 text-xl font-semibold text-status-success">Your payment was successful.</p>
        <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-muted-foreground">
          Your sandbox payment has been verified by Zoorca. Follow your order timeline for status updates. This is a demonstration purchase, not a real order or courier delivery.
        </p>
      </div>
      <div className="mx-auto mt-6 grid max-w-md grid-cols-1 gap-4 rounded-2xl border bg-card p-4 text-left min-[420px]:grid-cols-2">
        <div className="min-w-0"><p className="text-xs text-muted-foreground">Order number</p><p className="mt-1 break-all font-semibold">{order.orderNumber}</p></div>
        <div><p className="text-xs text-muted-foreground">Verified amount</p><p className="mt-1 text-xl font-bold text-primary">{formatPrice(order.amount, order.currency)}</p></div>
      </div>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Link href={basePath + "/" + order.id} className={primaryLink}>View order <ArrowRight className="size-4" aria-hidden="true" /></Link>
        <Link href="/listings" className={secondaryLink}><ShoppingBag className="size-4" aria-hidden="true" />Continue shopping</Link>
      </div>
      <p className="mt-5 text-sm text-muted-foreground">Need help? <a className="inline-flex items-center gap-1 font-semibold text-primary underline underline-offset-4" href={supportLinks.call}><Phone className="size-3.5" aria-hidden="true" />{siteConfig.support.phone}</a></p>
    </section>
  );
}
