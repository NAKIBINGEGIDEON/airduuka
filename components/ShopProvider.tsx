"use client";
import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { formatMoney } from "@/lib/fx";
import type { CartLine } from "@/lib/types";

interface Ctx {
  currency: string;
  locale: string;
  fromUgx: Record<string, number>;
  money: (ugx: number) => string;
  cart: CartLine[];
  add: (l: CartLine) => void;
  setQty: (productId: string, variantId: string | undefined, qty: number, size?: string) => void;
  clear: () => void;
  count: number;
  toast: string | null;
}
const ShopCtx = createContext<Ctx | null>(null);
export const useShop = () => useContext(ShopCtx)!;

const KEY = "airduuka_cart_v1";

export function ShopProvider({ children, currency, locale, fromUgx }: { children: React.ReactNode; currency: string; locale: string; fromUgx: Record<string, number> }) {
  const [cart, setCart] = useState<CartLine[]>([]);
  const [toast, setToast] = useState<string | null>(null);
  useEffect(() => {
    try {
      setCart(JSON.parse(localStorage.getItem(KEY) || "[]"));
    } catch {}
  }, []);
  const save = useCallback((next: CartLine[]) => {
    setCart(next);
    try {
      localStorage.setItem(KEY, JSON.stringify(next));
    } catch {}
  }, []);
  const add = (l: CartLine) => {
    const i = cart.findIndex((x) => x.productId === l.productId && x.variantId === l.variantId && x.size === l.size);
    const next = [...cart];
    if (i >= 0) next[i] = { ...next[i], qty: next[i].qty + l.qty };
    else next.push(l);
    save(next);
    setToast("Added to cart ✓");
    setTimeout(() => setToast(null), 1800);
  };
  const setQty = (productId: string, variantId: string | undefined, qty: number, size?: string) =>
    save(cart.map((x) => (x.productId === productId && x.variantId === variantId && x.size === size ? { ...x, qty } : x)).filter((x) => x.qty > 0));
  return (
    <ShopCtx.Provider
      value={{ currency, locale, fromUgx, money: (u) => formatMoney(u, currency, { fromUgx }), cart, add, setQty, clear: () => save([]), count: cart.reduce((s, l) => s + l.qty, 0), toast }}
    >
      {children}
      {toast && <div className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-full bg-ink-900 px-5 py-2.5 text-sm font-medium text-white shadow-card">{toast}</div>}
    </ShopCtx.Provider>
  );
}

export function setPref(name: "cur" | "lang", value: string) {
  document.cookie = `${name}=${value};path=/;max-age=31536000;samesite=lax`;
  location.reload();
}
