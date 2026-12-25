import Link from "next/link";
import { UserRoundPlus, ShoppingBag, CreditCard, Star, ShieldCheck, BadgeCheck, Bot, ClipboardCheck } from "lucide-react";
import { container, primaryLink } from "@/components/shared/styles";

const steps = [
  { icon: UserRoundPlus, title: "Create an account", text: "Choose to buy or apply to sell." },
  { icon: ShoppingBag, title: "Browse or list", text: "Discover products or submit a listing." },
  { icon: CreditCard, title: "Pay securely", text: "Pay through your chosen gateway." },
  { icon: Star, title: "Receive & review", text: "Confirm delivery and share feedback." },
];
const benefits = [
  { icon: BadgeCheck, title: "Verified sellers", text: "Admin-reviewed seller applications" },
  { icon: ClipboardCheck, title: "Moderated listings", text: "Approved before publication" },
  { icon: ShieldCheck, title: "Payment verification", text: "Checkout verified by the server" },
  { icon: Star, title: "Community reviews", text: "For verified purchases" },
  { icon: Bot, title: "AI shopping", text: "Find the right product" },
];

/** Figma information sections, not fake review counts or invented testimonials. */
export function HomeInformation() {
  return <>
    <section className={`${container} py-10 md:py-14`}>
      <h2 className="font-heading text-3xl font-bold text-brand-plum">How Zoorca works</h2>
      <p className="mt-2 text-sm text-muted-foreground">Buy, sell and share style confidently.</p>
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {steps.map((step, index) => <article key={step.title} className="rounded-xl border bg-card p-5"><step.icon className="size-6 text-primary" aria-hidden="true" /><h3 className="mt-3 font-semibold">{index + 1}. {step.title}</h3><p className="mt-2 text-sm text-muted-foreground">{step.text}</p></article>)}
      </div>
    </section>
    <section className={`${container} py-10 md:py-14`}>
      <h2 className="font-heading text-3xl font-bold text-brand-plum">Shop with confidence</h2>
      <p className="mt-2 text-sm text-muted-foreground">A community marketplace built on trust.</p>
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {benefits.map(item => <article key={item.title} className="rounded-xl border bg-card p-5"><item.icon className="size-6 text-primary" aria-hidden="true" /><h3 className="mt-3 font-semibold">{item.title}</h3><p className="mt-2 text-sm text-muted-foreground">{item.text}</p></article>)}
      </div>
    </section>
    <section className="bg-secondary">
      <div className={`${container} flex flex-wrap items-center justify-between gap-5 py-12`}>
        <div><h2 className="font-heading text-3xl font-bold text-brand-plum">Have something to sell?</h2><p className="mt-2 text-sm text-muted-foreground">Give fashion a second life on Zoorca.</p></div>
        <Link href="/register?intent=sell" className={primaryLink}>Start selling</Link>
      </div>
    </section>
    <section className={`${container} py-10 md:py-14`}>
      <h2 className="font-heading text-3xl font-bold text-brand-plum">Community feedback</h2>
      <p className="mt-3 text-sm text-muted-foreground">Verified purchase reviews will appear when the public review feed is connected.</p>
    </section>
  </>;
}
