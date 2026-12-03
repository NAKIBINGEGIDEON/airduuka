import { notFound } from "next/navigation";
import PrintButton from "@/components/PrintButton";
import { config } from "@/lib/config";
import { get } from "@/lib/db";
import { STATUS_LABEL } from "@/lib/status";

export const dynamic = "force-dynamic";
export const metadata = { title: "Receipt", robots: { index: false } };
const U = (n: number) => `UGX ${Math.round(n).toLocaleString()}`;

/** Printable receipt / invoice. Anyone with the order link can open it (same as the tracking page). */
export default async function Receipt({ params }: { params: Promise<{ id: string }> }) {
  const o = await get("orders", (await params).id);
  if (!o) notFound();
  const balance = o.totalUGX - o.amountPaidUGX;
  const isReceipt = o.amountPaidUGX > 0;
  return (
    <div className="mx-auto max-w-2xl px-4 py-10 print:py-0">
      <div className="mb-4 flex justify-end print:hidden"><PrintButton /></div>
      <div className="card p-8 print:shadow-none print:ring-0">
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="text-2xl font-extrabold text-brand-600">{config.siteName}</div>
            <div className="mt-1 text-xs text-ink-500">{config.supportPhone} · {config.supportEmail}<br />{config.siteUrl.replace(/^https?:\/\//, "")}</div>
          </div>
          <div className="text-right">
            <div className="text-lg font-bold">{isReceipt ? (balance > 0 ? "Deposit receipt" : "Receipt") : "Invoice"}</div>
            <div className="font-mono text-sm">{o.ref}</div>
            <div className="text-xs text-ink-500">{new Date(o.createdAt).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}</div>
          </div>
        </div>
        <div className="mt-6 text-sm"><div className="text-xs font-bold uppercase text-ink-500">Billed to</div>{o.customer.name}<br />{o.customer.phone}{o.customer.email && <><br />{o.customer.email}</>}<br />{o.customer.district}{o.customer.address && `, ${o.customer.address}`}</div>
        <table className="mt-6 w-full text-sm">
          <thead className="border-b border-ink-900 text-left text-xs uppercase"><tr><th className="py-2">Item</th><th className="py-2 text-right">Qty</th><th className="py-2 text-right">Price</th><th className="py-2 text-right">Amount</th></tr></thead>
          <tbody>
            {o.lines.map((l, i) => <tr key={i} className="border-b border-ink-100"><td className="py-2">{l.title}</td><td className="py-2 text-right">{l.qty}</td><td className="py-2 text-right">{U(l.unitPriceUGX)}</td><td className="py-2 text-right">{U(l.unitPriceUGX * l.qty)}</td></tr>)}
            <tr><td colSpan={3} className="py-2 text-right">Shipping & clearance</td><td className="py-2 text-right">{U(o.shippingUGX)}</td></tr>
            <tr className="font-bold"><td colSpan={3} className="py-2 text-right">Total</td><td className="py-2 text-right">{U(o.totalUGX)}</td></tr>
            {(o.payments ?? []).map((p) => <tr key={p.id} className="text-leaf-600"><td colSpan={3} className="py-1 text-right">Paid {new Date(p.at).toLocaleDateString("en-GB")} ({p.method})</td><td className="py-1 text-right">−{U(p.amountUGX)}</td></tr>)}
            {!(o.payments ?? []).length && o.amountPaidUGX > 0 && <tr className="text-leaf-600"><td colSpan={3} className="py-1 text-right">Paid</td><td className="py-1 text-right">−{U(o.amountPaidUGX)}</td></tr>}
            <tr className="border-t border-ink-900 text-base font-extrabold"><td colSpan={3} className="py-2 text-right">{balance > 0 ? "Balance due" : "Paid in full"}</td><td className="py-2 text-right">{U(Math.max(0, balance))}</td></tr>
          </tbody>
        </table>
        <p className="mt-6 text-xs text-ink-500">Status: {STATUS_LABEL[o.status]}. Track your order at {config.siteUrl}/order/{o.id}. Thank you for shopping with {config.siteName}!</p>
      </div>
    </div>
  );
}
