"use client";
import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { useShop } from "@/components/ShopProvider";
import { useQuote } from "@/components/useQuote";
import { DISTRICTS } from "@/lib/config";
import type { PaymentMethod } from "@/lib/types";

function Checkout() {
  const sp = useSearchParams();
  const { cart, money, currency, clear } = useShop();
  const q = useQuote();
  const DEPOSIT = q?.depositPercent ?? 30;
  const [mode, setMode] = useState<"full" | "booking">(sp.get("mode") === "booking" ? "booking" : "full");
  const [method, setMethod] = useState<PaymentMethod>("mtn");
  const [form, setForm] = useState({ name: "", phone: "", email: "", district: "Kampala", address: "" });
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const due = q ? (mode === "booking" ? Math.ceil((q.totalUGX * DEPOSIT) / 100 / 500) * 500 : q.totalUGX) : 0;
  const f = (k: keyof typeof form) => ({ value: form[k], onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setForm({ ...form, [k]: e.target.value }) });

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr("");
    const r = await fetch("/api/orders", { method: "POST", body: JSON.stringify({ lines: cart, customer: form, payMode: mode, paymentMethod: method, displayCurrency: currency }) });
    const j = await r.json();
    if (!r.ok) {
      setErr(j.error);
      setBusy(false);
      return;
    }
    clear();
    location.href = j.payUrl;
  }

  return (
    <div className="bg-[#eaeaed]">
    <form onSubmit={submit} className="mx-auto grid max-w-6xl gap-5 px-3 py-5 md:grid-cols-3 md:px-4 md:py-8">
      <div className="space-y-5 md:col-span-2">
        <h1 className="flex items-center gap-2 text-2xl font-extrabold">🔒 Secure checkout <span className="text-sm font-normal text-ink-500">({cart.reduce((s, l) => s + l.qty, 0)} items)</span></h1>
        <section className="card p-6">
          <h2 className="font-bold">1. How do you want to pay?</h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {([["full", "Pay in full", "Fastest – we order from China today"], ["booking", `Book with ${DEPOSIT}% deposit`, "Pay the balance when it lands in Kampala"]] as const).map(([k, a, b]) => (
              <label key={k} className={`cursor-pointer rounded-xl p-4 ring-1 ${mode === k ? "bg-brand-50 ring-brand-400" : "ring-ink-100"}`}>
                <input type="radio" className="sr-only" checked={mode === k} onChange={() => setMode(k)} />
                <div className="font-semibold">{a}</div>
                <div className="text-xs text-ink-500">{b}</div>
              </label>
            ))}
          </div>
          <div className="mt-4 grid grid-cols-3 gap-3">
            {([["mtn", "MTN MoMo", "bg-yellow-300 text-ink-900"], ["airtel", "Airtel Money", "bg-red-600 text-white"], ["card", "Visa / Mastercard", "bg-ink-900 text-white"]] as const).map(([k, l, c]) => (
              <label key={k} className={`cursor-pointer rounded-xl p-3 text-center text-sm font-semibold ring-2 ${method === k ? "ring-brand-500" : "ring-transparent"} ${c}`}>
                <input type="radio" className="sr-only" checked={method === k} onChange={() => setMethod(k)} />
                {l}
              </label>
            ))}
          </div>
        </section>
        <section className="card grid gap-4 p-6 sm:grid-cols-2">
          <h2 className="font-bold sm:col-span-2">2. Delivery details</h2>
          <input className="input" placeholder="Full name" required {...f("name")} />
          <input className="input" placeholder={method === "card" ? "Phone number" : "Mobile Money number e.g. 0772 123456"} required {...f("phone")} />
          <input className="input" placeholder="Email (to get tracking updates)" type="email" {...f("email")} />
          <select className="input" {...f("district")}>
            {DISTRICTS.map((d) => <option key={d}>{d}</option>)}
          </select>
          <input className="input sm:col-span-2" placeholder="Area / street / landmark (e.g. Ntinda, near Capital Shoppers)" {...f("address")} />
        </section>
      </div>
      <aside className="card h-fit p-6 md:sticky md:top-28">
        <h2 className="font-bold">Summary</h2>
        <div className="mt-3 space-y-2 text-sm">
          {q?.lines.map((l) => (
            <div key={l.productId + l.variantId + l.size} className="flex justify-between gap-2"><span className="line-clamp-1 text-ink-500">{l.qty}× {l.title}</span><span>{money(l.unitPriceUGX * l.qty)}</span></div>
          ))}
          <div className="flex justify-between border-t border-ink-100 pt-2"><span className="text-ink-500">Shipping & clearance</span><span>{q ? money(q.shippingUGX) : "…"}</span></div>
          <div className="flex justify-between font-bold"><span>Total</span><span>{q ? money(q.totalUGX) : "…"}</span></div>
          <div className="flex justify-between rounded-xl bg-brand-50 p-3 text-base font-extrabold text-brand-700"><span>Pay now</span><span>{money(due)}</span></div>
          {currency !== "UGX" && <p className="text-xs text-ink-500">You will be charged UGX {due.toLocaleString()}.</p>}
        </div>
        {err && <p className="mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-600">{err}</p>}
        <button disabled={busy || !q?.lines.length} className="btn-primary mt-5 w-full py-3.5">{busy ? "Connecting…" : `Pay ${money(due)}`}</button>
        <p className="mt-3 text-center text-[11px] text-ink-500">🔒 Secure payment by Flutterwave</p>
      </aside>
    </form>
    </div>
  );
}

export default function Page() {
  return (
    <Suspense>
      <Checkout />
    </Suspense>
  );
}
