import Link from "next/link";
import { formatMoney, type FxRates } from "@/lib/fx";
import { unitPriceUGX } from "@/lib/pricing";
import type { RatingSummary } from "@/lib/reviews";
import { t } from "@/lib/translate";
import type { Product } from "@/lib/types";

type Common = { rates: FxRates; currency: string; locale: string; ratings?: Record<string, RatingSummary> };

/** Compact card for horizontal rows. */
export function MiniCard({ p, rates, currency, locale, ratings, badge }: Common & { p: Product; badge?: string }) {
  const r = ratings?.[p.id];
  return (
    <Link href={`/products/${p.slug}`} className="w-[38vw] max-w-[180px] shrink-0 snap-start overflow-hidden rounded-xl bg-white ring-1 ring-ink-100 sm:w-44">
      <div className="relative aspect-square bg-ink-100">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={p.images[0]} alt={t(p.title, locale)} loading="lazy" className="h-full w-full object-cover" />
      </div>
      <div className="p-2">
        {(badge || p.stock === "preorder") && (
          <span className="inline-block rounded bg-[#c8102e] px-1.5 py-0.5 text-[10px] font-bold text-white">{p.stock === "preorder" ? "Pre-order" : badge}</span>
        )}
        <div className="mt-1 text-[15px] font-extrabold leading-tight text-ink-900">{formatMoney(unitPriceUGX(p, rates), currency, rates)}</div>
        <div className="line-clamp-2 text-xs text-ink-700">{t(p.title, locale)}</div>
        {r && <div className="mt-0.5 text-[11px] text-brand-500">{"★".repeat(Math.round(r.avg))}<span className="text-ink-500"> ({r.count})</span></div>}
      </div>
    </Link>
  );
}

/** Horizontally scrolling titled row, Amazon-style. */
export function ProductRow({ title, href, items, dark, badge, ...c }: Common & { title: string; href?: string; items: Product[]; dark?: boolean; badge?: (p: Product) => string | undefined }) {
  if (!items.length) return null;
  return (
    <section className={dark ? "bg-[#0f3b2a] text-white" : "bg-white"}>
      <div className="mx-auto max-w-7xl px-3 py-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-extrabold md:text-lg">{title}</h2>
          {href && <Link href={href} className={`text-xl leading-none ${dark ? "text-white" : "text-ink-700"}`} aria-label={`See all: ${title}`}>›</Link>}
        </div>
        <div className="-mx-3 mt-2 flex snap-x gap-2 overflow-x-auto px-3 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {items.map((p) => <MiniCard key={p.id} p={p} badge={badge?.(p)} {...c} />)}
        </div>
      </div>
    </section>
  );
}
