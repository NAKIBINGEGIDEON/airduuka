"use client";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import Price from "./Price";
import { useShop } from "./ShopProvider";
import { track } from "./Track";

interface V { id: string; name: string; priceUGX: number; shipUGX: number; image?: string }

/**
 * Product page body: the info column (title, price, colours, sizes, details) and the buy box
 * (price, delivery date, quantity, Add to cart / Buy now / Book). They share the chosen colour and size.
 */
export default function AddToCart({
  productId, category, basePriceUGX, baseShipUGX, freightUGX, clearanceUGX, variants, sizes = [], d, depositPercent, info, details, delivery, stockQty, preorder, platform,
}: {
  productId: string; category?: string; basePriceUGX: number; baseShipUGX: number; freightUGX: number; clearanceUGX: number; variants: V[]; sizes?: string[];
  d: { addToCart: string; bookNow: string; shippingNote: string }; depositPercent: number;
  info?: ReactNode; details?: ReactNode; delivery: string; stockQty?: number; preorder?: boolean; platform?: string;
}) {
  const { add, money, currency } = useShop();
  const router = useRouter();
  const [vid, setVid] = useState(variants[0]?.id);
  const [qty, setQty] = useState(1);
  const [size, setSize] = useState<string>();
  const [needSize, setNeedSize] = useState(false);
  const [boxVisible, setBoxVisible] = useState(true);
  const box = useRef<HTMLDivElement>(null);
  const sizesRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = box.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const o = new IntersectionObserver(([e]) => setBoxVisible(e.isIntersecting));
    o.observe(el);
    return () => o.disconnect();
  }, []);
  const pick = (x: V) => {
    setVid(x.id);
    if (x.image) window.dispatchEvent(new CustomEvent("airduuka:variant-image", { detail: x.image }));
  };
  const ready = () => {
    if (sizes.length && !size) {
      setNeedSize(true);
      sizesRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
      return false;
    }
    track("cart", { productId, category });
    return true;
  };
  const v = variants.find((x) => x.id === vid);
  const price = v?.priceUGX ?? basePriceUGX;
  const ship = v?.shipUGX ?? baseShipUGX;
  const deposit = Math.ceil(((price + ship) * qty * depositPercent) / 100 / 500) * 500;
  const inKampala = (stockQty ?? 0) > 0;
  const go = (mode?: "booking" | "full") => {
    if (!ready()) return;
    add({ productId, variantId: vid, size, qty });
    if (mode) router.push(mode === "booking" ? "/checkout?mode=booking" : "/checkout");
  };

  return (
    <>
      {/* INFO COLUMN */}
      <div className="min-w-0 lg:col-span-4">
        {info}
        <div className="mt-3 border-t border-ink-100 pt-3">
          <Price text={money(price)} size="xl" />
          {currency !== "UGX" && <div className="mt-1 text-sm text-ink-500">≈ UGX {price.toLocaleString()}</div>}
          <div className="mt-1.5 text-sm text-ink-700">{d.shippingNote}: <b>{money(ship)}</b> <span className="text-ink-500">(paid at cost, no markup)</span></div>
          <div className="mt-1 text-sm text-ink-700">Or book it with <b className="text-brand-700">{depositPercent}% ({money(Math.ceil(((price + ship) * depositPercent) / 100 / 500) * 500)})</b> and pay the rest in Kampala.</div>
        </div>
        {variants.length > 0 && (
          <div className="mt-4">
            <div className="text-sm">{variants.some((x) => x.image) ? "Colour" : "Option"}: <b>{v?.name}</b></div>
            <div className="mt-2 flex flex-wrap gap-2">
              {variants.map((x) => (
                <button key={x.id} onClick={() => pick(x)} title={x.name} className={`flex items-center gap-2 rounded-md p-1 text-sm ring-1 ${x.image ? "" : "px-3 py-1.5"} ${vid === x.id ? "ring-2 ring-brand-500" : "ring-ink-300 hover:ring-ink-700"}`}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {x.image ? <img src={x.image} alt={x.name} className="h-14 w-14 rounded object-cover" /> : x.name}
                </button>
              ))}
            </div>
          </div>
        )}
        {sizes.length > 0 && (
          <div className="mt-4" ref={sizesRef}>
            <div className="text-sm">Size: <b>{size ?? <span className="font-normal text-ink-500">choose one</span>}</b></div>
            <div className="mt-2 flex flex-wrap gap-2">
              {sizes.map((z) => (
                <button key={z} onClick={() => { setSize(z); setNeedSize(false); }} className={`min-w-12 rounded-md px-3 py-2 text-sm ring-1 ${size === z ? "bg-brand-50 font-bold ring-2 ring-brand-500" : "bg-white ring-ink-300 hover:ring-ink-700"}`}>
                  {z}
                </button>
              ))}
            </div>
            {needSize && <p className="mt-2 text-sm font-semibold text-red-600">⚠️ Please choose a size first.</p>}
          </div>
        )}
        {details}
      </div>

      {/* BUY BOX */}
      <div className="lg:col-span-3">
        <div ref={box} className="rounded-lg p-4 ring-1 ring-ink-300 lg:sticky lg:top-36">
          <Price text={money(price * qty)} size="lg" />
          <div className="mt-2 text-sm text-ink-700">+ <b>{money(ship * qty)}</b> shipping &amp; clearance</div>
          <div className="mt-3 text-sm">
            {inKampala ? (
              <>📍 <b>In our Kampala store now.</b> Quick delivery after you pay.</>
            ) : (
              <>✈️ Delivery <b>{delivery}</b> to Kampala</>
            )}
          </div>
          <div className="mt-1 text-[13px] text-ink-500">📍 Deliver to <span className="text-brand-700">Kampala, Uganda</span> · other districts by bus/courier</div>
          <div className={`mt-3 text-lg font-semibold ${preorder ? "text-[#c45500]" : "text-brand-700"}`}>
            {inKampala ? (stockQty! <= 5 ? `Only ${stockQty} left in stock` : "In stock") : preorder ? "Pre-order" : "Available to order"}
          </div>
          <label className="mt-3 inline-flex items-center gap-2 rounded-lg bg-ink-100/70 px-3 py-1.5 text-sm shadow-sm ring-1 ring-ink-300">
            Quantity:
            <select value={qty} onChange={(e) => setQty(Number(e.target.value))} className="bg-transparent font-semibold outline-none">
              {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => <option key={n}>{n}</option>)}
            </select>
          </label>
          <button className="mt-4 w-full rounded-full bg-brand-500 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-brand-600" onClick={() => go()}>{d.addToCart}</button>
          <button className="mt-2 w-full rounded-full bg-ink-900 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-ink-800" onClick={() => go("full")}>Buy now</button>
          <button className="mt-2 w-full rounded-full bg-white py-2.5 text-sm font-semibold text-ink-900 ring-1 ring-ink-300 hover:bg-brand-50" onClick={() => go("booking")}>
            📲 {d.bookNow}: pay {money(deposit)}
          </button>
          <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-[12px]">
            <dt className="text-ink-500">Ships from</dt><dd>{inKampala ? "Kampala" : `China${platform && platform !== "manual" ? ` (${platform})` : ""} by air`}</dd>
            <dt className="text-ink-500">Sold by</dt><dd>Airduuka</dd>
            <dt className="text-ink-500">Payment</dt><dd>🔒 MTN MoMo, Airtel Money, card</dd>
          </dl>
          <details className="mt-3 text-[12px] text-ink-700">
            <summary className="cursor-pointer text-brand-700">Shipping &amp; clearance details</summary>
            <div className="mt-2 space-y-1">
              <div className="flex justify-between"><span>Air freight (est.)</span><b>{money(freightUGX * qty)}</b></div>
              <div className="flex justify-between"><span>Customs clearance (URA duty &amp; VAT, est.)</span><b>{money(clearanceUGX * qty)}</b></div>
              <p className="text-ink-500">Charged at cost. You see the full total before you pay.</p>
            </div>
          </details>
        </div>
      </div>

      {/* PHONE: sticky buy bar once the buy box scrolls away */}
      <div className={`buybar fixed inset-x-0 bottom-0 z-40 flex items-center gap-2 border-t border-ink-100 bg-white p-2.5 shadow-[0_-4px_16px_rgba(0,0,0,.08)] transition-transform lg:hidden ${boxVisible ? "translate-y-full" : "translate-y-0"}`}>
        <div className="min-w-0 flex-1 leading-tight">
          <div className="text-base font-extrabold">{money(price)}</div>
          <div className="truncate text-[11px] text-ink-500">+ {money(ship)} shipping · {delivery}</div>
        </div>
        <button className="rounded-full bg-brand-500 px-4 py-2.5 text-sm font-semibold text-white" onClick={() => go()}>{d.addToCart}</button>
        <button className="rounded-full bg-ink-900 px-4 py-2.5 text-sm font-semibold text-white" onClick={() => go("booking")}>Book {depositPercent}%</button>
      </div>
    </>
  );
}
