import { cookies, headers } from "next/headers";
import { COUNTRY_TO_CURRENCY, CURRENCIES } from "./config";
import { getRates } from "./fx";
import { getDict } from "./i18n";

export async function getPrefs() {
  const c = await cookies();
  const h = await headers();
  const country = h.get("x-vercel-ip-country") || h.get("cf-ipcountry") || "UG";
  const cur = c.get("cur")?.value;
  const currency = CURRENCIES.some((x) => x.code === cur) ? cur! : COUNTRY_TO_CURRENCY[country] || "UGX";
  const locale = c.get("lang")?.value || "en";
  const rates = await getRates();
  return { currency, locale, rates, d: getDict(locale), country };
}
