"use client";
import { useEffect, useState } from "react";

/** Product photos. Listens for "airduuka:variant-image" so picking a colour shows its photo. Tap to open full screen. */
export default function Gallery({ images, alt }: { images: string[]; alt: string }) {
  const [list, setList] = useState(images);
  const [i, setI] = useState(0);
  const [zoom, setZoom] = useState(false);
  useEffect(() => {
    const on = (e: Event) => {
      const src = (e as CustomEvent<string>).detail;
      if (!src) return;
      setList((cur) => {
        const at = cur.indexOf(src);
        if (at >= 0) {
          setI(at);
          return cur;
        }
        setI(0);
        return [src, ...cur];
      });
    };
    window.addEventListener("airduuka:variant-image", on);
    return () => window.removeEventListener("airduuka:variant-image", on);
  }, []);
  useEffect(() => {
    if (!zoom) return;
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") setZoom(false);
      if (e.key === "ArrowRight") setI((n) => (n + 1) % list.length);
      if (e.key === "ArrowLeft") setI((n) => (n - 1 + list.length) % list.length);
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [zoom, list.length]);
  const thumbs = list.slice(0, 10);
  return (
    <div className="flex flex-col-reverse gap-2 lg:flex-row lg:items-start">
      {list.length > 1 && (
        <div className="flex gap-2 overflow-x-auto [scrollbar-width:none] lg:max-h-[520px] lg:w-14 lg:flex-col lg:overflow-y-auto">
          {thumbs.map((src, n) => (
            <button key={src} onMouseEnter={() => setI(n)} onClick={() => setI(n)} className={`w-14 shrink-0 overflow-hidden rounded-md ring-2 ${n === i ? "ring-brand-500" : "ring-ink-100 hover:ring-ink-300"}`} aria-label={`Photo ${n + 1}`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={src} alt="" className="aspect-square w-full bg-white object-cover" />
            </button>
          ))}
        </div>
      )}
      <div className="relative flex-1">
        <button className="relative block w-full cursor-zoom-in overflow-hidden rounded-lg bg-white" onClick={() => setZoom(true)} aria-label="View full size">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={list[i]} alt={alt} className="aspect-square w-full object-contain" />
        </button>
        <span className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full bg-ink-900/70 px-3 py-1 text-xs text-white">🔍 Click to see full view</span>
        {list.length > 1 && (
          <div className="absolute right-3 top-3 rounded-full bg-white/90 px-2 py-0.5 text-[11px] font-semibold text-ink-700 shadow lg:hidden">{i + 1} / {list.length}</div>
        )}
      </div>
      {zoom && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/90" onClick={() => setZoom(false)}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={list[i]} alt={alt} className="max-h-[92vh] max-w-[96vw] object-contain" />
          <button className="absolute right-4 top-4 text-3xl text-white" aria-label="Close">✕</button>
          {list.length > 1 && (
            <>
              <button className="absolute left-2 top-1/2 -translate-y-1/2 rounded-full bg-white/15 px-4 py-3 text-2xl text-white" onClick={(e) => { e.stopPropagation(); setI((i - 1 + list.length) % list.length); }} aria-label="Previous">‹</button>
              <button className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full bg-white/15 px-4 py-3 text-2xl text-white" onClick={(e) => { e.stopPropagation(); setI((i + 1) % list.length); }} aria-label="Next">›</button>
            </>
          )}
        </div>
      )}
    </div>
  );
}
