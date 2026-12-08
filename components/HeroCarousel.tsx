"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";

/** Swipeable, auto-sliding banner (scroll-snap, so it works with touch and needs no library). */
export default function HeroCarousel({ slides, interval = 5000 }: { slides: ReactNode[]; interval?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const [i, setI] = useState(0);
  const paused = useRef(false);
  const go = (n: number) => {
    const el = ref.current;
    if (!el) return;
    const k = (n + slides.length) % slides.length;
    el.scrollTo({ left: k * el.clientWidth, behavior: "smooth" });
  };
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const onScroll = () => setI(Math.round(el.scrollLeft / el.clientWidth));
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => el.removeEventListener("scroll", onScroll);
  }, []);
  useEffect(() => {
    if (slides.length < 2) return;
    const t = setInterval(() => !paused.current && document.visibilityState === "visible" && go(i + 1), interval);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [i, slides.length, interval]);
  return (
    <div
      className="relative"
      onPointerEnter={() => (paused.current = true)}
      onPointerLeave={() => (paused.current = false)}
      onTouchStart={() => (paused.current = true)}
      onTouchEnd={() => setTimeout(() => (paused.current = false), 4000)}
    >
      <div ref={ref} className="flex snap-x snap-mandatory overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" aria-roledescription="carousel">
        {slides.map((s, k) => (
          <div key={k} className="w-full shrink-0 snap-start" aria-roledescription="slide" aria-label={`${k + 1} of ${slides.length}`}>{s}</div>
        ))}
      </div>
      {slides.length > 1 && (
        <>
          <button aria-label="Previous" onClick={() => go(i - 1)} className="absolute left-2 top-1/2 hidden md:top-[30%] -translate-y-1/2 rounded-full bg-white/80 px-3 py-2 text-lg shadow md:block">‹</button>
          <button aria-label="Next" onClick={() => go(i + 1)} className="absolute right-2 top-1/2 hidden md:top-[30%] -translate-y-1/2 rounded-full bg-white/80 px-3 py-2 text-lg shadow md:block">›</button>
          <div className="absolute inset-x-0 bottom-2 flex justify-center gap-1.5">
            {slides.map((_, k) => (
              <button key={k} aria-label={`Slide ${k + 1}`} onClick={() => go(k)} className={`h-1.5 rounded-full transition-all ${k === i ? "w-5 bg-white" : "w-1.5 bg-white/50"}`} />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
