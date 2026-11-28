import { findOrderByRef, recordPayment } from "@/lib/orders";
import { verifyTransaction } from "@/lib/payments";

// Set this URL in Flutterwave dashboard -> Settings -> Webhooks, with the same secret hash as FLW_WEBHOOK_HASH.
export async function POST(req: Request) {
  if (!process.env.FLW_WEBHOOK_HASH || req.headers.get("verif-hash") !== process.env.FLW_WEBHOOK_HASH) return new Response("unauthorized", { status: 401 });
  const body = (await req.json()) as { event?: string; data?: { id: number; tx_ref: string; status: string } };
  if (body.event === "charge.completed" && body.data?.status === "successful") {
    const order = await findOrderByRef(body.data.tx_ref);
    if (order) {
      const v = await verifyTransaction(String(body.data.id), { ref: order.txRef ?? order.ref, amount: order.amountDueNowUGX });
      if (v.ok) await recordPayment(order.id, v.amount, "flutterwave", String(body.data.id), v.raw);
    }
  }
  return new Response("ok");
}
