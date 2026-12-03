import Link from "next/link";
import { list } from "@/lib/db";
import { STATUS_LABEL } from "@/lib/status";
import type { OrderStatus } from "@/lib/types";
import AdminNav from "../AdminNav";

export const dynamic = "force-dynamic";

const TABS: [string, string, (s: OrderStatus) => boolean][] = [
  ["all", "All", () => true],
  ["unpaid", "Waiting for payment", (s) => s === "pending_payment"],
  ["to_buy", "To buy in China", (s) => s === "paid" || s === "booked"],
  ["china", "In China", (s) => s === "ordered_from_china" || s === "at_china_warehouse"],
  ["transit", "On the way", (s) => s === "in_transit" || s === "customs"],
  ["kampala", "In Kampala", (s) => s === "arrived_kampala" || s === "out_for_delivery"],
  ["done", "Delivered", (s) => s === "delivered"],
  ["cancelled", "Cancelled", (s) => s === "cancelled"],
];

const TONE: Partial<Record<OrderStatus, string>> = { pending_payment: "bg-ink-100 text-ink-700", booked: "bg-brand-100 text-brand-800", paid: "bg-brand-100 text-brand-800", delivered: "bg-leaf-500 text-white", cancelled: "bg-red-100 text-red-700" };

export default async function Page({ searchParams }: { searchParams: Promise<{ tab?: string; q?: string }> }) {
  const { tab = "all", q = "" } = await searchParams;
  const [all, shipments] = await Promise.all([list("orders"), list("shipments")]);
  const batch = Object.fromEntries(shipments.map((s) => [s.id, s.code]));
  const needle = q.trim().toLowerCase();
  const filter = TABS.find((t) => t[0] === tab)?.[2] ?? (() => true);
  const orders = all.filter((o) => filter(o.status) && (!needle || [o.ref, o.customer.name, o.customer.phone, o.customer.email ?? "", o.customer.district, ...o.lines.map((l) => l.title)].join(" ").toLowerCase().includes(needle)));
  return (
    <>
      <AdminNav active="/admin/orders" />
      <div className="mx-auto max-w-7xl px-4 py-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="h2">Orders</h1>
          <div className="flex gap-2">
            <form><input type="hidden" name="tab" value={tab} /><input name="q" defaultValue={q} className="input w-64 py-2" placeholder="Search name, phone, ref, item…" /></form>
            <a href="/api/admin/export?type=orders" className="btn-ghost py-2">⬇ Excel (CSV)</a>
          </div>
        </div>
        <div className="mt-4 flex gap-2 overflow-x-auto text-sm">
          {TABS.map(([k, l, f]) => (
            <Link key={k} href={`/admin/orders?tab=${k}${q ? `&q=${encodeURIComponent(q)}` : ""}`} className={`whitespace-nowrap rounded-full px-3 py-1.5 ${tab === k ? "bg-brand-500 text-white" : "bg-white ring-1 ring-ink-100"}`}>
              {l} <b>{all.filter((o) => f(o.status)).length}</b>
            </Link>
          ))}
        </div>
        <div className="card mt-4 overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-ink-100/50 text-left text-xs uppercase text-ink-500"><tr><th className="p-3">Ref</th><th className="p-3">Customer</th><th className="p-3">Items</th><th className="p-3">Total / paid</th><th className="p-3">Status</th><th className="p-3">Batch</th></tr></thead>
            <tbody>
              {orders.map((o) => {
                const bal = o.totalUGX - o.amountPaidUGX;
                return (
                  <tr key={o.id} className="border-t border-ink-100 align-top hover:bg-brand-50/40">
                    <td className="p-3"><Link href={`/admin/orders/${o.id}`} className="font-mono text-xs font-bold text-brand-700 underline">{o.ref}</Link><div className="text-xs text-ink-500">{new Date(o.createdAt).toLocaleDateString("en-GB")}</div></td>
                    <td className="p-3">{o.customer.name}<div className="text-xs text-ink-500">{o.customer.phone} · {o.customer.district}</div></td>
                    <td className="p-3 text-xs">{o.lines.map((l, i) => <div key={i}>{l.qty}× {l.title}</div>)}</td>
                    <td className="p-3 whitespace-nowrap">UGX {o.totalUGX.toLocaleString()}<div className={`text-xs ${bal > 0 && o.amountPaidUGX > 0 ? "text-brand-700" : "text-leaf-600"}`}>{bal > 0 && o.amountPaidUGX > 0 ? `owes ${bal.toLocaleString()}` : `paid ${o.amountPaidUGX.toLocaleString()}`}</div></td>
                    <td className="p-3"><span className={`whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${TONE[o.status] ?? "bg-blue-100 text-blue-800"}`}>{STATUS_LABEL[o.status]}</span></td>
                    <td className="p-3 text-xs">{o.shipmentId ? batch[o.shipmentId] ?? "—" : "—"}</td>
                  </tr>
                );
              })}
              {!orders.length && <tr><td colSpan={6} className="p-8 text-center text-ink-500">No orders here.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
