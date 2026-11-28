import { config } from "./config";
import type { Order } from "./types";

/**
 * Flutterwave Standard checkout: one hosted payment page supporting
 * MTN Mobile Money Uganda, Airtel Money Uganda and Visa/Mastercard.
 * Docs: https://developer.flutterwave.com/docs/collecting-payments/standard
 */
const SECRET = process.env.FLW_SECRET_KEY;
const API = (process.env.FLW_API_BASE || "https://api.flutterwave.com").replace(/\/$/, ""); // override only for automated tests
export const paymentsLive = Boolean(SECRET);

export async function createPaymentLink(order: Order): Promise<string> {
  if (!SECRET) return `/pay/demo?order=${order.id}`; // Demo mode: simulated payment page

  const res = await fetch(`${API}/v3/payments`, {
    method: "POST",
    headers: { Authorization: `Bearer ${SECRET}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      tx_ref: order.txRef ?? order.ref,
      amount: order.amountDueNowUGX,
      currency: "UGX",
      redirect_url: `${config.siteUrl}/api/payments/callback?order=${order.id}`,
      payment_options: order.paymentMethod === "card" ? "card" : "mobilemoneyuganda",
      customer: { email: order.customer.email || `${order.customer.phone.replace(/\D/g, "")}@customers.airduuka.com`, phonenumber: order.customer.phone, name: order.customer.name },
      customizations: { title: config.siteName, description: `Order ${order.ref}${order.payMode === "booking" ? " (booking deposit)" : ""}`, logo: `${config.siteUrl}/icon.svg` },
      meta: { order_id: order.id },
    }),
  });
  const json = (await res.json()) as { status: string; message: string; data?: { link: string } };
  if (json.status !== "success" || !json.data) throw new Error(`Flutterwave: ${json.message}`);
  return json.data.link;
}

/** Always verify server-side before marking an order paid. */
export async function verifyTransaction(transactionId: string, expected: { ref: string; amount: number }) {
  if (!SECRET) return { ok: true, amount: expected.amount, raw: { demo: true } };
  const res = await fetch(`${API}/v3/transactions/${encodeURIComponent(transactionId)}/verify`, {
    headers: { Authorization: `Bearer ${SECRET}` },
    cache: "no-store",
  });
  const json = (await res.json()) as { status: string; data?: { status: string; tx_ref: string; amount: number; currency: string } };
  const d = json.data;
  const ok = json.status === "success" && d?.status === "successful" && d.tx_ref === expected.ref && d.currency === "UGX" && d.amount >= expected.amount;
  return { ok: Boolean(ok), amount: d?.amount ?? 0, raw: json };
}
