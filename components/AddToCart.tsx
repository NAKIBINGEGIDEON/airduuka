"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useShop } from "./ShopProvider";

interface V { id: string; name: string; priceUGX: number; shipUGX: number }

export default function AddToCart({ productId, basePriceUGX, baseShipUGX, variants, d, depositPercent }: { productId: string; basePriceUGX: number; baseShipUGX: number; variants: V[]; d: { addToCart: string; bookNow: string; shippingNote: string }; depositPercent: number }) {
  const { add, money, currency } = useShop();
  const router = useRouter();
  const [vid, setVid] = useState(variants[0]?.id);
  const [qty, setQty] = useState(1);
  const v = variants.find((x) => x.id === vid);
  const price = v?.priceUGX ?? basePriceUGX;
  const ship = v?.shipUGX ?? baseShipUGX;
  return (
    <div className="mt-5">
      <div className="text-3xl font-extrabold text-ink-900">{money(price)}</div>
      {currency !== "UGX" && <div className="text-sm text-ink-500">≈ UGX {price.toLocaleString()}</div>}
      <div className="mt-1 text-sm text-ink-500">{d.shippingNote}: <b className="text-ink-700">{money(ship)}</b></div>
      {variants.length > 0 && (
        <div className="mt-5">
          <div className="text-sm font-semibold">Option</div>
          <div className="mt-2 flex flex-wrap gap-2">
            {variants.map((x) => (
              <button key={x.id} onClick={() => setVid(x.id)} className={`rounded-xl px-4 py-2 text-sm ring-1 ${vid === x.id ? "bg-brand-50 font-semibold text-brand-700 ring-brand-400" : "bg-white ring-ink-100"}`}>
                {x.name}
              </button>
            ))}
          </div>
        </div>
      )}
      <div className="mt-5 flex items-center gap-3">
        <div className="flex items-center rounded-full bg-white ring-1 ring-ink-100">
          <button className="px-4 py-2.5 text-lg" onClick={() => setQty(Math.max(1, qty - 1))} aria-label="Less">−</button>
          <span className="w-6 text-center font-semibold">{qty}</span>
          <button className="px-4 py-2.5 text-lg" onClick={() => setQty(qty + 1)} aria-label="More">+</button>
        </div>
        <button className="btn-primary flex-1 py-3.5" onClick={() => add({ productId, variantId: vid, qty })}>🛒 {d.addToCart}</button>
      </div>
      <button
        className="btn-dark mt-3 w-full py-3.5"
        onClick={() => {
          add({ productId, variantId: vid, qty });
          router.push("/checkout?mode=booking");
        }}
      >
        📲 {d.bookNow} – pay {depositPercent}% now ({money(Math.ceil(((price + ship) * qty * depositPercent) / 100 / 500) * 500)})
      </button>
    </div>
  );
}
