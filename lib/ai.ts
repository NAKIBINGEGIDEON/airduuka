import Anthropic from "@anthropic-ai/sdk";
import { config } from "./config";
import type { Product } from "./types";

const MODEL = "claude-opus-5-5";
export const aiEnabled = Boolean(process.env.ANTHROPIC_API_KEY);
const client = aiEnabled ? new Anthropic() : null;

const BRAND_VOICE = `You write marketing copy for ${config.siteName}, an online shop that buys products from Chinese marketplaces (Taobao, Pinduoduo, 1688) and delivers them to customers in Uganda by air cargo in ${config.deliveryDays}.
Customers pay in Uganda Shillings with MTN Mobile Money, Airtel Money or card, and can "book" an item with a ${config.bookingDepositPercent}% deposit.
Voice: warm, confident, Kampala-street-smart, never pushy. Use simple English that a Ugandan shopper on a phone understands. Light Ugandan flavour is welcome ("Nyabo", "Ssebo", "Tugende!") but don't overdo it. Never invent discounts, guarantees or facts that aren't given.`;

/** Low-effort single call that returns text. Returns null when AI is not configured or fails. */
async function ask(prompt: string, maxTokens = 2000, images: { mediaType: string; data: string }[] = []): Promise<string | null> {
  if (!client) return null;
  try {
    const res = await client.beta.messages.create({
      model: MODEL,
      max_tokens: maxTokens,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      output_config: { effort: "low" },
      system: BRAND_VOICE,
      messages: [
        {
          role: "user",
          content: [
            ...images.map((im) => ({ type: "image" as const, source: { type: "base64" as const, media_type: im.mediaType as "image/jpeg", data: im.data } })),
            { type: "text" as const, text: prompt },
          ],
        },
      ],
    });
    if (res.stop_reason === "refusal") return null;
    return res.content.map((b) => (b.type === "text" ? b.text : "")).join("").trim();
  } catch (err) {
    console.error("[ai]", err instanceof Anthropic.APIError ? `${err.status} ${err.message}` : err);
    return null;
  }
}

function parseJson<T>(text: string | null): T | null {
  if (!text) return null;
  const m = text.match(/\{[\s\S]*\}|\[[\s\S]*\]/);
  try {
    return m ? (JSON.parse(m[0]) as T) : null;
  } catch {
    return null;
  }
}

/** Translate Chinese product text into English, Luganda and Swahili and clean it up for Ugandan shoppers. */
export async function aiTranslateProduct(zhTitle: string, zhDescription: string, options: string[] = []) {
  const out = await ask(
    `Translate this Chinese marketplace listing for Ugandan shoppers. Rewrite the title so it is short (max 70 chars), clear and free of keyword spam. Write a 2-3 sentence description with the key specs.
Return ONLY JSON: {"title":{"en":"","lg":"","sw":""},"description":{"en":"","lg":"","sw":""},"category":"one of phones|fashion|shoes|home|beauty|electronics|kids|business","options":[]}
lg = Luganda, sw = Swahili. "options": the OPTIONS below translated to short English, same order and count (keep sizes/numbers as they are).

TITLE: ${zhTitle}
DESCRIPTION: ${zhDescription}
OPTIONS: ${JSON.stringify(options)}`,
  );
  return parseJson<{ title: Record<string, string>; description: Record<string, string>; category: string; options?: string[] }>(out);
}

export interface ReadListing {
  zhTitle: string;
  zhDescription: string;
  priceCNY: number | null;
  colours: string[]; // "Pink" or "Pink ¥45" when that colour costs more
  sizes: string[];
  weightKg: number | null;
  notes: string;
}

/**
 * Read a Taobao / Pinduoduo / 1688 listing from phone screenshots and/or the page text the browser button sends.
 * The seller checks the result on the import form before anything is published.
 */
