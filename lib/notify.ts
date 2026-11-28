import { config } from "./config";
import type { Order } from "./types";

/**
 * Tell the shop owner about a new order or payment.
 * Telegram: TELEGRAM_BOT_TOKEN + TELEGRAM_OWNER_CHAT_ID (free, instant on the phone).
 * Email: RESEND_API_KEY (resend.com, free tier) sends to SUPPORT_EMAIL / config.supportEmail.
 * Never throws: an order must not fail because a notification did.
 */
export async function notifyOwner(o: Order, event: "new_order" | "payment") {
  const env = process.env;
  const head = event === "payment" ? `💰 Payment received: ${o.ref}` : `🛒 New order: ${o.ref}`;
  const body = [
    head,
    `${o.customer.name} · ${o.customer.phone} · ${o.customer.district}`,
    ...o.lines.map((l) => `• ${l.qty} × ${l.title}${l.size ? ` size ${l.size}` : ""}`),
    `Total UGX ${o.totalUGX.toLocaleString()} · paid UGX ${o.amountPaidUGX.toLocaleString()} · ${o.status}`,
    `${config.siteUrl}/admin/orders`,
  ].join("\n");
  const jobs: Promise<unknown>[] = [];
  if (env.TELEGRAM_BOT_TOKEN && env.TELEGRAM_OWNER_CHAT_ID)
    jobs.push(fetch(`https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/sendMessage`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ chat_id: env.TELEGRAM_OWNER_CHAT_ID, text: body }) }));
  if (env.RESEND_API_KEY)
    jobs.push(fetch("https://api.resend.com/emails", { method: "POST", headers: { "content-type": "application/json", authorization: `Bearer ${env.RESEND_API_KEY}` }, body: JSON.stringify({ from: env.RESEND_FROM || "Airduuka <onboarding@resend.dev>", to: [env.SUPPORT_EMAIL || config.supportEmail], subject: head, text: body }) }));
  await Promise.allSettled(jobs);
}
