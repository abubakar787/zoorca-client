// A per-tab retry reference, not an authentication token. Persist only the
// opaque UUID, scoped to the buyer and canonical public listing IDs.
// Never persist shipping details, payment information, credentials, or prices.
type RetryStorage = Pick<Storage,"getItem"|"setItem"|"removeItem">;
const validUUID = /^[a-f0-9]{8}-[a-f0-9]{4}-[1-8][a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i;
export const checkoutAttemptKey = (buyerId:string, listingIds:string[]) =>
  "zoorca.checkout-retry.v1:" + encodeURIComponent(buyerId) + ":" + listingIds.map(id=>id.toLowerCase()).sort().join(",");
export function readCheckoutAttempt(storage:RetryStorage|undefined,key:string) {
  try {
    const value=storage?.getItem(key);
    return value&&validUUID.test(value)?value.toLowerCase():null;
  } catch { return null; }
}
export function writeCheckoutAttempt(storage:RetryStorage|undefined,key:string,id:string) {
  if (!validUUID.test(id) || !storage) return false;
  try {storage.setItem(key,id.toLowerCase());return true;} catch {return false;}
}
export function clearCheckoutAttempt(storage:RetryStorage|undefined,key:string,id:string) {
  try { if(readCheckoutAttempt(storage,key)===id.toLowerCase())storage?.removeItem(key); } catch {/* storage can be unavailable */}
}
export function checkoutStorage(): RetryStorage|undefined {
  try { return typeof window==="undefined"?undefined:window.sessionStorage; } catch { return undefined; }
}
