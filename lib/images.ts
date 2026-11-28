import { uid } from "./db";

/**
 * Product photos are stored on Airduuka's own storage (Supabase Storage, public bucket "product-images")
 * so they never break when a Taobao/Pinduoduo listing changes, load fast in Uganda, and are accepted by
 * Instagram/TikTok (which need a public JPG/PNG URL).
 * Without Supabase, uploads are kept inline (data URL) and remote links are used as-is.
 */
const SUPA_URL = process.env.SUPABASE_URL;
const SUPA_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const BUCKET = "product-images";
const storageReady = Boolean(SUPA_URL && SUPA_KEY);

/** Turn Taobao/Tmall/1688 thumbnail links into the full-size image and fix protocol-less links. */
export function normalizeImageUrl(u: string) {
  let s = u.trim();
  if (s.startsWith("//")) s = "https:" + s;
  // alicdn thumbnails look like ..._60x60q90.jpg or .jpg_400x400.jpg_.webp
  s = s.replace(/(\.(?:jpe?g|png|webp))_\d+x\d+[^/]*$/i, "$1").replace(/_\d+x\d+q?\d*\.(?:jpe?g|png|webp)$/i, "");
  return s;
}

async function upload(bytes: ArrayBuffer, contentType: string) {
  const ext = contentType.includes("png") ? "png" : contentType.includes("webp") ? "webp" : "jpg";
  const path = `${new Date().toISOString().slice(0, 7)}/${uid("img_")}.${ext}`;
  const res = await fetch(`${SUPA_URL}/storage/v1/object/${BUCKET}/${path}`, {
    method: "POST",
    headers: { Authorization: `Bearer ${SUPA_KEY}`, apikey: SUPA_KEY!, "Content-Type": contentType, "x-upsert": "true" },
    body: bytes,
  });
  if (!res.ok) throw new Error(`Storage upload failed: ${res.status} ${await res.text()}`);
  return `${SUPA_URL}/storage/v1/object/public/${BUCKET}/${path}`;
}

/** Store a photo uploaded from the seller's phone (data URL from the import form). */
export async function storeUpload(dataUrl: string): Promise<string> {
  const m = dataUrl.match(/^data:(image\/[a-z+]+);base64,(.+)$/);
  if (!m) throw new Error("Not an image");
  if (!storageReady) return dataUrl;
  const buf = Buffer.from(m[2], "base64");
  return upload(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength), m[1]);
}

/** Download a Taobao / Pinduoduo / 1688 image and re-host it. Falls back to the original link. */
export async function rehostRemote(url: string): Promise<string> {
  const src = normalizeImageUrl(url);
  if (!storageReady || !/^https?:\/\//.test(src)) return src;
  try {
    const referer = /pddpic|yangkeduo|pinduoduo/.test(src) ? "https://mobile.yangkeduo.com/" : /1688/.test(src) ? "https://detail.1688.com/" : "https://item.taobao.com/";
    const res = await fetch(src, { headers: { Referer: referer, "User-Agent": "Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 Chrome/120 Mobile Safari/537.36" }, signal: AbortSignal.timeout(10000) });
    const type = res.headers.get("content-type") ?? "";
    if (!res.ok || !type.startsWith("image/")) return src;
    return await upload(await res.arrayBuffer(), type.split(";")[0]);
  } catch {
    return src;
  }
}

export async function processImages(links: string[], uploads: string[]) {
  const out: string[] = [];
  for (const u of uploads.slice(0, 8)) out.push(u.startsWith("data:") ? await storeUpload(u) : u);
  for (const l of links.slice(0, 8 - out.length)) out.push(await rehostRemote(l));
  return out;
}
