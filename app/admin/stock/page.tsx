import Link from "next/link";
import { StockInput, StockStatus } from "@/components/backoffice";
import { list } from "@/lib/db";
import { getRates } from "@/lib/fx";
import AdminNav from "../AdminNav";

export const dynamic = "force-dynamic";

export default async function Page() {
  const [products, orders, rates] = await Promise.all([list("products"), list("orders"), getRates()]);
  // Buying list: confirmed orders not yet bought from the supplier, grouped by product + option
  const toBuy = orders.filter((o) => o.status === "paid" || o.status === "booked");
  const pm = new Map(products.map((p) => [p.id, p]));
  const lines = new Map<string, { title: string; qty: number; url?: string; platform?: string; cny: number; refs: string[] }>();
  for (const o of toBuy)
    for (const l of o.lines) {
      const k = `${l.productId}|${l.variantId ?? ""}|${l.size ?? ""}`;
      const p = pm.get(l.productId);
      const cny = (p?.variants.find((v) => v.id === l.variantId)?.originPriceCNY ?? p?.originPriceCNY) || 0;
      const row = lines.get(k) ?? { title: l.title, qty: 0, url: p?.source.url, platform: p?.source.platform, cny, refs: [] };
      row.qty += l.qty;
      row.refs.push(o.ref);
      lines.set(k, row);
    }
  const buy = [...lines.values()];
  const buyCNY = buy.reduce((s, r) => s + r.cny * r.qty, 0);
  const low = products.filter((p) => typeof p.stockQty === "number" && p.stockQty <= (p.lowStockAt ?? 2));
  return (
    <>
      <AdminNav active="/admin/stock" />
      <div className="mx-auto max-w-7xl px-4 py-8">
        <h1 className="h2">Stock & buying</h1>
        <div className="card mt-6 p-6">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="font-bold">🛍️ Buying list: what to order from China now</h2>
            <span className="text-sm text-ink-500">{toBuy.length} orders · about ¥{buyCNY.toLocaleString()} (UGX {Math.round(buyCNY * rates.cnyToUgx).toLocaleString()})</span>
          </div>
          <p className="mt-1 text-xs text-ink-500">Customers have paid (or put a deposit) for these. After you buy, open each order and set it to “Ordered from China” with the supplier order number.</p>
          <table className="mt-3 w-full text-sm">
            <tbody>
              {buy.map((r, i) => (
                <tr key={i} className="border-t border-ink-100">
                  <td className="py-2 pr-2 text-lg font-extrabold">{r.qty}×</td>
                  <td className="py-2">{r.title}<div className="text-xs text-ink-500">{r.refs.join(", ")}</div></td>
                  <td className="py-2 text-right whitespace-nowrap">¥{(r.cny * r.qty).toLocaleString()}</td>
                  <td className="py-2 pl-3 text-right">{r.url ? <a href={r.url} target="_blank" rel="noreferrer" className="text-xs font-semibold text-brand-700 underline">Open on {r.platform}</a> : <span className="text-xs text-ink-300">no link</span>}</td>
                </tr>
              ))}
              {!buy.length && <tr><td className="py-6 text-center text-ink-500">Nothing to buy right now. 🎉</td></tr>}
            </tbody>
          </table>
        </div>
        {low.length > 0 && <p className="mt-6 rounded-xl bg-red-50 p-3 text-sm text-red-700">⚠️ Running low in Kampala: {low.map((p) => `${p.title.en} (${p.stockQty} left)`).join(", ")}</p>}
        <div className="card mt-6 overflow-x-auto">
          <div className="p-6 pb-2">
            <h2 className="font-bold">Products & stock</h2>
            <p className="mt-1 text-xs text-ink-500">Most items are bought from China after the customer pays (pre-order). If you keep some units in Kampala, type how many: they are subtracted automatically on each sale and the product switches to pre-order when they run out. Leave empty if you don’t keep stock.</p>
          </div>
          <table className="w-full text-sm">
            <thead className="bg-ink-100/50 text-left text-xs uppercase text-ink-500"><tr><th className="p-3">Product</th><th className="p-3">Availability</th><th className="p-3">Units in Kampala · warn at</th><th className="p-3">Sold</th><th className="p-3">Views / carts</th></tr></thead>
            <tbody>
              {products.map((p) => {
                const sold = orders.filter((o) => o.status !== "pending_payment" && o.status !== "cancelled").reduce((s, o) => s + o.lines.filter((l) => l.productId === p.id).reduce((a, l) => a + l.qty, 0), 0);
                return (
                  <tr key={p.id} className="border-t border-ink-100">
                    <td className="p-3"><Link href={`/products/${p.slug}`} target="_blank" className="hover:underline">{p.title.en}</Link><div className="text-xs text-ink-500">{p.category} · ¥{p.originPriceCNY}</div></td>
                    <td className="p-3"><StockStatus id={p.id} stock={p.stock} /></td>
                    <td className="p-3"><StockInput id={p.id} qty={p.stockQty} low={p.lowStockAt} /></td>
                    <td className="p-3 font-semibold">{sold}</td>
                    <td className="p-3 text-xs text-ink-500">{p.views ?? 0} / {p.carts ?? 0}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
