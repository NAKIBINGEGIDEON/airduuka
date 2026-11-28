import { translateListing } from "./translate";
import { slugify, uid } from "./db";
import { processImages } from "./images";
import type { Platform, Product } from "./types";

/**
 * Taobao, Tmall, 1688 and Pinduoduo do not offer open public APIs to foreign sellers.
 * Real-world shops use a paid data provider (TMAPI, Onebound, OTCommerce/OTAPI, RapidAPI "Taobao Advanced" ...).
 * Set IMPORT_API_BASE + IMPORT_API_KEY and adapt mapProviderItem() to the provider you choose.
 */
const BASE = process.env.IMPORT_API_BASE;
const KEY = process.env.IMPORT_API_KEY;

/** The Taobao / Pinduoduo apps share text like "【淘宝】… https://m.tb.cn/h.abc … 「Title」". Pull the link out of it. */
export function extractUrl(text: string) {
  return text.match(/https?:\/\/[^\s，。」』]+/)?.[0] ?? text.trim();
}

export function detectPlatform(url: string): Platform {
  if (/pinduoduo|yangkeduo|pdd/i.test(url)) return "pinduoduo";
  if (/1688\.com/i.test(url)) return "1688";
  if (/taobao|tmall|tb\.cn/i.test(url)) return "taobao";
  return "manual";
}

export function extractItemId(url: string) {
  return url.match(/[?&](?:id|goods_id|offerId)=(\d+)/)?.[1] ?? url.match(/offer\/(\d+)/)?.[1] ?? url.match(/(\d{8,})/)?.[1];
}

interface RawItem {
  title: string; // Chinese
  description: string;
  priceCNY: number;
  images: string[];
  weightKg?: number;
  skus?: { name: string; priceCNY: number }[];
}

/** Map your provider's JSON into RawItem. Default handles the most common field names. */
function mapProviderItem(json: Record<string, unknown>): RawItem {
  const d = (json.data ?? json.item ?? json.result ?? json) as Record<string, unknown>;
  const pick = <T>(...keys: string[]) => keys.map((k) => d[k]).find((v) => v !== undefined) as T | undefined;
  const images = (pick<string[]>("images", "item_imgs", "main_imgs", "pic_urls") ?? []).map((x: unknown) =>
    typeof x === "string" ? x : String((x as Record<string, unknown>).url ?? ""),
  );
  const price = Number(pick<string | number>("price", "promotion_price", "min_price", "sale_price") ?? 0);
  const skus = (pick<Record<string, unknown>[]>("skus", "sku_list") ?? []).slice(0, 12).map((s) => ({
    name: String(s.name ?? s.props_name ?? s.spec ?? "Option"),
    priceCNY: Number(s.price ?? s.sale_price ?? price),
  }));
  return {
    title: String(pick("title", "name", "goods_name") ?? ""),
    description: String(pick("desc_short", "description", "goods_desc", "subtitle") ?? "").replace(/<[^>]+>/g, " ").slice(0, 1500),
    priceCNY: price,
    images: images.filter(Boolean).map((u) => (u.startsWith("//") ? "https:" + u : u)),
    weightKg: Number(pick("weight") ?? 0) || undefined,
    skus,
  };
}

async function fetchFromProvider(platform: Platform, url: string): Promise<RawItem | null> {
  if (!BASE || !KEY) return null;
  const res = await fetch(`${BASE.replace(/\/$/, "")}/${platform}/item?url=${encodeURIComponent(url)}`, {
    headers: { Authorization: `Bearer ${KEY}`, "x-api-key": KEY },
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Import provider returned ${res.status}`);
  return mapProviderItem((await res.json()) as Record<string, unknown>);
}

export interface ImportInput {
  url?: string;
  // Manual import (when no provider is configured, or for items found in WeChat/1688 chats)
  zhTitle?: string;
  zhDescription?: string;
  priceCNY?: number;
  images?: string[];
  uploads?: string[]; // photos uploaded from the phone (data URLs)
  colours?: string[]; // when given, photo N becomes the picture of colour N
  sizes?: string[];
  weightKg?: number;
  category?: string;
}

export async function importProduct(input: ImportInput): Promise<Product> {
  if (input.url) input = { ...input, url: extractUrl(input.url) };
  const platform = input.url ? detectPlatform(input.url) : "manual";
  let raw: RawItem | null = null;
  if (input.url && platform !== "manual") raw = await fetchFromProvider(platform, input.url);
  if (!raw) {
    if (!input.zhTitle || !input.priceCNY) {
      throw new Error(
        BASE ? "Provider returned nothing. Fill in the title and price manually." : "No import provider configured yet (IMPORT_API_BASE). Paste the title, price and image links manually below.",
      );
    }
    raw = { title: input.zhTitle, description: input.zhDescription ?? "", priceCNY: input.priceCNY, images: input.images ?? [], weightKg: input.weightKg };
  }
  const images = await processImages([...(input.images ?? []), ...raw.images.filter((u) => !(input.images ?? []).includes(u))], input.uploads ?? []);
  const tr = await translateListing(raw.title, raw.description);
  const now = new Date().toISOString();
  const id = uid("p_");
  return {
    id,
    slug: slugify(tr.title.en) + "-" + id.slice(-4),
    title: tr.title,
    description: tr.description,
    category: input.category || tr.category || "home",
    images: images.length ? images : ["/products/backpack.svg"],
    originPriceCNY: raw.priceCNY,
    weightKg: input.weightKg ?? raw.weightKg ?? 0.5,
    variants: input.colours?.length
      ? input.colours.map((c, i) => ({ id: `c${i}`, name: { en: c }, originPriceCNY: raw!.priceCNY, image: images[i] }))
      : (raw.skus ?? []).map((s, i) => ({ id: `v${i}`, name: { en: s.name, zh: s.name }, originPriceCNY: s.priceCNY })),
    sizes: input.sizes?.length ? input.sizes : undefined,
    source: { platform, url: input.url, itemId: input.url ? extractItemId(input.url) : undefined, lastSyncedAt: now },
    stock: "in_stock",
    createdAt: now,
    updatedAt: now,
  };
}

/** Re-fetch origin price from the provider (used by the daily cron to keep prices in sync). */
export async function refreshOriginPrice(p: Product): Promise<number | null> {
  if (!p.source.url || p.source.platform === "manual") return null;
  try {
    const raw = await fetchFromProvider(p.source.platform, p.source.url);
    return raw?.priceCNY || null;
  } catch {
    return null;
  }
}
