"use client";
import Link from "next/link";
import { useShop } from "@/components/ShopProvider";
import { useQuote } from "@/components/useQuote";

export default function CartPage() {
  const { cart, setQty, money } = useShop();
  const q = useQuote();
  if (!cart.length)
    return (
      <div className="mx-auto max-w-xl px-4 py-24 text-center">
        <div className="text-6xl">🛒</div>
        <h1 className="h2 mt-4">Your cart is empty</h1>
        <Link href="/products" className="btn-primary mt-6">Start shopping</Link>
      </div>
    );
  return (
    <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 md:grid-cols-3">
      <div className="md:col-span-2">
        <h1 className="h2">Your cart</h1>
        <div className="card mt-5 divide-y divide-ink-100">
          {q?.lines.map((l) => (
            <div key={l.productId + l.variantId + l.size} className="flex gap-4 p-4">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={l.image} alt="" className="h-20 w-20 rounded-xl object-cover" />
              <div className="flex-1">
                <div className="text-sm font-medium">{l.title}</div>
                <div className="mt-1 text-xs text-ink-500">Shipping & clearance: {money(l.shippingUGX)}</div>
                <div className="mt-2 flex items-center gap-2 text-sm">
                  <button className="h-7 w-7 rounded-full ring-1 ring-ink-100" onClick={() => setQty(l.productId, l.variantId, l.qty - 1, l.size)}>−</button>
                  {l.qty}
                  <button className="h-7 w-7 rounded-full ring-1 ring-ink-100" onClick={() => setQty(l.productId, l.variantId, l.qty + 1, l.size)}>+</button>
                  <button className="ml-3 text-xs text-red-500" onClick={() => setQty(l.productId, l.variantId, 0, l.size)}>Remove</button>
                </div>
              </div>
              <div className="font-bold">{money(l.unitPriceUGX * l.qty)}</div>
            </div>
          ))}
        </div>
      </div>
      <Summary q={q} />
    </div>
  );
}

function Summary({ q }: { q: ReturnType<typeof useQuote> }) {
  const { money } = useShop();
  return (
    <aside className="card h-fit p-6 md:sticky md:top-28">
      <h2 className="font-bold">Order summary</h2>
      <dl className="mt-4 space-y-2 text-sm">
        <div className="flex justify-between"><dt className="text-ink-500">Items</dt><dd>{q ? money(q.subtotalUGX) : "…"}</dd></div>
        <div className="flex justify-between"><dt className="text-ink-500">Shipping & clearance</dt><dd>{q ? money(q.shippingUGX) : "…"}</dd></div>
        <div className="flex justify-between border-t border-ink-100 pt-3 text-base font-extrabold"><dt>Total</dt><dd>{q ? money(q.totalUGX) : "…"}</dd></div>
      </dl>
      <Link href="/checkout" className="btn-primary mt-5 w-full">Checkout →</Link>
      <Link href="/checkout?mode=booking" className="btn-ghost mt-2 w-full">Book with deposit</Link>
    </aside>
  );
}
