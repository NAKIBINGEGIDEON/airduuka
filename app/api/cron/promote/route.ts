import { list } from "@/lib/db";
import { publishProduct } from "@/lib/social";

// "Deal of the day": the site promotes itself by re-posting one featured product with fresh AI captions every day.
export async function GET(req: Request) {
  if (process.env.CRON_SECRET && req.headers.get("authorization") !== `Bearer ${process.env.CRON_SECRET}`) return new Response("unauthorized", { status: 401 });
  const pool = (await list("products")).filter((p) => p.featured && p.stock !== "out_of_stock");
  if (!pool.length) return Response.json({ posted: 0 });
  const day = Math.floor(Date.now() / 86_400_000);
  const pick = pool[day % pool.length];
  const r = await publishProduct(pick.id);
  return Response.json({ product: pick.title.en, channels: r.results.map((x) => `${x.channel}:${x.status}`) });
}
