// Lightweight CSS snowfall. Hidden for people who prefer reduced motion.
export default function Snow() {
  const flakes = Array.from({ length: 28 }, (_, i) => i);
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden motion-reduce:hidden">
      {flakes.map((i) => (
        <span
          key={i}
          className="snowflake absolute top-[-10px] select-none text-white/80"
          style={{ left: `${(i * 37) % 100}%`, fontSize: `${8 + ((i * 7) % 12)}px`, animationDuration: `${7 + ((i * 13) % 9)}s`, animationDelay: `${-((i * 11) % 14)}s` }}
        >
          ❄
        </span>
      ))}
    </div>
  );
}
