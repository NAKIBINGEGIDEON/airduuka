import Link from "next/link";
import ProductCard from "@/components/ProductCard";
import { CATEGORIES } from "@/lib/config";
import { list } from "@/lib/db";
import { getPrefs } from "@/lib/prefs";
import { unitPriceUGX } from "@/lib/pricing";
import { trendingScore } from "@/lib/recommend";
import { summarize, verifiedReviews } from "@/lib/reviews";
import { christmasOn } from "@/lib/season";
import type { Product } from "@/lib/types";

export const dynamic = "force-dynamic";
export const metadata = { title: "Today's deals" };

export default async function Deals() {
  const { currency, locale, rates } = await getPrefs();
  const ratings = summarize(await verifiedReviews());
  const xmas = christmasOn();
  const all = (await list("products")).filter((p) => p.stock !== "out_of_stock").sort((a, b) => trendingScore(b) - trendingScore(a));
  const sections: { id: string; title: string; href: string; items: Product[] }[] = [
    { id: "gifts", title: xmas ? "🎁 Christmas gifts under UGX 50,000" : "🏷️ Under UGX 50,000", href: "/products?max=50000", items: all.filter((p) => unitPriceUGX(p, rates) <= 50000) },
    { id: "picks", title: "⭐ Airduuka's picks", href: "/products?sort=best", items: all.filter((p) => p.featured) },
    { id: "kampala", title: "📍 Ready in Kampala, no waiting", href: "/products?ready=1", items: all.filter((p) => (p.stockQty ?? 0) > 0) },
    { id: "best", title: "🔥 Best sellers", href: "/products?sort=best", items: all.slice(0, 10) },
  ].filter((s) => s.items.length);
  const card = (p: Product) => <ProductCard key={p.id} p={p} rating={ratings[p.id]} rates={rates} currency={currency} locale={locale} badge={xmas && p.featured ? "🎁 Gift idea" : undefined} />;
  return (
    <div className="bg-[#eaeaed] pb-6">
      <div className={`${xmas ? "bg-gradient-to-r from-[#c8102e] to-[#7d0a1d]" : "bg-gradient-to-r from-brand-700 to-brand-500"} text-white`}>
        <div className="mx-auto max-w-[1500px] px-4 py-6 md:py-8">
          <h1 className="text-2xl font-extrabold md:text-4xl">{xmas ? "🎄 Christmas deals" : "Today's deals"}</h1>
          <p className="mt-1 text-sm text-white/90">Hand-picked from Taobao &amp; Pinduoduo, priced in Shillings. Book any of them with a small deposit.</p>
          <div className="mt-4 flex gap-2 overflow-x-auto [scrollbar-width:none]">
            {sections.map((s) => <a key={s.id} href={`#${s.id}`} className="shrink-0 rounded-full bg-white/15 px-3 py-1 text-xs font-medium ring-1 ring-white/30 md:text-sm">{s.title}</a>)}
            {CATEGORIES.map((c) => <Link key={c.id} href={`/products?cat=${c.id}&max=100000`} className="shrink-0 rounded-full bg-white/15 px-3 py-1 text-xs ring-1 ring-white/30 md:text-sm">{c.icon} {c.en} under 100k</Link>)}
          </div>
        </div>
      </div>
      <div className="mx-auto mt-3 max-w-[1500px] space-y-3 md:px-4">
        {sections.map((s) => (
          <section key={s.id} id={s.id} className="scroll-mt-32 bg-white px-3 py-4 shadow-sm md:px-5">
            <div className="flex items-baseline gap-3">
              <h2 className="text-base font-extrabold md:text-xl">{s.title}</h2>
              <Link href={s.href} className="text-[13px] font-semibold text-brand-600 hover:underline">See all ›</Link>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3 md:gap-4 lg:grid-cols-5 xl:grid-cols-6">{s.items.slice(0, 12).map(card)}</div>
          </section>
        ))}
      </div>
    </div>
  );
}
