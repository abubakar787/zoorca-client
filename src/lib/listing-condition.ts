export const LISTING_CONDITIONS = ["new", "like-new", "used", "refurbished"] as const;
export type ListingCondition = (typeof LISTING_CONDITIONS)[number];
export const isListingCondition = (value: string): value is ListingCondition =>
  LISTING_CONDITIONS.some(condition => condition === value);
const labels: Record<ListingCondition, [string, string]> = {
  new: ["New", "নতুন"],
  "like-new": ["Like new", "নতুনের মতো"],
  used: ["Pre-owned", "ব্যবহৃত"],
  refurbished: ["Refurbished", "সংস্কার করা"],
};
export function conditionLabel(condition: ListingCondition, language: "en" | "bn" = "en") {
  return labels[condition][language === "bn" ? 1 : 0];
}
