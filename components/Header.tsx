"use client";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useState } from "react";
import { CATEGORIES, CURRENCIES, config } from "@/lib/config";
import { LOCALES, type Dict } from "@/lib/i18n";
import { setPref, useShop } from "./ShopProvider";

export function Logo({ light = false, xmas = false }: { light?: boolean; xmas?: boolean }) {
  return (
    <Link href="/" className="flex shrink-0 items-center gap-2" aria-label="Airduuka home">
      <span className="relative grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-brand-400 to-brand-600 text-lg text-white shadow-sm">
        ✈{xmas && <span className="absolute -right-2 -top-3 rotate-12 text-base">🎅</span>}
      </span>
      <span className={`text-xl font-extrabold tracking-tight ${light ? "text-white" : "text-ink-900"}`}>
        Air<span className={light ? "text-brand-300" : "text-brand-500"}>duuka</span>
      </span>
    </Link>
  );
}

const catName = (c: (typeof CATEGORIES)[number], locale: string) => (c as Record<string, string>)[locale] || c.en;

function SearchBar({ d, locale, mobile = false }: { d: Dict; locale: string; mobile?: boolean }) {
  const router = useRouter();
  const sp = useSearchParams();
  const [q, setQ] = useState(sp.get("q") ?? "");
  const [cat, setCat] = useState(sp.get("cat") ?? "");
  useEffect(() => setQ(sp.get("q") ?? ""), [sp]);
  return (
    <form
      role="search"
      className={`flex h-11 overflow-hidden rounded-lg bg-white ring-2 ring-transparent focus-within:ring-brand-400 ${mobile ? "w-full" : "flex-1"}`}
      onSubmit={(e) => {
        e.preventDefault();
        const s = new URLSearchParams();
        if (q.trim()) s.set("q", q.trim());
        if (cat) s.set("cat", cat);
        router.push(`/products?${s}`);
      }}
    >
      {!mobile && (
        <select aria-label="Search in department" value={cat} onChange={(e) => setCat(e.target.value)} className="max-w-40 shrink-0 cursor-pointer border-r border-ink-100 bg-ink-100/70 px-2 text-xs text-ink-700 outline-none hover:bg-ink-100">
          <option value="">All departments</option>
          {CATEGORIES.map((c) => <option key={c.id} value={c.id}>{catName(c, locale)}</option>)}
        </select>
      )}
      <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={d.search} aria-label="Search Airduuka" className="min-w-0 flex-1 px-3 text-[15px] text-ink-900 outline-none" />
      <button aria-label="Search" className="grid w-12 shrink-0 place-items-center bg-brand-500 text-white hover:bg-brand-600">
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
      </button>
    </form>
  );
}

