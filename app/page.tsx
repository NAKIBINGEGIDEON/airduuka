import { cookies } from "next/headers";
import Link from "next/link";
import Countdown from "@/components/Countdown";
import HeroCarousel from "@/components/HeroCarousel";
import { ProductRow } from "@/components/ProductRow";
import { CATEGORIES, config } from "@/lib/config";
import { list } from "@/lib/db";
import { formatMoney } from "@/lib/fx";
import { INTEREST_COOKIE, hasInterest, parseInterest } from "@/lib/interest";
import { getPrefs } from "@/lib/prefs";
import { unitPriceUGX } from "@/lib/pricing";
import { rankProducts } from "@/lib/recommend";
import { summarize, verifiedReviews } from "@/lib/reviews";
import { christmasOn, christmasOrderDeadline } from "@/lib/season";
import { t } from "@/lib/translate";

export const dynamic = "force-dynamic";

const GIFT_LINKS = [
  ["🎁 Under 50k", "/products?max=50000"],
  ["💝 For her", "/products?cat=fashion"],
  ["🎮 For him", "/products?cat=electronics"],
  ["🧸 Kids", "/products?cat=kids"],
];

export default async function Home() {
  const { currency, locale, rates, d } = await getPrefs();
  const interest = parseInterest((await cookies()).get(INTEREST_COOKIE)?.value);
  const personal = hasInterest(interest);
  const products = (await list("products")).filter((p) => p.stock !== "out_of_stock");
  const { forYou, trending, recent } = rankProducts(products, interest);
  const ratings = summarize(await verifiedReviews());
  const xmas = christmasOn();
  const deadline = christmasOrderDeadline();
  const money = (u: number) => formatMoney(u, currency, rates);
  const common = { rates, currency, locale, ratings };
  const giftBadge = xmas ? (p: { featured?: boolean }) => (p.featured ? "🎁 Gift idea" : undefined) : undefined;

  // Categories the visitor likes come first; each becomes a sliding row
  const cats = [...CATEGORIES].sort((a, b) => (interest.c[b.id] ?? 0) - (interest.c[a.id] ?? 0));
  const catName = (c: (typeof CATEGORIES)[number]) => (c as Record<string, string>)[locale] || c.en;
  const rank = new Map(trending.map((p, i) => [p.id, i]));
  const byCat = cats
    .map((c) => ({ c, items: products.filter((p) => p.category === c.id).sort((a, b) => (rank.get(a.id) ?? 99) - (rank.get(b.id) ?? 99)).slice(0, 12) }))
    .filter((x) => x.items.length);

  // EXCLUSIVE OFFERS carousel: Christmas, key products, booking offer
  const key = [...products.filter((p) => p.featured), ...trending].filter((p, i, a) => a.findIndex((x) => x.id === p.id) === i).slice(0, 4);
  const slides = [
    xmas && (
      <div key="xmas" className="relative flex h-48 flex-col justify-center overflow-hidden bg-gradient-to-r from-[#c8102e] to-[#7d0a1d] px-5 text-white md:h-64 md:px-10">
        <div className="xmas-stripe absolute inset-x-0 top-0 h-1.5" />
        <div className="text-xs font-semibold uppercase tracking-widest text-white/80">Exclusive offers</div>
        <h1 className="mt-1 text-2xl font-extrabold md:text-4xl">🎄 Christmas Deals</h1>
        <div className="mt-2 flex flex-wrap items-center gap-2 text-xs md:text-sm"><span>Order for Christmas in</span><Countdown to={deadline.toISOString()} /></div>
        <div className="mt-3 flex gap-2 overflow-x-auto [scrollbar-width:none]">
          {GIFT_LINKS.map(([l, h]) => <Link key={h} href={h} className="shrink-0 rounded-full bg-white/15 px-3 py-1 text-xs font-medium ring-1 ring-white/30 md:text-sm">{l}</Link>)}
        </div>
      </div>
    ),
    ...key.map((p) => (
      <Link key={p.id} href={`/products/${p.slug}`} className={`flex h-48 items-stretch overflow-hidden md:h-64 ${xmas ? "bg-[#0f3b2a]" : "bg-ink-900"} text-white`}>
        <div className="flex flex-1 flex-col justify-center px-5 md:px-10">
          <div className="text-xs font-semibold uppercase tracking-widest text-brand-300">{xmas ? "🎁 Christmas pick" : "Exclusive offer"}</div>
          <div className="mt-1 line-clamp-2 text-lg font-extrabold leading-tight md:text-3xl">{t(p.title, locale)}</div>
          <div className="mt-2 text-xl font-extrabold text-brand-300 md:text-2xl">{money(unitPriceUGX(p, rates))}</div>
          <span className="mt-3 w-fit rounded-full bg-brand-500 px-4 py-1.5 text-sm font-semibold">Shop now →</span>
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={p.images[0]} alt="" className="w-[42%] object-cover md:w-[40%]" />
      </Link>
    )),
    <div key="book" className="flex h-48 flex-col justify-center bg-gradient-to-r from-brand-600 to-brand-500 px-5 text-white md:h-64 md:px-10">
      <div className="text-xs font-semibold uppercase tracking-widest text-white/80">Exclusive offer</div>
      <div className="mt-1 text-2xl font-extrabold md:text-4xl">Book with only {config.bookingDepositPercent}%</div>
      <p className="mt-1 text-sm text-white/90">Pay the rest when it lands in Kampala. MTN MoMo, Airtel Money or card.</p>
      <Link href="/products" className="mt-3 w-fit rounded-full bg-white px-4 py-1.5 text-sm font-semibold text-brand-700">{d.shopNow} →</Link>
    </div>,
  ].filter(Boolean) as React.ReactNode[];

  return (
    <>
      <HeroCarousel slides={slides} />

      {/* CATEGORY CHIPS */}
      <nav className="border-b border-ink-100 bg-white">
        <div className="mx-auto flex max-w-7xl gap-2 overflow-x-auto px-3 py-2 [scrollbar-width:none]">
          {cats.map((c) => (
            <Link key={c.id} href={`/products?cat=${c.id}`} className="flex shrink-0 items-center gap-1 rounded-full bg-ink-100/60 px-3 py-1 text-[13px] font-medium hover:bg-brand-50">
              <span>{c.icon}</span>{catName(c)}
            </Link>
          ))}
        </div>
      </nav>

      <div className="divide-y divide-ink-100/60">
        <ProductRow title={personal ? "✨ Recommended for you" : "🔥 Trending now"} href="/products" items={(personal ? forYou : trending).slice(0, 12)} badge={giftBadge} {...common} />
        {recent.length > 0 && <ProductRow title="👀 Continue where you left off" items={recent.slice(0, 10)} {...common} />}
      </div>

      <div className={xmas ? "divide-y divide-white/10" : "divide-y divide-ink-100/60"}>
        {byCat.map(({ c, items }) => (
          <ProductRow key={c.id} title={`${c.icon} ${catName(c)}`} href={`/products?cat=${c.id}`} items={items} dark={xmas} badge={giftBadge} {...common} />
        ))}
      </div>

      <ProductRow title={`🆕 ${d.newArrivals}`} href="/products?sort=new" items={[...products].sort((a, b) => (b.createdAt > a.createdAt ? 1 : -1)).slice(0, 12)} {...common} />

      {/* HOW IT WORKS + TRUST, one compact strip */}
      <section id="how" className="scroll-mt-24 border-t border-ink-100 bg-white">
        <div className="mx-auto grid max-w-7xl grid-cols-2 gap-3 px-3 py-4 text-xs md:grid-cols-4">
          {[
            ["🛍️", d.howItWorks, "Pick from Taobao & Pinduoduo, priced in UGX"],
            ["📲", "Pay or book", `MoMo, Airtel or card. Book with ${config.bookingDepositPercent}%`],
            ["✈️", "We buy & fly", `Kampala in ${config.deliveryDays}`],
            ["🧾", "No surprises", "Shipping & clearance shown before you pay"],
          ].map(([i, a, b]) => (
            <div key={a} className="flex items-start gap-2">
              <span className="text-xl">{i}</span>
              <div><div className="font-semibold text-ink-900">{a}</div><div className="text-ink-500">{b}</div></div>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
