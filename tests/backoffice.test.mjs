// End-to-end test of the business back office: tracking, cargo batches, customer emails, payments, reports.
// Run:  npm run build && node tests/backoffice.test.mjs
// Emails run in demo mode (no RESEND_API_KEY), so they are logged as "simulated" in the notifications list.
import { spawn } from "node:child_process";
import { readFileSync, rmSync } from "node:fs";
import assert from "node:assert/strict";

const APP = 3300;
rmSync("data/db.json", { force: true });
const env = { ...process.env, NEXT_PUBLIC_SITE_URL: `http://localhost:${APP}`, ADMIN_PASSWORD: "pw" };
delete env.RESEND_API_KEY; delete env.FLW_SECRET_KEY; delete env.SUPABASE_URL;
const app = spawn("node", ["node_modules/next/dist/bin/next", "start", "-p", String(APP)], { env, stdio: "ignore", detached: true });
const B = `http://localhost:${APP}`;
for (let i = 0; i < 40; i++) { try { await fetch(B + "/api/quote", { method: "POST", body: "{}" }); break; } catch { await new Promise((r) => setTimeout(r, 500)); } }

let passed = 0;
const results = [];
async function test(name, fn) {
  try { await fn(); passed++; results.push(`  ✓ ${name}`); } catch (e) { results.push(`  ✗ ${name}\n      ${e.message}`); }
}
const db = () => JSON.parse(readFileSync("data/db.json", "utf8"));
const login = await fetch(B + "/api/admin/login", { method: "POST", body: JSON.stringify({ password: "pw" }) });
const cookie = login.headers.get("set-cookie").split(";")[0];
const admin = async (action, body) => {
  const r = await fetch(`${B}/api/admin/${action}`, { method: "POST", headers: { cookie }, body: JSON.stringify(body) });
  const j = await r.json(); assert.equal(r.status, 200, JSON.stringify(j)); return j;
};
const page = async (path) => { const r = await fetch(B + path, { headers: { cookie } }); assert.equal(r.status, 200, path); return r.text(); };
const order = async (customer, payMode = "full") => {
  const r = await fetch(B + "/api/orders", { method: "POST", body: JSON.stringify({ lines: [{ productId: "seed_1", variantId: "v0", qty: 1 }], customer, payMode, paymentMethod: "mtn", displayCurrency: "UGX" }) });
  const j = await r.json(); assert.equal(r.status, 200, JSON.stringify(j));
  await fetch(B + "/api/pay/demo", { method: "POST", body: JSON.stringify({ orderId: j.orderId }) });
  return j.orderId;
};
const sarah = { name: "Sarah Namuli", phone: "0772123456", email: "sarah@example.com", district: "Kampala", address: "Ntinda" };
const john = { name: "John Okello", phone: "0701999888", district: "Gulu", address: "" };

let o1, o2, batch;
await test("Order with email: confirmation + payment emails are sent, timeline started", async () => {
  o1 = await order(sarah, "booking");
  const d = db();
  const mails = d.notifications.filter((n) => n.orderId === o1);
  assert.equal(mails.length, 2); assert.match(mails.map((m) => m.subject).join("|"), /We received your order/); assert.match(mails.map((m) => m.subject).join("|"), /Payment received/);
  assert.ok(mails.every((m) => m.to === "sarah@example.com" && m.status === "simulated"));
  const o = d.orders.find((x) => x.id === o1);
  assert.deepEqual(o.timeline.map((t) => t.status), ["pending_payment", "booked"]); assert.equal(o.payments.length, 1);
});

await test("Order without email: no customer emails, nothing breaks", async () => {
  o2 = await order(john);
  assert.equal(db().notifications.filter((n) => n.orderId === o2).length, 0);
  assert.equal(db().orders.find((x) => x.id === o2).status, "paid");
});

await test("Admin moves an order to 'Ordered from China' with a note: customer emailed, tracking page shows it", async () => {
  await admin("order", { id: o1, status: "ordered_from_china", note: "Bought from Pinduoduo today", eta: "2026-12-20", notify: true });
  const o = db().orders.find((x) => x.id === o1);
  assert.equal(o.status, "ordered_from_china"); assert.equal(o.eta, "2026-12-20");
  assert.ok(db().notifications.some((n) => n.orderId === o1 && /Ordered from China/.test(n.subject)));
  const html = await page(`/order/${o1}`);
  assert.match(html, /Where is my order/); assert.match(html, /Bought from Pinduoduo today/); assert.match(html, /Expected in Kampala/);
});

