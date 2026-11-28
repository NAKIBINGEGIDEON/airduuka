"use client";
import { useState } from "react";

export default function Gallery({ images, alt }: { images: string[]; alt: string }) {
  const [i, setI] = useState(0);
  return (
    <div className="card overflow-hidden">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={images[i]} alt={alt} className="aspect-square w-full bg-ink-100 object-cover" />
      {images.length > 1 && (
        <div className="grid grid-cols-5 gap-2 p-3">
          {images.slice(0, 8).map((src, n) => (
            <button key={src} onClick={() => setI(n)} className={`overflow-hidden rounded-lg ring-2 ${n === i ? "ring-brand-500" : "ring-transparent"}`} aria-label={`Photo ${n + 1}`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={src} alt="" className="aspect-square w-full object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
