import { get, upsert, uid } from "@/lib/db";

const TYPES = new Set(["visit", "view", "search", "cart"]);

export async function POST(req: Request) {
  try {
    const b = JSON.parse(await req.text());
    if (!TYPES.has(b.type)) return new Response(null, { status: 204 });
    const clean = (v: unknown, n: number) => (typeof v === "string" ? v.slice(0, n) : undefined);
    await upsert("events", { id: uid("e_"), type: b.type, productId: clean(b.productId, 40), category: clean(b.category, 30), q: clean(b.q, 60)?.toLowerCase(), source: clean(b.source, 30), createdAt: new Date().toISOString() });
    if (b.productId && (b.type === "view" || b.type === "cart")) {
      const p = await get("products", String(b.productId));
      if (p) await upsert("products", b.type === "view" ? { ...p, views: (p.views ?? 0) + 1 } : { ...p, carts: (p.carts ?? 0) + 1 });
    }
  } catch {}
  return new Response(null, { status: 204 });
}
