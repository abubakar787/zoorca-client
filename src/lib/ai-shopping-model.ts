import { conditionLabel } from "@/lib/listing-condition";
import type { AiFilters } from "@/types/catalog";
import { normalizeAiSearchFilters } from "@/lib/ai-search-keyword";

// Construct a local route from a validated public filter snapshot.
export function assistantBrowseHref(filters?: AiFilters) {
  const query = new URLSearchParams();
  if (filters) {
    filters = normalizeAiSearchFilters(filters);
    for (const key of ["q", "category", "minPrice", "maxPrice", "condition", "location", "size", "color", "sort"] as const) {
      const value = filters[key];
      if (value !== null && value !== undefined && value !== "") query.set(key, String(value));
    }
  }
  return "/listings" + (query.size ? "?" + query.toString() : "");
}

export function assistantFilterLabels(filters: AiFilters, language: "en" | "bn") {
  filters = normalizeAiSearchFilters(filters);
  const bn = language === "bn";
  const labels: string[] = [];
  if (filters.category) labels.push(filters.category.replaceAll("-", " "));
  if (filters.q) labels.push(filters.q);
  if (filters.minPrice != null || filters.maxPrice != null) {
    const min = filters.minPrice, max = filters.maxPrice;
    labels.push(min != null && max != null ? `৳${min}–${max}` : min != null ? `৳${min}+` : `≤ ৳${max}`);
  }
  if (filters.condition) labels.push(conditionLabel(filters.condition, bn ? "bn" : "en"));
  if (filters.size) labels.push((bn ? "সাইজ: " : "Size: ") + filters.size);
  if (filters.color) labels.push((bn ? "রং: " : "Color: ") + filters.color);
  if (filters.location) labels.push(filters.location);
  return labels;
}

export function assistantError(status: number | undefined, lang: "en" | "bn") {
  if (status === 429) return lang === "bn" ? "একটু বিরতি নিয়ে আবার চেষ্টা করুন।" : "Please wait a moment before trying again.";
  if (status === 400) return lang === "bn" ? "প্রশ্নটি পরিবর্তন করুন। ব্যক্তিগত তথ্য, ফোন বা পেমেন্টের তথ্য লিখবেন না।" : "Please revise your question. Do not include personal, phone or payment details.";
  return lang === "bn" ? "সহকারী এখন সংযোগ করতে পারছে না। আবার চেষ্টা করুন অথবা সরাসরি পণ্য দেখুন।" : "The assistant cannot connect right now. Retry or browse products directly.";
}
