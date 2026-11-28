"use client";
import { useEffect, useState } from "react";
import type { OrderLine } from "@/lib/types";
import { useShop } from "./ShopProvider";

export interface Quote { lines: OrderLine[]; subtotalUGX: number; shippingUGX: number; totalUGX: number; depositPercent: number }

export function useQuote() {
  const { cart, locale } = useShop();
  const [q, setQ] = useState<Quote | null>(null);
  useEffect(() => {
    fetch("/api/quote", { method: "POST", body: JSON.stringify({ lines: cart, locale }) })
      .then((r) => r.json())
      .then(setQ);
  }, [cart, locale]);
  return q;
}
