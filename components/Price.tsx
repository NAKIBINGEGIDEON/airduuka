/** Shop-style price: small currency code, big whole number, small cents. Takes the text from formatMoney. */
export default function Price({ text, size = "md", className = "" }: { text: string; size?: "sm" | "md" | "lg" | "xl"; className?: string }) {
  const m = text.match(/^([^\d]*?)\s*([\d,]+)(?:\.(\d+))?\s*(.*)$/);
  const big = { sm: "text-lg", md: "text-[22px]", lg: "text-3xl", xl: "text-4xl" }[size];
  const small = { sm: "text-[10px]", md: "text-[11px]", lg: "text-sm", xl: "text-base" }[size];
  if (!m) return <span className={`${big} font-bold ${className}`}>{text}</span>;
  const [, cur, whole, cents, tail] = m;
  return (
    <span className={`inline-flex items-start font-bold leading-none text-ink-900 ${className}`} aria-label={text}>
      <span className={`mr-1 mt-[0.15em] font-semibold ${small}`}>{(cur || tail).trim()}</span>
      <span className={big}>{whole}</span>
      {cents && <span className={`mt-[0.15em] ${small}`}>{cents}</span>}
    </span>
  );
}

export function Stars({ avg, count, href, size = "sm" }: { avg: number; count: number; href?: string; size?: "sm" | "md" }) {
  const full = Math.round(avg);
  const s = (
    <span className={`inline-flex items-center gap-1 ${size === "md" ? "text-sm" : "text-xs"}`}>
      <span className="font-semibold text-ink-700">{avg.toFixed(1)}</span>
      <span className="tracking-[-1px] text-amber-500" aria-label={`${avg.toFixed(1)} out of 5 stars`}>
        {[1, 2, 3, 4, 5].map((n) => (n <= full ? "★" : "☆")).join("")}
      </span>
      <span className="text-brand-600">({count})</span>
    </span>
  );
  return href ? <a href={href} className="hover:underline">{s}</a> : s;
}