export async function aiReadListing(screens: string[], pageText = ""): Promise<ReadListing | null> {
  const images = screens
    .map((d) => d.match(/^data:(image\/(?:jpeg|png|webp|gif));base64,(.+)$/))
    .filter((m): m is RegExpMatchArray => Boolean(m))
    .slice(0, 4)
    .map((m) => ({ mediaType: m[1], data: m[2] }));
  if (!images.length && !pageText.trim()) return null;
  const out = await ask(
    `These are ${images.length ? "screenshots" : "the text"} of ONE product listing on a Chinese marketplace (Taobao, Tmall, Pinduoduo or 1688). Read it for a reseller who will buy 1 unit.
- zhTitle: the product title exactly as written (Chinese is fine).
- zhDescription: the key specs you can see (material, capacity, size chart, what's in the box), short, Chinese or English.
- priceCNY: what the reseller actually pays for 1 unit in yuan. Pinduoduo: the group-buy price (拼单价 / 券后价 for 1 item), not the single-buy price. Taobao/Tmall: the current price after shop discount (到手价/券后价) if shown, else the main price. Ignore crossed-out prices, deposits, "from" prices of bundles and coupons that need a minimum spend. If options cost different amounts, give the cheapest. null if you can't see a price.
- colours: the colour / style options (颜色分类 / 款式). Translate to short English names. If an option costs more than priceCNY, add its price like "Pink ¥45".
- sizes: the size options (尺码 / 尺寸), as written.
- weightKg: product weight in kg if stated, else null.
- notes: anything the reseller should double-check (e.g. "price shown is for a 2-pack", "logo of another brand visible"), or "".
Return ONLY JSON: {"zhTitle":"","zhDescription":"","priceCNY":0,"colours":[],"sizes":[],"weightKg":null,"notes":""}${pageText ? `\n\nPAGE TEXT:\n${pageText.slice(0, 4000)}` : ""}`,
    1500,
    images,
  );
  const r = parseJson<ReadListing>(out);
  if (!r) return null;
  return {
    zhTitle: String(r.zhTitle ?? ""),
    zhDescription: String(r.zhDescription ?? ""),
    priceCNY: Number(r.priceCNY) > 0 ? Number(r.priceCNY) : null,
    colours: Array.isArray(r.colours) ? r.colours.map(String).slice(0, 20) : [],
    sizes: Array.isArray(r.sizes) ? r.sizes.map(String).slice(0, 30) : [],
    weightKg: Number(r.weightKg) > 0 ? Number(r.weightKg) : null,
    notes: String(r.notes ?? ""),
  };
}

export interface Captions {
  facebook: string;
  instagram: string;
  whatsapp: string;
  tiktok: string;
  hashtags: string[];
}

/** Platform-specific captions for a new product. Falls back to a template when AI is off. */
export async function aiCaptions(p: Product, priceText: string, url: string): Promise<Captions> {
  const out = await ask(
    `Write social media posts announcing this new product. Price: ${priceText} (delivery to Uganda charged separately). Link: ${url}
Product: ${p.title.en}
Details: ${p.description.en}
Return ONLY JSON: {"facebook":"","instagram":"","whatsapp":"","tiktok":"","hashtags":[]}
- facebook: 2-4 short lines + link + call to action (order / book with Mobile Money)
- instagram: catchy, emojis ok, no link in text (say "link in bio"), end with hashtags
- whatsapp: very short, 2 lines + link
- tiktok: hook line for a short video caption, max 150 chars
- hashtags: 6-10, mix of #Kampala #Uganda #UgandaShopping style tags and product tags`,
    1500,
  );
  const parsed = parseJson<Captions>(out);
  if (parsed?.facebook) return parsed;
  const tags = ["#Airduuka", "#Kampala", "#Uganda", "#UgandaShopping", "#MobileMoney", `#${p.category}`];
  return {
    facebook: `🆕 NEW at ${config.siteName}: ${p.title.en}\n💰 ${priceText}\n✈️ Delivered to Uganda in ${config.deliveryDays}. Pay or book with MTN / Airtel Mobile Money.\n👉 ${url}`,
    instagram: `🆕 ${p.title.en} ✨\n💰 ${priceText}\n✈️ China ➜ Kampala in ${config.deliveryDays}\n📲 Pay with Mobile Money — link in bio\n\n${tags.join(" ")}`,
    whatsapp: `🆕 ${p.title.en} — ${priceText}\nOrder or book now 👉 ${url}`,
    tiktok: `This just landed on ${config.siteName} 😱 ${p.title.en} for ${priceText} 🇺🇬`,
    hashtags: tags,
  };
}

export interface Campaign {
  name: string;
  idea: string;
  channel: string;
  when: string;
  post: string;
}

/** Ideas + ready-to-post promo content for the site itself, based on what's in the catalogue. */
export async function aiCampaigns(products: Product[], season: string): Promise<{ campaigns: Campaign[]; tips: string[] } | null> {
  const catalog = products.slice(0, 30).map((p) => `- ${p.title.en} (${p.category})`).join("\n");
  const out = await ask(
    `It is ${season}. Suggest 5 marketing campaigns to grow ${config.siteName} in Uganda this month, using products from the catalogue below. Think about Ugandan paydays, school terms, holidays (Christmas, Martyrs Day, Independence Day 9 Oct, Eid), weddings/introductions (kwanjula), boda-boda riders, small traders who resell, and WhatsApp-status culture.
For each give a ready-to-paste post. Then give 5 short growth tips (referrals, influencers, reseller programme, etc.).
Return ONLY JSON: {"campaigns":[{"name":"","idea":"","channel":"","when":"","post":""}],"tips":[""]}

CATALOGUE:
${catalog}`,
    4000,
  );
  return parseJson(out);
}
