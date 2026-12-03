import Link from "next/link";
import { notFound } from "next/navigation";
import PayBalance from "@/components/PayBalance";
import { get } from "@/lib/db";
import { formatMoney } from "@/lib/fx";
import { STATUS_INFO, STATUS_LABEL, TRACK_STEPS, stage } from "@/lib/status";
import { config } from "@/lib/config";
import ReviewForm from "@/components/ReviewForm";
import { REVIEWABLE } from "@/lib/reviews";
import { getPrefs } from "@/lib/prefs";

export const dynamic = "force-dynamic";

export default async function OrderPage({ params }: { params: Promise<{ id: string }> }) {
  const o = await get("orders", (await params).id);
  if (!o) notFound();
  const { rates, currency } = await getPrefs();
  const m = (u: number) => formatMoney(u, currency, rates);
  const cur = stage(o.status === "booked" ? "paid" : o.status);
  const when = (k: string) => [...(o.timeline ?? [])].reverse().find((t) => t.status === k || (k === "paid" && t.status === "booked"))?.at;
  const batch = o.shipmentId ? await get("shipments", o.shipmentId) : undefined;
  const notes = (o.timeline ?? []).filter((t) => t.note).reverse();
  const fmt = (d: string) => new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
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
      {o.status !== "pending_payment" && (
        <div className="card mt-6 p-6">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="font-bold">Where is my order?</h2>
            {o.eta && cur < stage("arrived_kampala") && o.status !== "cancelled" && <span className="rounded-full bg-brand-50 px-3 py-1 text-sm font-semibold text-brand-700">Expected in Kampala ~ {fmt(o.eta)}</span>}
          </div>
          {o.status === "cancelled" ? (
            <p className="mt-3 text-sm text-red-600">{STATUS_INFO.cancelled.customer}</p>
          ) : (
            <>
              <p className="mt-2 text-sm text-ink-700">{STATUS_INFO[o.status].customer}</p>
              <ol className="mt-5 space-y-0">
                {TRACK_STEPS.map((s, i) => {
                  const done = stage(s.key) <= cur;
                  const now = stage(s.key) === cur;
                  const at = when(s.key);
                  return (
                    <li key={s.key} className="relative flex gap-4 pb-5 last:pb-0">
                      {i < TRACK_STEPS.length - 1 && <span className={`absolute left-[17px] top-9 h-[calc(100%-28px)] w-0.5 ${stage(TRACK_STEPS[i + 1].key) <= cur ? "bg-leaf-500" : "bg-ink-100"}`} />}
                      <span className={`z-10 flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-base ${done ? "bg-leaf-500" : "bg-ink-100 grayscale"} ${now ? "ring-4 ring-leaf-500/25" : ""}`}>{s.icon}</span>
                      <div className="pt-1.5">
                        <div className={`text-sm ${done ? "font-semibold text-ink-900" : "text-ink-500"}`}>{STATUS_LABEL[s.key]}</div>
                        {done && at && <div className="text-xs text-ink-500">{new Date(at).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</div>}
                      </div>
                    </li>
                  );
                })}
              </ol>
            </>
          )}
          {batch && (
            <p className="mt-4 rounded-xl bg-ink-100/60 p-3 text-xs text-ink-700">
              {batch.mode === "air" ? "✈️ Air cargo" : "🚢 Sea cargo"} batch <b>{batch.code}</b>{batch.carrier && ` with ${batch.carrier}`}{batch.trackingNo && <> · waybill <b>{batch.trackingNo}</b></>}
            </p>
          )}
          {notes.length > 0 && (
            <ul className="mt-4 space-y-1 border-t border-ink-100 pt-3 text-sm">
              {notes.map((t, i) => <li key={i}><span className="text-xs text-ink-500">{fmt(t.at)}:</span> {t.note}</li>)}
            </ul>
          )}
        </div>
      )}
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
      <p className="mt-6 text-center text-sm text-ink-500">Save your order number <b>{o.ref}</b>. We&apos;ll update you on WhatsApp at {o.customer.phone}{o.customer.email ? ` and by email at ${o.customer.email}` : ""}. <Link href={`/order/${o.id}/receipt`} className="text-brand-600">Receipt</Link> · <Link href="/products" className="text-brand-600">Continue shopping →</Link></p>
    </div>
  );
}
