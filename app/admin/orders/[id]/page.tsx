import Link from "next/link";
import { notFound } from "next/navigation";
import { OrderStatusForm, PaymentForm, RemindButton, SupplierForm } from "@/components/backoffice";
import { get, list } from "@/lib/db";
import { getRates } from "@/lib/fx";
import { orderCostUGX } from "@/lib/reports";
import { STATUS_LABEL } from "@/lib/status";
import { waLink } from "@/lib/whatsapp";
import AdminNav from "../../AdminNav";

export const dynamic = "force-dynamic";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [o, shipments, notes, rates] = await Promise.all([get("orders", id), list("shipments"), list("notifications"), getRates()]);
  if (!o) notFound();
  const balance = o.totalUGX - o.amountPaidUGX;
  const cost = orderCostUGX(o, rates.cnyToUgx);
  const emails = notes.filter((n) => n.orderId === o.id);
  const batch = shipments.find((s) => s.id === o.shipmentId);
  const first = o.customer.name.split(" ")[0];
  const wa = waLink(o.customer.phone, `Hello ${first}, this is Airduuka about your order ${o.ref}. ${STATUS_LABEL[o.status]}.${balance > 0 && o.amountPaidUGX > 0 ? ` Balance: UGX ${balance.toLocaleString()}.` : ""} Track it here: ${process.env.NEXT_PUBLIC_SITE_URL ?? ""}/order/${o.id}`);
  return (
    <>
      <AdminNav active="/admin/orders" />
      <div className="mx-auto max-w-7xl px-4 py-8">
        <Link href="/admin/orders" className="text-sm text-ink-500">← All orders</Link>
        <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
          <h1 className="h2">Order <span className="font-mono">{o.ref}</span></h1>
          <div className="flex flex-wrap gap-2">
            <a href={wa} target="_blank" rel="noreferrer" className="btn bg-leaf-500 py-2 text-white">WhatsApp customer</a>
            <a href={`/order/${o.id}`} target="_blank" className="btn-ghost py-2">Customer tracking page ↗</a>
            <a href={`/order/${o.id}/receipt`} target="_blank" className="btn-ghost py-2">Receipt / invoice 🖨</a>
          </div>
        </div>
        <div className="mt-6 grid gap-6 lg:grid-cols-3">
          <div className="space-y-6 lg:col-span-2">
            <div className="card p-6">
              <h2 className="font-bold">Customer</h2>
              <p className="mt-2 text-sm">{o.customer.name} · <a className="text-brand-700" href={`tel:${o.customer.phone}`}>{o.customer.phone}</a>{o.customer.email && <> · <a className="text-brand-700" href={`mailto:${o.customer.email}`}>{o.customer.email}</a></>}<br /><span className="text-ink-500">{o.customer.district}{o.customer.address && `, ${o.customer.address}`}</span></p>
              <table className="mt-4 w-full text-sm">
                <tbody>
                  {o.lines.map((l, i) => (
                    <tr key={i} className="border-t border-ink-100">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <td className="py-2 w-12"><img src={l.image} alt="" className="h-10 w-10 rounded-lg object-cover" /></td>
                      <td className="py-2">{l.qty}× {l.title}</td>
                      <td className="py-2 text-right">UGX {(l.unitPriceUGX * l.qty).toLocaleString()}</td>
                    </tr>
                  ))}
                  <tr className="border-t border-ink-100"><td /><td className="py-2">Shipping & clearance</td><td className="py-2 text-right">UGX {o.shippingUGX.toLocaleString()}</td></tr>
                  <tr className="border-t border-ink-100 font-bold"><td /><td className="py-2">Total</td><td className="py-2 text-right">UGX {o.totalUGX.toLocaleString()}</td></tr>
                  <tr className="text-leaf-600"><td /><td className="py-1">Paid</td><td className="py-1 text-right">UGX {o.amountPaidUGX.toLocaleString()}</td></tr>
                  {balance > 0 && <tr className="text-brand-700"><td /><td className="py-1">Balance due</td><td className="py-1 text-right">UGX {balance.toLocaleString()}</td></tr>}
                  <tr className="text-ink-500"><td /><td className="py-1 text-xs">Goods cost (est.) · gross margin</td><td className="py-1 text-right text-xs">UGX {cost.toLocaleString()} · UGX {(o.subtotalUGX - cost).toLocaleString()}</td></tr>
                </tbody>
              </table>
            </div>
            <div className="card p-6">
              <h2 className="font-bold">China purchase, cargo batch & notes</h2>
              <div className="mt-3"><SupplierForm id={o.id} supplier={o.supplier} adminNotes={o.adminNotes} shipmentId={o.shipmentId} shipments={shipments.filter((s) => s.status !== "delivered" || s.id === o.shipmentId).map((s) => ({ id: s.id, code: s.code, status: s.status }))} /></div>
              {batch && <p className="mt-3 text-xs text-ink-500">In batch <Link className="text-brand-700" href="/admin/shipments">{batch.code}</Link>{batch.trackingNo && ` · AWB ${batch.trackingNo}`}{batch.carrier && ` · ${batch.carrier}`}</p>}
            </div>
            <div className="card p-6">
              <h2 className="font-bold">History</h2>
              <ol className="mt-3 space-y-2 text-sm">
                {[
                  ...(o.timeline ?? []).map((t) => ({ at: t.at, pay: false, body: <><b>{STATUS_LABEL[t.status]}</b>{t.note && <span className="text-ink-500"> · {t.note}</span>}{t.emailed && <span className="ml-1 text-xs" title="Customer emailed">📧</span>}</> })),
                  ...(o.payments ?? []).map((p) => ({ at: p.at, pay: true, body: <>💰 UGX {p.amountUGX.toLocaleString()} via {p.method}{p.note && ` · ${p.note}`}</> })),
                ]
                  .sort((x, y) => (x.at < y.at ? 1 : x.at > y.at ? -1 : x.pay ? -1 : 1))
                  .map((e, i) => (
                    <li key={i} className={`flex gap-3 ${e.pay ? "text-leaf-600" : ""}`}><span className="w-36 shrink-0 text-xs text-ink-500">{new Date(e.at).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" })}</span><span>{e.body}</span></li>
                  ))}
              </ol>
              {emails.length > 0 && (
                <>
                  <h3 className="mt-5 text-xs font-bold uppercase text-ink-500">Emails to customer</h3>
                  <ul className="mt-2 space-y-1 text-xs">{emails.map((n) => <li key={n.id}>{new Date(n.createdAt).toLocaleString("en-GB", { dateStyle: "short", timeStyle: "short" })} · {n.subject} · <b className={n.status === "sent" ? "text-leaf-600" : n.status === "failed" ? "text-red-600" : "text-ink-500"}>{n.status}</b>{n.error && ` (${n.error})`}</li>)}</ul>
                </>
              )}
            </div>
          </div>
          <div className="space-y-6">
            <div className="card p-6">
              <h2 className="font-bold">Tracking</h2>
              <p className="mb-3 mt-1 text-sm">Now: <b>{STATUS_LABEL[o.status]}</b></p>
              <OrderStatusForm id={o.id} status={o.status} eta={o.eta} hasEmail={Boolean(o.customer.email)} />
            </div>
            <div className="card p-6">
              <h2 className="font-bold">Record a payment</h2>
              <div className="mt-3"><PaymentForm id={o.id} balance={balance} /></div>
              {balance > 0 && o.amountPaidUGX > 0 && <div className="mt-4 border-t border-ink-100 pt-4 text-sm">Remind about the balance: <RemindButton id={o.id} hasEmail={Boolean(o.customer.email)} whatsappUrl={waLink(o.customer.phone, `Hello ${first}, your Airduuka order ${o.ref} has a balance of UGX ${balance.toLocaleString()}. You can pay with Mobile Money here: ${process.env.NEXT_PUBLIC_SITE_URL ?? ""}/order/${o.id}`)} /></div>}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
