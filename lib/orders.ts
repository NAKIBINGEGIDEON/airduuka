import { emailCustomer } from "./email";
import { notifyOwner } from "./notify";
import { config } from "./config";
import { get, list, upsert, uid } from "./db";
import { getRates } from "./fx";
import { shippingUGX, unitPriceUGX } from "./pricing";
import { t } from "./translate";
import { STATUS_LABEL, stage } from "./status";
import type { CartLine, Order, OrderLine, OrderStatus, PaymentMethod, PaymentRecord } from "./types";

export { STATUS_LABEL };

export async function quote(lines: CartLine[], locale = "en") {
  const rates = await getRates();
  const out: OrderLine[] = [];
  for (const l of lines) {
    const p = await get("products", l.productId);
    if (!p || p.stock === "out_of_stock") continue;
    const qty = Math.max(1, Math.min(50, Math.floor(l.qty)));
    const v = l.variantId ? p.variants.find((x) => x.id === l.variantId) : undefined;
    const size = l.size && p.sizes?.includes(l.size) ? l.size : undefined;
    out.push({
      productId: p.id,
      variantId: v?.id,
      size,
      title: t(p.title, locale) + (v ? ` – ${t(v.name, locale)}` : "") + (size ? ` – Size ${size}` : ""),
      image: v?.image ?? p.images[0],
      qty,
      unitPriceUGX: unitPriceUGX(p, rates, v?.id),
      shippingUGX: shippingUGX(p, rates, qty, v?.id),
      unitCostUGX: Math.round(((v?.originPriceCNY ?? p.originPriceCNY) || 0) * rates.cnyToUgx),
    });
  }
  const subtotalUGX = out.reduce((s, l) => s + l.unitPriceUGX * l.qty, 0);
  const shipping = out.reduce((s, l) => s + l.shippingUGX, 0);
  return { lines: out, subtotalUGX, shippingUGX: shipping, totalUGX: subtotalUGX + shipping, rates };
}

export interface CheckoutInput {
  lines: CartLine[];
  customer: Order["customer"];
  payMode: "full" | "booking";
  paymentMethod: PaymentMethod;
  displayCurrency: string;
}

export async function createOrder(input: CheckoutInput): Promise<Order> {
  const q = await quote(input.lines);
  if (!q.lines.length) throw new Error("Your cart is empty");
  const c = input.customer;
  if (!c.name?.trim() || !/^\+?\d[\d\s]{8,14}$/.test(c.phone ?? "") || !c.district) throw new Error("Please enter your name, a valid phone number and district");
  const now = new Date().toISOString();
  const due = input.payMode === "booking" ? Math.ceil((q.totalUGX * config.bookingDepositPercent) / 100 / 500) * 500 : q.totalUGX;
  const order: Order = {
    id: uid("o_"),
    ref: "AD-" + Date.now().toString(36).toUpperCase().slice(-6) + Math.random().toString(36).slice(2, 4).toUpperCase(),
    customer: { name: c.name.trim(), phone: c.phone.trim(), email: c.email?.trim() || undefined, district: c.district, address: c.address?.trim() ?? "" },
    lines: q.lines,
    subtotalUGX: q.subtotalUGX,
    shippingUGX: q.shippingUGX,
    totalUGX: q.totalUGX,
    payMode: input.payMode,
    amountDueNowUGX: due,
    amountPaidUGX: 0,
    paymentMethod: input.paymentMethod,
    displayCurrency: input.displayCurrency,
    status: "pending_payment",
    timeline: [{ status: "pending_payment", at: now }],
    payments: [],
    createdAt: now,
    updatedAt: now,
  };
  const saved = await upsert("orders", order);
  await Promise.all([notifyOwner(saved, "new_order"), emailCustomer(saved, { kind: "order_placed" })]);
  return saved;
}

