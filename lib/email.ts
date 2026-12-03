import { config } from "./config";
import { upsert, uid } from "./db";
import { STATUS_INFO, STATUS_LABEL } from "./status";
import type { Order, OrderStatus } from "./types";

export const emailLive = Boolean(process.env.RESEND_API_KEY);

/**
 * Send an email through Resend (resend.com, free tier: 3,000 emails a month).
 * Without RESEND_API_KEY the email is only logged as "simulated", so you can see what customers would get.
 * Never throws: an order must not fail because an email did.
 */
export async function sendEmail(to: string, subject: string, html: string, text: string, orderId?: string) {
  let status: "sent" | "simulated" | "failed" = "simulated";
  let error: string | undefined;
  if (emailLive) {
    try {
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: { "content-type": "application/json", authorization: `Bearer ${process.env.RESEND_API_KEY}` },
        body: JSON.stringify({ from: process.env.RESEND_FROM || `${config.siteName} <onboarding@resend.dev>`, to: [to], reply_to: config.supportEmail, subject, html, text }),
      });
      status = res.ok ? "sent" : "failed";
      if (!res.ok) error = `${res.status} ${(await res.text()).slice(0, 200)}`;
    } catch (e) {
      status = "failed";
      error = e instanceof Error ? e.message : String(e);
    }
  }
  try {
    await upsert("notifications", { id: uid("n_"), orderId, channel: "email", to, subject, status, error, createdAt: new Date().toISOString() });
  } catch {}
  return status;
}

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
const ugx = (n: number) => `UGX ${Math.round(n).toLocaleString("en-US")}`;

function layout(o: Order, heading: string, paragraphs: string[], cta?: { label: string; url: string }) {
  const url = `${config.siteUrl}/order/${o.id}`;
  const rows = o.lines.map((l) => `<tr><td style="padding:6px 0">${l.qty} × ${esc(l.title)}</td><td style="padding:6px 0;text-align:right">${ugx(l.unitPriceUGX * l.qty)}</td></tr>`).join("");
  const balance = o.totalUGX - o.amountPaidUGX;
  const html = `<!doctype html><html><body style="margin:0;background:#f4f6f9;font-family:Arial,Helvetica,sans-serif;color:#0f1b2d">
<div style="max-width:560px;margin:0 auto;padding:24px">
  <div style="font-size:22px;font-weight:800;color:#f5760b">${esc(config.siteName)}</div>
  <div style="background:#fff;border-radius:16px;padding:24px;margin-top:12px">
    <h1 style="font-size:20px;margin:0 0 12px">${esc(heading)}</h1>
    ${paragraphs.map((p) => `<p style="margin:0 0 12px;line-height:1.5">${p}</p>`).join("")}
    <p style="margin:16px 0"><a href="${cta?.url ?? url}" style="background:#f5760b;color:#fff;text-decoration:none;padding:12px 20px;border-radius:999px;font-weight:bold;display:inline-block">${esc(cta?.label ?? "Track my order")}</a></p>
    <div style="border-top:1px solid #e8edf3;margin-top:16px;padding-top:12px;font-size:14px">
      <div style="color:#5b6b82">Order <b style="color:#0f1b2d">${esc(o.ref)}</b> · ${esc(STATUS_LABEL[o.status])}</div>
      <table style="width:100%;margin-top:8px;font-size:14px">${rows}
        <tr><td style="padding:6px 0">Shipping &amp; clearance</td><td style="padding:6px 0;text-align:right">${ugx(o.shippingUGX)}</td></tr>
        <tr><td style="padding:6px 0"><b>Total</b></td><td style="padding:6px 0;text-align:right"><b>${ugx(o.totalUGX)}</b></td></tr>
        <tr><td style="padding:6px 0;color:#17803f">Paid</td><td style="padding:6px 0;text-align:right;color:#17803f">${ugx(o.amountPaidUGX)}</td></tr>
        ${balance > 0 && o.amountPaidUGX > 0 ? `<tr><td style="padding:6px 0;color:#b43909">Balance</td><td style="padding:6px 0;text-align:right;color:#b43909">${ugx(balance)}</td></tr>` : ""}
      </table>
    </div>
  </div>
  <p style="font-size:12px;color:#5b6b82;text-align:center;margin-top:16px">Questions? WhatsApp or call ${esc(config.supportPhone)} · ${esc(config.supportEmail)}<br>${esc(config.siteUrl)}</p>
</div></body></html>`;
  const text = [heading, "", ...paragraphs.map((p) => p.replace(/<[^>]+>/g, "")), "", `Order ${o.ref}: ${STATUS_LABEL[o.status]}`, `Total ${ugx(o.totalUGX)}, paid ${ugx(o.amountPaidUGX)}`, `Track: ${cta?.url ?? url}`, "", `Questions? WhatsApp ${config.supportPhone}`].join("\n");
  return { html, text };
}

