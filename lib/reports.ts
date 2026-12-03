import { list } from "./db";
import { getRates } from "./fx";
import { STATUS_LABEL } from "./status";
import type { Expense, Order, Product, Shipment } from "./types";

/** Orders that count as sales: confirmed (deposit or full payment) and not cancelled. */
export const isSale = (o: Order) => o.status !== "pending_payment" && o.status !== "cancelled";

/** What the goods in an order cost us. Uses the real supplier cost if entered on the order, else the Taobao/Pinduoduo price when ordered. */
export function orderCostUGX(o: Order, cnyToUgx: number, products?: Map<string, Product>) {
  if (o.supplier?.costCNY) return Math.round(o.supplier.costCNY * cnyToUgx);
  return o.lines.reduce((s, l) => {
    const unit = l.unitCostUGX ?? Math.round((products?.get(l.productId)?.originPriceCNY ?? 0) * cnyToUgx);
    return s + unit * l.qty;
  }, 0);
}

export interface CustomerRow {
  key: string;
  name: string;
  phone: string;
  email?: string;
  district: string;
  orders: number;
  spentUGX: number;
  paidUGX: number;
  balanceUGX: number;
  firstAt: string;
  lastAt: string;
  orderIds: string[];
}

const phoneKey = (p: string) => p.replace(/\D/g, "").replace(/^0/, "256");

/** Customers are grouped by phone number (the one thing every Ugandan order has). */
export function customersFrom(orders: Order[]): CustomerRow[] {
  const m = new Map<string, CustomerRow>();
  for (const o of [...orders].sort((a, b) => (a.createdAt > b.createdAt ? 1 : -1))) {
    const key = phoneKey(o.customer.phone) || o.id;
    const c = m.get(key) ?? { key, name: o.customer.name, phone: o.customer.phone, email: o.customer.email, district: o.customer.district, orders: 0, spentUGX: 0, paidUGX: 0, balanceUGX: 0, firstAt: o.createdAt, lastAt: o.createdAt, orderIds: [] };
    c.name = o.customer.name;
    c.email = o.customer.email ?? c.email;
    c.district = o.customer.district;
    c.lastAt = o.createdAt;
    c.orderIds.push(o.id);
    if (isSale(o)) {
      c.orders++;
      c.spentUGX += o.totalUGX;
      c.paidUGX += o.amountPaidUGX;
      c.balanceUGX += Math.max(0, o.totalUGX - o.amountPaidUGX);
    }
    m.set(key, c);
  }
  return [...m.values()].sort((a, b) => b.spentUGX - a.spentUGX || (b.lastAt > a.lastAt ? 1 : -1));
}

export interface MonthRow { month: string; orders: number; salesUGX: number; cashUGX: number; costUGX: number; expensesUGX: number; profitUGX: number }

/** Month-by-month profit and loss (estimate). */
export function monthly(orders: Order[], expenses: Expense[], shipments: Shipment[], cnyToUgx: number, products: Map<string, Product>): MonthRow[] {
  const m = new Map<string, MonthRow>();
  const row = (month: string) => m.get(month) ?? m.set(month, { month, orders: 0, salesUGX: 0, cashUGX: 0, costUGX: 0, expensesUGX: 0, profitUGX: 0 }).get(month)!;
  for (const o of orders.filter(isSale)) {
    const r = row(o.createdAt.slice(0, 7));
    r.orders++;
    r.salesUGX += o.totalUGX;
    r.costUGX += orderCostUGX(o, cnyToUgx, products);
  }
  for (const o of orders) for (const p of o.payments ?? []) row(p.at.slice(0, 7)).cashUGX += p.amountUGX;
  for (const e of expenses) row(e.date.slice(0, 7)).expensesUGX += e.amountUGX;
  for (const s of shipments) if (s.costUGX) row((s.departedAt ?? s.createdAt).slice(0, 7)).expensesUGX += s.costUGX;
  for (const r of m.values()) r.profitUGX = r.salesUGX - r.costUGX - r.expensesUGX;
  return [...m.values()].sort((a, b) => (a.month < b.month ? 1 : -1));
}

const cell = (v: unknown) => {
  const s = v === undefined || v === null ? "" : String(v);
  return /[",\n]/.test(s) || /^[=+\-@]/.test(s) ? `"${s.replace(/^([=+\-@])/, "'$1").replace(/"/g, '""')}"` : s;
};
const csv = (rows: unknown[][]) => "﻿" + rows.map((r) => r.map(cell).join(",")).join("\r\n");

export async function exportCsv(type: string): Promise<string | null> {
  if (type === "orders") {
    const [orders, rates, products] = await Promise.all([list("orders"), getRates(), list("products")]);
    const pm = new Map(products.map((p) => [p.id, p]));
    return csv([
      ["Ref", "Date", "Customer", "Phone", "Email", "District", "Address", "Items", "Items UGX", "Shipping UGX", "Total UGX", "Paid UGX", "Balance UGX", "Goods cost UGX (est.)", "Pay method", "Pay mode", "Status", "Supplier order no", "China tracking", "ETA"],
      ...orders.map((o) => [o.ref, o.createdAt.slice(0, 10), o.customer.name, o.customer.phone, o.customer.email, o.customer.district, o.customer.address, o.lines.map((l) => `${l.qty}x ${l.title}`).join("; "), o.subtotalUGX, o.shippingUGX, o.totalUGX, o.amountPaidUGX, o.totalUGX - o.amountPaidUGX, orderCostUGX(o, rates.cnyToUgx, pm), o.paymentMethod, o.payMode, STATUS_LABEL[o.status], o.supplier?.orderNo, o.supplier?.chinaTracking, o.eta]),
    ]);
  }
  if (type === "customers") {
    const rows = customersFrom(await list("orders"));
    return csv([["Name", "Phone", "Email", "District", "Orders", "Spent UGX", "Paid UGX", "Balance UGX", "First order", "Last order"], ...rows.map((c) => [c.name, c.phone, c.email, c.district, c.orders, c.spentUGX, c.paidUGX, c.balanceUGX, c.firstAt.slice(0, 10), c.lastAt.slice(0, 10)])]);
  }
  if (type === "expenses") {
    const rows = await list("expenses");
    return csv([["Date", "Category", "Amount UGX", "Note"], ...rows.map((e) => [e.date, e.category, e.amountUGX, e.note])]);
  }
  return null;
}
