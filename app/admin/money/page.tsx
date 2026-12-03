import Link from "next/link";
import { DeleteExpense, ExpenseForm, RemindButton } from "@/components/backoffice";
import { list } from "@/lib/db";
import { emailLive } from "@/lib/email";
import { getRates } from "@/lib/fx";
import { isSale, monthly } from "@/lib/reports";
import { STATUS_LABEL } from "@/lib/status";
import { waLink } from "@/lib/whatsapp";
import AdminNav from "../AdminNav";

export const dynamic = "force-dynamic";
const U = (n: number) => `UGX ${Math.round(n).toLocaleString()}`;
const monthName = (m: string) => new Date(m + "-01").toLocaleDateString("en-GB", { month: "long", year: "numeric" });

function Bars({ rows }: { rows: [string, number][] }) {
  const max = Math.max(1, ...rows.map((r) => r[1]));
  return (
    <ul className="mt-2 space-y-1.5 text-sm">
      {rows.map(([k, v]) => (
        <li key={k}>
          <div className="flex justify-between gap-2"><span className="line-clamp-1 capitalize">{k}</span><b className="shrink-0">{U(v)}</b></div>
          <div className="mt-0.5 h-1.5 rounded-full bg-ink-100"><div className="h-1.5 rounded-full bg-brand-500" style={{ width: `${(v / max) * 100}%` }} /></div>
        </li>
      ))}
      {!rows.length && <li className="text-ink-500">No sales yet</li>}
    </ul>
  );
}

