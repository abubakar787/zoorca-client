import Link from "next/link";
import { primaryLink, secondaryLink } from "@/components/shared/styles";
export default function NotFound(){
  return <main className="mx-auto w-full max-w-2xl px-5 py-16 text-center"><p className="font-heading text-7xl font-bold text-primary">404</p><h1 className="mt-3 font-heading text-3xl font-bold">We couldn't find that page.</h1><p className="mt-3 text-muted-foreground">The listing or page may have moved or is no longer available.</p><div className="mt-6 flex flex-wrap justify-center gap-3"><Link href="/" className={primaryLink}>Back to home</Link><Link href="/listings" className={secondaryLink}>Browse listings</Link></div></main>;
}
