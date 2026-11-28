"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useShop } from "./ShopProvider";
import { track } from "./Track";

interface V { id: string; name: string; priceUGX: number; shipUGX: number; image?: string }

export default function AddToCart({ productId, category, basePriceUGX, baseShipUGX, variants, sizes = [], d, depositPercent }: { productId: string; category?: string; basePriceUGX: number; baseShipUGX: number; variants: V[]; sizes?: string[]; d: { addToCart: string; bookNow: string; shippingNote: string }; depositPercent: number }) {
  const { add, money, currency } = useShop();
  const router = useRouter();
  const [vid, setVid] = useState(variants[0]?.id);
  const [qty, setQty] = useState(1);
  const [size, setSize] = useState<string>();
  const [needSize, setNeedSize] = useState(false);
  const pick = (x: V) => {
    setVid(x.id);
    if (x.image) window.dispatchEvent(new CustomEvent("airduuka:variant-image", { detail: x.image }));
  };
  const ready = () => {
    if (sizes.length && !size) {
      setNeedSize(true);
      return false;
    }
    track("cart", { productId, category });
    return true;
  };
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
          <div className="text-sm font-semibold">{variants.some((x) => x.image) ? "Colour" : "Option"}: <span className="font-normal text-ink-500">{v?.name}</span></div>
          <div className="mt-2 flex flex-wrap gap-2">
            {variants.map((x) => (
              <button key={x.id} onClick={() => pick(x)} className={`flex items-center gap-2 rounded-xl py-1.5 pl-1.5 pr-4 text-sm ring-1 ${vid === x.id ? "bg-brand-50 font-semibold text-brand-700 ring-2 ring-brand-400" : "bg-white ring-ink-100"} ${x.image ? "" : "pl-4"}`}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {x.image && <img src={x.image} alt="" className="h-10 w-10 rounded-lg object-cover" />}
                {x.name}
              </button>
            ))}
          </div>
        </div>
      )}
      {sizes.length > 0 && (
        <div className="mt-5">
          <div className="text-sm font-semibold">Size: <span className="font-normal text-ink-500">{size ?? "choose one"}</span></div>
          <div className="mt-2 flex flex-wrap gap-2">
            {sizes.map((z) => (
              <button key={z} onClick={() => { setSize(z); setNeedSize(false); }} className={`min-w-12 rounded-xl px-3 py-2 text-sm ring-1 ${size === z ? "bg-ink-900 font-semibold text-white ring-ink-900" : "bg-white ring-ink-100"}`}>
                {z}
              </button>
            ))}
          </div>
          {needSize && <p className="mt-2 text-sm text-red-500">Please choose a size first.</p>}
        </div>
      )}
      <div className="mt-5 flex items-center gap-3">
        <div className="flex items-center rounded-full bg-white ring-1 ring-ink-100">
          <button className="px-4 py-2.5 text-lg" onClick={() => setQty(Math.max(1, qty - 1))} aria-label="Less">−</button>
          <span className="w-6 text-center font-semibold">{qty}</span>
          <button className="px-4 py-2.5 text-lg" onClick={() => setQty(qty + 1)} aria-label="More">+</button>
        </div>
        <button className="btn-primary flex-1 py-3.5" onClick={() => ready() && add({ productId, variantId: vid, size, qty })}>🛒 {d.addToCart}</button>
      </div>
      <button
        className="btn-dark mt-3 w-full py-3.5"
        onClick={() => {
          if (!ready()) return;
          add({ productId, variantId: vid, size, qty });
          router.push("/checkout?mode=booking");
        }}
      >
        📲 {d.bookNow} – pay {depositPercent}% now ({money(Math.ceil(((price + ship) * qty * depositPercent) / 100 / 500) * 500)})
      </button>
    </div>
  );
}
