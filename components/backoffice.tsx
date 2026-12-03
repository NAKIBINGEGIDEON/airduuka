"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { adminPost } from "./admin";

const STATUSES: [string, string][] = [
  ["pending_payment", "Waiting for payment"],
  ["booked", "Booked (deposit paid)"],
  ["paid", "Order confirmed (paid)"],
  ["ordered_from_china", "Ordered from China"],
  ["at_china_warehouse", "At our China warehouse"],
  ["in_transit", "On the way to Uganda"],
  ["customs", "Customs clearance"],
  ["arrived_kampala", "Arrived in Kampala"],
  ["out_for_delivery", "Out for delivery"],
  ["delivered", "Delivered"],
  ["cancelled", "Cancelled"],
];
const SHIP_STATUSES: [string, string][] = [
  ["preparing", "Preparing (collecting orders)"],
  ["at_china_warehouse", "Packed at China warehouse"],
  ["in_transit", "In transit"],
  ["customs", "Customs clearance"],
  ["arrived_kampala", "Arrived in Kampala"],
  ["delivered", "All delivered"],
];

function useAction() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  async function run(action: string, body: unknown, done?: string) {
    setBusy(true);
    setMsg("");
    try {
      const r = await adminPost(action, body);
      setMsg(done ?? "Saved ✓");
      router.refresh();
      return r;
    } catch (e) {
      setMsg("⚠️ " + (e instanceof Error ? e.message : String(e)));
    } finally {
      setBusy(false);
    }
  }
  return { busy, msg, run };
}

const Msg = ({ m }: { m: string }) => (m ? <span className={`text-sm ${m.startsWith("⚠️") ? "text-red-600" : "text-leaf-600"}`}>{m}</span> : null);

