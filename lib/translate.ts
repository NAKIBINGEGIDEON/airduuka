import { aiTranslateProduct } from "./ai";
import type { LocalizedText } from "./types";

const GKEY = process.env.GOOGLE_TRANSLATE_API_KEY;

async function google(texts: string[], target: string): Promise<string[] | null> {
  if (!GKEY) return null;
  try {
    const res = await fetch(`https://translation.googleapis.com/language/translate/v2?key=${GKEY}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ q: texts, target, format: "text" }),
    });
    const json = (await res.json()) as { data?: { translations: { translatedText: string }[] } };
    return json.data?.translations.map((t) => t.translatedText) ?? null;
  } catch {
    return null;
  }
}

/**
 * Translate a Chinese listing to English, Luganda and Swahili.
 * Order of preference: Claude (also cleans up spammy titles) -> Google Translate -> keep original.
 */
export async function translateListing(zhTitle: string, zhDesc: string): Promise<{ title: LocalizedText; description: LocalizedText; category?: string }> {
  const ai = await aiTranslateProduct(zhTitle, zhDesc);
  if (ai?.title?.en) {
    return { title: { ...ai.title, en: ai.title.en, zh: zhTitle }, description: { ...ai.description, en: ai.description?.en ?? "", zh: zhDesc }, category: ai.category };
  }
  const [en, lg, sw] = await Promise.all([google([zhTitle, zhDesc], "en"), google([zhTitle, zhDesc], "lg"), google([zhTitle, zhDesc], "sw")]);
  if (en) {
    return {
      title: { en: en[0], lg: lg?.[0], sw: sw?.[0], zh: zhTitle },
      description: { en: en[1], lg: lg?.[1], sw: sw?.[1], zh: zhDesc },
    };
  }
  return { title: { en: zhTitle, zh: zhTitle }, description: { en: zhDesc, zh: zhDesc } };
}

export function t(text: LocalizedText | undefined, locale: string) {
  if (!text) return "";
  return (text as unknown as Record<string, string | undefined>)[locale] || text.en;
}
