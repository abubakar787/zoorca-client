"use client";
import { useEffect, useSyncExternalStore } from "react";
import { addEntry, CART_KEY, normalizeCart, readCart, type CartEntry } from "@/lib/cart-model";

type Snapshot = { ready: boolean; items: CartEntry[] };
const initial: Snapshot = { ready: false, items: [] };
let snapshot = initial;
const listeners = new Set<() => void>();
const subscribe = (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener); }; };
const getSnapshot = () => snapshot;
const getServerSnapshot = () => initial;
function publish(items: CartEntry[], persist = true) {
  if (persist) {
    try { localStorage.setItem(CART_KEY, JSON.stringify(items)); } catch { /* memory-only fallback */ }
  }
  if (!snapshot.ready || JSON.stringify(items) !== JSON.stringify(snapshot.items)) {
    snapshot = { ready: true, items };
    listeners.forEach(listener => listener());
  }
}
function sync() {
  try { publish(readCart(localStorage.getItem(CART_KEY)), false); }
  catch { publish(normalizeCart(snapshot.items), false); }
}
function initialize() { if (!snapshot.ready) sync(); }
export function addToCart(id: string) {
  initialize();
  const next = addEntry(snapshot.items, id);
  publish(next.items);
  return next.result;
}
export function removeFromCart(id: string) {
  initialize();
  publish(normalizeCart(snapshot.items).filter(item => item.id !== id.toLowerCase()));
}
export function useCart() {
  const state = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  useEffect(() => {
    initialize();
    const storage = (event: StorageEvent) => { if (event.key === CART_KEY || event.key === null) sync(); };
    const prune = () => publish(normalizeCart(snapshot.items), false);
    window.addEventListener("storage", storage);
    window.addEventListener("focus", prune);
    const timer = window.setInterval(prune, 60_000);
    return () => { window.removeEventListener("storage", storage); window.removeEventListener("focus", prune); window.clearInterval(timer); };
  }, []);
  return state;
}
