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
          const next = new URLSearchParams(location.search).get("next") ?? "";
          location.href = (/^\/admin(\/[\w/-]*)?$/.test(next) ? next : "/admin") + location.hash;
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