function Drawer({ open, onClose, d, locale, currency }: { open: boolean; onClose: () => void; d: Dict; locale: string; currency: string }) {
  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", k);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", k);
      document.body.style.overflow = "";
    };
  }, [open, onClose]);
  const item = "flex items-center justify-between px-6 py-3 text-sm text-ink-800 hover:bg-ink-100/70";
  return (
    <div className={`fixed inset-0 z-[70] ${open ? "" : "pointer-events-none"}`} aria-hidden={!open}>
      <div className={`absolute inset-0 bg-black/60 transition-opacity ${open ? "opacity-100" : "opacity-0"}`} onClick={onClose} />
      <aside className={`absolute inset-y-0 left-0 flex w-[85vw] max-w-sm flex-col bg-white shadow-2xl transition-transform duration-300 ${open ? "translate-x-0" : "-translate-x-full"}`} role="dialog" aria-label="Shop by department">
        <div className="flex items-center gap-3 bg-ink-900 px-6 py-4 text-lg font-bold text-white">
          <span className="grid h-8 w-8 place-items-center rounded-full bg-brand-500 text-sm">👋</span> Hello, welcome to Airduuka
        </div>
        {open && <button onClick={onClose} className="absolute -right-11 top-3 text-3xl text-white" aria-label="Close menu">✕</button>}
        <nav className="flex-1 overflow-y-auto pb-6" onClick={onClose}>
          <div className="px-6 pb-1 pt-5 text-base font-extrabold">Trending</div>
          <Link href="/deals" className={item}>🏷️ Today&apos;s deals <span>›</span></Link>
          <Link href="/products?sort=best" className={item}>🔥 Best sellers <span>›</span></Link>
          <Link href="/products?sort=new" className={item}>🆕 {d.newArrivals} <span>›</span></Link>
          <Link href="/products?ready=1" className={item}>📍 Ready in Kampala <span>›</span></Link>
          <div className="mx-6 my-2 border-t border-ink-100" />
          <div className="px-6 pb-1 pt-3 text-base font-extrabold">Shop by department</div>
          {CATEGORIES.map((c) => (
            <Link key={c.id} href={`/products?cat=${c.id}`} className={item}><span>{c.icon} {catName(c, locale)}</span><span>›</span></Link>
          ))}
          <div className="mx-6 my-2 border-t border-ink-100" />
          <div className="px-6 pb-1 pt-3 text-base font-extrabold">Help &amp; settings</div>
          <Link href="/track" className={item}>📦 {d.track} <span>›</span></Link>
          <Link href="/community" className={item}>💬 {d.community} <span>›</span></Link>
          <a href={`https://wa.me/${config.whatsapp}?text=${encodeURIComponent("Hello Airduuka, can you find this item for me? ")}`} className={item}>🔎 Can&apos;t find it? Ask us on WhatsApp <span>›</span></a>
          <Link href="/#how" className={item}>✈️ How Airduuka works <span>›</span></Link>
        </nav>
        <div className="grid grid-cols-2 gap-2 border-t border-ink-100 p-4 text-sm">
          <select aria-label="Language" value={locale} onChange={(e) => setPref("lang", e.target.value)} className="input py-2">
            {LOCALES.map((l) => <option key={l.code} value={l.code}>{l.label}</option>)}
          </select>
          <select aria-label="Currency" value={currency} onChange={(e) => setPref("cur", e.target.value)} className="input py-2">
            {CURRENCIES.map((c) => <option key={c.code} value={c.code}>{c.flag} {c.code}</option>)}
          </select>
        </div>
      </aside>
    </div>
  );
}

