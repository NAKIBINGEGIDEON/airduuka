import { aiCaptions, type Captions } from "./ai";
import { config } from "./config";
import { get, list, upsert, uid } from "./db";
import { formatMoney, getRates } from "./fx";
import { unitPriceUGX } from "./pricing";
import type { Product, SocialPost } from "./types";

const env = process.env;
const GRAPH = "https://graph.facebook.com/v21.0";
const abs = (u: string) => (u.startsWith("http") ? u : config.siteUrl + u);

type Channel = SocialPost["channel"];
type Result = { status: SocialPost["status"]; externalId?: string; error?: string };

async function postJson(url: string, body: unknown, headers: Record<string, string> = {}) {
  const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json", ...headers }, body: JSON.stringify(body) });
  const json = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  if (!res.ok) throw new Error(JSON.stringify(json).slice(0, 300));
  return json;
}

const channels: Record<Channel, { enabled: () => boolean; send: (p: Product, c: Captions, url: string) => Promise<Result> }> = {
  facebook: {
    enabled: () => Boolean(env.META_PAGE_ID && env.META_PAGE_ACCESS_TOKEN),
    send: async (p, c) => {
      const j = await postJson(`${GRAPH}/${env.META_PAGE_ID}/photos`, { url: abs(p.images[0]), caption: c.facebook, access_token: env.META_PAGE_ACCESS_TOKEN });
      return { status: "posted", externalId: String(j.post_id ?? j.id) };
    },
  },
  instagram: {
    enabled: () => Boolean(env.META_IG_USER_ID && env.META_PAGE_ACCESS_TOKEN),
    send: async (p, c) => {
      const media = await postJson(`${GRAPH}/${env.META_IG_USER_ID}/media`, { image_url: abs(p.images[0]), caption: c.instagram, access_token: env.META_PAGE_ACCESS_TOKEN });
      const pub = await postJson(`${GRAPH}/${env.META_IG_USER_ID}/media_publish`, { creation_id: media.id, access_token: env.META_PAGE_ACCESS_TOKEN });
      return { status: "posted", externalId: String(pub.id) };
    },
  },
  whatsapp: {
    // WhatsApp Channels have no posting API, so we message customers who opted in on the website.
    enabled: () => Boolean(env.WHATSAPP_PHONE_NUMBER_ID && env.WHATSAPP_ACCESS_TOKEN),
    send: async (p, c, url) => {
      const subs = (await list("subscribers")).filter((s) => s.channel === "whatsapp");
      let sent = 0;
      for (const s of subs) {
        await postJson(
          `${GRAPH}/${env.WHATSAPP_PHONE_NUMBER_ID}/messages`,
          {
            messaging_product: "whatsapp",
            to: s.contact,
            type: "template",
            template: {
              name: env.WHATSAPP_TEMPLATE_NAME || "new_product",
              language: { code: "en" },
              components: [
                { type: "header", parameters: [{ type: "image", image: { link: abs(p.images[0]) } }] },
                { type: "body", parameters: [{ type: "text", text: c.whatsapp.slice(0, 900) }, { type: "text", text: url }] },
              ],
            },
          },
          { Authorization: `Bearer ${env.WHATSAPP_ACCESS_TOKEN}` },
        );
        sent++;
      }
      return { status: "posted", externalId: `${sent} subscribers` };
    },
  },
  tiktok: {
    enabled: () => Boolean(env.TIKTOK_ACCESS_TOKEN),
    send: async (p, c) => {
      const j = await postJson(
        "https://open.tiktokapis.com/v2/post/publish/content/init/",
        {
          post_info: { title: c.tiktok.slice(0, 90), description: `${c.tiktok}\n${c.hashtags.join(" ")}`, privacy_level: "PUBLIC_TO_EVERYONE", auto_add_music: true },
          source_info: { source: "PULL_FROM_URL", photo_cover_index: 0, photo_images: p.images.slice(0, 5).map(abs) },
          post_mode: "DIRECT_POST",
          media_type: "PHOTO",
        },
        { Authorization: `Bearer ${env.TIKTOK_ACCESS_TOKEN}` },
      );
      return { status: "posted", externalId: String((j.data as Record<string, unknown>)?.publish_id ?? "") };
    },
  },
  telegram: {
    enabled: () => Boolean(env.TELEGRAM_BOT_TOKEN && env.TELEGRAM_CHANNEL_ID),
    send: async (p, c) => {
      const j = await postJson(`https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/sendPhoto`, { chat_id: env.TELEGRAM_CHANNEL_ID, photo: abs(p.images[0]), caption: c.facebook });
      return { status: "posted", externalId: String((j.result as Record<string, unknown>)?.message_id ?? "") };
    },
  },
};

export function socialStatus() {
  return (Object.keys(channels) as Channel[]).map((ch) => ({ channel: ch, connected: channels[ch].enabled() }));
}

/** Push one product to every social channel. Channels without keys are logged as "simulated" so you can preview the captions. */
export async function publishProduct(productId: string) {
  const p = await get("products", productId);
  if (!p) throw new Error("Product not found");
  const rates = await getRates();
  const priceText = formatMoney(unitPriceUGX(p, rates), "UGX", rates);
  const url = `${config.siteUrl}/products/${p.slug}`;
  const captions = await aiCaptions(p, priceText, url);
  const results: SocialPost[] = [];
  for (const ch of Object.keys(channels) as Channel[]) {
    const def = channels[ch];
    const message = ch === "instagram" ? captions.instagram : ch === "whatsapp" ? captions.whatsapp : ch === "tiktok" ? captions.tiktok : captions.facebook;
    let r: Result;
    if (!def.enabled()) r = { status: "simulated" };
    else {
      try {
        r = await def.send(p, captions, url);
      } catch (e) {
        r = { status: "failed", error: e instanceof Error ? e.message : String(e) };
      }
    }
    const post: SocialPost = { id: uid("s_"), productId: p.id, channel: ch, message, createdAt: new Date().toISOString(), ...r };
    await upsert("social_posts", post);
    results.push(post);
  }
  // Also announce on the on-site community feed
  await upsert("community_posts", {
    id: uid("c_"),
    author: config.siteName,
    text: `🆕 Just arrived: ${p.title.en} — ${priceText}. ${captions.tiktok}`,
    productId: p.id,
    likes: 0,
    kind: "new_arrival",
    createdAt: new Date().toISOString(),
  });
  await upsert("products", { ...p, socialPostedAt: new Date().toISOString() });
  return { captions, results };
}

/** Called by the cron: posts any product that hasn't been pushed yet. */
export async function publishPending(limit = 5) {
  const pending = (await list("products")).filter((p) => !p.socialPostedAt).slice(0, limit);
  const done = [];
  for (const p of pending) done.push(await publishProduct(p.id));
  return done.length;
}
