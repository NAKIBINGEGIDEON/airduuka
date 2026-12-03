import { get, list, upsert, uid } from "./db";
import { isForward, setOrderStatus } from "./orders";
import type { OrderStatus, Shipment } from "./types";

type Input = Partial<Omit<Shipment, "id" | "createdAt" | "updatedAt">> & { id?: string };

/** Create or edit a cargo batch. Orders added to it get the batch's ETA; orders removed are released. */
export async function saveShipment(b: Input) {
  const now = new Date().toISOString();
  const old = b.id ? await get("shipments", b.id) : undefined;
  const s: Shipment = {
    id: old?.id ?? uid("s_"),
    code: (b.code ?? old?.code ?? "").trim() || `${(b.mode ?? "air").toUpperCase()}-${now.slice(0, 10)}`,
    mode: b.mode ?? old?.mode ?? "air",
    status: old?.status ?? "preparing",
    carrier: b.carrier ?? old?.carrier,
    trackingNo: b.trackingNo ?? old?.trackingNo,
    departedAt: b.departedAt ?? old?.departedAt,
    eta: b.eta ?? old?.eta,
    weightKg: b.weightKg ?? old?.weightKg,
    costUGX: b.costUGX ?? old?.costUGX,
    notes: b.notes ?? old?.notes,
    orderIds: [...new Set(b.orderIds ?? old?.orderIds ?? [])],
    createdAt: old?.createdAt ?? now,
    updatedAt: now,
  };
  for (const id of old?.orderIds ?? []) {
    if (s.orderIds.includes(id)) continue;
    const o = await get("orders", id);
    if (o?.shipmentId === s.id) await upsert("orders", { ...o, shipmentId: undefined, updatedAt: now });
  }
  for (const id of s.orderIds) {
    const o = await get("orders", id);
    if (!o) continue;
    // an order lives in one batch at a time
    if (o.shipmentId && o.shipmentId !== s.id) {
      const other = await get("shipments", o.shipmentId);
      if (other) await upsert("shipments", { ...other, orderIds: other.orderIds.filter((x) => x !== id), updatedAt: now });
    }
    if (o.shipmentId !== s.id || (s.eta && o.eta !== s.eta)) await upsert("orders", { ...o, shipmentId: s.id, eta: s.eta ?? o.eta, updatedAt: now });
  }
  return upsert("shipments", s);
}

/** Move a whole batch forward. Every order in it moves too (never backwards) and each customer is emailed. */
export async function setShipmentStatus(id: string, status: Shipment["status"], opts: { note?: string; notify?: boolean } = {}) {
  const s = await get("shipments", id);
  if (!s) throw new Error("Shipment not found");
  const now = new Date().toISOString();
  const saved = await upsert("shipments", { ...s, status, departedAt: status === "in_transit" && !s.departedAt ? now : s.departedAt, updatedAt: now });
  let moved = 0;
  if (status !== "preparing") {
    const target: OrderStatus = status;
    for (const oid of s.orderIds) {
      const o = await get("orders", oid);
      if (!o || !isForward(o.status, target)) continue;
      await setOrderStatus(oid, target, { note: opts.note, notify: opts.notify, eta: s.eta });
      moved++;
    }
  }
  return { shipment: saved, moved };
}

export async function shipmentsWithOrders() {
  const [shipments, orders] = await Promise.all([list("shipments"), list("orders")]);
  const byId = new Map(orders.map((o) => [o.id, o]));
  return shipments.map((s) => ({ ...s, orders: s.orderIds.map((id) => byId.get(id)).filter((o) => o !== undefined) }));
}
