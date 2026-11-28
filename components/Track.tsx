"use client";
import { useEffect } from "react";
import { classifySource } from "@/lib/recommend";
import { INTEREST_COOKIE, parseInterest, type Interest } from "@/lib/interest";

function readInterest(): Interest {
  const m = document.cookie.match(new RegExp(`(?:^|; )${INTEREST_COOKIE}=([^;]*)`));
  return parseInterest(m?.[1]);
}
function writeInterest(i: Interest) {
  const top = Object.entries(i.c).sort((a, b) => b[1] - a[1]).slice(0, 6);
  const small = { c: Object.fromEntries(top.map(([k, v]) => [k, Math.round(v * 10) / 10])), v: i.v.slice(0, 12), q: i.q.slice(0, 6), s: i.s };
  document.cookie = `${INTEREST_COOKIE}=${encodeURIComponent(JSON.stringify(small))};path=/;max-age=${60 * 60 * 24 * 90};samesite=lax`;
}
function send(body: object) {
  try {
    navigator.sendBeacon?.("/api/track", JSON.stringify(body)) || fetch("/api/track", { method: "POST", body: JSON.stringify(body), keepalive: true });
  } catch {}
}

/** Remember what this visitor likes (cookie, for recommendations) and log it for the seller dashboard. */
export function track(type: "view" | "search" | "cart", data: { productId?: string; category?: string; q?: string }) {
  const i = readInterest();
  for (const k of Object.keys(i.c)) i.c[k] *= 0.92; // older interests fade
  if (data.category) i.c[data.category] = (i.c[data.category] ?? 0) + (type === "cart" ? 3 : 1);
  if (data.productId && type === "view") i.v = [data.productId, ...i.v.filter((x) => x !== data.productId)];
  if (data.q) i.q = [data.q.toLowerCase().slice(0, 30), ...i.q.filter((x) => x !== data.q!.toLowerCase())];
  writeInterest(i);
  const key = `ad_t_${type}_${data.productId ?? data.q ?? ""}`;
  try {
    if (sessionStorage.getItem(key)) return; // count once per visit
    sessionStorage.setItem(key, "1");
  } catch {}
  send({ type, ...data, source: i.s });
}

export default function Track(props: { type: "visit" | "view" | "search"; productId?: string; category?: string; q?: string }) {
  const { type, productId, category, q } = props;
  useEffect(() => {
    if (type === "visit") {
      try {
        if (sessionStorage.getItem("ad_visit")) return;
        sessionStorage.setItem("ad_visit", "1");
      } catch {}
      const source = classifySource(new URLSearchParams(location.search).get("utm_source"), document.referrer.includes(location.host) ? "" : document.referrer);
      const i = readInterest();
      if (!i.s) {
        i.s = source;
        writeInterest(i);
      }
      send({ type: "visit", source });
      return;
    }
    track(type, { productId, category, q });
  }, [type, productId, category, q]);
  return null;
}
