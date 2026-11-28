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
  return (
    <div className="card overflow-hidden">
      <button className="relative block w-full cursor-zoom-in" onClick={() => setZoom(true)} aria-label="View full size">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={list[i]} alt={alt} className="aspect-square w-full bg-white object-contain" />
        <span className="absolute bottom-3 right-3 rounded-full bg-ink-900/70 px-3 py-1 text-xs text-white">🔍 Tap to zoom</span>
      </button>
      {list.length > 1 && (
        <div className="grid grid-cols-5 gap-2 p-3">
          {list.slice(0, 10).map((src, n) => (
            <button key={src} onClick={() => setI(n)} className={`overflow-hidden rounded-lg ring-2 ${n === i ? "ring-brand-500" : "ring-transparent"}`} aria-label={`Photo ${n + 1}`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={src} alt="" className="aspect-square w-full bg-white object-cover" />
            </button>
          ))}
        </div>
      )}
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
