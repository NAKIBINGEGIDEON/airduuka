"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { CURRENCIES } from "@/lib/config";
import { LOCALES, type Dict } from "@/lib/i18n";
import { setPref, useShop } from "./ShopProvider";

export function Logo({ light = false, xmas = false }: { light?: boolean; xmas?: boolean }) {
  return (
    <Link href="/" className="flex items-center gap-2" aria-label="Airduuka home">
      <span className="relative grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-brand-400 to-brand-600 text-lg text-white shadow-sm">
        ✈{xmas && <span className="absolute -right-2 -top-3 rotate-12 text-base">🎅</span>}
      </span>
      <span className={`text-xl font-extrabold tracking-tight ${light ? "text-white" : "text-ink-900"}`}>
        Air<span className="text-brand-500">duuka</span>
      </span>
    </Link>
  );
}

export default function Header({ d, xmas }: { d: Dict; xmas?: string }) {
  const { count, currency, locale } = useShop();
  const [q, setQ] = useState("");
  const router = useRouter();
  return (
    <header className="sticky top-0 z-40 border-b border-ink-100 bg-white/90 backdrop-blur">
      {xmas && (
        <Link href="/#christmas" className="block bg-[#c8102e] px-4 py-2 text-center text-[13px] font-semibold text-white">
          🎄 Christmas Deals are here! Order by <u>{xmas}</u> to receive your gifts before Christmas 🎁
        </Link>
      )}
      <div className="bg-ink-900 text-[12px] text-ink-100">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-1.5">
          <span className="truncate">✈️ China ➜ Kampala in 10–18 days · Pay with MTN MoMo, Airtel Money or card</span>
          <div className="flex shrink-0 items-center gap-2">
            <select aria-label="Language" value={locale} onChange={(e) => setPref("lang", e.target.value)} className="rounded bg-ink-800 px-1.5 py-0.5 text-white">
              {LOCALES.map((l) => (
                <option key={l.code} value={l.code}>{l.label}</option>
              ))}
            </select>
            <select aria-label="Currency" value={currency} onChange={(e) => setPref("cur", e.target.value)} className="rounded bg-ink-800 px-1.5 py-0.5 text-white">
              {CURRENCIES.map((c) => (
                <option key={c.code} value={c.code}>{c.flag} {c.code}</option>
              ))}
            </select>
          </div>
        </div>
      </div>
      <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-3">
        <Logo xmas={Boolean(xmas)} />
        <form
          className="mx-2 hidden flex-1 md:flex"
          onSubmit={(e) => {
            e.preventDefault();
            router.push(`/products?q=${encodeURIComponent(q)}`);
          }}
        >
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={d.search} className="w-full rounded-l-full border border-r-0 border-ink-100 bg-ink-100/40 px-5 py-2.5 text-sm outline-none focus:border-brand-400" />
          <button className="rounded-r-full bg-brand-500 px-5 text-sm font-semibold text-white hover:bg-brand-600">Search</button>
        </form>
        <nav className="ml-auto flex items-center gap-1 text-sm font-medium text-ink-700">
          <Link href="/products" className="hidden rounded-full px-3 py-2 hover:bg-ink-100 sm:block">{d.allProducts}</Link>
          <Link href="/community" className="hidden rounded-full px-3 py-2 hover:bg-ink-100 sm:block">{d.community}</Link>
          <Link href="/track" className="hidden rounded-full px-3 py-2 hover:bg-ink-100 lg:block">{d.track}</Link>
          <Link href="/cart" className="relative flex items-center gap-1.5 rounded-full bg-ink-900 px-4 py-2 text-white hover:bg-ink-800">
            🛒 <span className="hidden sm:inline">{d.cart}</span>
            {count > 0 && <span className="grid h-5 min-w-5 place-items-center rounded-full bg-brand-500 px-1 text-[11px] font-bold">{count}</span>}
          </Link>
        </nav>
      </div>
      <form
        className="flex px-4 pb-3 md:hidden"
        onSubmit={(e) => {
          e.preventDefault();
          router.push(`/products?q=${encodeURIComponent(q)}`);
        }}
      >
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={d.search} className="w-full rounded-full border border-ink-100 bg-ink-100/40 px-4 py-2 text-sm outline-none" />
      </form>
    </header>
  );
}
