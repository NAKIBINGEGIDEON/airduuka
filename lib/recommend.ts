import type { Interest } from "./interest";
import type { Product } from "./types";

const days = (iso: string) => (Date.now() - Date.parse(iso)) / 86_400_000;

/** Popularity across all visitors: views, add-to-carts, featured flag and freshness. */
export function trendingScore(p: Product) {
  return (p.views ?? 0) + (p.carts ?? 0) * 5 + (p.featured ? 15 : 0) + Math.max(0, 10 - days(p.createdAt));
}

/** Personal score: categories they browse, words they searched, items like the ones they viewed. */
export function personalScore(p: Product, i: Interest, viewedCats: Set<string>) {
  const text = `${p.title.en} ${p.title.sw ?? ""} ${p.description.en} ${p.category}`.toLowerCase();
  let s = (i.c[p.category] ?? 0) * 10;
  if (viewedCats.has(p.category)) s += 8;
  for (const q of i.q) if (q && text.includes(q.toLowerCase())) s += 12;
  return s + trendingScore(p) * 0.3;
}

export function rankProducts(products: Product[], interest: Interest) {
  const live = products.filter((p) => p.stock !== "out_of_stock");
  const byId = new Map(live.map((p) => [p.id, p]));
  const viewedCats = new Set(interest.v.map((id) => byId.get(id)?.category).filter(Boolean) as string[]);
  const recent = interest.v.map((id) => byId.get(id)).filter(Boolean) as Product[];
  const forYou = live
    .filter((p) => !interest.v.slice(0, 3).includes(p.id)) // don't repeat what they just looked at
    .map((p) => ({ p, s: personalScore(p, interest, viewedCats) }))
    .sort((a, b) => b.s - a.s)
    .map((x) => x.p);
  const trending = [...live].sort((a, b) => trendingScore(b) - trendingScore(a));
  return { forYou, trending, recent };
}

/** Classify where a visitor came from using utm_source or the referrer. */
export function classifySource(utm: string | null, referrer: string) {
  const s = (utm || referrer || "").toLowerCase();
  if (!s) return "direct";
  for (const k of ["facebook", "instagram", "tiktok", "whatsapp", "google", "telegram", "twitter", "x.com", "youtube"]) if (s.includes(k)) return k === "x.com" ? "twitter" : k;
  if (/fb\.|m\.facebook|l\.facebook/.test(s)) return "facebook";
  if (/wa\.me/.test(s)) return "whatsapp";
  return utm ? utm : "other";
}
