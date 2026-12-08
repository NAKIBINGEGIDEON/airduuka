import { cookies } from "next/headers";
import Link from "next/link";
import Countdown from "@/components/Countdown";
import HeroCarousel from "@/components/HeroCarousel";
import ProductCard from "@/components/ProductCard";
import { ProductRow } from "@/components/ProductRow";
import TileCard from "@/components/TileCard";
import { CATEGORIES, config } from "@/lib/config";
import { list } from "@/lib/db";
import { deliveryWindow } from "@/lib/delivery";
import { formatMoney } from "@/lib/fx";
import { INTEREST_COOKIE, hasInterest, parseInterest } from "@/lib/interest";
import { getPrefs } from "@/lib/prefs";
import { unitPriceUGX } from "@/lib/pricing";
import { rankProducts } from "@/lib/recommend";
import { summarize, verifiedReviews } from "@/lib/reviews";
import { christmasOn, christmasOrderDeadline } from "@/lib/season";
import { t } from "@/lib/translate";
import type { Product } from "@/lib/types";

export const dynamic = "force-dynamic";

const GIFT_LINKS = [
  ["🎁 Under 50k", "/products?max=50000"],
  ["💝 For her", "/products?cat=fashion"],
  ["🎮 For him", "/products?cat=electronics"],
  ["🧸 Kids", "/products?cat=kids"],
];

