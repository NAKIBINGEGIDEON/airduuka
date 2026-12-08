/** Delivery window to Kampala, as dates ("Fri 19 Dec – Sat 27 Dec"), from the usual 10–18 days air cargo. */
export const DELIVERY_MIN_DAYS = 10;
export const DELIVERY_MAX_DAYS = 18;

const fmt = (d: Date, withDay = true) =>
  d.toLocaleDateString("en-GB", { ...(withDay && { weekday: "short" }), day: "numeric", month: "short", timeZone: "Africa/Kampala" });

export function deliveryWindow(now = new Date()) {
  const a = new Date(now.getTime() + DELIVERY_MIN_DAYS * 86_400_000);
  const b = new Date(now.getTime() + DELIVERY_MAX_DAYS * 86_400_000);
  return { from: a, to: b, label: `${fmt(a)} – ${fmt(b)}`, short: `${fmt(a, false)} – ${fmt(b, false)}` };
}

/** Kampala store stock is delivered in 1–2 days. */
export function localWindow(now = new Date()) {
  const a = new Date(now.getTime() + 86_400_000);
  const b = new Date(now.getTime() + 2 * 86_400_000);
  return { label: `${fmt(a)} – ${fmt(b)}`, short: fmt(a, false) === fmt(b, false) ? fmt(a, false) : `${fmt(a, false)} – ${fmt(b, false)}` };
}
