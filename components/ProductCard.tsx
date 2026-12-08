import Link from "next/link";
import { config } from "@/lib/config";
import { deliveryWindow } from "@/lib/delivery";
import { formatMoney, type FxRates } from "@/lib/fx";
import { shippingBreakdown, unitPriceUGX } from "@/lib/pricing";
import type { RatingSummary } from "@/lib/reviews";
import { t } from "@/lib/translate";
import type { Product } from "@/lib/types";
import Price, { Stars } from "./Price";
import QuickAdd from "./QuickAdd";

/** Dense product tile for search results and grids: photo, title, rating, price, delivery date, add to cart. */
export default function ProductCard({ p, rates, currency, locale, badge, rating }: { p: Product; rates: FxRates; currency: string; locale: string; badge?: string; rating?: RatingSummary }) {
  const price = unitPriceUGX(p, rates);
  const ship = shippingBreakdown(p, rates).totalUGX;
  const deposit = Math.ceil(((price + ship) * config.bookingDepositPercent) / 100 / 500) * 500;
  const inKampala = (p.stockQty ?? 0) > 0;
  const hot = (p.carts ?? 0) >= 3;
  return (
    <div className="group flex flex-col overflow-hidden rounded-lg bg-white ring-1 ring-ink-100 transition hover:shadow-card">
      <Link href={`/products/${p.slug}`} className="relative block aspect-square overflow-hidden bg-[#f7f7f7]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={p.images[0]} alt={t(p.title, locale)} className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]" loading="lazy" />
        {badge ? (
          <span className="absolute left-0 top-2 rounded-r bg-[#c8102e] px-2 py-0.5 text-[11px] font-bold text-white">{badge}</span>
        ) : p.featured ? (
          <span className="absolute left-0 top-2 rounded-r bg-ink-900 px-2 py-0.5 text-[11px] font-bold text-white">Airduuka&apos;s pick</span>
        ) : null}
        {p.stock === "preorder" && <span className="absolute right-2 top-2 rounded bg-brand-500 px-1.5 py-0.5 text-[10px] font-bold uppercase text-white">Pre-order</span>}
      </Link>
      <div className="flex flex-1 flex-col p-2.5 sm:p-3">
        <Link href={`/products/${p.slug}`} className="line-clamp-2 text-[13px] leading-snug text-ink-900 hover:text-brand-600 sm:text-sm">{t(p.title, locale)}</Link>
        {rating && <div className="mt-1"><Stars avg={rating.avg} count={rating.count} /></div>}
        {hot && <div className="mt-0.5 text-[11px] text-ink-500">🔥 {p.carts}+ added to carts</div>}
        <div className="mt-1.5"><Price text={formatMoney(price, currency, rates)} /></div>
        {currency !== "UGX" && <div className="text-[11px] text-ink-500">≈ {formatMoney(price, "UGX", rates)}</div>}
        <div className="mt-1 text-[11px] leading-snug text-ink-500">+ {formatMoney(ship, currency, rates)} shipping &amp; clearance</div>
        <div className="mt-1 text-[11px] leading-snug text-ink-700">
          {inKampala ? <><b className="text-brand-700">In Kampala now</b> · only {p.stockQty} left</> : <>Delivery <b>{deliveryWindow().short}</b></>}
        </div>
        <div className="text-[11px] text-ink-500">or book with <b className="text-ink-700">{formatMoney(deposit, currency, rates)}</b></div>
        <div className="mt-auto pt-1">
          <QuickAdd productId={p.id} slug={p.slug} category={p.category} variantId={p.variants.length === 1 ? p.variants[0].id : undefined} options={p.variants.length > 1 || Boolean(p.sizes?.length)} />
        </div>
      </div>
    </div>
  );
}
