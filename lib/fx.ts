import { CURRENCIES } from "./config";

/** Rates expressed as: 1 UGX = rate[code] units of that currency. Plus CNY->UGX. */
export interface FxRates {
  cnyToUgx: number;
  fromUgx: Record<string, number>;
  updatedAt: string;
  source: "live" | "fallback";
}

// Approximate fallback rates, used only if the live API can't be reached.
const FALLBACK: FxRates = {
  cnyToUgx: 515,
  fromUgx: { UGX: 1, KES: 0.035, TZS: 0.7, RWF: 0.39, SSP: 1.2, CDF: 0.77, USD: 0.00027, EUR: 0.00025, GBP: 0.00021 },
  updatedAt: "2026-11-01T00:00:00Z",
  source: "fallback",
};

let cache: { at: number; rates: FxRates } | null = null;
const TTL = 1000 * 60 * 60 * 6; // refresh every 6 hours

/** Free, no-key API (open.er-api.com). Swap for a paid provider if you need SLA. */
export async function getRates(): Promise<FxRates> {
  if (cache && Date.now() - cache.at < TTL) return cache.rates;
  try {
    const res = await fetch("https://open.er-api.com/v6/latest/UGX", { next: { revalidate: 21600 }, signal: AbortSignal.timeout(4000) });
    if (!res.ok) throw new Error(String(res.status));
    const json = (await res.json()) as { rates: Record<string, number> };
    const fromUgx: Record<string, number> = {};
    for (const c of CURRENCIES) fromUgx[c.code] = json.rates[c.code] ?? FALLBACK.fromUgx[c.code];
    const cnyPerUgx = json.rates["CNY"];
    const rates: FxRates = { cnyToUgx: cnyPerUgx ? 1 / cnyPerUgx : FALLBACK.cnyToUgx, fromUgx, updatedAt: new Date().toISOString(), source: "live" };
    cache = { at: Date.now(), rates };
    return rates;
  } catch {
    cache = { at: Date.now() - TTL + 1000 * 60 * 5, rates: FALLBACK }; // retry in 5 min
    return FALLBACK;
  }
}

export function formatMoney(amountUgx: number, code: string, rates: Pick<FxRates, "fromUgx">) {
  const cur = CURRENCIES.find((c) => c.code === code) ?? CURRENCIES[0];
  const value = amountUgx * (rates.fromUgx[cur.code] ?? 1);
  const rounded = cur.decimals === 0 ? Math.round(value / 10) * 10 : value;
  return new Intl.NumberFormat("en-UG", { style: "currency", currency: cur.code, maximumFractionDigits: cur.decimals, minimumFractionDigits: cur.decimals }).format(cur.decimals === 0 ? (cur.code === "UGX" ? Math.round(amountUgx) : rounded) : rounded);
}
