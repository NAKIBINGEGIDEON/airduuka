"use client";
import { useState } from "react";

export function Composer() {
  const [f, setF] = useState({ author: "", district: "", text: "", rating: 0 });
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
      <h2 className="font-bold">Share a review, photo story or question</h2>
      <div className="grid gap-3 sm:grid-cols-2">
        <input className="input" placeholder="Your name" value={f.author} onChange={(e) => setF({ ...f, author: e.target.value })} />
        <input className="input" placeholder="Area (e.g. Ntinda, Gulu)" value={f.district} onChange={(e) => setF({ ...f, district: e.target.value })} />
      </div>
      <textarea className="input min-h-24" placeholder="What did you buy? How was it? Ask the community anything…" value={f.text} onChange={(e) => setF({ ...f, text: e.target.value })} />
      <div className="flex items-center justify-between">
        <div className="flex gap-1 text-xl">
          {[1, 2, 3, 4, 5].map((n) => (
            <button type="button" key={n} onClick={() => setF({ ...f, rating: f.rating === n ? 0 : n })} className={n <= f.rating ? "text-brand-500" : "text-ink-300"}>★</button>
          ))}
        </div>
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
