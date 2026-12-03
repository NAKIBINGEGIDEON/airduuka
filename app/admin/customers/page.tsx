import { list } from "@/lib/db";
import { customersFrom } from "@/lib/reports";
import { waLink } from "@/lib/whatsapp";
import Link from "next/link";
import AdminNav from "../AdminNav";

export const dynamic = "force-dynamic";

export default async function Page({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q = "" } = await searchParams;
  const [orders, subs] = await Promise.all([list("orders"), list("subscribers")]);
  const all = customersFrom(orders);
  const n = q.trim().toLowerCase();
  const rows = all.filter((c) => !n || [c.name, c.phone, c.email ?? "", c.district].join(" ").toLowerCase().includes(n));
  const repeat = all.filter((c) => c.orders > 1).length;
  const owing = all.filter((c) => c.balanceUGX > 0);
  return (
    <>
      <AdminNav active="/admin/customers" />
      <div className="mx-auto max-w-7xl px-4 py-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="h2">Customers</h1>
          <div className="flex gap-2">
            <form><input name="q" defaultValue={q} className="input w-64 py-2" placeholder="Search name, phone, district…" /></form>
            <a href="/api/admin/export?type=customers" className="btn-ghost py-2">⬇ Excel (CSV)</a>
          </div>
        </div>
        <div className="mt-6 grid grid-cols-2 gap-4 md:grid-cols-4">
          {[["Customers", all.length], ["Came back to buy again", repeat], ["Owe a balance", owing.length], ["WhatsApp/email subscribers", subs.length]].map(([a, b]) => (
            <div key={a} className="card p-5"><div className="text-xs text-ink-500">{a}</div><div className="mt-1 text-2xl font-extrabold">{b}</div></div>
          ))}
        </div>
        <div className="card mt-6 overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-ink-100/50 text-left text-xs uppercase text-ink-500"><tr><th className="p-3">Customer</th><th className="p-3">District</th><th className="p-3">Orders</th><th className="p-3">Spent</th><th className="p-3">Owes</th><th className="p-3">Last order</th><th className="p-3" /></tr></thead>
            <tbody>
              {rows.map((c) => (
                <tr key={c.key} className="border-t border-ink-100">
                  <td className="p-3">{c.name}{c.orders > 1 && <span className="ml-1 rounded-full bg-brand-100 px-2 text-[10px] font-bold text-brand-800">LOYAL</span>}<div className="text-xs text-ink-500">{c.phone}{c.email && ` · ${c.email}`}</div></td>
                  <td className="p-3">{c.district}</td>
                  <td className="p-3">{c.orders}<div className="flex flex-wrap gap-1">{c.orderIds.slice(-3).map((id) => <Link key={id} href={`/admin/orders/${id}`} className="text-[11px] text-brand-700 underline">view</Link>)}</div></td>
                  <td className="p-3 whitespace-nowrap">UGX {c.spentUGX.toLocaleString()}</td>
                  <td className={`p-3 whitespace-nowrap ${c.balanceUGX > 0 ? "font-semibold text-brand-700" : "text-ink-300"}`}>{c.balanceUGX > 0 ? `UGX ${c.balanceUGX.toLocaleString()}` : "—"}</td>
                  <td className="p-3 text-xs">{new Date(c.lastAt).toLocaleDateString("en-GB")}</td>
                  <td className="p-3"><a href={waLink(c.phone, `Hello ${c.name.split(" ")[0]}, this is Airduuka. `)} target="_blank" rel="noreferrer" className="rounded-full bg-leaf-500 px-3 py-1 text-xs font-semibold text-white">WhatsApp</a></td>
                </tr>
              ))}
              {!rows.length && <tr><td colSpan={7} className="p-8 text-center text-ink-500">No customers yet.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
