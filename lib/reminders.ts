import { list } from "./db";
import { emailCustomer } from "./email";

/** Runs daily: email customers whose goods are in Kampala but still owe a balance (at most once every 3 days). */
export async function sendBalanceReminders() {
  const [orders, notes] = await Promise.all([list("orders"), list("notifications")]);
  const cutoff = Date.now() - 3 * 86_400_000;
  let sent = 0;
  for (const o of orders) {
    if (!o.customer.email || !["arrived_kampala", "out_for_delivery"].includes(o.status) || o.totalUGX <= o.amountPaidUGX) continue;
    const recent = notes.some((n) => n.orderId === o.id && Date.parse(n.createdAt) > cutoff && n.subject.startsWith("Balance due"));
    if (recent) continue;
    await emailCustomer(o, { kind: "balance_reminder" });
    sent++;
  }
  return sent;
}
