import { OrderStatusSelect } from "@/components/admin";
import { list } from "@/lib/db";
import AdminNav from "../AdminNav";

export const dynamic = "force-dynamic";
export default async function Page() {
  const orders = await list("orders");
  return (
    <>
      <AdminNav active="/admin/orders" />
      <div className="mx-auto max-w-7xl px-4 py-8">
        <h1 className="h2">Orders</h1>
        <div className="card mt-6 overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-ink-100/50 text-left text-xs uppercase text-ink-500"><tr><th className="p-3">Ref</th><th className="p-3">Customer</th><th className="p-3">Items</th><th className="p-3">Total / paid</th><th className="p-3">Pay</th><th className="p-3">Status</th></tr></thead>
            <tbody>
              {orders.map((o) => (
                <tr key={o.id} className="border-t border-ink-100 align-top">
                  <td className="p-3 font-mono text-xs">{o.ref}<div className="text-ink-500">{new Date(o.createdAt).toLocaleString("en-UG")}</div></td>
                  <td className="p-3">{o.customer.name}<div className="text-xs text-ink-500">{o.customer.phone} · {o.customer.district}<br />{o.customer.address}</div></td>
                  <td className="p-3 text-xs">{o.lines.map((l) => <div key={l.productId + l.variantId + l.size}>{l.qty}× {l.title}</div>)}</td>
                  <td className="p-3">UGX {o.totalUGX.toLocaleString()}<div className="text-xs text-leaf-600">paid {o.amountPaidUGX.toLocaleString()}</div></td>
                  <td className="p-3 text-xs uppercase">{o.paymentMethod}<div className="normal-case text-ink-500">{o.payMode}</div></td>
                  <td className="p-3"><OrderStatusSelect id={o.id} status={o.status} /></td>
                </tr>
              ))}
              {!orders.length && <tr><td colSpan={6} className="p-8 text-center text-ink-500">No orders yet.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