/** Update tracking step + email the customer. */
export function OrderStatusForm({ id, status, eta, hasEmail }: { id: string; status: string; eta?: string; hasEmail: boolean }) {
  const [s, setS] = useState(status);
  const [note, setNote] = useState("");
  const [e, setE] = useState(eta ?? "");
  const [notify, setNotify] = useState(hasEmail);
  const a = useAction();
  return (
    <form
      className="space-y-3"
      onSubmit={async (ev) => {
        ev.preventDefault();
        if ((await a.run("order", { id, status: s, note, eta: e, notify }, notify ? "Updated ✓ Customer emailed" : "Updated ✓")) !== undefined) setNote("");
      }}
    >
      <label className="block text-xs font-semibold text-ink-500">Tracking step
        <select className="input mt-1" value={s} onChange={(x) => setS(x.target.value)}>{STATUSES.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
      </label>
      <label className="block text-xs font-semibold text-ink-500">Message for the customer (optional)
        <input className="input mt-1" value={note} onChange={(x) => setNote(x.target.value)} placeholder="e.g. Flight ET 607 lands Friday" />
      </label>
      <label className="block text-xs font-semibold text-ink-500">Expected in Kampala
        <input type="date" className="input mt-1" value={e} onChange={(x) => setE(x.target.value)} />
      </label>
      <label className={`flex items-center gap-2 text-sm ${hasEmail ? "" : "text-ink-300"}`}>
        <input type="checkbox" disabled={!hasEmail} checked={notify} onChange={(x) => setNotify(x.target.checked)} /> Email the customer {hasEmail ? "" : "(no email on this order)"}
      </label>
      <div className="flex items-center gap-3"><button className="btn-primary" disabled={a.busy}>{a.busy ? "Saving…" : "Update tracking"}</button><Msg m={a.msg} /></div>
    </form>
  );
}

export function PaymentForm({ id, balance }: { id: string; balance: number }) {
  const [amount, setAmount] = useState(balance > 0 ? String(balance) : "");
  const [method, setMethod] = useState("mtn");
  const [note, setNote] = useState("");
  const a = useAction();
  return (
    <form className="space-y-3" onSubmit={async (e) => { e.preventDefault(); await a.run("order-payment", { id, amountUGX: amount, method, note }, "Payment recorded ✓"); }}>
      <p className="text-xs text-ink-500">For money paid outside the website: cash, MoMo sent to your number, bank.</p>
      <div className="grid grid-cols-2 gap-2">
        <input className="input" inputMode="numeric" value={amount} onChange={(e) => setAmount(e.target.value.replace(/[^\d]/g, ""))} placeholder="Amount UGX" />
        <select className="input" value={method} onChange={(e) => setMethod(e.target.value)}>
          <option value="mtn">MTN MoMo</option><option value="airtel">Airtel Money</option><option value="cash">Cash</option><option value="bank">Bank</option><option value="other">Other</option>
        </select>
      </div>
      <input className="input" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Note, e.g. MoMo transaction ID" />
      <div className="flex items-center gap-3"><button className="btn-dark" disabled={a.busy || !amount}>Record payment</button><Msg m={a.msg} /></div>
    </form>
  );
}

export function SupplierForm({ id, supplier, adminNotes, shipmentId, shipments }: { id: string; supplier?: { orderNo?: string; costCNY?: number; chinaTracking?: string }; adminNotes?: string; shipmentId?: string; shipments: { id: string; code: string; status: string }[] }) {
  const [f, setF] = useState({ orderNo: supplier?.orderNo ?? "", costCNY: supplier?.costCNY ? String(supplier.costCNY) : "", chinaTracking: supplier?.chinaTracking ?? "" });
  const [notes, setNotes] = useState(adminNotes ?? "");
  const [ship, setShip] = useState(shipmentId ?? "");
  const a = useAction();
  const inp = (k: keyof typeof f, ph: string) => <input className="input" value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} placeholder={ph} />;
  return (
    <form className="space-y-3" onSubmit={async (e) => { e.preventDefault(); await a.run("order", { id, supplier: f, adminNotes: notes, shipmentId: ship }); }}>
      <div className="grid gap-2 sm:grid-cols-3">
        {inp("orderNo", "Taobao/Pinduoduo order no.")}
        {inp("costCNY", "Real cost paid (¥)")}
        {inp("chinaTracking", "China courier tracking no.")}
      </div>
      <label className="block text-xs font-semibold text-ink-500">Cargo batch
        <select className="input mt-1" value={ship} onChange={(e) => setShip(e.target.value)}>
          <option value="">Not in a batch yet</option>
          {shipments.map((s) => <option key={s.id} value={s.id}>{s.code} · {s.status.replace(/_/g, " ")}</option>)}
        </select>
      </label>
      <textarea className="input min-h-20" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Private notes (customer never sees these)" />
      <div className="flex items-center gap-3"><button className="btn-ghost" disabled={a.busy}>Save details</button><Msg m={a.msg} /></div>
    </form>
  );
}

export function RemindButton({ id, hasEmail, whatsappUrl }: { id: string; hasEmail: boolean; whatsappUrl: string }) {
  const a = useAction();
  return (
    <span className="inline-flex flex-wrap items-center gap-2">
      <a href={whatsappUrl} target="_blank" rel="noreferrer" className="rounded-full bg-leaf-500 px-3 py-1 text-xs font-semibold text-white">WhatsApp</a>
      {hasEmail && <button type="button" disabled={a.busy} onClick={() => a.run("remind", { id }, "Emailed ✓")} className="rounded-full bg-ink-900 px-3 py-1 text-xs font-semibold text-white">Email reminder</button>}
      <Msg m={a.msg} />
    </span>
  );
}

type ShipmentLite = { id: string; code: string; mode: string; status: string; carrier?: string; trackingNo?: string; eta?: string; weightKg?: number; costUGX?: number; notes?: string; orderIds: string[] };
type OrderLite = { id: string; ref: string; name: string; status: string; shipmentId?: string };

