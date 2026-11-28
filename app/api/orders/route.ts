import { createOrder } from "@/lib/orders";
import { createPaymentLink } from "@/lib/payments";
import { upsert } from "@/lib/db";

export async function POST(req: Request) {
  try {
    const order = await createOrder(await req.json());
    const payUrl = await createPaymentLink(order);
    await upsert("orders", { ...order, payment: { provider: payUrl.startsWith("/pay/demo") ? "demo" : "flutterwave", link: payUrl } });
    return Response.json({ orderId: order.id, ref: order.ref, payUrl });
  } catch (e) {
    return Response.json({ error: e instanceof Error ? e.message : "Something went wrong" }, { status: 400 });
  }
}
