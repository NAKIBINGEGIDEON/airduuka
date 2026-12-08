import { cookies } from "next/headers";
import { aiCampaigns, aiEnabled, aiReadListing } from "@/lib/ai";
import { ADMIN_COOKIE, adminPassword, adminToken } from "@/lib/auth";
import { get, list, remove, upsert, uid } from "@/lib/db";
import { emailCustomer } from "@/lib/email";
import { recordPayment, setOrderStatus } from "@/lib/orders";
import { saveShipment, setShipmentStatus } from "@/lib/shipments";
import { exportCsv } from "@/lib/reports";
import { storeUpload } from "@/lib/images";
import { importProduct } from "@/lib/importers";
import { publishProduct } from "@/lib/social";
import type { Expense, Order, OrderStatus, PaymentRecord, Product, Shipment } from "@/lib/types";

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
      case "read-listing": {
        // Screenshots from the phone and/or page text from the "Send to Airduuka" browser button -> form fields
        if (!aiEnabled) return Response.json({ error: "Reading screenshots needs ANTHROPIC_API_KEY in Vercel → Settings → Environment Variables." }, { status: 400 });
        const screens = Array.isArray(b.screens) ? b.screens.map(String) : [];
        const r = await aiReadListing(screens, String(b.text ?? "").slice(0, 4000));
        if (!r) throw new Error("Couldn't read that. Try a clearer screenshot that shows the title and price.");
        return Response.json(r);
      }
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
        if ("stockQty" in b) patch.stockQty = b.stockQty === "" || b.stockQty === null ? undefined : Math.max(0, Math.floor(Number(b.stockQty)));
        if ("lowStockAt" in b) patch.lowStockAt = b.lowStockAt === "" ? undefined : Math.max(0, Number(b.lowStockAt));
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
        let cur: Order = o;
        if (b.status && (b.status !== o.status || b.note)) cur = await setOrderStatus(o.id, b.status as OrderStatus, { note: b.note, notify: b.notify !== false, eta: b.eta || undefined });
        const patch: Partial<Order> = {};
        if ("eta" in b) patch.eta = b.eta || undefined;
        if ("adminNotes" in b) patch.adminNotes = String(b.adminNotes ?? "").slice(0, 4000) || undefined;
        if ("supplier" in b) patch.supplier = { orderNo: b.supplier?.orderNo || undefined, costCNY: b.supplier?.costCNY ? Number(b.supplier.costCNY) : undefined, chinaTracking: b.supplier?.chinaTracking || undefined, purchasedAt: b.supplier?.purchasedAt || cur.supplier?.purchasedAt };
        if (Object.keys(patch).length) cur = await upsert("orders", { ...cur, ...patch, updatedAt: new Date().toISOString() });
        if ("shipmentId" in b && b.shipmentId !== (cur.shipmentId ?? "")) {
          if (cur.shipmentId) {
            const old = await get("shipments", cur.shipmentId);
            if (old) await saveShipment({ id: old.id, orderIds: old.orderIds.filter((x) => x !== cur.id) });
          }
          if (b.shipmentId) {
            const s = await get("shipments", b.shipmentId);
            if (s) await saveShipment({ id: s.id, orderIds: [...s.orderIds, cur.id] });
          }
          cur = (await get("orders", cur.id))!;
        }
        return Response.json(cur);
      }
      case "order-payment": {
        const amount = Math.round(Number(b.amountUGX));
        if (!(amount > 0)) throw new Error("Enter the amount received");
        const method = (["cash", "mtn", "airtel", "bank", "other"].includes(b.method) ? b.method : "other") as PaymentRecord["method"];
        return Response.json(await recordPayment(b.id, amount, "manual", undefined, undefined, { method, note: b.note || undefined }));
      }
      case "remind": {
        const o = await get("orders", b.id);
        if (!o) throw new Error("not found");
        if (!o.customer.email) throw new Error("This customer has no email address. Use the WhatsApp button instead.");
        return Response.json({ status: await emailCustomer(o, { kind: "balance_reminder" }) });
      }
      case "shipment": {
        const num = (v: unknown) => (v === "" || v === undefined || v === null ? undefined : Number(v));
        return Response.json(await saveShipment({ id: b.id || undefined, code: b.code, mode: b.mode, carrier: b.carrier, trackingNo: b.trackingNo, eta: b.eta || undefined, weightKg: num(b.weightKg), costUGX: num(b.costUGX), notes: b.notes, orderIds: Array.isArray(b.orderIds) ? b.orderIds.map(String) : undefined }));
      }
      case "shipment-status":
        return Response.json(await setShipmentStatus(b.id, b.status as Shipment["status"], { note: b.note, notify: b.notify !== false }));
      case "shipment-delete": {
        const s = await get("shipments", b.id);
        if (!s) throw new Error("not found");
        await saveShipment({ id: s.id, orderIds: [] });
        await remove("shipments", s.id);
        return Response.json({ ok: true });
      }
      case "expense": {
        const amount = Math.round(Number(b.amountUGX));
        if (!(amount > 0)) throw new Error("Enter an amount");
        const e: Expense = { id: uid("x_"), date: /^\d{4}-\d{2}-\d{2}$/.test(b.date) ? b.date : new Date().toISOString().slice(0, 10), category: b.category || "other", amountUGX: amount, note: b.note || undefined, shipmentId: b.shipmentId || undefined, createdAt: new Date().toISOString() };
        return Response.json(await upsert("expenses", e));
      }
      case "expense-delete":
        await remove("expenses", b.id);
        return Response.json({ ok: true });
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

/** CSV downloads for Excel / Google Sheets: /api/admin/export?type=orders|customers|expenses */
export async function GET(req: Request, { params }: { params: Promise<{ action: string }> }) {
  const { action } = await params;
  if (action !== "export") return new Response("unknown action", { status: 404 });
  const type = new URL(req.url).searchParams.get("type") ?? "orders";
  const csv = await exportCsv(type);
  if (csv === null) return new Response("unknown export", { status: 404 });
  return new Response(csv, { headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": `attachment; filename="airduuka-${type}-${new Date().toISOString().slice(0, 10)}.csv"` } });
}

function splitList(v: unknown) {
  return String(v ?? "").split(/[,\n]/).map((x) => x.trim()).filter(Boolean).slice(0, 30);
}
