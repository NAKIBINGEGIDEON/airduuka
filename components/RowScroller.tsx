"use client";
import { useRef, type ReactNode } from "react";

/** Swipeable row with ‹ › buttons on desktop. */
export default function RowScroller({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const go = (dir: number) => ref.current?.scrollBy({ left: dir * ref.current.clientWidth * 0.85, behavior: "smooth" });
  const btn = "absolute top-[38%] z-10 hidden h-20 w-10 -translate-y-1/2 place-items-center rounded bg-white/95 text-2xl text-ink-900 shadow-md ring-1 ring-ink-100 hover:bg-white md:group-hover/row:grid";
  return (
    <div className="group/row relative">
      <div ref={ref} className="-mx-3 mt-2 flex snap-x gap-3 overflow-x-auto px-3 pb-1 [scrollbar-width:none] md:mx-0 md:gap-4 md:px-0 [&::-webkit-scrollbar]:hidden">{children}</div>
      <button type="button" aria-label="Scroll left" onClick={() => go(-1)} className={`${btn} left-0`}>‹</button>
      <button type="button" aria-label="Scroll right" onClick={() => go(1)} className={`${btn} right-0`}>›</button>
    </div>
  );
}
