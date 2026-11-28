import { upsert } from "@/lib/db";
import { prepareBalancePayment } from "@/lib/orders";
import { createPaymentLink } from "@/lib/payments";

export async function POST(req: Request) {
  try {
    const { orderId } = await req.json();
    const order = await prepareBalancePayment(String(orderId));
    const payUrl = await createPaymentLink(order);
    await upsert("orders", { ...order, payment: { ...order.payment, provider: payUrl.startsWith("/pay/demo") ? "demo" : "flutterwave", link: payUrl } });
    return Response.json({ payUrl });
  } catch (e) {
    return Response.json({ error: e instanceof Error ? e.message : "Something went wrong" }, { status: 400 });
  }
}
