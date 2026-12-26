import Link from "next/link";
import {container,secondaryLink} from "@/components/shared/styles";
import {siteConfig} from "@/config/site";
const content={
 terms:{title:"Marketplace terms",intro:"Guidance for using the Zoorca academic marketplace demonstration.",sections:[
  ["Accounts and listings","Use your own account and accurate information. Sellers must be approved and listings moderated before publication. Do not submit prohibited content, false claims or other people's private information."],
  ["Purchases","Review the item's condition, attributes and price before checkout. Each listing represents one available item. Checkout confirms the current amount and eligibility; a cart alone does not reserve stock."],
  ["Payments and reviews","This demonstration uses sandbox payments. Verify order status from your account, confirm receipt only after delivery, and review your own completed purchases. Do not submit real payment credentials or identity documents in demo testing."],
 ]},
 privacy:{title:"Privacy information",intro:"Overview of data used by the current demonstration. This is not a final commercial privacy notice.",sections:[
  ["Account and fulfilment","Account details, profile information, shipping information and order history are used for authentication, seller approval and order fulfilment. Verification documents are restricted to authorized review."],
  ["Payment and AI","Checkout uses hosted payment providers. AI searches the public catalog and sends shopping queries to the configured AI provider. Do not enter personal or payment details in the assistant."],
  ["Cart and follow-up","The cart is stored locally for up to seven days; signed-in purchase interest supports recovery. Follow-up contact requires your permission. Use account settings or contact support for questions."],
 ]},
 returns:{title:"Returns & payment support",intro:"Current order and payment workflow for the academic demonstration.",sections:[
  ["Order status","Check your order dashboard to see the latest status. Unpaid eligible orders may be cancelled. Contact support about a paid order, shipping problem or refund request."],
  ["Refund verification","Refund status is updated from verified payment processing or review. A request is not confirmation of a refund. No real funds should be used in sandbox testing."],
  ["Commercial policy pending","Actual shipping, returns, eligibility periods, charges and refund terms must be approved by Zoorca before a commercial launch. No delivery or refund deadline is promised by this demonstration."],
 ]},
} as const;
export function MarketplacePolicy({kind}:{kind:keyof typeof content}){
 const item=content[kind];return <main className={container+" py-12"}><div className="mx-auto max-w-3xl space-y-7"><p className="text-sm font-semibold text-primary">Demo marketplace</p><h1 className="font-heading text-4xl font-bold text-brand-plum">{item.title}</h1><p className="text-muted-foreground">{item.intro}</p>{item.sections.map(([title,body])=><section key={title} className="space-y-2 border-t pt-5"><h2 className="font-heading text-xl font-bold">{title}</h2><p className="leading-relaxed text-muted-foreground">{body}</p></section>)}<div className="rounded-2xl border bg-card p-5"><p className="text-sm">For questions contact {siteConfig.support.email}. Final commercial policies require owner approval before real payments and public launch.</p><Link href="/contact" className={secondaryLink+" mt-4"}>Contact support</Link></div></div></main>;
}