export default function Header({ d, xmas }: { d: Dict; xmas?: string }) {
  const { count, currency, locale } = useShop();
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  const path = usePathname();
  useEffect(() => setOpen(false), [path]);
  const flag = CURRENCIES.find((c) => c.code === currency)?.flag ?? "🇺🇬";
  const cart = (
    <Link href="/cart" className="relative flex items-end gap-1 rounded px-2 py-1 text-white ring-white/0 hover:ring-1 hover:ring-white/70" aria-label={`${d.cart}, ${count} items`}>
      <span className="relative">
        <svg viewBox="0 0 32 28" className="h-8 w-9" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round"><path d="M1 3h5l4 16h16l3-11H8" /><circle cx="12" cy="24" r="2" /><circle cx="24" cy="24" r="2" /></svg>
        <span className="absolute -top-1 left-[15px] min-w-5 -translate-x-1/2 text-center text-base font-extrabold text-brand-300">{count}</span>
      </span>
      <span className="hidden pb-0.5 text-sm font-bold sm:inline">{d.cart}</span>
    </Link>
  );
  const sub: [string, string][] = [
    ["🏷️ Today's deals", "/deals"],
    ...(xmas ? ([["🎄 Christmas gifts", "/deals#gifts"]] as [string, string][]) : []),
    ["🔥 Best sellers", "/products?sort=best"],
    ["🆕 New arrivals", "/products?sort=new"],
    ...CATEGORIES.slice(0, 6).map((c) => [catName(c, locale), `/products?cat=${c.id}`] as [string, string]),
    ["📦 Track order", "/track"],
    ["💬 Community", "/community"],
  ];
  return (
    <>
      {xmas && (
        <Link href="/deals#gifts" className="block bg-[#c8102e] px-4 py-1.5 text-center text-[12px] font-semibold text-white md:text-[13px]">
          {xmas === "late" ? <>🎄 Christmas Deals are still on! Shop gifts for the New Year 🎁</> : <>🎄 Christmas Deals are here! Order by <u>{xmas}</u> to receive your gifts before Christmas 🎁</>}
        </Link>
      )}
      <header className="sticky top-0 z-40 bg-ink-900 text-white shadow-md">
        <div className="mx-auto flex max-w-[1500px] items-center gap-2 px-2 py-2 md:gap-3 md:px-4">
          <button onClick={() => setOpen(true)} className="rounded p-1.5 hover:ring-1 hover:ring-white/70 md:hidden" aria-label="Open menu">
            <svg viewBox="0 0 24 24" className="h-6 w-6" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><path d="M4 6h16M4 12h16M4 18h16" /></svg>
          </button>
          <div className="rounded px-1 py-1 hover:ring-1 hover:ring-white/70"><Logo light xmas={Boolean(xmas)} /></div>
          <Link href="/#how" className="hidden shrink-0 rounded px-2 py-1 leading-tight hover:ring-1 hover:ring-white/70 lg:block">
            <div className="text-[11px] text-ink-300">📍 Deliver to</div>
            <div className="text-sm font-bold">Kampala, Uganda</div>
          </Link>
          <div className="hidden flex-1 md:flex">
            <Suspense fallback={<div className="h-11 flex-1 rounded-lg bg-white" />}><SearchBar d={d} locale={locale} /></Suspense>
          </div>
          <div className="ml-auto flex items-center gap-1 md:ml-0">
            <div className="hidden shrink-0 items-center gap-1 rounded px-1 hover:ring-1 hover:ring-white/70 md:flex">
              <select aria-label="Language" value={locale} onChange={(e) => setPref("lang", e.target.value)} className="cursor-pointer bg-transparent py-2 text-sm font-bold outline-none [&>option]:text-ink-900">
                {LOCALES.map((l) => <option key={l.code} value={l.code}>{l.code.toUpperCase()}</option>)}
              </select>
              <select aria-label="Currency" value={currency} onChange={(e) => setPref("cur", e.target.value)} className="cursor-pointer bg-transparent py-2 text-sm font-bold outline-none [&>option]:text-ink-900">
                {CURRENCIES.map((c) => <option key={c.code} value={c.code}>{c.flag} {c.code}</option>)}
              </select>
            </div>
            <Link href="/track" className="hidden shrink-0 rounded px-2 py-1 leading-tight hover:ring-1 hover:ring-white/70 sm:block">
              <div className="text-[11px] text-ink-300">Track your</div>
              <div className="text-sm font-bold">Orders</div>
            </Link>
            <span className="text-sm md:hidden" aria-hidden>{flag}</span>
            {cart}
          </div>
        </div>
        <div className="px-2 pb-2 md:hidden">
          <Suspense fallback={<div className="h-11 rounded-lg bg-white" />}><SearchBar d={d} locale={locale} mobile /></Suspense>
        </div>
        <nav className="bg-ink-800 text-[13px] md:text-sm">
          <div className="mx-auto flex max-w-[1500px] items-center gap-0.5 overflow-x-auto px-2 py-1 [scrollbar-width:none] md:px-4 [&::-webkit-scrollbar]:hidden">
            <button onClick={() => setOpen(true)} className="hidden shrink-0 items-center gap-1 rounded px-2 py-1.5 font-bold hover:ring-1 hover:ring-white/70 md:flex">
              <svg viewBox="0 0 24 24" className="h-5 w-5" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><path d="M4 6h16M4 12h16M4 18h16" /></svg> All
            </button>
            {sub.map(([l, h]) => (
              <Link key={h} href={h} className="shrink-0 whitespace-nowrap rounded px-2 py-1.5 hover:ring-1 hover:ring-white/70">{l}</Link>
            ))}
            <Link href="/#how" className="ml-auto hidden shrink-0 whitespace-nowrap rounded px-2 py-1.5 font-bold text-brand-300 hover:ring-1 hover:ring-white/70 xl:block">📲 Book now, pay just {config.bookingDepositPercent}%</Link>
          </div>
        </nav>
        <Link href="/#how" className="flex items-center gap-1.5 bg-gradient-to-r from-brand-700 to-brand-500 px-3 py-1.5 text-[12px] text-white md:hidden">
          📍 Deliver to <b>Kampala, Uganda</b> <span className="ml-auto opacity-80">MoMo · Airtel · Card</span>
        </Link>
      </header>
      <Drawer open={open} onClose={close} d={d} locale={locale} currency={currency} />
    </>
  );
}
