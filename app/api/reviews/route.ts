import { get, list, uid, upsert } from "@/lib/db";
import { REVIEWABLE } from "@/lib/reviews";

/** Verified-buyer reviews: only from an order that contains the product and has arrived. One per order and product. */
export async function POST(req: Request) {
  const b = await req.json().catch(() => ({}));
  const order = await get("orders", String(b.orderId ?? ""));
  if (!order) return Response.json({ error: "Order not found" }, { status: 404 });
  if (!REVIEWABLE.includes(order.status)) return Response.json({ error: "You can review once your order has arrived" }, { status: 403 });
  const productId = String(b.productId ?? "");
  if (!order.lines.some((l) => l.productId === productId)) return Response.json({ error: "This item is not in your order" }, { status: 403 });
  const rating = Math.round(Number(b.rating));
  const text = String(b.text ?? "").trim().slice(0, 800);
  if (!(rating >= 1 && rating <= 5)) return Response.json({ error: "Pick 1 to 5 stars" }, { status: 400 });
  const existing = (await list("community_posts")).find((c) => c.kind === "review" && c.orderId === order.id && c.productId === productId);
  const first = order.customer.name.trim().split(/\s+/);
  const author = first[0] + (first[1] ? ` ${first[1][0]}.` : "");
  const post = { id: existing?.id ?? uid("r_"), kind: "review" as const, verified: true, orderId: order.id, productId, rating, text, author, district: order.customer.district, likes: existing?.likes ?? 0, createdAt: existing?.createdAt ?? new Date().toISOString() };
  await upsert("community_posts", post);
  return Response.json({ ok: true, review: post });
}
