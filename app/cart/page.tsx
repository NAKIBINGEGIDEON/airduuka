"use client";
import Link from "next/link";
import Price from "@/components/Price";
import { useShop } from "@/components/ShopProvider";
import { useQuote } from "@/components/useQuote";

export default function CartPage() {
  const { cart, setQty, money, count } = useShop();
  const q = useQuote();
  if (!cart.length)
    return (
      <div className="bg-[#eaeaed] px-3 py-6 md:px-4">
        <div className="mx-auto flex max-w-[1500px] flex-col items-center gap-6 bg-white p-8 shadow-sm md:flex-row">
          <div className="text-7xl">🛒</div>
          <div>
            <h1 className="text-2xl font-extrabold">Your Airduuka cart is empty</h1>
            <p className="mt-1 text-sm text-ink-500">Phones, fashion, home goods and more from China, priced in Shillings.</p>
            <div className="mt-4 flex flex-wrap gap-2">
              <Link href="/deals" className="rounded-full bg-brand-500 px-5 py-2 text-sm font-semibold text-white hover:bg-brand-600">See today&apos;s deals</Link>
              <Link href="/products" className="rounded-full px-5 py-2 text-sm font-semibold ring-1 ring-ink-300 hover:bg-ink-100/60">Shop all products</Link>
            </div>
          </div>
        </div>
      </div>
    );
  const checkout = (
    <>
      <div className="text-lg">
        Subtotal ({count} {count === 1 ? "item" : "items"}): <b>{q ? money(q.subtotalUGX) : "…"}</b>
      </div>
      <div className="mt-1 text-sm text-ink-700">+ Shipping &amp; clearance: <b>{q ? money(q.shippingUGX) : "…"}</b></div>
      <div className="mt-1 text-base font-extrabold">Total: {q ? money(q.totalUGX) : "…"}</div>
      <Link href="/checkout" className="mt-3 block rounded-full bg-brand-500 py-2.5 text-center text-sm font-semibold text-white shadow-sm hover:bg-brand-600">Proceed to checkout</Link>
      <Link href="/checkout?mode=booking" className="mt-2 block rounded-full bg-white py-2.5 text-center text-sm font-semibold ring-1 ring-ink-300 hover:bg-brand-50">
        📲 Book with {q?.depositPercent ?? 30}%{q ? `: ${money(Math.ceil((q.totalUGX * q.depositPercent) / 100 / 500) * 500)}` : ""}
      </Link>
      <p className="mt-3 text-[12px] text-ink-500">🔒 Pay with MTN MoMo, Airtel Money or card. Shipping &amp; clearance is charged at cost.</p>
    </>
  );
  return (
    <div className="bg-[#eaeaed] px-0 py-3 md:px-4 md:py-5">
      <div className="mx-auto grid max-w-[1500px] gap-3 md:gap-5 lg:grid-cols-[1fr_300px]">
        <div className="bg-white px-3 py-4 shadow-sm md:px-6">
          <div className="lg:hidden">{checkout}</div>
          <div className="mt-4 flex items-end justify-between border-b border-ink-100 pb-2 lg:mt-0">
            <h1 className="text-2xl font-extrabold md:text-3xl">Shopping Cart</h1>
            <span className="hidden text-sm text-ink-500 md:block">Price</span>
          </div>
          {q?.lines.map((l) => (
            <div key={l.productId + l.variantId + l.size} className="flex gap-3 border-b border-ink-100 py-4 md:gap-5">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={l.image} alt="" className="h-28 w-28 shrink-0 rounded-md bg-[#f7f7f7] object-cover md:h-44 md:w-44" />
              <div className="min-w-0 flex-1">
                <div className="flex justify-between gap-3">
                  <div className="line-clamp-2 text-[15px] font-medium md:text-lg">{l.title}</div>
                  <div className="hidden md:block"><Price text={money(l.unitPriceUGX * l.qty)} size="sm" /></div>
                </div>
                <div className="md:hidden"><Price text={money(l.unitPriceUGX * l.qty)} size="sm" /></div>
                <div className="mt-1 text-[12px] font-semibold text-brand-700">Ships from China by air · 10–18 days</div>
                <div className="text-[12px] text-ink-500">Shipping &amp; clearance: {money(l.shippingUGX)}</div>
                <div className="mt-3 flex flex-wrap items-center gap-3 text-[13px]">
                  <div className="flex items-center overflow-hidden rounded-full ring-2 ring-amber-300">
                    <button className="px-3 py-1 text-base hover:bg-ink-100" onClick={() => setQty(l.productId, l.variantId, l.qty - 1, l.size)} aria-label={l.qty === 1 ? "Delete" : "Less"}>{l.qty === 1 ? "🗑" : "−"}</button>
                    <span className="w-6 text-center font-bold">{l.qty}</span>
                    <button className="px-3 py-1 text-base hover:bg-ink-100" onClick={() => setQty(l.productId, l.variantId, l.qty + 1, l.size)} aria-label="More">+</button>
                  </div>
                  <span className="text-ink-300">|</span>
                  <button className="text-brand-600 hover:underline" onClick={() => setQty(l.productId, l.variantId, 0, l.size)}>Delete</button>
                </div>
              </div>
            </div>
          ))}
          {!q && <div className="py-10 text-center text-sm text-ink-500">Loading your cart…</div>}
          <div className="pt-3 text-right text-lg">Subtotal ({count} {count === 1 ? "item" : "items"}): <b>{q ? money(q.subtotalUGX) : "…"}</b></div>
        </div>
        <aside className="hidden h-fit bg-white p-5 shadow-sm lg:sticky lg:top-36 lg:block">{checkout}</aside>
      </div>
    </div>
  );
}
