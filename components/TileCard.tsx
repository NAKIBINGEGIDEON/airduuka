import Link from "next/link";
import type { ReactNode } from "react";

/** White promo card with a title, a 2×2 (or single) photo grid and a "see more" link, like a department store front page. */
export default function TileCard({ title, href, more = "See more", tiles, children }: { title: string; href: string; more?: string; tiles?: { img: string; label: string; href: string }[]; children?: ReactNode }) {
  return (
    <div className="flex flex-col bg-white p-3 shadow-sm md:p-5">
      <h2 className="text-[15px] font-extrabold leading-tight md:text-xl">{title}</h2>
      {tiles && tiles.length >= 4 ? (
        <div className="mt-3 grid flex-1 grid-cols-2 gap-x-2.5 gap-y-2 md:gap-x-4 md:gap-y-3">
          {tiles.slice(0, 4).map((t) => (
            <Link key={t.href + t.img} href={t.href} className="group block">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={t.img} alt="" loading="lazy" className="aspect-square w-full bg-[#f7f7f7] object-cover" />
              <div className="mt-1 line-clamp-1 text-[11px] text-ink-800 group-hover:text-brand-600 md:text-xs">{t.label}</div>
            </Link>
          ))}
        </div>
      ) : tiles?.[0] ? (
        <Link href={tiles[0].href} className="mt-3 block flex-1">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={tiles[0].img} alt="" loading="lazy" className="aspect-square w-full bg-[#f7f7f7] object-cover md:aspect-auto md:h-full md:max-h-[290px]" />
        </Link>
      ) : (
        <div className="mt-3 flex-1">{children}</div>
      )}
      <Link href={href} className="mt-3 text-[13px] font-semibold text-brand-600 hover:text-brand-800 hover:underline">{more}</Link>
    </div>
  );
}
