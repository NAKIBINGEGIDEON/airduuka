"use client";
import { useState } from "react";

export async function adminPost(action: string, body: unknown) {
  const r = await fetch(`/api/admin/${action}`, { method: "POST", body: JSON.stringify(body) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || r.statusText);
  return j;
}

export function LoginForm() {
  const [pw, setPw] = useState("");
  const [err, setErr] = useState("");
  return (
    <form
      className="card mx-auto mt-20 max-w-sm space-y-4 p-8"
      onSubmit={async (e) => {
        e.preventDefault();
        try {
          await adminPost("login", { password: pw });
          location.href = "/admin";
        } catch (x) {
          setErr((x as Error).message);
        }
      }}
    >
      <h1 className="text-xl font-bold">Seller dashboard</h1>
      <input className="input" type="password" placeholder="Admin password" value={pw} onChange={(e) => setPw(e.target.value)} />
      {err && <p className="text-sm text-red-500">{err}</p>}
      <button className="btn-primary w-full">Log in</button>
    </form>
  );
}

/** Keep phone photos sharp (max 1600px, high-quality JPEG) while staying under Vercel's upload limit. */
function shrink(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const k = Math.min(1, 1400 / Math.max(img.width, img.height));
      const c = document.createElement("canvas");
      c.width = Math.round(img.width * k);
      c.height = Math.round(img.height * k);
      c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
      resolve(c.toDataURL("image/jpeg", 0.86));
      URL.revokeObjectURL(img.src);
    };
    img.onerror = reject;
    img.src = URL.createObjectURL(file);
  });
}

