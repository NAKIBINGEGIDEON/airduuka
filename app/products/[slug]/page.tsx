import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import AddToCart from "@/components/AddToCart";
import ProductCard from "@/components/ProductCard";
import { config } from "@/lib/config";
import { list } from "@/lib/db";
import { formatMoney } from "@/lib/fx";
import { getPrefs } from "@/lib/prefs";
import { shippingBreakdown, unitPriceUGX } from "@/lib/pricing";
import { t } from "@/lib/translate";

export const dynamic = "force-dynamic";

async function find(slug: string) {
  return (await list("products")).find((p) => p.slug === slug);
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const p = await find((await params).slug);
  if (!p) return {};
  return { title: p.title.en, description: p.description.en, openGraph: { images: p.images[0].endsWith(".svg") ? [] : [p.images[0]] } };
}

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const p = await find((await params).slug);
  if (!p) notFound();
  const { currency, locale, rates, d } = await getPrefs();
  const variants = p.variants.map((v) => ({ id: v.id, name: t(v.name, locale), priceUGX: unitPriceUGX(p, rates, v.id), shipUGX: shippingBreakdown(p, rates, 1, v.id).totalUGX }));
  const price = unitPriceUGX(p, rates);
  const ship = shippingBreakdown(p, rates);
  const related = (await list("products")).filter((x) => x.category === p.category && x.id !== p.id).slice(0, 4);
  const reviews = (await list("community_posts")).filter((c) => c.productId === p.id);
  const ld = { "@context": "https://schema.org", "@type": "Product", name: p.title.en, description: p.description.en, offers: { "@type": "Offer", priceCurrency: "UGX", price, availability: "https://schema.org/InStock" } };
  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
      <nav className="text-xs text-ink-500"><Link href="/products">Products</Link> / <Link href={`/products?cat=${p.category}`} className="capitalize">{p.category}</Link></nav>
      <div className="mt-4 grid gap-10 md:grid-cols-2">
        <div className="card overflow-hidden">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={p.images[0]} alt={t(p.title, locale)} className="aspect-square w-full object-cover" />
          {p.images.length > 1 && (
            <div className="grid grid-cols-5 gap-2 p-3">
              {p.images.slice(1, 6).map((src) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img key={src} src={src} alt="" className="aspect-square rounded-lg object-cover" />
              ))}
            </div>
          )}
        </div>
        <div>
          <div className="flex gap-2 text-[11px] font-semibold uppercase tracking-wide">
            <span className="rounded-full bg-ink-100 px-2.5 py-1 text-ink-700">From {p.source.platform}</span>
            {p.stock === "preorder" ? <span className="rounded-full bg-brand-100 px-2.5 py-1 text-brand-700">{d.preorder}</span> : <span className="rounded-full bg-green-100 px-2.5 py-1 text-leaf-600">Available</span>}
          </div>
          <h1 className="mt-3 text-2xl font-extrabold leading-tight md:text-3xl">{t(p.title, locale)}</h1>
          {p.title.zh && <p className="mt-1 text-xs text-ink-300">{p.title.zh}</p>}
          <AddToCart productId={p.id} basePriceUGX={price} baseShipUGX={ship.totalUGX} variants={variants} d={{ addToCart: d.addToCart, bookNow: d.bookNow, shippingNote: d.shippingNote }} depositPercent={config.bookingDepositPercent} />
          <div className="card mt-6 divide-y divide-ink-100 text-sm">
            <div className="flex justify-between p-4"><span className="text-ink-500">✈️ {d.deliveredIn}</span><b>{config.deliveryDays}</b></div>
            <div className="flex justify-between p-4"><span className="text-ink-500">Air freight (est.)</span><b>{formatMoney(ship.freightUGX, currency, rates)}</b></div>
            <div className="flex justify-between p-4"><span className="text-ink-500">Customs clearance (URA duty & VAT, est.)</span><b>{formatMoney(ship.clearanceUGX, currency, rates)}</b></div>
            <div className="flex justify-between p-4"><span className="text-ink-500">Payment</span><b>MTN MoMo · Airtel Money · Card</b></div>
          </div>
          <h2 className="mt-8 font-bold">About this item</h2>
          <p className="mt-2 text-sm leading-relaxed text-ink-700">{t(p.description, locale)}</p>
          <a href={`https://wa.me/${config.whatsapp}?text=${encodeURIComponent(`Hello Airduuka, I'm interested in: ${p.title.en} ${config.siteUrl}/products/${p.slug}`)}`} className="btn-ghost mt-6">💬 Ask on WhatsApp</a>
        </div>
      </div>
      {reviews.length > 0 && (
        <section className="mt-14">
          <h2 className="h2">Reviews & questions</h2>
          <div className="mt-4 grid gap-3 md:grid-cols-2">
            {reviews.map((r) => (
              <div key={r.id} className="card p-4 text-sm">
                {r.rating && <div className="text-brand-500">{"★".repeat(r.rating)}</div>}
                <p className="mt-1">{r.text}</p>
                <div className="mt-2 text-xs text-ink-500">{r.author} · {r.district}</div>
              </div>
            ))}
          </div>
        </section>
      )}
      {related.length > 0 && (
        <section className="mt-14">
          <h2 className="h2">You may also like</h2>
          <div className="mt-4 grid grid-cols-2 gap-4 md:grid-cols-4">
            {related.map((x) => <ProductCard key={x.id} p={x} rates={rates} currency={currency} locale={locale} />)}
          </div>
        </section>
      )}
    </div>
  );
}
