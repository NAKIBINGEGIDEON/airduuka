import Link from "next/link";
import { notFound } from "next/navigation";
import PayBalance from "@/components/PayBalance";
import { get } from "@/lib/db";
import { formatMoney } from "@/lib/fx";
import { STATUS_LABEL } from "@/lib/orders";
import { config } from "@/lib/config";
import ReviewForm from "@/components/ReviewForm";
import { REVIEWABLE } from "@/lib/reviews";
import { getPrefs } from "@/lib/prefs";
import type { OrderStatus } from "@/lib/types";

export const dynamic = "force-dynamic";
const STEPS: OrderStatus[] = ["booked", "paid", "ordered_from_china", "in_transit", "arrived_kampala", "delivered"];

export default async function OrderPage({ params }: { params: Promise<{ id: string }> }) {
  const o = await get("orders", (await params).id);
  if (!o) notFound();
  const { rates, currency } = await getPrefs();
  const m = (u: number) => formatMoney(u, currency, rates);
  const idx = STEPS.indexOf(o.status);
  const balance = o.totalUGX - o.amountPaidUGX;
  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <div className="card p-8 text-center">
        <div className="text-5xl">{o.status === "pending_payment" ? "⏳" : "🎉"}</div>
        <h1 className="h2 mt-3">{o.status === "pending_payment" ? "Waiting for your payment" : `Thank you, ${o.customer.name.split(" ")[0]}!`}</h1>
        <p className="mt-2 text-ink-500">Order <b className="text-ink-900">{o.ref}</b> · {STATUS_LABEL[o.status]}</p>
        {o.status === "pending_payment" && o.payment?.link && <a href={o.payment.link} className="btn-primary mt-5">Complete payment</a>}
        {o.status !== "pending_payment" && o.status !== "cancelled" && balance > 0 && <PayBalance orderId={o.id} label={`Pay balance ${m(balance)} with Mobile Money or card`} />}
        <p className="mt-5 text-sm text-ink-500">
          Questions about this order?{" "}
          <a className="font-semibold text-leaf-600" href={`https://wa.me/${config.whatsapp}?text=${encodeURIComponent(`Hello Airduuka, about my order ${o.ref}`)}`}>WhatsApp {config.supportPhone}</a>
        </p>
      </div>
      <div className="card mt-6 p-6">
        <h2 className="font-bold">Tracking</h2>
        <ol className="mt-4 grid grid-cols-3 gap-3 text-center text-xs sm:grid-cols-6">
          {STEPS.map((s, i) => (
            <li key={s} className={`rounded-xl p-3 ${i <= idx ? "bg-leaf-500 text-white" : "bg-ink-100 text-ink-500"}`}>{STATUS_LABEL[s]}</li>
          ))}
        </ol>
      </div>
      <div className="card mt-6 divide-y divide-ink-100 text-sm">
        {o.lines.map((l) => (
          <div key={l.productId + l.variantId + l.size} className="flex items-center gap-3 p-4">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={l.image} alt="" className="h-12 w-12 rounded-lg object-cover" />
            <span className="flex-1">{l.qty}× {l.title}</span>
            <b>{m(l.unitPriceUGX * l.qty)}</b>
          </div>
        ))}
        <div className="flex justify-between p-4"><span>Shipping & clearance</span><b>{m(o.shippingUGX)}</b></div>
        <div className="flex justify-between p-4 text-base"><span>Total</span><b>{m(o.totalUGX)}</b></div>
        <div className="flex justify-between p-4 text-leaf-600"><span>Paid</span><b>{m(o.amountPaidUGX)}</b></div>
        {balance > 0 && o.amountPaidUGX > 0 && <div className="flex justify-between p-4 text-brand-700"><span>Balance due on arrival</span><b>{m(balance)}</b></div>}
      </div>
      {REVIEWABLE.includes(o.status) && (
        <div className="card mt-6 space-y-5 p-6">
          <h2 className="font-bold">⭐ Rate what you bought</h2>
          {[...new Map(o.lines.map((l) => [l.productId, l])).values()].map((l) => <ReviewForm key={l.productId} orderId={o.id} productId={l.productId} title={l.title} />)}
        </div>
      )}
      <p className="mt-6 text-center text-sm text-ink-500">Save your order number <b>{o.ref}</b>. We&apos;ll update you on WhatsApp at {o.customer.phone}. <Link href="/products" className="text-brand-600">Continue shopping →</Link></p>
    </div>
  );
}