export default async function Page() {
  const [orders, expenses, shipments, products, notes, rates] = await Promise.all([list("orders"), list("expenses"), list("shipments"), list("products"), list("notifications"), getRates()]);
  const pm = new Map(products.map((p) => [p.id, p]));
  const months = monthly(orders, expenses, shipments, rates.cnyToUgx, pm);
  const thisMonth = new Date().toISOString().slice(0, 7);
  const cur = months.find((m) => m.month === thisMonth) ?? { orders: 0, salesUGX: 0, cashUGX: 0, costUGX: 0, expensesUGX: 0, profitUGX: 0 };
  const sales = orders.filter(isSale);
  const owing = sales.filter((o) => o.totalUGX > o.amountPaidUGX).sort((a, b) => (["arrived_kampala", "out_for_delivery"].includes(b.status) ? 1 : 0) - (["arrived_kampala", "out_for_delivery"].includes(a.status) ? 1 : 0));
  const owed = owing.reduce((s, o) => s + o.totalUGX - o.amountPaidUGX, 0);
  const sum = (key: (o: (typeof sales)[number]) => string) => Object.entries(sales.reduce<Record<string, number>>((m, o) => ((m[key(o)] = (m[key(o)] ?? 0) + o.totalUGX), m), {})).sort((a, b) => b[1] - a[1]);
  const byProduct = Object.entries(sales.flatMap((o) => o.lines).reduce<Record<string, number>>((m, l) => ((m[pm.get(l.productId)?.title.en ?? l.title] = (m[pm.get(l.productId)?.title.en ?? l.title] ?? 0) + l.unitPriceUGX * l.qty), m), {})).sort((a, b) => b[1] - a[1]).slice(0, 8);
  const methodName: Record<string, string> = { mtn: "MTN MoMo", airtel: "Airtel Money", card: "Card" };
  return (
    <>
      <AdminNav active="/admin/money" />
      <div className="mx-auto max-w-7xl px-4 py-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="h2">Money & reports</h1>
          <div className="flex gap-2 text-sm">
            <a href="/api/admin/export?type=orders" className="btn-ghost py-2">⬇ Orders</a>
            <a href="/api/admin/export?type=customers" className="btn-ghost py-2">⬇ Customers</a>
            <a href="/api/admin/export?type=expenses" className="btn-ghost py-2">⬇ Expenses</a>
          </div>
        </div>
        <p className="mt-1 text-sm text-ink-500">{monthName(thisMonth)} so far. Profit is an estimate: sales − goods cost on Taobao/Pinduoduo − expenses and cargo bills.</p>
        <div className="mt-6 grid grid-cols-2 gap-4 md:grid-cols-5">
          {[["Sales this month", U(cur.salesUGX)], ["Money received", U(cur.cashUGX)], ["Goods cost", U(cur.costUGX)], ["Expenses", U(cur.expensesUGX)], ["Profit (est.)", U(cur.profitUGX)]].map(([a, b], i) => (
            <div key={a} className={`card p-5 ${i === 4 ? (cur.profitUGX >= 0 ? "bg-leaf-500 text-white" : "bg-red-600 text-white") : ""}`}><div className={`text-xs ${i === 4 ? "text-white/80" : "text-ink-500"}`}>{a}</div><div className="mt-1 text-xl font-extrabold">{b}</div></div>
          ))}
        </div>

        <div className="card mt-6 p-6">
          <div className="flex flex-wrap items-baseline justify-between gap-2"><h2 className="font-bold">💸 Balances customers owe</h2><b className="text-brand-700">{U(owed)}</b></div>
          <table className="mt-3 w-full text-sm">
            <tbody>
              {owing.map((o) => (
                <tr key={o.id} className="border-t border-ink-100 align-middle">
                  <td className="py-2"><Link href={`/admin/orders/${o.id}`} className="font-mono text-xs font-bold text-brand-700 underline">{o.ref}</Link></td>
                  <td className="py-2">{o.customer.name}<div className="text-xs text-ink-500">{o.customer.phone}</div></td>
                  <td className="py-2 text-xs">{STATUS_LABEL[o.status]}</td>
                  <td className="py-2 text-right font-semibold whitespace-nowrap">{U(o.totalUGX - o.amountPaidUGX)}</td>
                  <td className="py-2 pl-3 text-right"><RemindButton id={o.id} hasEmail={Boolean(o.customer.email)} whatsappUrl={waLink(o.customer.phone, `Hello ${o.customer.name.split(" ")[0]}, your Airduuka order ${o.ref} has a balance of UGX ${(o.totalUGX - o.amountPaidUGX).toLocaleString()}. Pay with Mobile Money here: ${process.env.NEXT_PUBLIC_SITE_URL ?? ""}/order/${o.id}`)} /></td>
                </tr>
              ))}
              {!owing.length && <tr><td className="py-6 text-center text-ink-500">Nobody owes you anything right now.</td></tr>}
            </tbody>
          </table>
        </div>

        <div className="card mt-6 overflow-x-auto p-6">
          <h2 className="font-bold">📈 Profit & loss by month</h2>
          <table className="mt-3 w-full text-sm">
            <thead className="text-left text-xs uppercase text-ink-500"><tr><th className="py-2">Month</th><th>Orders</th><th>Sales</th><th>Received</th><th>Goods cost</th><th>Expenses</th><th>Profit (est.)</th></tr></thead>
            <tbody>
              {months.map((m) => (
                <tr key={m.month} className="border-t border-ink-100"><td className="py-2">{monthName(m.month)}</td><td>{m.orders}</td><td>{U(m.salesUGX)}</td><td>{U(m.cashUGX)}</td><td>{U(m.costUGX)}</td><td>{U(m.expensesUGX)}</td><td className={`font-bold ${m.profitUGX >= 0 ? "text-leaf-600" : "text-red-600"}`}>{U(m.profitUGX)}</td></tr>
              ))}
              {!months.length && <tr><td colSpan={7} className="py-6 text-center text-ink-500">No sales yet.</td></tr>}
            </tbody>
          </table>
        </div>

        <div className="mt-6 grid gap-6 md:grid-cols-3">
          <div className="card p-6"><h2 className="font-bold">Best-selling products</h2><Bars rows={byProduct} /></div>
          <div className="card p-6"><h2 className="font-bold">Sales by district</h2><Bars rows={sum((o) => o.customer.district).slice(0, 8)} /></div>
          <div className="card p-6"><h2 className="font-bold">How customers pay</h2><Bars rows={sum((o) => methodName[o.paymentMethod] ?? o.paymentMethod)} /><div className="mt-4 text-xs text-ink-500">Bookings with deposit: {sales.filter((o) => o.payMode === "booking").length} of {sales.length}</div></div>
        </div>

        <div className="card mt-6 p-6">
          <h2 className="font-bold">🧾 Expenses</h2>
          <p className="mt-1 text-xs text-ink-500">Record everything you spend: cargo bills, URA, adverts, boda delivery, packaging, rent. A cargo bill typed on a batch in “Cargo & tracking” is counted automatically, so don’t enter it twice.</p>
          <div className="mt-4"><ExpenseForm shipments={shipments.map((s) => ({ id: s.id, code: s.code }))} /></div>
          <table className="mt-4 w-full text-sm">
            <tbody>
              {expenses.sort((a, b) => (a.date < b.date ? 1 : -1)).slice(0, 50).map((e) => (
                <tr key={e.id} className="border-t border-ink-100"><td className="py-2 text-xs">{e.date}</td><td className="capitalize">{e.category}</td><td>{e.note}</td><td className="text-right font-semibold">{U(e.amountUGX)}</td><td className="pl-3 text-right"><DeleteExpense id={e.id} /></td></tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="card mt-6 p-6">
          <h2 className="font-bold">📧 Emails sent to customers</h2>
          {!emailLive && <p className="mt-1 rounded-xl bg-brand-50 p-3 text-xs text-brand-800">Demo mode: emails are logged here but not delivered. Add RESEND_API_KEY in Vercel (free at resend.com) to send them for real. See SETUP.md.</p>}
          <ul className="mt-3 space-y-1 text-xs">
            {notes.slice(0, 30).map((n) => <li key={n.id}>{new Date(n.createdAt).toLocaleString("en-GB", { dateStyle: "short", timeStyle: "short" })} · {n.to} · {n.subject} · <b className={n.status === "sent" ? "text-leaf-600" : n.status === "failed" ? "text-red-600" : "text-ink-500"}>{n.status}</b></li>)}
            {!notes.length && <li className="text-ink-500">No emails yet. Customers who give an email at checkout get one for every step.</li>}
          </ul>
        </div>
      </div>
    </>
  );
}
