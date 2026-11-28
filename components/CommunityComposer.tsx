"use client";
import { useState } from "react";

export function Composer() {
  const [f, setF] = useState({ author: "", district: "", text: "" });
  const [msg, setMsg] = useState("");
  return (
    <form
      className="card space-y-3 p-5"
      onSubmit={async (e) => {
        e.preventDefault();
        const r = await fetch("/api/community", { method: "POST", body: JSON.stringify(f) });
        if (r.ok) location.reload();
        else setMsg((await r.json()).error);
      }}
    >
      <h2 className="font-bold">Share a photo story or ask a question</h2>
      <div className="grid gap-3 sm:grid-cols-2">
        <input className="input" placeholder="Your name" value={f.author} onChange={(e) => setF({ ...f, author: e.target.value })} />
        <input className="input" placeholder="Area (e.g. Ntinda, Gulu)" value={f.district} onChange={(e) => setF({ ...f, district: e.target.value })} />
      </div>
      <textarea className="input min-h-24" placeholder="What did you buy? How was it? Ask the community anything…" value={f.text} onChange={(e) => setF({ ...f, text: e.target.value })} />
      <div className="flex items-center justify-between">
        <p className="text-xs text-ink-500">Bought something? Rate it from your order page.</p>
        <button className="btn-primary">Post</button>
      </div>
      {msg && <p className="text-sm text-red-500">{msg}</p>}
    </form>
  );
}

export function Like({ id, likes }: { id: string; likes: number }) {
  const [n, setN] = useState(likes);
  return (
    <button
      className="text-xs text-ink-500 hover:text-brand-600"
      onClick={() => {
        setN(n + 1);
        fetch("/api/community", { method: "POST", body: JSON.stringify({ like: id }) });
      }}
    >
      ❤️ {n}
    </button>
  );
}
