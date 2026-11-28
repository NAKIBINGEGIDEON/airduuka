import { config } from "@/lib/config";
import { quote } from "@/lib/orders";

export async function POST(req: Request) {
  const { lines = [], locale = "en" } = await req.json();
  const q = await quote(lines, locale);
  return Response.json({ lines: q.lines, subtotalUGX: q.subtotalUGX, shippingUGX: q.shippingUGX, totalUGX: q.totalUGX, depositPercent: config.bookingDepositPercent });
}
