import Link from "next/link";
import ProductCard from "@/components/ProductCard";
import { CATEGORIES, config } from "@/lib/config";
import { list } from "@/lib/db";
import Countdown from "@/components/Countdown";
import Snow from "@/components/Snow";
import { getPrefs } from "@/lib/prefs";
import { christmasOn, christmasOrderDeadline } from "@/lib/season";

export const dynamic = "force-dynamic";

export default async function Home() {
  const { currency, locale, rates, d } = await getPrefs();
  const products = await list("products");
  const featured = products.filter((p) => p.featured).slice(0, 8);
  const latest = products.slice(0, 8);
  const reviews = (await list("community_posts")).filter((c) => c.kind === "review").slice(0, 3);
  const xmas = christmasOn();
  const deadline = christmasOrderDeadline();
  // Gift picks: featured items first, then everything else in stock
  const gifts = [...products.filter((p) => p.featured), ...products.filter((p) => !p.featured)].filter((p) => p.stock !== "out_of_stock").slice(0, 8);
  const GIFT_LINKS = [
    ["🎁 Under UGX 50,000", "/products?max=50000"],
    ["💝 Gifts for her", "/products?cat=fashion"],
    ["🎮 Gifts for him", "/products?cat=electronics"],
    ["🧸 For the kids", "/products?cat=kids"],
    ["📱 Gadgets", "/products?cat=phones"],
  ];
  return (
    <>
      {/* HERO */}
      <section className={`relative overflow-hidden ${xmas ? "bg-[#0d2a1c]" : "bg-ink-900"}`}>
        <div className={`absolute inset-0 ${xmas ? "bg-[radial-gradient(ellipse_at_top_right,rgba(200,16,46,.55),transparent_55%),radial-gradient(ellipse_at_bottom_left,rgba(31,157,85,.45),transparent_50%)]" : "bg-[radial-gradient(ellipse_at_top_right,rgba(245,118,11,.45),transparent_55%),radial-gradient(ellipse_at_bottom_left,rgba(31,157,85,.35),transparent_50%)]"}`} />
        {xmas && <Snow />}
        <div className="relative mx-auto grid max-w-7xl items-center gap-10 px-4 py-14 md:grid-cols-2 md:py-20">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-brand-200 ring-1 ring-white/15">{xmas ? "🎄 Merry Christmas from Airduuka" : "🇨🇳 ➜ 🇺🇬 Direct from China to Uganda"}</span>
            <h1 className="mt-5 text-4xl font-extrabold leading-[1.1] tracking-tight text-white md:text-5xl">{xmas ? "Christmas gifts from China, delivered to your door 🎁" : d.heroTitle}</h1>
            <p className="mt-5 max-w-lg text-base text-ink-300 md:text-lg">{xmas ? "Make this Christmas special for the whole family. Pay or book with Mobile Money, priced in Shillings." : d.heroSub}</p>
            {xmas && (
              <div className="mt-5 flex flex-wrap items-center gap-3 text-sm text-white">
                <span className="font-semibold">⏰ Order for Christmas delivery in:</span>
                <Countdown to={deadline.toISOString()} />
              </div>
            )}
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href={xmas ? "#christmas" : "/products"} className={`btn px-8 py-3.5 text-base text-white ${xmas ? "bg-[#c8102e] hover:bg-[#a50d26]" : "bg-brand-500 hover:bg-brand-600"}`}>{xmas ? "🎄 Shop Christmas deals" : `${d.shopNow} →`}</Link>
              <Link href="#how" className="btn bg-white/10 text-white ring-1 ring-white/20 hover:bg-white/15">{d.howItWorks}</Link>
            </div>
            <div className="mt-8 flex flex-wrap items-center gap-2 text-xs text-ink-300">
              {["MTN MoMo", "Airtel Money", "Visa", "Mastercard"].map((m) => (
                <span key={m} className="rounded-md bg-white/10 px-2.5 py-1 font-semibold text-white">{m}</span>
              ))}
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            {featured.slice(0, 6).map((p, i) => (
              <Link key={p.id} href={`/products/${p.slug}`} className={`overflow-hidden rounded-2xl ring-1 ring-white/10 ${i % 2 ? "translate-y-6" : ""}`}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.images[0]} alt="" className="aspect-square w-full object-cover" />
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* TRUST BAR */}
      <section className="border-b border-ink-100 bg-white">
        <div className="mx-auto grid max-w-7xl grid-cols-2 gap-4 px-4 py-5 text-sm md:grid-cols-4">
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
            <div className="grid grid-cols-2 gap-4 p-4 md:grid-cols-4 md:p-6">
              {gifts.map((p) => (
                <ProductCard key={p.id} p={p} rates={rates} currency={currency} locale={locale} badge="🎁 Gift idea" />
              ))}
            </div>
            <div className="xmas-stripe h-2" />
          </div>
        </section>
      )}

      {/* CATEGORIES */}
      <section className="mx-auto max-w-7xl px-4 pt-12">
        <h2 className="h2">{d.categories}</h2>
        <div className="mt-5 grid grid-cols-4 gap-3 md:grid-cols-8">
          {CATEGORIES.map((c) => (
            <Link key={c.id} href={`/products?cat=${c.id}`} className="card flex flex-col items-center gap-2 px-2 py-4 text-center text-xs font-medium hover:ring-brand-300">
              <span className="text-3xl">{c.icon}</span>
              {(c as Record<string, string>)[locale] || c.en}
            </Link>
          ))}
        </div>
      </section>

      {/* TRENDING */}
      <section className="mx-auto max-w-7xl px-4 pt-14">
        <div className="flex items-end justify-between">
          <h2 className="h2">{xmas ? "⭐" : "🔥"} {d.trending}</h2>
          <Link href="/products" className="text-sm font-semibold text-brand-600">See all →</Link>
        </div>
        <div className="mt-5 grid grid-cols-2 gap-4 md:grid-cols-4">
          {featured.map((p) => (
            <ProductCard key={p.id} p={p} rates={rates} currency={currency} locale={locale} />
          ))}
        </div>
      </section>

      {/* HOW IT WORKS */}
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

      {/* NEW ARRIVALS */}
      <section className="mx-auto max-w-7xl px-4 pt-14">
        <h2 className="h2">🆕 {d.newArrivals}</h2>
        <div className="mt-5 grid grid-cols-2 gap-4 md:grid-cols-4">
          {latest.map((p) => (
            <ProductCard key={p.id} p={p} rates={rates} currency={currency} locale={locale} />
          ))}
        </div>
      </section>

      {/* REVIEWS */}
      <section className="mx-auto max-w-7xl px-4 pt-14">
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
