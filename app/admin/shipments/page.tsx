import Link from "next/link";
import { NewShipment, ShipmentControls } from "@/components/backoffice";
import { list } from "@/lib/db";
import { shipmentsWithOrders } from "@/lib/shipments";
import { SHIPMENT_LABEL, STATUS_LABEL } from "@/lib/status";
import AdminNav from "../AdminNav";

export const dynamic = "force-dynamic";

export default async function Page() {
  const [batches, orders] = await Promise.all([shipmentsWithOrders(), list("orders")]);
  // orders that can go into a batch: confirmed and still in China
  const open = orders.filter((o) => ["booked", "paid", "ordered_from_china", "at_china_warehouse"].includes(o.status)).map((o) => ({ id: o.id, ref: o.ref, name: o.customer.name, status: o.status, shipmentId: o.shipmentId }));
  const waiting = open.filter((o) => !o.shipmentId);
  return (
    <>
      <AdminNav active="/admin/shipments" />
      <div className="mx-auto max-w-7xl px-4 py-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="h2">Cargo & tracking</h1>
            <p className="mt-1 max-w-2xl text-sm text-ink-500">Group orders into one cargo batch (the way China–Uganda cargo agents consolidate parcels). When you move a batch forward, every order in it moves too and each customer gets an email.</p>
          </div>
          <NewShipment orders={open} />
        </div>
        {waiting.length > 0 && <p className="mt-4 rounded-xl bg-brand-50 p-3 text-sm text-brand-800">📦 {waiting.length} confirmed order{waiting.length > 1 ? "s are" : " is"} not in a cargo batch yet.</p>}
        <div className="mt-6 space-y-6">
          {batches.map((s) => (
            <div key={s.id} className="card p-6">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold">{s.mode === "air" ? "✈️" : "🚢"} {s.code}</h2>
                  <p className="text-sm text-ink-500">{[s.carrier, s.trackingNo && `AWB/BL ${s.trackingNo}`, s.weightKg && `${s.weightKg} kg`, s.costUGX && `bill UGX ${s.costUGX.toLocaleString()}`, s.eta && `ETA ${new Date(s.eta).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}`].filter(Boolean).join(" · ")}</p>
                  {s.notes && <p className="mt-1 text-xs text-ink-500">{s.notes}</p>}
                </div>
                <span className="rounded-full bg-ink-900 px-3 py-1 text-xs font-semibold text-white">{SHIPMENT_LABEL[s.status]}</span>
              </div>
              <div className="mt-4 flex flex-wrap gap-2 text-xs">
                {s.orders.map((o) => <Link key={o.id} href={`/admin/orders/${o.id}`} className="rounded-full bg-ink-100 px-3 py-1">{o.ref} · {o.customer.name} · {STATUS_LABEL[o.status]}</Link>)}
                {!s.orders.length && <span className="text-ink-500">No orders in this batch yet.</span>}
              </div>
              <div className="mt-4 border-t border-ink-100 pt-4"><ShipmentControls s={s} orders={open.concat(s.orders.filter((o) => !open.some((x) => x.id === o.id)).map((o) => ({ id: o.id, ref: o.ref, name: o.customer.name, status: o.status, shipmentId: o.shipmentId })))} /></div>
            </div>
          ))}
          {!batches.length && <div className="card p-10 text-center text-ink-500">No cargo batches yet. Create one when you send parcels from your China warehouse.</div>}
        </div>
      </div>
    </>
  );
}
