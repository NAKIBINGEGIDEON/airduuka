import { cookies } from "next/headers";
import { aiCampaigns } from "@/lib/ai";
import { ADMIN_COOKIE, adminPassword, adminToken } from "@/lib/auth";
import { get, list, remove, upsert } from "@/lib/db";
import { storeUpload } from "@/lib/images";
import { importProduct } from "@/lib/importers";
import { publishProduct } from "@/lib/social";
import type { OrderStatus, Product } from "@/lib/types";

export async function POST(req: Request, { params }: { params: Promise<{ action: string }> }) {
  const { action } = await params;
  const b = await req.json().catch(() => ({}));
  try {
    switch (action) {
      case "login": {
        if (!adminPassword()) return Response.json({ error: "Set ADMIN_PASSWORD in Vercel → Settings → Environment Variables, then redeploy." }, { status: 401 });
        if ((b.password ?? "") !== adminPassword()) return Response.json({ error: "Wrong password" }, { status: 401 });
        (await cookies()).set(ADMIN_COOKIE, await adminToken(), { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 60 * 60 * 24 * 30 });
        return Response.json({ ok: true });
      }
      case "logout":
        (await cookies()).delete(ADMIN_COOKIE);
        return Response.json({ ok: true });
      case "upload": // one photo at a time keeps each request well under Vercel's 4.5 MB limit
        return Response.json({ url: await storeUpload(String(b.dataUrl ?? "")) });
      case "import": {
        const p = await importProduct({ ...b, priceCNY: b.priceCNY ? Number(b.priceCNY) : undefined, weightKg: b.weightKg ? Number(b.weightKg) : undefined, images: String(b.images ?? "").split(/\s+/).filter((x) => /^(https?:)?\/\//.test(x)), uploads: Array.isArray(b.uploads) ? b.uploads : [], colours: splitList(b.colours), sizes: splitList(b.sizes) });
        await upsert("products", { ...p, featured: Boolean(b.featured) });
        const social = b.autopost === false ? null : await publishProduct(p.id);
        return Response.json({ product: p, social });
      }
      case "product": {
        const p = await get("products", b.id);
        if (!p) throw new Error("not found");
        if (b.delete) {
          await remove("products", p.id);
          return Response.json({ ok: true });
        }
        const patch: Partial<Product> = {};
        if ("priceOverrideUGX" in b) patch.priceOverrideUGX = b.priceOverrideUGX ? Number(b.priceOverrideUGX) : undefined;
        if ("originPriceCNY" in b) patch.originPriceCNY = Number(b.originPriceCNY);
        if ("featured" in b) patch.featured = Boolean(b.featured);
        if ("stock" in b) patch.stock = b.stock;
        if ("weightKg" in b) patch.weightKg = Number(b.weightKg);
        return Response.json(await upsert("products", { ...p, ...patch, updatedAt: new Date().toISOString() }));
      }
      case "remove-samples": {
        const samples = (await list("products")).filter((p) => p.id.startsWith("seed_"));
        for (const p of samples) await remove("products", p.id);
        return Response.json({ removed: samples.length });
      }
      case "publish":
        return Response.json(await publishProduct(b.id));
      case "order": {
        const o = await get("orders", b.id);
        if (!o) throw new Error("not found");
        return Response.json(await upsert("orders", { ...o, status: b.status as OrderStatus, updatedAt: new Date().toISOString() }));
      }
      case "campaigns": {
        const season = new Date().toLocaleDateString("en-UG", { month: "long", year: "numeric" });
        const r = await aiCampaigns(await list("products"), season);
        if (!r) return Response.json({ error: "AI is not configured. Add ANTHROPIC_API_KEY in Vercel → Settings → Environment Variables." }, { status: 400 });
        return Response.json(r);
      }
      default:
        return new Response("unknown action", { status: 404 });
    }
  } catch (e) {
    return Response.json({ error: e instanceof Error ? e.message : String(e) }, { status: 400 });
  }
}

function splitList(v: unknown) {
  return String(v ?? "").split(/[,\n]/).map((x) => x.trim()).filter(Boolean).slice(0, 30);
}
