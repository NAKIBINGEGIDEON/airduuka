import { get, upsert, uid } from "@/lib/db";

export async function POST(req: Request) {
  const b = await req.json();
  if (b.like) {
    const p = await get("community_posts", String(b.like));
    if (p) await upsert("community_posts", { ...p, likes: p.likes + 1 });
    return Response.json({ ok: true });
  }
  const text = String(b.text ?? "").trim().slice(0, 600);
  const author = String(b.author ?? "").trim().slice(0, 40);
  if (text.length < 3 || !author) return Response.json({ error: "Write your name and a message" }, { status: 400 });
  const post = { id: uid("c_"), author, district: String(b.district ?? "").slice(0, 30), text, rating: b.rating ? Math.min(5, Math.max(1, Number(b.rating))) : undefined, likes: 0, kind: b.rating ? "review" : "question", createdAt: new Date().toISOString() } as const;
  await upsert("community_posts", post);
  return Response.json(post);
}