// Slides are tall on desktop so the cards below can overlap their lower part.
const SLIDE = "relative flex h-52 flex-col justify-center overflow-hidden px-5 text-white md:h-[400px] md:justify-start md:px-14 md:pt-12";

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
  const title = (p: Product) => t(p.title, locale);

  // Categories the visitor likes come first
  const cats = [...CATEGORIES].sort((a, b) => (interest.c[b.id] ?? 0) - (interest.c[a.id] ?? 0));
  const catName = (c: (typeof CATEGORIES)[number]) => (c as Record<string, string>)[locale] || c.en;
  const rank = new Map(trending.map((p, i) => [p.id, i]));
  const byCat = cats
    .map((c) => ({ c, items: products.filter((p) => p.category === c.id).sort((a, b) => (rank.get(a.id) ?? 99) - (rank.get(b.id) ?? 99)).slice(0, 12) }))
    .filter((x) => x.items.length);
  const under50 = products.filter((p) => unitPriceUGX(p, rates) <= 50000).sort((a, b) => (rank.get(a.id) ?? 99) - (rank.get(b.id) ?? 99));
  const deals = [...products.filter((p) => p.featured), ...under50, ...trending].filter((p, i, a) => a.findIndex((x) => x.id === p.id) === i).slice(0, 14);
  const ready = products.filter((p) => (p.stockQty ?? 0) > 0);
  const tilesOf = (items: Product[]) => items.slice(0, 4).map((p) => ({ img: p.images[0], label: title(p), href: `/products/${p.slug}` }));
  const when = deliveryWindow();

  // OFFERS carousel: Christmas, key products, booking offer
  const key = [...products.filter((p) => p.featured), ...trending].filter((p, i, a) => a.findIndex((x) => x.id === p.id) === i).slice(0, 4);
  const slides = [
    xmas && (
      <div key="xmas" className={`${SLIDE} bg-gradient-to-r from-[#c8102e] to-[#7d0a1d]`}>
        <div className="xmas-stripe absolute inset-x-0 top-0 h-1.5" />
        <div className="text-xs font-semibold uppercase tracking-widest text-white/80">Exclusive offers</div>
        <h1 className="mt-1 text-2xl font-extrabold md:text-5xl">🎄 Christmas Deals</h1>
        <div className="mt-2 flex flex-wrap items-center gap-2 text-xs md:text-base"><span>Order for Christmas in</span><Countdown to={deadline.toISOString()} /></div>
        <div className="mt-3 flex gap-2 overflow-x-auto [scrollbar-width:none]">
          {GIFT_LINKS.map(([l, h]) => <Link key={h} href={h} className="shrink-0 rounded-full bg-white/15 px-3 py-1 text-xs font-medium ring-1 ring-white/30 md:text-sm">{l}</Link>)}
        </div>
      </div>
    ),
    ...key.map((p) => (
      <Link key={p.id} href={`/products/${p.slug}`} className={`${SLIDE} !flex-row !p-0 ${xmas ? "bg-[#0f3b2a]" : "bg-ink-900"}`}>
        <div className="flex flex-1 flex-col justify-center px-5 md:justify-start md:px-14 md:pt-12">
          <div className="text-xs font-semibold uppercase tracking-widest text-brand-300">{xmas ? "🎁 Christmas pick" : "Exclusive offer"}</div>
          <div className="mt-1 line-clamp-2 max-w-xl text-lg font-extrabold leading-tight md:text-4xl">{title(p)}</div>
          <div className="mt-2 text-xl font-extrabold text-brand-300 md:text-3xl">{money(unitPriceUGX(p, rates))}</div>
          <span className="mt-3 w-fit rounded-full bg-brand-500 px-4 py-1.5 text-sm font-semibold">Shop now →</span>
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={p.images[0]} alt="" className="w-[42%] object-cover md:w-[38%]" />
      </Link>
    )),
    <div key="book" className={`${SLIDE} bg-gradient-to-r from-brand-700 to-brand-500`}>
      <div className="text-xs font-semibold uppercase tracking-widest text-white/80">Exclusive offer</div>
      <div className="mt-1 text-2xl font-extrabold md:text-5xl">Book with only {config.bookingDepositPercent}%</div>
      <p className="mt-1 text-sm text-white/90 md:text-lg">Pay the rest when it lands in Kampala. MTN MoMo, Airtel Money or card.</p>
      <Link href="/products" className="mt-3 w-fit rounded-full bg-white px-4 py-1.5 text-sm font-semibold text-brand-700">{d.shopNow} →</Link>
    </div>,
  ].filter(Boolean) as React.ReactNode[];

  const topCats = byCat.filter((x) => x.items.length >= 4).slice(0, 4);
  const cards = [
    <TileCard key="you" title={personal ? "Picked for you" : "Trending in Uganda"} href="/products?sort=best" more="See more" tiles={tilesOf(personal ? forYou : trending)} />,
    ...topCats.slice(0, 2).map(({ c, items }) => <TileCard key={c.id} title={`${c.icon} ${catName(c)}`} href={`/products?cat=${c.id}`} more={`Shop ${catName(c).toLowerCase()}`} tiles={tilesOf(items)} />),
    <TileCard key="book" title={`Book now, pay just ${config.bookingDepositPercent}%`} href="/#how" more="How booking works">
      <div className="flex h-full flex-col justify-between gap-3 text-[13px] text-ink-700">
        <p>Reserve anything from China with a small deposit. Pay the balance when it lands in Kampala.</p>
        <div className="grid grid-cols-3 gap-1.5 text-center text-[11px] font-bold">
          <span className="rounded bg-yellow-300 py-2 text-ink-900">MTN MoMo</span>
          <span className="rounded bg-red-600 py-2 text-white">Airtel</span>
          <span className="rounded bg-ink-900 py-2 text-white">Card</span>
        </div>
        <div className="rounded-md bg-brand-50 p-3 text-brand-800">✈️ Order today, delivered <b>{when.label}</b></div>
        <Link href="/products" className="block rounded-full bg-brand-500 py-2 text-center font-semibold text-white hover:bg-brand-600">Start shopping</Link>
      </div>
    </TileCard>,
    ...(xmas && under50.length >= 4 ? [<TileCard key="gifts" title="🎁 Christmas gifts under 50k" href="/products?max=50000" more="See all gifts" tiles={tilesOf(under50)} />] : []),
    ...topCats.slice(2).map(({ c, items }) => <TileCard key={c.id} title={`${c.icon} ${catName(c)}`} href={`/products?cat=${c.id}`} more={`Shop ${catName(c).toLowerCase()}`} tiles={tilesOf(items)} />),
    ...(ready.length ? [<TileCard key="ready" title="📍 Ready in Kampala" href="/products?ready=1" more="Shop store stock" tiles={tilesOf(ready).length >= 4 ? tilesOf(ready) : tilesOf(ready).slice(0, 1)} />] : []),
    ...(recent.length >= 4 ? [<TileCard key="recent" title="Pick up where you left off" href="/products" tiles={tilesOf(recent)} />] : []),
    <TileCard key="new" title={`🆕 ${d.newArrivals}`} href="/products?sort=new" more="See what's new" tiles={tilesOf([...products].sort((a, b) => (b.createdAt > a.createdAt ? 1 : -1)))} />,
    ...byCat.filter((x) => !topCats.includes(x) && x.items.length >= 4).map(({ c, items }) => <TileCard key={c.id} title={`${c.icon} ${catName(c)}`} href={`/products?cat=${c.id}`} more={`Shop ${catName(c).toLowerCase()}`} tiles={tilesOf(items)} />),
  ];
  // Full rows only: 4 per row on desktop
  cards.length = Math.min(8, Math.max(4, cards.length - (cards.length % 4)));

  return (
    <div className="bg-[#eaeaed] pb-6">
      <div className="relative mx-auto max-w-[1500px]">
        <HeroCarousel slides={slides} />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 hidden h-40 bg-gradient-to-b from-transparent to-[#eaeaed] md:block" />
      </div>

      {/* CARD GRID, overlapping the banner on desktop */}
      <div className="relative z-10 mx-auto grid max-w-[1500px] grid-cols-2 gap-2 px-2 pt-2 md:-mt-48 md:grid-cols-4 md:gap-5 md:px-4 md:pt-0">
        {cards}
      </div>

      <div className="mt-2 space-y-2 md:mt-5 md:space-y-5">
        <ProductRow title={xmas ? "🏷️ Today's deals & gift ideas" : "🏷️ Today's deals"} href="/deals" items={deals} badge={giftBadge} {...common} />
        <ProductRow title={personal ? "✨ Recommended for you" : "🔥 Best sellers in Uganda"} href="/products?sort=best" items={(personal ? forYou : trending).slice(0, 14)} {...common} />
        {recent.length > 0 && <ProductRow title="👀 Your browsing history" items={recent.slice(0, 12)} {...common} />}
        {byCat.slice(0, 3).map(({ c, items }, i) => (
          <ProductRow key={c.id} title={`${i === 0 && personal ? "More in" : "Best of"} ${catName(c)}`} href={`/products?cat=${c.id}`} items={items} dark={xmas && i === 1} badge={giftBadge} {...common} />
        ))}
        <ProductRow title={`🆕 ${d.newArrivals}`} href="/products?sort=new" items={[...products].sort((a, b) => (b.createdAt > a.createdAt ? 1 : -1)).slice(0, 14)} {...common} />
        {byCat.slice(3).map(({ c, items }) => (
          <ProductRow key={c.id} title={`${c.icon} ${catName(c)}`} href={`/products?cat=${c.id}`} items={items} badge={giftBadge} {...common} />
        ))}

        {/* MORE TO CONSIDER: dense grid */}
        <section className="mx-auto max-w-[1500px] md:px-4">
          <div className="bg-white px-3 py-4 shadow-sm md:px-5">
            <h2 className="text-base font-extrabold md:text-xl">{personal ? "Inspired by your shopping" : "More items to consider"}</h2>
            <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3 md:gap-4 lg:grid-cols-5 xl:grid-cols-6">
              {(personal ? forYou : trending).slice(0, 12).map((p) => <ProductCard key={p.id} p={p} rating={ratings[p.id]} rates={rates} currency={currency} locale={locale} />)}
            </div>
            <div className="mt-4 text-center"><Link href="/products" className="inline-block rounded-full bg-white px-6 py-2 text-sm font-semibold ring-1 ring-ink-300 hover:bg-ink-100/60">See all products</Link></div>
          </div>
        </section>

        {/* HOW IT WORKS + TRUST */}
        <section id="how" className="mx-auto max-w-[1500px] scroll-mt-32 md:px-4">
          <div className="grid grid-cols-2 gap-4 bg-white px-4 py-5 text-xs shadow-sm md:grid-cols-4 md:text-sm">
            {[
              ["🛍️", d.howItWorks, "Pick from Taobao & Pinduoduo, priced in UGX"],
              ["📲", "Pay or book", `MoMo, Airtel or card. Book with ${config.bookingDepositPercent}%`],
              ["✈️", "We buy & fly", `Kampala in ${config.deliveryDays}`],
              ["🧾", "No surprises", "Shipping & clearance shown before you pay"],
            ].map(([i, a, b]) => (
              <div key={a} className="flex items-start gap-2">
                <span className="text-2xl">{i}</span>
                <div><div className="font-bold text-ink-900">{a}</div><div className="text-ink-500">{b}</div></div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