await test("Cargo batch: both orders move together to 'On the way to Uganda'", async () => {
  batch = await admin("shipment", { code: "AIR-TEST", mode: "air", carrier: "Test Cargo", trackingNo: "176-12345675", eta: "2026-12-18", orderIds: [o1, o2], costUGX: 50000 });
  assert.equal(db().orders.find((x) => x.id === o2).shipmentId, batch.id);
  const r = await admin("shipment-status", { id: batch.id, status: "in_transit", note: "Flight ET 607", notify: true });
  assert.equal(r.moved, 2);
  const d = db();
  assert.ok([o1, o2].every((id) => d.orders.find((x) => x.id === id).status === "in_transit"));
  assert.equal(d.orders.find((x) => x.id === o1).eta, "2026-12-18");
  assert.ok(d.notifications.some((n) => n.orderId === o1 && /On the way to Uganda/.test(n.subject)));
  assert.match(await page(`/order/${o2}`), /176-12345675/);
});

await test("A batch never moves an order backwards", async () => {
  await admin("order", { id: o2, status: "arrived_kampala", notify: false });
  await admin("shipment-status", { id: batch.id, status: "customs", notify: false });
  assert.equal(db().orders.find((x) => x.id === o2).status, "arrived_kampala");
  assert.equal(db().orders.find((x) => x.id === o1).status, "customs");
});

await test("Balance reminder email and manual MoMo payment settle the balance", async () => {
  await admin("shipment-status", { id: batch.id, status: "arrived_kampala", notify: false });
  await admin("remind", { id: o1 });
  assert.ok(db().notifications.some((n) => n.orderId === o1 && /^Balance due/.test(n.subject)));
  const o = db().orders.find((x) => x.id === o1);
  const paidBefore = o.amountPaidUGX;
  await admin("order-payment", { id: o1, amountUGX: o.totalUGX - paidBefore, method: "mtn", note: "MoMo TX 998877" });
  const after = db().orders.find((x) => x.id === o1);
  assert.equal(after.amountPaidUGX, after.totalUGX); assert.equal(after.payments.length, 2); assert.equal(after.payments[1].method, "mtn");
  assert.equal(after.status, "arrived_kampala", "manual payment must not move a shipped order backwards");
});

await test("Stock count drops on sale and switches to pre-order at zero", async () => {
  await admin("product", { id: "seed_2", stockQty: "1", stock: "in_stock" });
  const r = await fetch(B + "/api/orders", { method: "POST", body: JSON.stringify({ lines: [{ productId: "seed_2", qty: 1 }], customer: john, payMode: "full", paymentMethod: "airtel", displayCurrency: "UGX" }) });
  const j = await r.json();
  await fetch(B + "/api/pay/demo", { method: "POST", body: JSON.stringify({ orderId: j.orderId }) });
  const p = db().products.find((x) => x.id === "seed_2");
  assert.equal(p.stockQty, 0); assert.equal(p.stock, "preorder");
});

await test("Expenses + reports: money page, customers page and CSV exports work", async () => {
  await admin("expense", { date: "2026-12-03", category: "advertising", amountUGX: "20000", note: "Facebook ads" });
  const money = await page("/admin/money");
  assert.match(money, /Profit &amp; loss by month/); assert.match(money, /Facebook ads/);
  const cust = await page("/admin/customers");
  assert.match(cust, /Sarah Namuli/); assert.match(cust, /LOYAL/, "John has 2 orders");
  const bytes = Buffer.from(await (await fetch(B + "/api/admin/export?type=orders", { headers: { cookie } })).arrayBuffer());
  assert.deepEqual([...bytes.subarray(0, 3)], [0xef, 0xbb, 0xbf], "BOM so Excel reads names correctly");
  const csv = bytes.subarray(3).toString("utf8");
  assert.match(csv, /^Ref,Date,Customer/); assert.equal(csv.trim().split("\r\n").length, 4);
  assert.equal((await fetch(B + "/api/admin/export?type=orders")).status, 401, "exports need the admin login");
});

await test("All back-office pages and the receipt render", async () => {
  for (const p of ["/admin", "/admin/orders", "/admin/orders?tab=kampala", `/admin/orders/${o1}`, "/admin/shipments", "/admin/stock", "/admin/customers", "/admin/money"]) await page(p);
  const receipt = await page(`/order/${o1}/receipt`);
  assert.match(receipt, /Paid in full/); assert.match(receipt, /MoMo|mtn/);
  assert.match(await page("/admin"), /Today&#x27;s to-do|Today's to-do/);
});

process.kill(-app.pid);
console.log(results.join("\n"));
console.log(`\n${passed}/${results.length} back-office tests passed`);
process.exit(passed === results.length ? 0 : 1);