export function ShipmentForm({ s, orders, onDone }: { s?: ShipmentLite; orders: OrderLite[]; onDone?: () => void }) {
  const [f, setF] = useState({ code: s?.code ?? "", mode: s?.mode ?? "air", carrier: s?.carrier ?? "", trackingNo: s?.trackingNo ?? "", eta: s?.eta ?? "", weightKg: s?.weightKg ? String(s.weightKg) : "", costUGX: s?.costUGX ? String(s.costUGX) : "", notes: s?.notes ?? "" });
  const [ids, setIds] = useState<string[]>(s?.orderIds ?? []);
  const a = useAction();
  const inp = (k: keyof typeof f, ph: string, type = "text") => <input type={type} className="input" value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} placeholder={ph} />;
  const pickable = orders.filter((o) => ids.includes(o.id) || !o.shipmentId || o.shipmentId === s?.id);
  return (
    <form className="space-y-3" onSubmit={async (e) => { e.preventDefault(); if (await a.run("shipment", { ...f, id: s?.id, orderIds: ids })) onDone?.(); }}>
      <div className="grid gap-2 sm:grid-cols-2">
        {inp("code", "Batch name, e.g. AIR-DEC-05")}
        <select className="input" value={f.mode} onChange={(e) => setF({ ...f, mode: e.target.value })}><option value="air">✈️ Air cargo (7–14 days)</option><option value="sea">🚢 Sea cargo (35–50 days)</option></select>
        {inp("carrier", "Cargo agent / airline")}
        {inp("trackingNo", "Air waybill (AWB) / B/L number")}
        <label className="text-xs font-semibold text-ink-500">Expected in Kampala{inp("eta", "", "date")}</label>
        <div className="grid grid-cols-2 gap-2 self-end">{inp("weightKg", "Weight kg")}{inp("costUGX", "Cargo bill UGX")}</div>
      </div>
      <textarea className="input min-h-16" value={f.notes} onChange={(e) => setF({ ...f, notes: e.target.value })} placeholder="Notes (private)" />
      <div>
        <div className="text-xs font-semibold text-ink-500">Orders in this batch ({ids.length})</div>
        <div className="mt-2 max-h-56 space-y-1 overflow-y-auto rounded-xl bg-ink-100/40 p-2 text-sm">
          {pickable.map((o) => (
            <label key={o.id} className="flex items-center gap-2 rounded-lg px-2 py-1 hover:bg-white">
              <input type="checkbox" checked={ids.includes(o.id)} onChange={(e) => setIds(e.target.checked ? [...ids, o.id] : ids.filter((x) => x !== o.id))} />
              <span className="font-mono text-xs">{o.ref}</span> <span className="flex-1">{o.name}</span> <span className="text-xs text-ink-500">{o.status.replace(/_/g, " ")}</span>
            </label>
          ))}
          {!pickable.length && <p className="p-2 text-ink-500">No paid orders waiting for a batch.</p>}
        </div>
      </div>
      <div className="flex items-center gap-3"><button className="btn-primary" disabled={a.busy}>{s ? "Save batch" : "Create batch"}</button><Msg m={a.msg} /></div>
    </form>
  );
}