export function ImportForm({ providerReady, aiReady }: { providerReady: boolean; aiReady: boolean }) {
  const [uploads, setUploads] = useState<string[]>([]);
  const [f, setF] = useState({ url: "", zhTitle: "", zhDescription: "", priceCNY: "", weightKg: "0.5", images: "", colours: "", sizes: "", category: "", featured: false, autopost: true });
  const [busy, setBusy] = useState(false);
  const [res, setRes] = useState<{ product?: { slug: string; title: { en: string } }; social?: { captions: Record<string, string>; results: { channel: string; status: string; error?: string }[] }; error?: string } | null>(null);
  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => setF({ ...f, [k]: e.target.value });
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <form
        className="card space-y-3 p-6"
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          setRes(null);
          try {
            setRes(await adminPost("import", { ...f, uploads }));
            setUploads([]);
          } catch (x) {
            setRes({ error: (x as Error).message });
          }
          setBusy(false);
        }}
      >
        <label className="text-sm font-semibold">Taobao / Pinduoduo / 1688 link</label>
        <input className="input" placeholder="Paste the link, or the whole “Share” text from the app" value={f.url} onChange={set("url")} />
        {!providerReady && <p className="rounded-lg bg-brand-50 p-3 text-xs text-brand-800">No import provider connected yet, so also paste the details below (you can copy them from the Taobao / Pinduoduo app). {aiReady ? "Claude will translate them into English, Luganda and Swahili." : "Add ANTHROPIC_API_KEY or GOOGLE_TRANSLATE_API_KEY to auto-translate."}</p>}
        <input className="input" placeholder="Title (Chinese is fine) 中文标题" value={f.zhTitle} onChange={set("zhTitle")} />
        <textarea className="input min-h-20" placeholder="Description / specs (Chinese is fine)" value={f.zhDescription} onChange={set("zhDescription")} />
        <div className="grid grid-cols-3 gap-3">
          <input className="input" placeholder="Price ¥ (CNY)" value={f.priceCNY} onChange={set("priceCNY")} />
          <input className="input" placeholder="Weight kg" value={f.weightKg} onChange={set("weightKg")} />
          <select className="input" value={f.category} onChange={set("category")}>
            <option value="">Auto category</option>
            {["phones", "fashion", "shoes", "home", "beauty", "electronics", "kids", "business"].map((c) => <option key={c}>{c}</option>)}
          </select>
        </div>
        <div>
          <label className="text-sm font-semibold">Photos</label>
          <p className="text-xs text-ink-500">Upload photos saved from the Taobao / Pinduoduo app (long-press → Save image) or your own photos. Up to 8, as originals (not screenshots).</p>
          <input
            type="file"
            accept="image/*"
            multiple
            className="mt-2 block w-full text-sm file:mr-3 file:rounded-full file:border-0 file:bg-ink-900 file:px-4 file:py-2 file:text-white"
            onChange={async (e) => {
              const files = Array.from(e.target.files ?? []).slice(0, 8 - uploads.length);
              e.target.value = "";
              setBusy(true);
              const urls: string[] = [];
              for (const file of files) {
                try {
                  const { url } = await adminPost("upload", { dataUrl: await shrink(file) });
                  urls.push(url);
                } catch (x) {
                  setRes({ error: `Photo upload failed: ${(x as Error).message}` });
                }
              }
              setUploads((u) => [...u, ...urls].slice(0, 8));
              setBusy(false);
            }}
          />
          {uploads.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-2">
              {uploads.map((u, i) => (
                <button type="button" key={i} onClick={() => setUploads(uploads.filter((_, j) => j !== i))} className="relative" title="Remove">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={u} alt="" className="h-16 w-16 rounded-lg object-cover" />
                  <span className="absolute bottom-0 left-0 rounded-tr-md bg-ink-900/80 px-1 text-[10px] text-white">{i + 1}</span>
                  <span className="absolute -right-1 -top-1 grid h-5 w-5 place-items-center rounded-full bg-red-500 text-[10px] text-white">✕</span>
                </button>
              ))}
            </div>
          )}
        </div>
        <textarea className="input" placeholder="…or image links, one per line (right-click a photo on Taobao → Copy image address)" value={f.images} onChange={set("images")} />
        <div className="grid gap-3 sm:grid-cols-2">
          <input className="input" placeholder="Colours, e.g. Pink, White, Blue" value={f.colours} onChange={set("colours")} />
          <input className="input" placeholder="Sizes, e.g. S, M, L, XL or 38, 39, 40" value={f.sizes} onChange={set("sizes")} />
        </div>
        <p className="text-xs text-ink-500">Upload the photos in the same order as the colours: photo 1 = colour 1, photo 2 = colour 2… Customers then see each colour&apos;s photo when they pick it.</p>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={f.featured} onChange={(e) => setF({ ...f, featured: e.target.checked })} /> Feature on home page</label>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={f.autopost} onChange={(e) => setF({ ...f, autopost: e.target.checked })} /> Post automatically to Facebook, Instagram, WhatsApp, TikTok & Telegram</label>
        <button disabled={busy} className="btn-primary w-full">{busy ? "Importing & translating…" : "Import product"}</button>
      </form>
      <div className="space-y-3">
        {res?.error && <p className="card p-4 text-sm text-red-600">{res.error}</p>}
        {res?.product && (
          <div className="card p-5 text-sm">
            <p>✅ Imported <a className="font-semibold text-brand-600" href={`/products/${res.product.slug}`} target="_blank">{res.product.title.en}</a></p>
            {res.social && (
              <>
                <h3 className="mt-4 font-bold">Social posts</h3>
                <ul className="mt-2 space-y-1">
                  {res.social.results.map((r) => (
                    <li key={r.channel} className="capitalize">{r.channel}: <b className={r.status === "posted" ? "text-leaf-600" : r.status === "failed" ? "text-red-500" : "text-ink-500"}>{r.status}</b> {r.error && <span className="text-xs text-red-500">{r.error}</span>}</li>
                  ))}
                </ul>
                <h3 className="mt-4 font-bold">AI captions</h3>
                {Object.entries(res.social.captions).filter(([k]) => k !== "hashtags").map(([k, v]) => (
                  <div key={k} className="mt-2 rounded-lg bg-ink-100/60 p-3"><div className="text-[11px] font-bold uppercase text-ink-500">{k}</div><p className="whitespace-pre-wrap">{v}</p></div>
                ))}
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export function ProductRow({ p }: { p: { id: string; slug: string; title: string; image: string; cny: number; costUGX: number; priceUGX: number; override?: number; featured?: boolean; stock: string; posted?: string } }) {
  const [ov, setOv] = useState(p.override ? String(p.override) : "");
  const [msg, setMsg] = useState("");
  const act = async (action: string, body: object, ok: string) => {
    try {
      await adminPost(action, { id: p.id, ...body });
      setMsg(ok);
    } catch (e) {
      setMsg((e as Error).message);
    }
  };
  return (
    <tr className="border-t border-ink-100 align-middle">
      <td className="p-3">
        <div className="flex items-center gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={p.image} alt="" className="h-10 w-10 rounded-lg object-cover" />
          <a href={`/products/${p.slug}`} target="_blank" className="line-clamp-2 max-w-56 font-medium">{p.title}</a>
        </div>
      </td>
      <td className="p-3 text-ink-500">¥{p.cny}<br />UGX {p.costUGX.toLocaleString()}</td>
      <td className="p-3 font-semibold">UGX {p.priceUGX.toLocaleString()}<div className="text-xs text-leaf-600">+{(p.priceUGX - p.costUGX).toLocaleString()} profit</div></td>
      <td className="p-3"><input className="input w-32 py-1.5" placeholder="auto" value={ov} onChange={(e) => setOv(e.target.value)} onBlur={() => act("product", { priceOverrideUGX: ov }, "Saved")} /></td>
      <td className="p-3">
        <select defaultValue={p.stock} className="input py-1.5" onChange={(e) => act("product", { stock: e.target.value }, "Saved")}>
          <option value="in_stock">In stock</option><option value="preorder">Pre-order</option><option value="out_of_stock">Out of stock</option>
        </select>
      </td>
      <td className="p-3"><input type="checkbox" defaultChecked={p.featured} onChange={(e) => act("product", { featured: e.target.checked }, "Saved")} /></td>
      <td className="space-x-2 whitespace-nowrap p-3">
        <button className="rounded-full bg-ink-900 px-3 py-1 text-xs text-white" onClick={() => act("publish", {}, "Posted ✓")}>Post to socials</button>
        <button className="text-xs text-red-500" onClick={() => confirm("Delete?") && act("product", { delete: true }, "Deleted")}>Delete</button>
        {msg && <span className="text-xs text-ink-500">{msg}</span>}
      </td>
    </tr>
  );
}

export function OrderStatusSelect({ id, status }: { id: string; status: string }) {
  const [s, setS] = useState(status);
  return (
    <select
      className="input py-1.5"
      value={s}
      onChange={async (e) => {
        setS(e.target.value);
        await adminPost("order", { id, status: e.target.value });
      }}
    >
      {["pending_payment", "booked", "paid", "ordered_from_china", "in_transit", "arrived_kampala", "delivered", "cancelled"].map((x) => <option key={x} value={x}>{x.replace(/_/g, " ")}</option>)}
    </select>
  );
}

export function CampaignGenerator({ aiReady }: { aiReady: boolean }) {
  const [busy, setBusy] = useState(false);
  const [r, setR] = useState<{ campaigns?: { name: string; idea: string; channel: string; when: string; post: string }[]; tips?: string[]; error?: string } | null>(null);
  return (
    <div>
      <button
        disabled={busy || !aiReady}
        className="btn-primary"
        onClick={async () => {
          setBusy(true);
          try {
            setR(await adminPost("campaigns", {}));
          } catch (e) {
            setR({ error: (e as Error).message });
          }
          setBusy(false);
        }}
      >
        {busy ? "Claude is thinking…" : "✨ Generate this month's campaigns"}
      </button>
      {!aiReady && <p className="mt-2 text-sm text-ink-500">Add ANTHROPIC_API_KEY to turn on the AI marketer.</p>}
      {r?.error && <p className="mt-3 text-sm text-red-500">{r.error}</p>}
      <div className="mt-5 grid gap-4 md:grid-cols-2">
        {r?.campaigns?.map((c) => (
          <div key={c.name} className="card p-5 text-sm">
            <div className="flex justify-between"><h3 className="font-bold">{c.name}</h3><span className="text-xs text-ink-500">{c.channel} · {c.when}</span></div>
            <p className="mt-1 text-ink-500">{c.idea}</p>
            <p className="mt-3 whitespace-pre-wrap rounded-lg bg-ink-100/60 p-3">{c.post}</p>
            <button className="mt-2 text-xs font-semibold text-brand-600" onClick={() => navigator.clipboard.writeText(c.post)}>Copy post</button>
          </div>
        ))}
      </div>
      {r?.tips && (
        <ul className="card mt-4 list-disc space-y-1 p-5 pl-10 text-sm">
          {r.tips.map((t) => <li key={t}>{t}</li>)}
        </ul>
      )}
    </div>
  );
}

export function RemoveSamples({ count }: { count: number }) {
  const [msg, setMsg] = useState("");
  if (!count) return null;
  return (
    <button
      className="btn-ghost text-red-600"
      onClick={async () => {
        if (!confirm(`Remove the ${count} sample products?`)) return;
        const r = await adminPost("remove-samples", {});
        setMsg(`Removed ${r.removed}`);
        location.reload();
      }}
    >
      {msg || `Remove ${count} sample products`}
    </button>
  );
}