export async function recordPayment(orderId: string, amount: number, provider: "flutterwave" | "demo" | "manual", txId?: string, raw?: unknown, manual?: { method: PaymentRecord["method"]; note?: string }) {
  const o = await get("orders", orderId);
  if (!o) throw new Error("Order not found");
  if (txId && (o.payment?.txId === txId || o.payments?.some((p) => p.txId === txId))) return o; // idempotent
  const now = new Date().toISOString();
  const paid = o.amountPaidUGX + amount;
  const wasUnpaid = o.status === "pending_payment";
  let status: OrderStatus = o.status;
  if (o.status === "pending_payment" || o.status === "booked") status = paid >= o.totalUGX ? "paid" : "booked";
  const rec: PaymentRecord = { id: uid("pay_"), amountUGX: amount, method: manual?.method ?? (provider === "manual" ? "other" : provider), at: now, note: manual?.note, txId };
  const timeline = [...(o.timeline ?? [])];
  if (status !== o.status) timeline.push({ status, at: now, emailed: Boolean(o.customer.email) });
  const saved = await upsert("orders", {
    ...o,
    amountPaidUGX: paid,
    status,
    timeline,
    payments: [...(o.payments ?? []), rec],
    payment: provider === "manual" ? o.payment : { ...o.payment, provider, txId, raw },
    updatedAt: now,
  });
  if (wasUnpaid) await takeFromStock(saved);
  await Promise.all([notifyOwner(saved, "payment"), emailCustomer(saved, { kind: "payment", amountUGX: amount })]);
  return saved;
}

/** Products with a Kampala stock count lose the sold units; at 0 they switch to pre-order. */
async function takeFromStock(o: Order) {
  for (const l of o.lines) {
    const p = await get("products", l.productId);
    if (!p || typeof p.stockQty !== "number") continue;
    const left = Math.max(0, p.stockQty - l.qty);
    await upsert("products", { ...p, stockQty: left, stock: left === 0 && p.stock === "in_stock" ? "preorder" : p.stock, updatedAt: new Date().toISOString() });
  }
}

/**
 * Move an order to a new tracking step, add it to the customer's timeline and (optionally) email them.
 * Used by the admin order page and by cargo batches (every order in the batch moves together).
 */
export async function setOrderStatus(orderId: string, status: OrderStatus, opts: { note?: string; notify?: boolean; eta?: string } = {}) {
  const o = await get("orders", orderId);
  if (!o) throw new Error("Order not found");
  if (o.status === status && !opts.note) return o;
  // a cargo batch never moves an order backwards or revives a cancelled one
  const now = new Date().toISOString();
  const notify = opts.notify !== false && Boolean(o.customer.email);
  const saved = await upsert("orders", {
    ...o,
    status,
    eta: opts.eta ?? o.eta,
    timeline: [...(o.timeline ?? [{ status: o.status, at: o.updatedAt }]), { status, at: now, note: opts.note?.trim() || undefined, emailed: notify }],
    updatedAt: now,
  });
  if (notify) await emailCustomer(saved, { kind: "status", status, note: opts.note?.trim() || undefined });
  return saved;
}

/** True if moving from `from` to `to` is forward along the journey (used by cargo batches). */
export const isForward = (from: OrderStatus, to: OrderStatus) => from !== "cancelled" && stage(to) > stage(from);

export async function findOrderByRef(ref: string) {
  return (await list("orders")).find((o) => o.ref === ref || o.txRef === ref);
}

/** After a booking, let the customer pay the remaining balance online. */
export async function prepareBalancePayment(orderId: string) {
  const o = await get("orders", orderId);
  if (!o) throw new Error("Order not found");
  const balance = o.totalUGX - o.amountPaidUGX;
  if (balance <= 0 || o.status === "cancelled") throw new Error("Nothing left to pay");
  return upsert("orders", { ...o, amountDueNowUGX: balance, txRef: `${o.ref}-BAL`, updatedAt: new Date().toISOString() });
}
