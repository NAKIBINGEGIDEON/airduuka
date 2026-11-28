"use client";
import { useEffect, useState } from "react";

export default function Countdown({ to }: { to: string }) {
  const [left, setLeft] = useState<number | null>(null);
  useEffect(() => {
    const tick = () => setLeft(Math.max(0, new Date(to).getTime() - Date.now()));
    tick();
    const t = setInterval(tick, 1000);
    return () => clearInterval(t);
  }, [to]);
  if (left === null) return null;
  if (left === 0) return <span>Christmas delivery cut-off has passed – New Year gifts still welcome!</span>;
  const d = Math.floor(left / 86_400_000), h = Math.floor(left / 3_600_000) % 24, m = Math.floor(left / 60_000) % 60, s = Math.floor(left / 1000) % 60;
  return (
    <span className="inline-flex gap-1.5 font-mono">
      {[[d, "d"], [h, "h"], [m, "m"], [s, "s"]].map(([v, l]) => (
        <span key={l as string} className="rounded-md bg-white/15 px-2 py-1 text-white">{String(v).padStart(2, "0")}{l}</span>
      ))}
    </span>
  );
}
