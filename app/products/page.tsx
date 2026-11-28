import Link from "next/link";
import ProductCard from "@/components/ProductCard";
import Track from "@/components/Track";
import { CATEGORIES } from "@/lib/config";
import { list } from "@/lib/db";
import { getPrefs } from "@/lib/prefs";
import { unitPriceUGX } from "@/lib/pricing";

export const dynamic = "force-dynamic";
export const metadata = { title: "All products" };

export default async function Products({ searchParams }: { searchParams: Promise<{ q?: string; cat?: string; sort?: string; max?: string }> }) {
  const { q = "", cat = "", sort = "new", max = "" } = await searchParams;
  const { currency, locale, rates, d } = await getPrefs();
  let items = await list("products");
  if (cat) items = items.filter((p) => p.category === cat);
  if (q) {
    const s = q.toLowerCase();
    items = items.filter((p) => [p.title.en, p.title.lg, p.title.sw, p.title.zh, p.description.en, p.category].join(" ").toLowerCase().includes(s));
  }
  if (Number(max) > 0) items = items.filter((p) => unitPriceUGX(p, rates) <= Number(max));
  if (sort === "low") items.sort((a, b) => unitPriceUGX(a, rates) - unitPriceUGX(b, rates));
  if (sort === "high") items.sort((a, b) => unitPriceUGX(b, rates) - unitPriceUGX(a, rates));
  const link = (o: Record<string, string>) => "/products?" + new URLSearchParams({ ...(q && { q }), ...(cat && { cat }), ...(max && { max }), sort, ...o }).toString();
  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      {(q || cat) && <Track type="search" q={q || undefined} category={cat || undefined} />}
      <h1 className="h2">{q ? `Results for “${q}”` : Number(max) > 0 ? `🎁 Gifts under UGX ${Number(max).toLocaleString()}` : cat ? CATEGORIES.find((c) => c.id === cat)?.en : d.allProducts}</h1>
      <div className="mt-4 flex flex-wrap gap-2">
        <Link href={link({ cat: "" })} className={`rounded-full px-4 py-1.5 text-sm ring-1 ${!cat ? "bg-ink-900 text-white ring-ink-900" : "bg-white ring-ink-100"}`}>All</Link>
        {CATEGORIES.map((c) => (
          <Link key={c.id} href={link({ cat: c.id })} className={`rounded-full px-4 py-1.5 text-sm ring-1 ${cat === c.id ? "bg-ink-900 text-white ring-ink-900" : "bg-white ring-ink-100"}`}>
            {c.icon} {(c as Record<string, string>)[locale] || c.en}
          </Link>
        ))}
      </div>
      <div className="mt-4 flex items-center justify-between text-sm text-ink-500">
        <span>{items.length} products</span>
        <span className="flex gap-3">
          Sort:
          {[["new", "Newest"], ["low", "Price ↑"], ["high", "Price ↓"]].map(([k, l]) => (
            <Link key={k} href={link({ sort: k })} className={sort === k ? "font-semibold text-ink-900" : ""}>{l}</Link>
          ))}
        </span>
      </div>
      <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
        {items.map((p) => (
          <ProductCard key={p.id} p={p} rates={rates} currency={currency} locale={locale} />
        ))}
      </div>
      {!items.length && <p className="mt-10 text-center text-ink-500">Nothing found. Can&apos;t find it? Send us a Taobao or Pinduoduo link on WhatsApp and we&apos;ll source it for you.</p>}
    </div>
  );
}
