import Link from "next/link";
import AutoSelect from "@/components/AutoSelect";
import ProductCard from "@/components/ProductCard";
import Track from "@/components/Track";
import { CATEGORIES, config } from "@/lib/config";
import { list } from "@/lib/db";
import { getPrefs } from "@/lib/prefs";
import { unitPriceUGX } from "@/lib/pricing";
import { trendingScore } from "@/lib/recommend";
import { summarize, verifiedReviews } from "@/lib/reviews";

export const dynamic = "force-dynamic";
export const metadata = { title: "All products" };

const PRICES: [string, number, number][] = [
  ["Under UGX 50,000", 0, 50000],
  ["UGX 50,000 – 100,000", 50000, 100000],
  ["UGX 100,000 – 250,000", 100000, 250000],
  ["UGX 250,000 – 500,000", 250000, 500000],
  ["Over UGX 500,000", 500000, 0],
];
const SORTS: [string, string][] = [["best", "Best sellers"], ["new", "Newest arrivals"], ["low", "Price: low to high"], ["high", "Price: high to low"], ["rating", "Customer reviews"]];

type SP = { q?: string; cat?: string; sort?: string; max?: string; min?: string; ready?: string; rated?: string };

export default async function Products({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const { q = "", cat = "", sort = "best", max = "", min = "", ready = "", rated = "" } = sp;
  const { currency, locale, rates, d } = await getPrefs();
  const ratings = summarize(await verifiedReviews());
  let items = (await list("products")).filter((p) => p.stock !== "out_of_stock");
  if (cat) items = items.filter((p) => p.category === cat);
  if (q) {
    const words = q.toLowerCase().split(/\s+/).filter(Boolean);
    items = items.filter((p) => {
      const text = [p.title.en, p.title.lg, p.title.sw, p.title.zh, p.description.en, p.category, p.brand].join(" ").toLowerCase();
      return words.every((w) => text.includes(w));
    });
  }
  if (Number(min) > 0) items = items.filter((p) => unitPriceUGX(p, rates) >= Number(min));
  if (Number(max) > 0) items = items.filter((p) => unitPriceUGX(p, rates) <= Number(max));
  if (ready) items = items.filter((p) => (p.stockQty ?? 0) > 0);
  if (rated) items = items.filter((p) => (ratings[p.id]?.avg ?? 0) >= 4);
  const price = (p: (typeof items)[number]) => unitPriceUGX(p, rates);
  if (sort === "best") items.sort((a, b) => trendingScore(b) - trendingScore(a));
  if (sort === "new") items.sort((a, b) => (b.createdAt > a.createdAt ? 1 : -1));
  if (sort === "low") items.sort((a, b) => price(a) - price(b));
  if (sort === "high") items.sort((a, b) => price(b) - price(a));
  if (sort === "rating") items.sort((a, b) => (ratings[b.id]?.avg ?? 0) - (ratings[a.id]?.avg ?? 0) || (ratings[b.id]?.count ?? 0) - (ratings[a.id]?.count ?? 0));

  const cur: Record<string, string> = Object.fromEntries(Object.entries({ q, cat, sort, max, min, ready, rated }).filter(([, v]) => v));
  const link = (o: Record<string, string>) => {
    const next = Object.fromEntries(Object.entries({ ...cur, ...o }).filter(([, v]) => v));
    return "/products?" + new URLSearchParams(next).toString();
  };
  const catLabel = (id: string) => {
    const c = CATEGORIES.find((x) => x.id === id);
    return c ? (c as Record<string, string>)[locale] || c.en : id;
  };
  const heading = q ? `“${q}”` : Number(max) > 0 && !min && !cat ? `Gifts under UGX ${Number(max).toLocaleString()}` : cat ? catLabel(cat) : ready ? "Ready in Kampala" : d.allProducts;
  const filterOn = Boolean(cat || min || max || ready || rated);
  const side = "block py-0.5 text-[13px] text-ink-800 hover:text-brand-600";

  const Filters = (
    <>
      <div className="font-bold">Department</div>
      <div className="mt-1 space-y-0.5">
        {cat && <Link href={link({ cat: "" })} className={side}>‹ Any department</Link>}
        {CATEGORIES.map((c) => (
          <Link key={c.id} href={link({ cat: c.id })} className={`${side} ${cat === c.id ? "font-bold text-ink-900" : ""}`}>{c.icon} {catLabel(c.id)}</Link>
        ))}
      </div>
      <div className="mt-5 font-bold">Delivery</div>
      <Link href={link({ ready: ready ? "" : "1" })} className={`${side} mt-1 flex items-center gap-2`}>
        <span className={`grid h-4 w-4 place-items-center rounded-sm text-[10px] ring-1 ${ready ? "bg-brand-500 text-white ring-brand-500" : "ring-ink-300"}`}>{ready && "✓"}</span> Ready in Kampala
      </Link>
      <div className="mt-1 text-[12px] text-ink-500">Everything else flies in {config.deliveryDays}</div>
      <div className="mt-5 font-bold">Customer reviews</div>
      <Link href={link({ rated: rated ? "" : "1" })} className={`${side} mt-1`}><span className="text-amber-500">★★★★☆</span> &amp; up {rated && "✓"}</Link>
      <div className="mt-5 font-bold">Price</div>
      <div className="mt-1 space-y-0.5">
        {PRICES.map(([l, a, b]) => {
          const on = String(a || "") === min && String(b || "") === max;
          return <Link key={l} href={link({ min: on ? "" : a ? String(a) : "", max: on ? "" : b ? String(b) : "" })} className={`${side} ${on ? "font-bold text-ink-900" : ""}`}>{l}</Link>;
        })}
      </div>
      <form action="/products" className="mt-2 flex items-center gap-1.5">
        {Object.entries(cur).filter(([k]) => k !== "min" && k !== "max").map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
        <input name="min" defaultValue={min} placeholder="Min" inputMode="numeric" className="w-20 rounded border border-ink-300 px-2 py-1 text-[13px]" />
        <input name="max" defaultValue={max} placeholder="Max" inputMode="numeric" className="w-20 rounded border border-ink-300 px-2 py-1 text-[13px]" />
        <button className="rounded-full px-2.5 py-1 text-[13px] ring-1 ring-ink-300 hover:bg-ink-100">Go</button>
      </form>
      {filterOn && <Link href={link({ cat: "", min: "", max: "", ready: "", rated: "" })} className="mt-5 block text-[13px] text-brand-600 hover:underline">Clear all filters</Link>}
    </>
  );

  return (
    <div className="bg-white">
      {(q || cat) && <Track type="search" q={q || undefined} category={cat || undefined} />}
      {/* RESULTS BAR */}
      <div className="border-b border-ink-100 shadow-sm">
        <div className="mx-auto flex max-w-[1500px] flex-wrap items-center justify-between gap-2 px-3 py-2 text-sm md:px-4">
          <div>
            <span className="text-ink-700">{items.length} {items.length === 1 ? "result" : "results"} {q || cat ? "for " : ""}</span>
            <b className="text-[#c45500]">{heading}</b>
          </div>
          <form action="/products" className="flex items-center gap-2">
            {Object.entries(cur).filter(([k]) => k !== "sort").map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
            <label className="flex items-center gap-1 rounded-lg bg-ink-100/70 px-2 py-1 text-[13px] shadow-sm ring-1 ring-ink-300">
              Sort by:
              <AutoSelect name="sort" defaultValue={sort} className="bg-transparent font-semibold outline-none">
                {SORTS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
              </AutoSelect>
            </label>
            <noscript><button className="rounded-lg px-2 py-1 text-[13px] ring-1 ring-ink-300">Apply</button></noscript>
          </form>
        </div>
        {/* phone: quick filter chips */}
        <div className="flex gap-2 overflow-x-auto px-3 pb-2 [scrollbar-width:none] md:hidden">
          <Link href={link({ ready: ready ? "" : "1" })} className={`shrink-0 rounded-full px-3 py-1 text-xs ring-1 ${ready ? "bg-ink-900 text-white ring-ink-900" : "ring-ink-300"}`}>📍 In Kampala</Link>
          {PRICES.slice(0, 3).map(([l, a, b]) => {
            const on = String(a || "") === min && String(b || "") === max;
            return <Link key={l} href={link({ min: on ? "" : a ? String(a) : "", max: on ? "" : String(b) })} className={`shrink-0 rounded-full px-3 py-1 text-xs ring-1 ${on ? "bg-ink-900 text-white ring-ink-900" : "ring-ink-300"}`}>{l.replace("UGX ", "")}</Link>;
          })}
          {CATEGORIES.map((c) => (
            <Link key={c.id} href={link({ cat: cat === c.id ? "" : c.id })} className={`shrink-0 rounded-full px-3 py-1 text-xs ring-1 ${cat === c.id ? "bg-ink-900 text-white ring-ink-900" : "ring-ink-300"}`}>{c.icon} {catLabel(c.id)}</Link>
          ))}
        </div>
      </div>

      <div className="mx-auto flex max-w-[1500px] gap-6 px-3 py-4 md:px-4">
        <aside className="hidden w-56 shrink-0 text-sm md:block">{Filters}</aside>
        <div className="min-w-0 flex-1">
          <h1 className="text-xl font-extrabold">Results</h1>
          <p className="text-[13px] text-ink-500">Prices include everything except shipping &amp; clearance, which is shown on each item.</p>
          <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3 md:gap-4 lg:grid-cols-4 xl:grid-cols-5">
            {items.map((p) => (
              <ProductCard key={p.id} p={p} rating={ratings[p.id]} rates={rates} currency={currency} locale={locale} />
            ))}
          </div>
          {!items.length && (
            <div className="mt-10 rounded-lg bg-ink-100/50 p-8 text-center">
              <div className="text-4xl">🔎</div>
              <p className="mt-2 font-bold">No results{q ? ` for “${q}”` : ""}.</p>
              <p className="mt-1 text-sm text-ink-500">Can&apos;t find it? Send us a Taobao or Pinduoduo link on WhatsApp and we&apos;ll source it for you.</p>
              <a href={`https://wa.me/${config.whatsapp}?text=${encodeURIComponent(`Hello Airduuka, can you find this for me: ${q}`)}`} className="btn-primary mt-4">💬 Ask on WhatsApp</a>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
