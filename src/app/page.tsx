import { Hero } from "@/components/home/hero";
import { CategoryGrid } from "@/components/home/category-grid";
import { HomeListings } from "@/components/home/home-listings";
import { HomeInformation } from "@/components/home/home-information";

/** Storefront composition: components stay independent for reuse by future brands. */
export default function HomePage() {
  return <main>
    <Hero />
    <CategoryGrid />
    <HomeListings featured />
    <HomeListings />
    <HomeInformation />
  </main>;
}
