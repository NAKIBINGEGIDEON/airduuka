import Link from "next/link";
import { formatMoney, type FxRates } from "@/lib/fx";
import { unitPriceUGX } from "@/lib/pricing";
import { t } from "@/lib/translate";
import type { Product } from "@/lib/types";

export default function ProductCard({ p, rates, currency, locale, badge }: { p: Product; rates: FxRates; currency: string; locale: string; badge?: string }) {
  const price = unitPriceUGX(p, rates);
  return (
    <Link href={`/products/${p.slug}`} className="group flex flex-col overflow-hidden rounded-2xl bg-white shadow-card ring-1 ring-ink-100 transition hover:-translate-y-0.5 hover:ring-brand-300">
      <div className="relative aspect-square overflow-hidden bg-ink-100">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={p.images[0]} alt={t(p.title, locale)} className="h-full w-full object-cover transition duration-300 group-hover:scale-105" loading="lazy" />
        {badge ? (
          <span className="absolute left-2 top-2 rounded-full bg-brand-600 px-2.5 py-1 text-[10px] font-bold uppercase text-white shadow">{badge}</span>
        ) : p.source.platform === "manual" ? null : (
          <span className="absolute left-2 top-2 rounded-full bg-white/90 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-ink-700">{p.source.platform}</span>
        )}
        {p.stock === "preorder" && <span className="absolute right-2 top-2 rounded-full bg-brand-500 px-2 py-0.5 text-[10px] font-bold uppercase text-white">Pre-order</span>}
      </div>
      <div className="flex flex-1 flex-col p-3.5">
        <h3 className="line-clamp-2 text-sm font-medium text-ink-800">{t(p.title, locale)}</h3>
        <div className="mt-auto pt-3">
          <div className="text-lg font-extrabold text-ink-900">{formatMoney(price, currency, rates)}</div>
          {currency !== "UGX" && <div className="text-[11px] text-ink-500">{formatMoney(price, "UGX", rates)}</div>}
          <div className="mt-1 text-[11px] text-leaf-600">✈️ 10–18 days · Mobile Money</div>
        </div>
      </div>
    </Link>
  );
}
