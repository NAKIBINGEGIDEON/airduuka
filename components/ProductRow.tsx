import Link from "next/link";
import { deliveryWindow } from "@/lib/delivery";
import { formatMoney, type FxRates } from "@/lib/fx";
import { unitPriceUGX } from "@/lib/pricing";
import type { RatingSummary } from "@/lib/reviews";
import { t } from "@/lib/translate";
import type { Product } from "@/lib/types";
import Price, { Stars } from "./Price";
import RowScroller from "./RowScroller";

type Common = { rates: FxRates; currency: string; locale: string; ratings?: Record<string, RatingSummary> };

/** Compact card for horizontal rows. */
export function MiniCard({ p, rates, currency, locale, ratings, badge, dark }: Common & { p: Product; badge?: string; dark?: boolean }) {
  const r = ratings?.[p.id];
  return (
    <Link href={`/products/${p.slug}`} className="group w-[40vw] max-w-[200px] shrink-0 snap-start sm:w-48">
      <div className="relative aspect-square overflow-hidden rounded-md bg-[#f7f7f7]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={p.images[0]} alt={t(p.title, locale)} loading="lazy" className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.04]" />
      </div>
      <div className="pt-1.5">
        {(badge || p.stock === "preorder") && (
          <span className="mr-1 inline-block rounded-sm bg-[#c8102e] px-1.5 py-0.5 text-[10px] font-bold text-white">{p.stock === "preorder" ? "Pre-order" : badge}</span>
        )}
        <div className={dark ? "[&_*]:!text-white" : ""}><Price text={formatMoney(unitPriceUGX(p, rates), currency, rates)} size="sm" /></div>
        <div className={`line-clamp-2 text-xs leading-snug ${dark ? "text-white/85" : "text-ink-700 group-hover:text-brand-600"}`}>{t(p.title, locale)}</div>
        {r && <div className="mt-0.5"><Stars avg={r.avg} count={r.count} /></div>}
        {!dark && <div className="mt-0.5 text-[10px] text-ink-500">Delivery {deliveryWindow().short}</div>}
      </div>
    </Link>
  );
}

/** Horizontally scrolling titled row. */
export function ProductRow({ title, href, items, dark, badge, ...c }: Common & { title: string; href?: string; items: Product[]; dark?: boolean; badge?: (p: Product) => string | undefined }) {
  if (!items.length) return null;
  return (
    <section className="mx-auto max-w-[1500px] px-0 md:px-4">
      <div className={`px-3 py-3 md:px-5 md:py-4 ${dark ? "bg-[#0f3b2a] text-white" : "bg-white"} shadow-sm`}>
        <div className="flex items-baseline gap-3">
          <h2 className="text-base font-extrabold md:text-xl">{title}</h2>
          {href && <Link href={href} className={`text-[13px] font-semibold ${dark ? "text-white/90 hover:underline" : "text-brand-600 hover:underline"}`}>See all ›</Link>}
        </div>
        <RowScroller>
          {items.map((p) => <MiniCard key={p.id} p={p} badge={badge?.(p)} dark={dark} {...c} />)}
        </RowScroller>
      </div>
    </section>
  );
}
