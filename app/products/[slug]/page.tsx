import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { summarize, verifiedReviews } from "@/lib/reviews";
import { deliveryWindow } from "@/lib/delivery";
import { trendingScore } from "@/lib/recommend";
import AddToCart from "@/components/AddToCart";
import Gallery from "@/components/Gallery";
import Track from "@/components/Track";
import { Stars } from "@/components/Price";
import { ProductRow } from "@/components/ProductRow";
import { CATEGORIES, config } from "@/lib/config";
import { list } from "@/lib/db";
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
  const variants = p.variants.map((v) => ({ id: v.id, name: t(v.name, locale), image: v.image, priceUGX: unitPriceUGX(p, rates, v.id), shipUGX: shippingBreakdown(p, rates, 1, v.id).totalUGX }));
  const price = unitPriceUGX(p, rates);
  const ship = shippingBreakdown(p, rates);
  const all = await list("products");
  const reviews = (await verifiedReviews()).filter((c) => c.productId === p.id);
  const avg = reviews.length ? reviews.reduce((a, r) => a + (r.rating ?? 0), 0) / reviews.length : 0;
  const ld = { "@context": "https://schema.org", "@type": "Product", name: p.title.en, description: p.description.en, offers: { "@type": "Offer", priceCurrency: "UGX", price, availability: "https://schema.org/InStock" } };
  const sameCat = all.filter((x) => x.category === p.category && x.id !== p.id && x.stock !== "out_of_stock");
  const alsoViewed = [...sameCat, ...all.filter((x) => x.category !== p.category && x.stock !== "out_of_stock").sort((a, b) => trendingScore(b) - trendingScore(a))].slice(0, 14);
  const ratings = summarize(await verifiedReviews());
  const catLabel = CATEGORIES.find((c) => c.id === p.category);
  const bullets = t(p.description, locale).split(/(?<=[.!?。])\s+|\n+/).map((x) => x.trim()).filter((x) => x.length > 2);
  const dist = [5, 4, 3, 2, 1].map((n) => ({ n, c: reviews.filter((r) => Math.round(r.rating ?? 0) === n).length }));
  const common = { rates, currency, locale, ratings };
  return (
    <div className="bg-white">
      <Track type="view" productId={p.id} category={p.category} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
      <div className="mx-auto max-w-[1500px] px-3 py-3 md:px-4">
        <nav className="text-xs text-ink-500">
          <Link href="/products" className="hover:underline">All products</Link> ›{" "}
          <Link href={`/products?cat=${p.category}`} className="hover:underline">{catLabel ? `${catLabel.icon} ${(catLabel as Record<string, string>)[locale] || catLabel.en}` : p.category}</Link>
        </nav>
        <div className="mt-3 grid gap-6 lg:grid-cols-12">
          <div className="lg:col-span-5"><div className="lg:sticky lg:top-36"><Gallery images={p.images} alt={t(p.title, locale)} /></div></div>
          <AddToCart
            productId={p.id} category={p.category} basePriceUGX={price} baseShipUGX={ship.totalUGX} freightUGX={ship.freightUGX} clearanceUGX={ship.clearanceUGX}
            variants={variants} sizes={p.sizes} d={{ addToCart: d.addToCart, bookNow: d.bookNow, shippingNote: d.shippingNote }} depositPercent={config.bookingDepositPercent}
            delivery={deliveryWindow().label} stockQty={p.stockQty} preorder={p.stock === "preorder"} platform={p.source.platform}
            info={
              <>
                <div className="text-[13px] text-brand-700">{p.brand ? `Brand: ${p.brand}` : "Airduuka"}{p.source.platform !== "manual" && <span className="text-ink-500"> · sourced from {p.source.platform}</span>}</div>
                <h1 className="mt-1 text-xl font-semibold leading-snug md:text-2xl">{t(p.title, locale)}</h1>
                {p.title.zh && <p className="mt-0.5 text-xs text-ink-300">{p.title.zh}</p>}
                <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
                  {reviews.length ? <Stars avg={avg} count={reviews.length} href="#reviews" size="md" /> : <a href="#reviews" className="text-[13px] text-brand-600 hover:underline">No reviews yet</a>}
                  {(p.carts ?? 0) >= 3 && <span className="text-[13px] text-ink-500">🔥 {p.carts}+ added to carts</span>}
                  {p.featured && <span className="rounded-sm bg-ink-900 px-1.5 py-0.5 text-[11px] font-bold text-white">Airduuka&apos;s pick</span>}
                </div>
              </>
            }
            details={
              <div className="mt-5 border-t border-ink-100 pt-4">
                <table className="text-sm">
                  <tbody>
                    {[
                      ["Category", catLabel?.en ?? p.category],
                      ...(p.brand ? [["Brand", p.brand]] : []),
                      ["Weight", `${p.weightKg} kg`],
                      ["Delivery", `${config.deliveryDays} to Kampala`],
                      ["Payment", "MTN MoMo, Airtel Money, Visa, Mastercard"],
                    ].map(([a, b]) => <tr key={a}><td className="py-1 pr-6 align-top font-bold">{a}</td><td className="py-1">{b}</td></tr>)}
                  </tbody>
                </table>
                <h2 className="mt-4 text-base font-bold">About this item</h2>
                <ul className="mt-2 list-disc space-y-1 pl-5 text-sm leading-relaxed text-ink-800">
                  {bullets.map((b, n) => <li key={n}>{b}</li>)}
                </ul>
                <a href={`https://wa.me/${config.whatsapp}?text=${encodeURIComponent(`Hello Airduuka, I'm interested in: ${p.title.en} ${config.siteUrl}/products/${p.slug}`)}`} className="mt-4 inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold ring-1 ring-ink-300 hover:bg-ink-100/60">💬 Ask a question on WhatsApp</a>
              </div>
            }
          />
        </div>
      </div>

      <div className="mt-6 space-y-2 border-t border-ink-100 bg-[#eaeaed] py-3 md:space-y-4 md:py-5">
        {sameCat.length > 0 && <ProductRow title="Products related to this item" href={`/products?cat=${p.category}`} items={sameCat.slice(0, 14)} {...common} />}
        <ProductRow title="Customers who viewed this item also viewed" items={alsoViewed} {...common} />
      </div>

      <section id="reviews" className="mx-auto max-w-[1500px] scroll-mt-36 px-3 py-8 md:px-4">
        <div className="grid gap-8 md:grid-cols-12">
          <div className="md:col-span-4 lg:col-span-3">
            <h2 className="text-xl font-extrabold">Customer reviews</h2>
            {reviews.length ? (
              <>
                <div className="mt-2"><Stars avg={avg} count={reviews.length} size="md" /></div>
                <div className="mt-1 text-sm text-ink-500">{avg.toFixed(1)} out of 5 · {reviews.length} verified {reviews.length === 1 ? "buyer" : "buyers"}</div>
                <div className="mt-3 space-y-1.5">
                  {dist.map(({ n, c }) => (
                    <div key={n} className="flex items-center gap-2 text-[13px]">
                      <span className="w-12 text-brand-700">{n} star</span>
                      <span className="h-4 flex-1 overflow-hidden rounded bg-ink-100 ring-1 ring-ink-300"><span className="block h-full bg-amber-400" style={{ width: `${(c / reviews.length) * 100}%` }} /></span>
                      <span className="w-8 text-right text-ink-500">{Math.round((c / reviews.length) * 100)}%</span>
                    </div>
                  ))}
                </div>
              </>
            ) : null}
            <p className="mt-4 border-t border-ink-100 pt-4 text-[13px] text-ink-500">Only customers who bought this item and received it can review it, so every review here is real.</p>
          </div>
          <div className="md:col-span-8 lg:col-span-9">
            {reviews.length ? (
              <div className="space-y-5">
                {reviews.map((r) => (
                  <div key={r.id} className="text-sm">
                    <div className="flex items-center gap-2"><span className="grid h-8 w-8 place-items-center rounded-full bg-ink-100 text-xs font-bold">{(r.author ?? "?").slice(0, 1).toUpperCase()}</span>{r.author}</div>
                    <div className="mt-1 flex items-center gap-2"><span className="text-amber-500">{stars(r.rating ?? 0)}</span><span className="text-[12px] font-bold text-[#c45500]">Verified purchase</span></div>
                    <div className="text-xs text-ink-500">Reviewed in {r.district || "Uganda"} on {new Date(r.createdAt).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}</div>
                    {r.text && <p className="mt-1.5">{r.text}</p>}
                  </div>
                ))}
              </div>
            ) : (
              <p className="rounded-lg bg-ink-100/60 p-4 text-sm text-ink-500">No reviews yet. Be the first: order it, and once it reaches you we&apos;ll ask how you liked it.</p>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}

const stars = (n: number) => "★".repeat(Math.round(n)) + "☆".repeat(5 - Math.round(n));