export type CustomerEmail = { kind: "order_placed" } | { kind: "payment"; amountUGX: number } | { kind: "status"; status: OrderStatus; note?: string } | { kind: "balance_reminder" };

/** Email the customer about their order. Skipped when they gave no email address. */
export async function emailCustomer(o: Order, e: CustomerEmail) {
  const to = o.customer.email;
  if (!to) return "skipped" as const;
  const first = esc(o.customer.name.split(" ")[0]);
  const balance = o.totalUGX - o.amountPaidUGX;
  let subject: string, heading: string, body: string[];
  let cta: { label: string; url: string } | undefined;
  switch (e.kind) {
    case "order_placed":
      subject = `We received your order ${o.ref}`;
      heading = `Thank you, ${first}! We got your order.`;
      body = [`Your order number is <b>${esc(o.ref)}</b>. Keep it to track your parcel from China to Uganda.`, `Delivery usually takes ${config.deliveryDays} after payment.`];
      if (o.status === "pending_payment") {
        body.push(`Your order is waiting for payment of <b>${ugx(o.amountDueNowUGX)}</b>.`);
        cta = { label: "Complete payment", url: `${config.siteUrl}/order/${o.id}` };
      }
      break;
    case "payment":
      subject = `Payment received for ${o.ref}`;
      heading = `We received ${ugx(e.amountUGX)}. Thank you!`;
      body = [STATUS_INFO[o.status].customer];
      if (balance > 0) body.push(`The balance of <b>${ugx(balance)}</b> is due when your item arrives in Kampala. You can pay it online with Mobile Money or card.`);
      break;
    case "status":
      subject = `${o.ref}: ${STATUS_LABEL[e.status]}`;
      heading = `${STATUS_LABEL[e.status]}`;
      body = [`Hello ${first},`, esc(STATUS_INFO[e.status].customer)];
      if (e.note) body.push(`<i>${esc(e.note)}</i>`);
      if (o.eta && !["arrived_kampala", "out_for_delivery", "delivered", "cancelled"].includes(e.status)) body.push(`Expected in Kampala around <b>${new Date(o.eta).toLocaleDateString("en-GB", { day: "numeric", month: "long" })}</b>.`);
      if (balance > 0 && ["arrived_kampala", "out_for_delivery"].includes(e.status)) {
        body.push(`Please pay the balance of <b>${ugx(balance)}</b> before delivery.`);
        cta = { label: `Pay ${ugx(balance)}`, url: `${config.siteUrl}/order/${o.id}` };
      }
      break;
    case "balance_reminder":
      subject = `Balance due for ${o.ref}: ${ugx(balance)}`;
      heading = `Your order is waiting for you`;
      body = [`Hello ${first}, your order has arrived in Kampala.`, `Please pay the balance of <b>${ugx(balance)}</b> with Mobile Money or card so we can deliver it.`];
      cta = { label: `Pay ${ugx(balance)}`, url: `${config.siteUrl}/order/${o.id}` };
      break;
  }
  const { html, text } = layout(o, heading, body, cta);
  return sendEmail(to, subject, html, text, o.id);
}
