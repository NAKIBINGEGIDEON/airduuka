"use client";
import { useState } from "react";

export default function ReviewForm({ orderId, productId, title }: { orderId: string; productId: string; title: string }) {
  const [rating, setRating] = useState(0);
  const [text, setText] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "done" | string>("idle");
  if (state === "done") return <p className="text-sm text-leaf-600">✓ Thank you! Your review of {title} is live.</p>;
  return (
    <form
      className="space-y-2"
      onSubmit={async (e) => {
        e.preventDefault();
        setState("sending");
        const r = await fetch("/api/reviews", { method: "POST", body: JSON.stringify({ orderId, productId, rating, text }) });
        setState(r.ok ? "done" : (await r.json()).error ?? "Something went wrong");
      }}
    >
      <div className="text-sm font-medium">{title}</div>
      <div className="flex gap-1 text-2xl" role="radiogroup" aria-label="Rating">
        {[1, 2, 3, 4, 5].map((n) => (
          <button type="button" key={n} aria-label={`${n} stars`} onClick={() => setRating(n)} className={n <= rating ? "text-brand-500" : "text-ink-300"}>★</button>
        ))}
      </div>
      <textarea className="input min-h-20" placeholder="How is it? Quality, size, delivery…" value={text} onChange={(e) => setText(e.target.value)} />
      <button className="btn-primary" disabled={!rating || state === "sending"}>Post review</button>
      {state !== "idle" && state !== "sending" && <p className="text-sm text-red-500">{state}</p>}
    </form>
  );
}
