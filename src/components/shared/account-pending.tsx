import Link from "next/link";
import { container, primaryLink } from "./styles";

// Transitional routes keep the navigation meaningful without accepting credentials
// before Better Auth, JWT, role checks and CORS have been integrated.
export function AccountPending({ title }: { title: string }) {
  return <main className={`${container} py-16`}><div className="mx-auto max-w-lg rounded-xl border bg-card p-8 space-y-4 text-center"><h1 className="font-heading text-3xl font-bold text-brand-plum">{title}</h1><p className="text-muted-foreground">Secure account access is being connected. You can browse public listings now.</p><Link href="/listings" className={primaryLink}>Browse listings</Link></div></main>;
}
