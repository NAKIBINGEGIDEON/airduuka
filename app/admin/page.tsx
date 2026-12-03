import Link from "next/link";
import { aiEnabled } from "@/lib/ai";
import { config } from "@/lib/config";
import { dbMode, list } from "@/lib/db";
import { getRates } from "@/lib/fx";
import { emailLive } from "@/lib/email";
import { STATUS_LABEL } from "@/lib/status";
import { paymentsLive } from "@/lib/payments";
import { socialStatus } from "@/lib/social";
import AdminNav from "./AdminNav";

export const dynamic = "force-dynamic";
export const metadata = { title: "Dashboard", robots: { index: false } };

export default async function Admin() {
  const [orders, products, subs, rates, events] = await Promise.all([list("orders"), list("products"), list("subscribers"), getRates(), list("events")]);
  const since = Date.now() - 7 * 86_400_000;
  const week = events.filter((e) => Date.parse(e.createdAt) >= since);
  const count = (arr: (string | undefined)[]) => Object.entries(arr.filter(Boolean).reduce<Record<string, number>>((m, k) => ((m[k!] = (m[k!] ?? 0) + 1), m), {})).sort((a, b) => b[1] - a[1]);
  const sources = count(week.filter((e) => e.type === "visit").map((e) => e.source ?? "direct"));
  const searches = count(week.filter((e) => e.type === "search" && e.q).map((e) => e.q)).slice(0, 8);
  const titles = Object.fromEntries(products.map((p) => [p.id, p.title.en]));
  const viewed = count(week.filter((e) => e.type === "view").map((e) => e.productId)).slice(0, 8);
  const carted = count(week.filter((e) => e.type === "cart").map((e) => e.productId));
  const cartMap = Object.fromEntries(carted);
  const visits = week.filter((e) => e.type === "visit").length;
  const todo = [
    [orders.filter((o) => o.status === "paid" || o.status === "booked").length, "orders to buy from China", "/admin/stock"],
    [orders.filter((o) => ["booked", "paid", "ordered_from_china", "at_china_warehouse"].includes(o.status) && !o.shipmentId).length, "orders not in a cargo batch", "/admin/shipments"],
    [orders.filter((o) => o.status === "arrived_kampala").length, "orders in Kampala waiting for delivery", "/admin/orders?tab=kampala"],
    [orders.filter((o) => ["arrived_kampala", "out_for_delivery"].includes(o.status) && o.totalUGX > o.amountPaidUGX).length, "customers owe a balance on arrived goods", "/admin/money"],
    [orders.filter((o) => o.status === "pending_payment" && Date.now() - Date.parse(o.createdAt) > 86_400_000).length, "unpaid orders older than a day (call them)", "/admin/orders?tab=unpaid"],
    [products.filter((p) => typeof p.stockQty === "number" && p.stockQty <= (p.lowStockAt ?? 2)).length, "products running low in Kampala", "/admin/stock"],
  ] as const;
  const paid = orders.filter((o) => o.amountPaidUGX > 0);
  const revenue = paid.reduce((s, o) => s + o.amountPaidUGX, 0);
  const setup = [
    ["Database (Supabase)", dbMode === "supabase", "SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY"],
    ["Payments (Flutterwave)", paymentsLive, "FLW_SECRET_KEY"],
    ["AI marketer & translation (Claude)", aiEnabled, "ANTHROPIC_API_KEY"],
    ["Customer emails (Resend)", emailLive, "RESEND_API_KEY + RESEND_FROM"],
    ["Taobao / Pinduoduo import provider", Boolean(process.env.IMPORT_API_BASE), "IMPORT_API_BASE + IMPORT_API_KEY"],
    ...socialStatus().map((s) => [`Auto-post: ${s.channel}`, s.connected, "see SETUP.md"] as const),
  ] as const;
  return (
    <>
      <AdminNav active="/admin" />
      <div className="mx-auto max-w-7xl px-4 py-8">
        <h1 className="h2">Welcome back 👋</h1>
        <div className="mt-6 grid grid-cols-2 gap-4 md:grid-cols-4">
          {[["Orders", orders.length], ["Money received", `UGX ${revenue.toLocaleString()}`], ["Products", products.length], ["WhatsApp subscribers", subs.length]].map(([a, b]) => (
            <div key={a} className="card p-5"><div className="text-xs text-ink-500">{a}</div><div className="mt-1 text-2xl font-extrabold">{b}</div></div>
          ))}
        </div>
        <div className="card mt-6 p-6">
          <h2 className="font-bold">Today&apos;s to-do</h2>
          <ul className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {todo.map(([n, label, href]) => (
              <li key={label}><Link href={href} className={`flex items-center gap-3 rounded-xl p-3 text-sm ring-1 ${n ? "bg-brand-50 ring-brand-200" : "ring-ink-100 text-ink-500"}`}><b className="text-2xl">{n}</b>{label}</Link></li>
            ))}
          </ul>
        </div>
        <div className="mt-6 grid gap-6 lg:grid-cols-3">
          <div className="card p-6 lg:col-span-2">
            <div className="flex justify-between"><h2 className="font-bold">Latest orders</h2><Link href="/admin/orders" className="text-sm text-brand-600">All →</Link></div>
            <table className="mt-3 w-full text-sm">
              <tbody>
                {orders.slice(0, 8).map((o) => (
                  <tr key={o.id} className="border-t border-ink-100">
                    <td className="py-2 font-mono text-xs"><Link href={`/admin/orders/${o.id}`} className="text-brand-700 underline">{o.ref}</Link></td><td>{o.customer.name}</td><td>{o.customer.district}</td><td>UGX {o.totalUGX.toLocaleString()}</td><td className="text-xs">{STATUS_LABEL[o.status]}</td>
                  </tr>
                ))}
                {!orders.length && <tr><td className="py-6 text-center text-ink-500">No orders yet. Share your link on WhatsApp to get the first one!</td></tr>}
              </tbody>
            </table>
          </div>
          <div className="card p-6 lg:order-last lg:col-span-3">
            <h2 className="font-bold">What customers want (last 7 days)</h2>
            <div className="mt-4 grid gap-6 md:grid-cols-3">
              <div>
                <h3 className="text-xs font-bold uppercase text-ink-500">Where visitors come from · {visits} visits</h3>
                <ul className="mt-2 space-y-1.5 text-sm">
                  {sources.map(([k, n]) => (
                    <li key={k}>
                      <div className="flex justify-between capitalize"><span>{k}</span><b>{n}</b></div>
                      <div className="mt-0.5 h-1.5 rounded-full bg-ink-100"><div className="h-1.5 rounded-full bg-brand-500" style={{ width: `${(n / Math.max(1, visits)) * 100}%` }} /></div>
                    </li>
                  ))}
                  {!sources.length && <li className="text-ink-500">No visits yet</li>}
                </ul>
              </div>
              <div>
                <h3 className="text-xs font-bold uppercase text-ink-500">Most viewed products</h3>
                <ol className="mt-2 space-y-1.5 text-sm">
                  {viewed.map(([id, n]) => (
                    <li key={id} className="flex justify-between gap-2"><span className="line-clamp-1">{titles[id] ?? id}</span><span className="shrink-0 text-ink-500">{n} views{cartMap[id] ? ` · ${cartMap[id]} 🛒` : ""}</span></li>
                  ))}
                  {!viewed.length && <li className="text-ink-500">No views yet</li>}
                </ol>
              </div>
              <div>
                <h3 className="text-xs font-bold uppercase text-ink-500">What people search for</h3>
                <div className="mt-2 flex flex-wrap gap-2">
                  {searches.map(([q, n]) => <span key={q} className="rounded-full bg-ink-100 px-3 py-1 text-sm">{q} <b className="text-ink-500">{n}</b></span>)}
                  {!searches.length && <span className="text-sm text-ink-500">No searches yet</span>}
                </div>
                <p className="mt-3 text-xs text-ink-500">Searches with no matching product are ideas for what to import next.</p>
              </div>
            </div>
          </div>
          <div className="card p-6">
            <h2 className="font-bold">Setup checklist</h2>
            <ul className="mt-3 space-y-2 text-sm">
              {setup.map(([n, ok, how]) => (
                <li key={n} className="flex items-start gap-2"><span>{ok ? "✅" : "⚪️"}</span><span>{n}{!ok && <span className="block text-[11px] text-ink-500">{how}</span>}</span></li>
              ))}
            </ul>
            <div className="mt-5 rounded-xl bg-ink-100/60 p-3 text-xs text-ink-700">
              <b>Pricing rules</b><br />1 CNY = UGX {rates.cnyToUgx.toFixed(1)} ({rates.source})<br />Markup: {config.markupPercent}% on item price<br />Freight: UGX {config.shippingPerKgUGX.toLocaleString()}/kg (min {config.shippingMinUGX.toLocaleString()})<br />Clearance: {config.clearancePercent}% of cost + freight<br />Booking deposit: {config.bookingDepositPercent}%
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
