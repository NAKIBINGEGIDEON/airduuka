import { get } from "@/lib/db";
import { recordPayment } from "@/lib/orders";
import { paymentsLive } from "@/lib/payments";

// Only works while Flutterwave keys are NOT set (demo mode).
export async function POST(req: Request) {
  if (paymentsLive) return new Response("Demo payments disabled", { status: 403 });
  const { orderId } = await req.json();
  const o = await get("orders", orderId);
  if (!o) return new Response("not found", { status: 404 });
  await recordPayment(o.id, o.amountDueNowUGX, "demo", "demo_" + Date.now());
  return Response.json({ ok: true });
}