export function ShipmentControls({ s, orders }: { s: ShipmentLite; orders: OrderLite[] }) {
  const [edit, setEdit] = useState(false);
  const [status, setStatus] = useState(s.status);
  const [note, setNote] = useState("");
  const [notify, setNotify] = useState(true);
  const a = useAction();
  return (
    <div className="space-y-3">
      <form
        className="flex flex-wrap items-end gap-2"
        onSubmit={async (e) => {
          e.preventDefault();
          const r = await a.run("shipment-status", { id: s.id, status, note, notify }, "Updated");
          if (r) setNote("");
        }}
      >
        <select className="input w-auto py-2" value={status} onChange={(e) => setStatus(e.target.value)}>{SHIP_STATUSES.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
        <input className="input w-auto flex-1 py-2" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Message for all customers (optional)" />
        <label className="flex items-center gap-1 text-xs"><input type="checkbox" checked={notify} onChange={(e) => setNotify(e.target.checked)} /> Email customers</label>
        <button className="btn-primary py-2" disabled={a.busy}>Move batch</button>
        <button type="button" className="btn-ghost py-2" onClick={() => setEdit(!edit)}>{edit ? "Close" : "Edit / add orders"}</button>
        <button type="button" className="text-xs text-red-500" onClick={() => confirm("Delete this batch? Orders stay as they are.") && a.run("shipment-delete", { id: s.id }, "Deleted")}>Delete</button>
        <Msg m={a.msg} />
      </form>
      {edit && <div className="rounded-xl ring-1 ring-ink-100 p-4"><ShipmentForm s={s} orders={orders} onDone={() => setEdit(false)} /></div>}
    </div>
  );
}

export function NewShipment({ orders }: { orders: OrderLite[] }) {
  const [open, setOpen] = useState(false);
  return open ? (
    <div className="card p-6"><div className="mb-3 flex justify-between"><h2 className="font-bold">New cargo batch</h2><button className="text-sm text-ink-500" onClick={() => setOpen(false)}>Close</button></div><ShipmentForm orders={orders} onDone={() => setOpen(false)} /></div>
  ) : (
    <button className="btn-primary" onClick={() => setOpen(true)}>+ New cargo batch</button>
  );
}

export function ExpenseForm({ shipments }: { shipments: { id: string; code: string }[] }) {
  const today = new Date().toISOString().slice(0, 10);
  const [f, setF] = useState({ date: today, category: "advertising", amountUGX: "", note: "", shipmentId: "" });
  const a = useAction();
  return (
    <form className="grid gap-2 sm:grid-cols-6" onSubmit={async (e) => { e.preventDefault(); if (await a.run("expense", f, "Added ✓")) setF({ ...f, amountUGX: "", note: "" }); }}>
      <input type="date" className="input" value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} />
      <select className="input" value={f.category} onChange={(e) => setF({ ...f, category: e.target.value })}>
        {["freight", "customs", "advertising", "delivery", "packaging", "rent", "salaries", "fees", "other"].map((c) => <option key={c} value={c}>{c}</option>)}
      </select>
      <input className="input" inputMode="numeric" value={f.amountUGX} onChange={(e) => setF({ ...f, amountUGX: e.target.value.replace(/[^\d]/g, "") })} placeholder="Amount UGX" />
      <input className="input sm:col-span-2" value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} placeholder="What was it for?" />
      <button className="btn-dark" disabled={a.busy || !f.amountUGX}>Add expense</button>
      {shipments.length > 0 && f.category === "freight" && (
        <select className="input sm:col-span-2" value={f.shipmentId} onChange={(e) => setF({ ...f, shipmentId: e.target.value })}><option value="">Link to a batch (optional)</option>{shipments.map((s) => <option key={s.id} value={s.id}>{s.code}</option>)}</select>
      )}
      <div className="sm:col-span-6"><Msg m={a.msg} /></div>
    </form>
  );
}

export function DeleteExpense({ id }: { id: string }) {
  const a = useAction();
  return <button className="text-xs text-red-500" disabled={a.busy} onClick={() => a.run("expense-delete", { id }, "")}>Remove</button>;
}

export function StockInput({ id, qty, low }: { id: string; qty?: number; low?: number }) {
  const [q, setQ] = useState(qty === undefined ? "" : String(qty));
  const [l, setL] = useState(low === undefined ? "" : String(low));
  const a = useAction();
  return (
    <form className="flex items-center gap-2" onSubmit={async (e) => { e.preventDefault(); await a.run("product", { id, stockQty: q, lowStockAt: l }, "✓"); }}>
      <input className="input w-20 py-1.5" inputMode="numeric" value={q} onChange={(e) => setQ(e.target.value.replace(/[^\d]/g, ""))} placeholder="—" title="Units in Kampala store" />
      <input className="input w-16 py-1.5" inputMode="numeric" value={l} onChange={(e) => setL(e.target.value.replace(/[^\d]/g, ""))} placeholder="2" title="Warn when this low" />
      <button className="btn-ghost px-3 py-1.5 text-xs" disabled={a.busy}>Save</button>
      <Msg m={a.msg} />
    </form>
  );
}

export function StockStatus({ id, stock }: { id: string; stock: string }) {
  const [s, setS] = useState(stock);
  const a = useAction();
  return (
    <select className="input w-auto py-1.5" value={s} onChange={async (e) => { setS(e.target.value); await a.run("product", { id, stock: e.target.value }, ""); }}>
      <option value="in_stock">In stock</option><option value="preorder">Pre-order</option><option value="out_of_stock">Out of stock</option>
    </select>
  );
}
