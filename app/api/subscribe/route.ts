import { list, upsert, uid } from "@/lib/db";

export async function POST(req: Request) {
  const { channel = "whatsapp", contact = "" } = await req.json();
  let c = String(contact).replace(/[^\d@.a-z+]/gi, "");
  if (channel === "whatsapp") {
    c = c.replace(/^\+/, "").replace(/^0/, "256");
    if (!/^\d{11,13}$/.test(c)) return Response.json({ error: "Enter a valid phone number" }, { status: 400 });
  }
  if ((await list("subscribers")).some((s) => s.contact === c)) return Response.json({ ok: true });
  await upsert("subscribers", { id: uid("sub_"), channel, contact: c, createdAt: new Date().toISOString() });
  return Response.json({ ok: true });
}
