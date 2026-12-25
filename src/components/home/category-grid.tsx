import Image from "next/image";
import Link from "next/link";
import { collections, collectionHref } from "@/config/navigation";
import { container, secondaryLink } from "@/components/shared/styles";

export function CategoryGrid({ showHeading = true }: { showHeading?: boolean }) {
  return <section className={`${container} py-10 md:py-14`}>
    {showHeading && <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div><h2 className="font-heading text-3xl font-bold text-brand-plum">Shop by category</h2><p className="mt-2 text-sm text-muted-foreground">Find a style that feels like you.</p></div>
      <Link href="/categories" className={secondaryLink}>View all</Link>
    </div>}
    <div className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 xl:grid-cols-5">
      {collections.map(collection => <Link key={collection.slug} href={collectionHref(collection.slug)} className="group">
        <div className="relative aspect-[1.86] overflow-hidden rounded-xl bg-muted">
          <Image src={collection.image} fill sizes="(max-width:640px) 50vw, 20vw" alt={collection.name + " collection"} className="object-cover transition-transform duration-500 group-hover:scale-105 motion-reduce:transform-none" />
        </div>
        <h3 className="mt-3 font-semibold group-hover:text-primary">{collection.name}</h3>
      </Link>)}
    </div>
  </section>;
}
