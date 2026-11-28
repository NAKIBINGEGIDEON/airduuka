import { cookies } from "next/headers";
import Link from "next/link";
import Countdown from "@/components/Countdown";
import ProductCard from "@/components/ProductCard";
import Snow from "@/components/Snow";
import { CATEGORIES, config } from "@/lib/config";
import { list } from "@/lib/db";
import { INTEREST_COOKIE, hasInterest, parseInterest } from "@/lib/interest";
import { getPrefs } from "@/lib/prefs";
import { rankProducts } from "@/lib/recommend";
import { christmasOn, christmasOrderDeadline } from "@/lib/season";
import type { Product } from "@/lib/types";

export const dynamic = "force-dynamic";

const GIFT_LINKS = [
  ["🎁 Under UGX 50,000", "/products?max=50000"],
  ["💝 Gifts for her", "/products?cat=fashion"],
  ["🎮 Gifts for him", "/products?cat=electronics"],
  ["🧸 For the kids", "/products?cat=kids"],
  ["📱 Gadgets", "/products?cat=phones"],
];

export default async function Home() {
  const { currency, locale, rates, d } = await getPrefs();
  const interest = parseInterest((await cookies()).get(INTEREST_COOKIE)?.value);
  const personal = hasInterest(interest);
  const products = await list("products");
  const { forYou, trending, recent } = rankProducts(products, interest);
  const main = (personal ? forYou : trending).slice(0, 12);
  const shown = new Set(main.map((p) => p.id));
  const moreTrending = trending.filter((p) => !shown.has(p.id)).slice(0, 8);
  const latest = products.filter((p) => !shown.has(p.id)).slice(0, 8);
  const reviews = (await list("community_posts")).filter((c) => c.kind === "review").slice(0, 3);
  const xmas = christmasOn();
  const deadline = christmasOrderDeadline();
  const gifts = [...products.filter((p) => p.featured), ...products.filter((p) => !p.featured)].filter((p) => p.stock !== "out_of_stock").slice(0, 8);
  // Categories the visitor likes come first
  const cats = [...CATEGORIES].sort((a, b) => (interest.c[b.id] ?? 0) - (interest.c[a.id] ?? 0));
  const grid = (items: Product[], badge?: string) => (
    <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 md:gap-4 lg:grid-cols-4">
      {items.map((p) => <ProductCard key={p.id} p={p} rates={rates} currency={currency} locale={locale} badge={badge} />)}
    </div>
  );

  return (
    <>
      {/* SLIM PROMO STRIP – products come right after it */}
      <section className={`relative overflow-hidden ${xmas ? "bg-[#0d2a1c]" : "bg-ink-900"}`}>
        <div className={`absolute inset-0 ${xmas ? "bg-[radial-gradient(ellipse_at_top_right,rgba(200,16,46,.55),transparent_55%),radial-gradient(ellipse_at_bottom_left,rgba(31,157,85,.45),transparent_50%)]" : "bg-[radial-gradient(ellipse_at_top_right,rgba(245,118,11,.45),transparent_55%),radial-gradient(ellipse_at_bottom_left,rgba(31,157,85,.35),transparent_50%)]"}`} />
        {xmas && <Snow />}
        <div className="relative mx-auto flex max-w-7xl flex-col gap-3 px-4 py-5 md:flex-row md:items-center md:justify-between md:py-6">
          <div>
            <h1 className="text-xl font-extrabold leading-tight text-white md:text-2xl">{xmas ? "🎄 Christmas gifts from China, delivered to your door" : d.heroTitle}</h1>
            <p className="mt-1 text-sm text-ink-300">Prices in UGX · Pay or book with MTN MoMo, Airtel Money or card · {config.deliveryDays}</p>
          </div>
          {xmas ? (
            <div className="flex flex-wrap items-center gap-3 text-sm text-white">
              <span>⏰ Order for Christmas in</span>
              <Countdown to={deadline.toISOString()} />
              <Link href="#christmas" className="rounded-full bg-[#c8102e] px-4 py-2 font-semibold hover:bg-[#a50d26]">Christmas deals →</Link>
            </div>
          ) : (
            <Link href="/products" className="btn-primary w-fit">{d.shopNow} →</Link>
          )}
        </div>
      </section>

      {/* CATEGORY CHIPS */}
      <nav className="border-b border-ink-100 bg-white">
        <div className="mx-auto flex max-w-7xl gap-2 overflow-x-auto px-4 py-3 [scrollbar-width:none]">
          {cats.map((c) => (
            <Link key={c.id} href={`/products?cat=${c.id}`} className="flex shrink-0 items-center gap-1.5 rounded-full bg-ink-100/60 px-3.5 py-1.5 text-sm font-medium hover:bg-brand-50 hover:text-brand-700">
              <span>{c.icon}</span>
              {(c as Record<string, string>)[locale] || c.en}
            </Link>
          ))}
        </div>
      </nav>

      {/* MAIN PRODUCTS: personalised when we know the visitor, otherwise what's trending */}
      <section className="mx-auto max-w-7xl px-4 pt-6">
        <div className="flex items-end justify-between">
          <h2 className="text-xl font-extrabold md:text-2xl">{personal ? "✨ Recommended for you" : `🔥 Trending now`}</h2>
          <Link href="/products" className="text-sm font-semibold text-brand-600">See all →</Link>
        </div>
        {personal && <p className="text-xs text-ink-500">Based on what you&apos;ve viewed and searched</p>}
        {grid(main)}
      </section>

      {/* RECENTLY VIEWED */}
      {recent.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 pt-10">
          <h2 className="text-lg font-extrabold">👀 Continue where you left off</h2>
          <div className="mt-3 flex gap-3 overflow-x-auto pb-2">
            {recent.slice(0, 8).map((p) => (
              <Link key={p.id} href={`/products/${p.slug}`} className="w-32 shrink-0 overflow-hidden rounded-xl bg-white ring-1 ring-ink-100">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.images[0]} alt="" className="aspect-square w-full object-cover" />
                <div className="line-clamp-2 p-2 text-xs">{p.title.en}</div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* CHRISTMAS DEALS (only in season, see lib/season.ts) */}
      {xmas && (
        <section id="christmas" className="mx-auto max-w-7xl scroll-mt-28 px-4 pt-12">
          <div className="overflow-hidden rounded-3xl bg-white shadow-card ring-1 ring-ink-100">
            <div className="xmas-stripe h-2" />
            <div className="relative bg-gradient-to-r from-[#c8102e] to-[#8f0b21] px-6 py-6 text-white md:px-8">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <h2 className="text-2xl font-extrabold md:text-3xl">🎄 Christmas Deals</h2>
                  <p className="mt-1 text-sm text-white/85">Gifts for the whole family, flown in from China. Book with {config.bookingDepositPercent}% and pay the rest when it lands.</p>
                </div>
                <div className="text-sm">
                  <div className="mb-1 text-white/85">Order before Christmas cut-off:</div>
                  <Countdown to={deadline.toISOString()} />
                </div>
              </div>
              <div className="mt-5 flex flex-wrap gap-2">
                {GIFT_LINKS.map(([l, h]) => (
                  <Link key={h} href={h} className="rounded-full bg-white/15 px-4 py-1.5 text-sm font-medium ring-1 ring-white/25 hover:bg-white/25">{l}</Link>
                ))}
              </div>
            </div>
            <div className="p-4 md:p-6">{grid(gifts, "🎁 Gift idea")}</div>
            <div className="xmas-stripe h-2" />
          </div>
        </section>
      )}

      {/* MORE PRODUCTS */}
      {personal && moreTrending.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 pt-12">
          <h2 className="text-xl font-extrabold md:text-2xl">🔥 Trending in Uganda</h2>
          {grid(moreTrending)}
        </section>
      )}
      {latest.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 pt-12">
          <h2 className="text-xl font-extrabold md:text-2xl">🆕 {d.newArrivals}</h2>
          {grid(latest)}
        </section>
      )}

      {/* INFO – lower down, for people who want to know more */}
      <section id="how" className="mx-auto max-w-7xl scroll-mt-24 px-4 pt-16">
        <div className="card grid gap-8 p-8 md:grid-cols-4">
          <div className="md:col-span-4">
            <h2 className="h2">{d.howItWorks}</h2>
            <p className="mt-1 text-sm text-ink-500">Your item&apos;s price already includes everything except shipping &amp; customs clearance, which we show before you pay.</p>
          </div>
          {[
            ["1", "Choose", "Browse products from Taobao & Pinduoduo, translated and priced in Shillings."],
            ["2", "Pay or book", `Pay in full, or book with a ${config.bookingDepositPercent}% deposit using MTN MoMo, Airtel Money or card.`],
            ["3", "We buy & fly", "Our team in China buys, checks and air-ships your item to Kampala."],
            ["4", "Receive", "Pick up in Kampala or get boda delivery anywhere in Uganda. Track every step."],
          ].map(([n, a, b]) => (
            <div key={n}>
              <div className="grid h-10 w-10 place-items-center rounded-full bg-brand-100 font-bold text-brand-700">{n}</div>
              <h3 className="mt-3 font-bold">{a}</h3>
              <p className="mt-1 text-sm text-ink-500">{b}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 pt-10">
        <div className="grid grid-cols-2 gap-4 rounded-2xl bg-white p-5 text-sm ring-1 ring-ink-100 md:grid-cols-4">
          {[
            ["💸", "Prices in UGX", "No hidden currency surprises"],
            ["📲", "Mobile Money", "MTN & Airtel, or card"],
            ["🧾", `Book with ${config.bookingDepositPercent}%`, "Pay the rest on arrival"],
            ["🚚", "Delivery countrywide", "Kampala pickup or boda delivery"],
          ].map(([i, a, b]) => (
            <div key={a} className="flex items-center gap-3">
              <span className="text-2xl">{i}</span>
              <div>
                <div className="font-semibold">{a}</div>
                <div className="text-xs text-ink-500">{b}</div>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 pt-12">
        <div className="flex items-end justify-between">
          <h2 className="h2">💬 What Ugandans are saying</h2>
          <Link href="/community" className="text-sm font-semibold text-brand-600">Join the community →</Link>
        </div>
        <div className="mt-5 grid gap-4 md:grid-cols-3">
          {reviews.map((r) => (
            <div key={r.id} className="card p-5">
              <div className="text-brand-500">{"★".repeat(r.rating ?? 5)}</div>
              <p className="mt-2 text-sm text-ink-700">{r.text}</p>
              <div className="mt-3 text-xs font-semibold text-ink-500">{r.author} · {r.district}</div>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
