// End-to-end payment test against a stand-in Flutterwave API.
// Run:  npm run build && node tests/payments.test.mjs
import { spawn } from "node:child_process";
import { readFileSync, rmSync } from "node:fs";
import assert from "node:assert/strict";
import { startMockFlutterwave } from "./mock-flutterwave.mjs";

const APP = 3200, FLW = 4100, SECRET = "FLWSECK_TEST-mock", HASH = "test-webhook-hash";
rmSync("data/db.json", { force: true });
const mock = await startMockFlutterwave(FLW, SECRET);
const app = spawn("node", ["node_modules/next/dist/bin/next", "start", "-p", String(APP)], {
  env: { ...process.env, FLW_SECRET_KEY: SECRET, FLW_API_BASE: `http://localhost:${FLW}`, FLW_WEBHOOK_HASH: HASH, NEXT_PUBLIC_SITE_URL: `http://localhost:${APP}`, ADMIN_PASSWORD: "x" },
  stdio: "ignore",
  detached: true,
});
const B = `http://localhost:${APP}`;
for (let i = 0; i < 40; i++) { try { await fetch(B + "/api/quote", { method: "POST", body: "{}" }); break; } catch { await new Promise((r) => setTimeout(r, 500)); } }

let passed = 0;
const results = [];
async function test(name, fn) {
  try { await fn(); passed++; results.push(`  ✓ ${name}`); } catch (e) { results.push(`  ✗ ${name}\n      ${e.message}`); }
}
const customer = { name: "Sarah Namuli", phone: "0772123456", district: "Kampala", address: "Ntinda" };
const cart = [{ productId: "seed_1", variantId: "v0", qty: 2 }];
const order = async (paymentMethod, payMode = "full") => {
  const r = await fetch(B + "/api/orders", { method: "POST", body: JSON.stringify({ lines: cart, customer, payMode, paymentMethod, displayCurrency: "UGX" }) });
  const j = await r.json(); assert.equal(r.status, 200, JSON.stringify(j)); return j;
};
const getOrder = async (id) => { const html = await (await fetch(`${B}/order/${id}`)).text(); return html; };
const db = (id) => JSON.parse(readFileSync("data/db.json", "utf8")).orders.find((o) => o.id === id);
// Customer goes to the hosted page, pays, Flutterwave redirects back to our callback, we verify and redirect to the order page
const payThrough = async (payUrl, extra = "") => {
  const hosted = await fetch(payUrl + extra, { redirect: "manual" });
  const back = hosted.headers.get("location");
  const cb = await fetch(back, { redirect: "manual" });
  return { back: new URL(back), cbStatus: cb.status, landing: cb.headers.get("location") };
};
const quote = await (await fetch(B + "/api/quote", { method: "POST", body: JSON.stringify({ lines: cart }) })).json();

await test("MTN Mobile Money – full payment marks the order Paid", async () => {
  const o = await order("mtn");
  assert.match(o.payUrl, new RegExp(`^http://localhost:${FLW}/checkout`));
  const sent = mock.requests.at(-1);
  assert.equal(sent.currency, "UGX"); assert.equal(sent.amount, quote.totalUGX); assert.equal(sent.payment_options, "mobilemoneyuganda"); assert.equal(sent.customer.phonenumber, "0772123456");
  const { cbStatus, landing } = await payThrough(o.payUrl);
  assert.equal(cbStatus, 303); assert.match(landing, new RegExp(`/order/${o.orderId}$`));
  const d = db(o.orderId); assert.equal(d.status, "paid"); assert.equal(d.amountPaidUGX, quote.totalUGX);
  assert.match(await getOrder(o.orderId), /Thank you, Sarah/);
});

await test("Airtel Money – booking charges only the 30% deposit and marks it Booked", async () => {
  const o = await order("airtel", "booking");
  const sent = mock.requests.at(-1);
  assert.equal(sent.amount, Math.ceil((quote.totalUGX * 0.3) / 500) * 500); assert.equal(sent.payment_options, "mobilemoneyuganda");
  await payThrough(o.payUrl);
  const html = await getOrder(o.orderId);
  assert.match(html, /Booked \(deposit paid\)/); assert.match(html, /Balance due on arrival/);
  const d = db(o.orderId); assert.equal(d.status, "booked"); assert.equal(d.amountPaidUGX, d.amountDueNowUGX); assert.ok(d.amountPaidUGX < d.totalUGX);
});

await test("Booked order: customer pays the balance later and the order becomes Paid", async () => {
  const o = await order("airtel", "booking");
  await payThrough(o.payUrl);
  const r = await fetch(B + "/api/orders/balance", { method: "POST", body: JSON.stringify({ orderId: o.orderId }) });
  const { payUrl } = await r.json();
  const sent = mock.requests.at(-1);
  const before = db(o.orderId);
  assert.equal(sent.amount, before.totalUGX - before.amountPaidUGX); assert.equal(sent.tx_ref, `${o.ref}-BAL`);
  await payThrough(payUrl);
  const d = db(o.orderId); assert.equal(d.status, "paid"); assert.equal(d.amountPaidUGX, d.totalUGX);
});

await test("Visa/Mastercard – card checkout is requested with payment_options=card", async () => {
  const o = await order("card");
  assert.equal(mock.requests.at(-1).payment_options, "card");
  await payThrough(o.payUrl);
  assert.equal(db(o.orderId).status, "paid");
});

await test("Cancelled payment leaves the order waiting for payment", async () => {
  const o = await order("mtn");
  await payThrough(o.payUrl, "&outcome=cancelled");
  assert.equal(db(o.orderId).status, "pending_payment");
});

await test("Underpayment is rejected (paid less than the amount due)", async () => {
  const o = await order("mtn");
  await payThrough(o.payUrl, "&pay=1000");
  assert.equal(db(o.orderId).status, "pending_payment"); assert.equal(db(o.orderId).amountPaidUGX, 0);
});

await test("Fake callback with a made-up transaction id is rejected", async () => {
  const o = await order("airtel");
  await fetch(`${B}/api/payments/callback?order=${o.orderId}&status=successful&transaction_id=123`, { redirect: "manual" });
  assert.equal(db(o.orderId).status, "pending_payment");
});

await test("Webhook: wrong secret hash is refused, correct one confirms payment once", async () => {
  const o = await order("mtn");
  // customer pays but closes the browser before the redirect: only the webhook arrives
  const hosted = await fetch(o.payUrl, { redirect: "manual" });
  const txId = new URL(hosted.headers.get("location")).searchParams.get("transaction_id");
  const body = JSON.stringify({ event: "charge.completed", data: { id: Number(txId), tx_ref: o.ref, status: "successful" } });
  const bad = await fetch(B + "/api/payments/webhook", { method: "POST", headers: { "verif-hash": "wrong" }, body });
  assert.equal(bad.status, 401);
  for (let i = 0; i < 2; i++) assert.equal((await fetch(B + "/api/payments/webhook", { method: "POST", headers: { "verif-hash": HASH }, body })).status, 200);
  const d = db(o.orderId);
  assert.equal(d.status, "paid");
  assert.equal(d.amountPaidUGX, quote.totalUGX, "payment counted twice");
});

await test("Demo payment page is disabled once real keys are set", async () => {
  assert.equal((await fetch(B + "/api/pay/demo", { method: "POST", body: JSON.stringify({ orderId: "x" }) })).status, 403);
});

console.log(results.join("\n"));
console.log(`\n${passed}/${results.length} payment tests passed`);
process.kill(-app.pid); mock.server.close();
process.exit(passed === results.length ? 0 : 1);
