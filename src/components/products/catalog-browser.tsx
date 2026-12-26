"use client";

import { LISTING_CONDITIONS, conditionLabel } from "@/lib/listing-condition";
import Link from "next/link";
import { useState, type FormEvent } from "react";
import { useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { usePublicCategories } from "@/hooks/use-public-categories";
import {orderedCategories} from "@/lib/public-marketplace-model";
import { container, secondaryLink } from "@/components/shared/styles";
import { getListings } from "@/services/storefront";
import { ProductCard, ProductSkeleton } from "./product-card";

// Only forward query parameters supported by the Express validator.
const filterKeys = ["q", "category", "condition", "minPrice", "maxPrice", "location", "size", "color", "sort", "page"] as const;
const fieldClass = "mt-1 w-full min-h-10 rounded-lg border border-input bg-background px-3 text-sm";

export function CatalogBrowser() {
  const search = useSearchParams();
  const categoriesQuery=usePublicCategories();
  const categories=orderedCategories(categoriesQuery.data?.data??[]);
  const params = new URLSearchParams();
  for (const key of filterKeys) {
    const value = search.get(key);
    if (value) params.set(key, value);
  }
  params.set("limit", "12");
  const featured = search.get("featured") === "true";
  const query = useQuery({
    queryKey: ["public", "listings", params.toString(), featured],
    queryFn: ({ signal }) => getListings(params, featured, signal),
  });
  const pageHref = (page: number) => {
    const next = new URLSearchParams(params);
    next.delete("limit");
    next.set("page", String(page));
    if (featured) next.set("featured", "true");
    return "/listings?" + next.toString();
  };
  const selectedCategory = search.get("category") ?? "";
  const [filterError, setFilterError] = useState("");
  function validateFilters(event: FormEvent<HTMLFormElement>) {
    const fields = new FormData(event.currentTarget);
    const min = String(fields.get("minPrice") ?? "").trim();
    const max = String(fields.get("maxPrice") ?? "").trim();
    if (min && max && Number(min) > Number(max)) {
      event.preventDefault();
      setFilterError("Minimum price cannot exceed maximum price.");
    } else {
      setFilterError("");
    }
  }
  return <main className={`${container} py-12`}>
    <h1 className="font-heading text-4xl font-bold text-brand-plum">{featured ? "Featured listings" : "Browse listings"}</h1>
    <p className="mt-3 text-muted-foreground">Explore new and pre-owned fashion from approved sellers.</p>
    <div className="mt-8 grid gap-7 lg:grid-cols-[230px_minmax(0,1fr)]">
      <form key={search.toString()} action="/listings" method="get" onSubmit={validateFilters} className="h-fit space-y-4 rounded-xl border bg-card p-5">
        <h2 className="text-lg font-semibold">Filters</h2>
        {featured && <input type="hidden" name="featured" value="true" />}
        <label className="block text-sm font-medium">Search
          <Input name="q" defaultValue={search.get("q") ?? ""} maxLength={100} className="mt-1" placeholder="Product or description" />
        </label>
        <label className="block text-sm font-medium">Category
          <select name="category" defaultValue={selectedCategory} className={fieldClass}><option value="">All categories</option>{selectedCategory&&!categories.some(c=>c.slug===selectedCategory)&&<option value={selectedCategory}>{selectedCategory}</option>}{categories.map(c => <option key={c.slug} value={c.slug}>{c.name}</option>)}</select>
        </label>
        <label className="block text-sm font-medium">Condition
          <select name="condition" defaultValue={search.get("condition") ?? ""} className={fieldClass}><option value="">Any condition</option>{LISTING_CONDITIONS.map(value => <option key={value} value={value}>{conditionLabel(value)}</option>)}</select>
        </label>
        <label className="block text-sm font-medium">Min price (BDT)
          <Input name="minPrice" onChange={() => setFilterError("")} type="number" min="0" max="10000000" step="0.01" defaultValue={search.get("minPrice") ?? ""} className="mt-1" />
        </label>
        <label className="block text-sm font-medium">Max price (BDT)
          <Input name="maxPrice" onChange={() => setFilterError("")} type="number" min="0" max="10000000" step="0.01" defaultValue={search.get("maxPrice") ?? ""} className="mt-1" />
        </label>
        <label className="block text-sm font-medium">Location
          <Input name="location" maxLength={100} defaultValue={search.get("location") ?? ""} className="mt-1" placeholder="e.g. Cumilla" />
        </label>
        <label className="block text-sm font-medium">Size
          <Input name="size" maxLength={40} defaultValue={search.get("size") ?? ""} className="mt-1" placeholder="e.g. 42 or XL" />
        </label>
        <label className="block text-sm font-medium">Color
          <Input name="color" maxLength={40} defaultValue={search.get("color") ?? ""} className="mt-1" placeholder="e.g. Black" />
        </label>
        <label className="block text-sm font-medium">Sort
          <select name="sort" defaultValue={search.get("sort") ?? "newest"} className={fieldClass}>
            <option value="newest">Newest first</option><option value="oldest">Oldest first</option><option value="price_asc">Price: low to high</option><option value="price_desc">Price: high to low</option><option value="popular">Popular</option>
          </select>
        </label>
        {filterError && <p role="alert" className="text-sm text-destructive">{filterError}</p>}
        <Button type="submit" className="w-full">Apply filters</Button>
        <Link href="/listings" className={`${secondaryLink} w-full`}>Clear</Link>
      </form>
      <div>
        {query.isError ? <div role="alert" className="rounded-xl border bg-card p-8">Could not load products. Check the backend connection and filters. <Button variant="outline" onClick={() => query.refetch()}>Retry</Button></div>
          : query.isPending ? <div className="grid grid-cols-2 gap-4 lg:grid-cols-3" aria-label="Loading listings">{Array.from({ length: 6 }, (_, i) => <ProductSkeleton key={i} />)}</div>
          : <><p className="mb-4 text-sm text-muted-foreground">{query.data.meta.total} results</p>
            {!query.data.data.length ? <div className="rounded-xl border bg-card p-8 text-muted-foreground">No products match these filters.</div> : <div className="grid grid-cols-2 gap-3 lg:grid-cols-3 xl:grid-cols-4 sm:gap-5">{query.data.data.map(listing => <ProductCard key={listing.id} listing={listing} />)}</div>}
            {query.data.meta.totalPages > 1 && <nav aria-label="Product result pages" className="mt-8 flex flex-wrap items-center justify-center gap-4">
              {query.data.meta.page > 1 && <Link href={pageHref(query.data.meta.page - 1)} className={secondaryLink}>Previous</Link>}
              <span className="text-sm">Page {query.data.meta.page} of {query.data.meta.totalPages}</span>
              {query.data.meta.page < query.data.meta.totalPages && <Link href={pageHref(query.data.meta.page + 1)} className={secondaryLink}>Next</Link>}
            </nav>}
          </>}
      </div>
    </div>
  </main>;
}
