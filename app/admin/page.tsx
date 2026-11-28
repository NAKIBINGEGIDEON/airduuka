import Link from "next/link";
import { aiEnabled } from "@/lib/ai";
import { config } from "@/lib/config";
import { dbMode, list } from "@/lib/db";
import { getRates } from "@/lib/fx";
import { STATUS_LABEL } from "@/lib/orders";
import { paymentsLive } from "@/lib/payments";
import { socialStatus } from "@/lib/social";
import AdminNav from "./AdminNav";

export const dynamic = "force-dynamic";
export const metadata = { title: "Dashboard", robots: { index: false } };

export default async function Admin() {
  const [orders, products, subs, rates] = await Promise.all([list("orders"), list("products"), list("subscribers"), getRates()]);
  const paid = orders.filter((o) => o.amountPaidUGX > 0);
  const revenue = paid.reduce((s, o) => s + o.amountPaidUGX, 0);
  const setup = [
    ["Database (Supabase)", dbMode === "supabase", "SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY"],
    ["Payments (Flutterwave)", paymentsLive, "FLW_SECRET_KEY"],
    ["AI marketer & translation (Claude)", aiEnabled, "ANTHROPIC_API_KEY"],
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
        <div className="mt-6 grid gap-6 lg:grid-cols-3">
          <div className="card p-6 lg:col-span-2">
            <div className="flex justify-between"><h2 className="font-bold">Latest orders</h2><Link href="/admin/orders" className="text-sm text-brand-600">All →</Link></div>
            <table className="mt-3 w-full text-sm">
              <tbody>
                {orders.slice(0, 8).map((o) => (
                  <tr key={o.id} className="border-t border-ink-100">
                    <td className="py-2 font-mono text-xs">{o.ref}</td><td>{o.customer.name}</td><td>{o.customer.district}</td><td>UGX {o.totalUGX.toLocaleString()}</td><td className="text-xs">{STATUS_LABEL[o.status]}</td>
                  </tr>
                ))}
                {!orders.length && <tr><td className="py-6 text-center text-ink-500">No orders yet. Share your link on WhatsApp to get the first one!</td></tr>}
              </tbody>
            </table>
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
