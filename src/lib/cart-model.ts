// Persist only public listing IDs and their addition time, never prices or account data.
export const CART_KEY = "zoorca.cart.v1";
export const CART_TTL = 7 * 24 * 60 * 60 * 1000;
export const CART_LIMIT = 20;
export const isListingId = (value: unknown): value is string =>
  typeof value === "string" && /^[a-f0-9]{24}$/i.test(value);
export type CartEntry = { id: string; addedAt: number };
export function normalizeCart(value: unknown, now = Date.now()): CartEntry[] {
  if (!Array.isArray(value)) return [];
  const result: CartEntry[] = [];
  const seen = new Set<string>();
  for (const item of value) {
    if (!item || !isListingId(item.id) || !Number.isSafeInteger(item.addedAt) ||
        item.addedAt > now || item.addedAt <= now - CART_TTL) continue;
    const id = item.id.toLowerCase();
    if (seen.has(id)) continue;
    seen.add(id);
    result.push({ id, addedAt: item.addedAt });
    if (result.length === CART_LIMIT) break;
  }
  return result;
}
export function readCart(text: string | null, now = Date.now()) {
  try { return normalizeCart(JSON.parse(text ?? "[]"), now); }
  catch { return []; }
}
export function addEntry(entries: CartEntry[], id: string, now = Date.now()) {
  const items = normalizeCart(entries, now);
  if (!isListingId(id)) return { items, result: "invalid" as const };
  id = id.toLowerCase();
  if (items.some(item => item.id === id)) return { items, result: "exists" as const };
  if (items.length >= CART_LIMIT) return { items, result: "full" as const };
  return { items: [{ id, addedAt: now }, ...items], result: "added" as const };
}
export const checkoutHref = (id: string) => "/checkout?listingId=" + encodeURIComponent(id);
