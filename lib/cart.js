"use client";
import { useCallback, useEffect, useState } from "react";

// The basket lives in the browser until the customer reaches payment. It only holds choices
// (match, quantities, names). Prices and availability always come from the server.
const KEY = "sa_cart_v1";
const EMPTY = { slug: null, qty: {}, seats: {}, names: [], email: "", phone: "" };

export function readCart() {
  try { return { ...EMPTY, ...(JSON.parse(localStorage.getItem(KEY)) || {}) }; } catch { return { ...EMPTY }; }
}
export function writeCart(cart) {
  try { localStorage.setItem(KEY, JSON.stringify(cart)); } catch {}
  window.dispatchEvent(new Event("sa-cart"));
}
export function clearCart() { try { localStorage.removeItem(KEY); } catch {} window.dispatchEvent(new Event("sa-cart")); }

export function useCart() {
  const [cart, setCart] = useState(null); // null until read on the client
  useEffect(() => {
    const sync = () => setCart(readCart());
    sync();
    window.addEventListener("sa-cart", sync);
    window.addEventListener("storage", sync);
    return () => { window.removeEventListener("sa-cart", sync); window.removeEventListener("storage", sync); };
  }, []);
  const update = useCallback((patch) => { const next = { ...readCart(), ...(typeof patch === "function" ? patch(readCart()) : patch) }; writeCart(next); }, []);
  return [cart, update];
}

export async function api(path, { method = "GET", body } = {}) {
  let res;
  try { res = await fetch(path, { method, headers: body ? { "Content-Type": "application/json" } : undefined, body: body ? JSON.stringify(body) : undefined, cache: "no-store" }); }
  catch { return { ok: false, status: 0, data: { error: "You appear to be offline. Check your connection and try again." } }; }
  let data = {};
  try { data = await res.json(); } catch {}
  return { ok: res.ok, status: res.status, data };
}
