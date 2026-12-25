import type { Metadata } from "next";
import { CategoryGrid } from "@/components/home/category-grid";
import { container } from "@/components/shared/styles";
export const metadata: Metadata = { title: "Categories" };
export default function CategoriesPage() {
  return <main><div className={`${container} pt-12`}><h1 className="font-heading text-4xl font-bold text-brand-plum">All categories</h1><p className="mt-3 text-muted-foreground">Choose a collection to browse.</p></div><CategoryGrid showHeading={false} /></main>;
}
