import Link from "next/link";
import { ShieldAlert } from "lucide-react";
import { primaryLink, secondaryLink } from "@/components/shared/styles";
export default function UnauthorizedPage(){
  return <main className="mx-auto w-full max-w-xl px-5 py-16"><section className="rounded-2xl border bg-card p-8 text-center"><ShieldAlert className="mx-auto mb-4 size-12 text-primary"/><h1 className="font-heading text-3xl font-bold">Access restricted</h1><p className="mt-3 text-muted-foreground">Your account does not have permission to open this page. Sign in with the appropriate account or return to the storefront.</p><div className="mt-6 flex flex-wrap justify-center gap-3"><Link href="/" className={primaryLink}>Return home</Link><Link href="/account" className={secondaryLink}>My account</Link></div></section></main>;
}
