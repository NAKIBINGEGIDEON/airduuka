import { list, upsert } from "@/lib/db";
import { getRates } from "@/lib/fx";
import { refreshOriginPrice } from "@/lib/importers";
import { publishPending } from "@/lib/social";

// Runs daily (vercel.json). Refreshes exchange rates, re-checks Taobao/Pinduoduo prices, and posts any un-posted products.
export async function GET(req: Request) {
  if (process.env.CRON_SECRET && req.headers.get("authorization") !== `Bearer ${process.env.CRON_SECRET}`) return new Response("unauthorized", { status: 401 });
  const rates = await getRates();
  let repriced = 0;
  for (const p of await list("products")) {
    const cny = await refreshOriginPrice(p);
    if (cny && cny !== p.originPriceCNY) {
      await upsert("products", { ...p, originPriceCNY: cny, source: { ...p.source, lastSyncedAt: new Date().toISOString() }, updatedAt: new Date().toISOString() });
      repriced++;
    }
  }
  const posted = await publishPending(5);
  return Response.json({ rates: { cnyToUgx: rates.cnyToUgx, source: rates.source }, repriced, posted });
}
