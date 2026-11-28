import { get } from "@/lib/db";
import { recordPayment } from "@/lib/orders";
import { verifyTransaction } from "@/lib/payments";

// Flutterwave redirects here: ?order=..&status=successful&tx_ref=..&transaction_id=..
export async function GET(req: Request) {
  const u = new URL(req.url);
  const orderId = u.searchParams.get("order") ?? "";
  const txId = u.searchParams.get("transaction_id");
  const order = await get("orders", orderId);
  if (order && txId && u.searchParams.get("status") === "successful") {
    const v = await verifyTransaction(txId, { ref: order.txRef ?? order.ref, amount: order.amountDueNowUGX });
    if (v.ok) await recordPayment(order.id, v.amount, "flutterwave", txId, v.raw);
  }
  return Response.redirect(new URL(`/order/${orderId}`, req.url), 303);
}
