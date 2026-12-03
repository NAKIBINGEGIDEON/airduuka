import { promises as fs } from "fs";
import path from "path";
import { seedProducts, seedCommunity } from "./seed";
import type { CommunityPost, Event, Expense, Notification, Order, Product, Shipment, SocialPost, Subscriber } from "./types";

type Collections = { products: Product; orders: Order; social_posts: SocialPost; community_posts: CommunityPost; subscribers: Subscriber; events: Event; shipments: Shipment; expenses: Expense; notifications: Notification };
type Name = keyof Collections;

const SUPA_URL = process.env.SUPABASE_URL;
const SUPA_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const useSupabase = Boolean(SUPA_URL && SUPA_KEY);

/* ---------------- Supabase (PostgREST) backend ---------------- */
// Each table: id text primary key, data jsonb, created_at timestamptz (see supabase/schema.sql)
async function supa<T>(method: string, pathAndQuery: string, body?: unknown): Promise<T> {
  const res = await fetch(`${SUPA_URL}/rest/v1/${pathAndQuery}`, {
    method,
    headers: {
      apikey: SUPA_KEY!,
      Authorization: `Bearer ${SUPA_KEY}`,
      "Content-Type": "application/json",
      Prefer: "return=representation,resolution=merge-duplicates",
    },
    body: body ? JSON.stringify(body) : undefined,
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Supabase ${method} ${pathAndQuery}: ${res.status} ${await res.text()}`);
  return (await res.json()) as T;
}

/* ---------------- Local JSON backend ---------------- */
const FILE = process.env.VERCEL ? "/tmp/airduuka-db.json" : path.join(process.cwd(), "data", "db.json");
type Local = { [K in Name]: Collections[K][] };
let mem: Local | null = null;
let realSynced = false; // built-in real products are added to Supabase once per server start

async function loadLocal(): Promise<Local> {
  if (mem) return mem;
  try {
    mem = JSON.parse(await fs.readFile(FILE, "utf8")) as Local;
    mem.subscribers ??= [];
    mem.events ??= [];
    mem.shipments ??= [];
    mem.expenses ??= [];
    mem.notifications ??= [];
    // add any new built-in products (e.g. real products added in code) that the file doesn't have yet
    const changes = syncBuiltIns(mem.products);
    for (const p of changes) {
      const i = mem.products.findIndex((x) => x.id === p.id);
      if (i >= 0) mem.products[i] = p;
      else mem.products.push(p);
    }
    if (changes.length) await saveLocal().catch(() => {});
  } catch {
    mem = { products: seedProducts(), orders: [], social_posts: [], community_posts: seedCommunity(), subscribers: [], events: [], shipments: [], expenses: [], notifications: [] };
    await saveLocal();
  }
  return mem!;
}
async function saveLocal() {
  await fs.mkdir(path.dirname(FILE), { recursive: true });
  await fs.writeFile(FILE, JSON.stringify(mem, null, 2));
}

/* ---------------- Public API ---------------- */
export async function list<N extends Name>(name: N): Promise<Collections[N][]> {
  if (useSupabase) {
    const rows = await supa<{ data: Collections[N] }[]>("GET", `${name}?select=data&order=created_at.desc${name === "events" || name === "notifications" ? "&limit=5000" : ""}`);
    // Fresh install: show sample products until the first real import (a social post exists after any import)
    if (name === "products" && rows.length === 0 && (await supa<unknown[]>("GET", "social_posts?select=id&limit=1")).length === 0) {
      for (const p of seedProducts()) await upsert("products", p);
      return list(name);
    }
    if (name === "products" && !realSynced) {
      realSynced = true;
      const changes = syncBuiltIns(rows.map((r) => r.data as Product));
      for (const p of changes) await upsert("products", p);
      if (changes.length) return list(name);
    }
    return rows.map((r) => r.data);
  }
  const db = await loadLocal();
  return [...(db[name] as Collections[N][])].sort((a, b) => (b.createdAt > a.createdAt ? 1 : -1));
}

export async function get<N extends Name>(name: N, id: string): Promise<Collections[N] | undefined> {
  if (useSupabase) {
    const rows = await supa<{ data: Collections[N] }[]>("GET", `${name}?select=data&id=eq.${encodeURIComponent(id)}`);
    return rows[0]?.data;
  }
  const db = await loadLocal();
  return (db[name] as Collections[N][]).find((x) => x.id === id);
}

export async function upsert<N extends Name>(name: N, doc: Collections[N]): Promise<Collections[N]> {
  if (useSupabase) {
    await supa("POST", `${name}?on_conflict=id`, { id: doc.id, data: doc, created_at: doc.createdAt });
    return doc;
  }
  const db = await loadLocal();
  const arr = db[name] as Collections[N][];
  const i = arr.findIndex((x) => x.id === doc.id);
  if (i >= 0) arr[i] = doc;
  else arr.push(doc);
  await saveLocal();
  return doc;
}

export async function remove(name: Name, id: string) {
  if (useSupabase) {
    await supa("DELETE", `${name}?id=eq.${encodeURIComponent(id)}`);
    return;
  }
  const db = await loadLocal();
  (db as Record<Name, { id: string }[]>)[name] = (db[name] as { id: string }[]).filter((x) => x.id !== id);
  await saveLocal();
}

export const dbMode = useSupabase ? "supabase" : "local-file";

export const uid = (prefix = "") => prefix + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
export const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "").slice(0, 60);

/**
 * Built-in products that the store is missing or that changed in code.
 * Real products (pdd_…) are always added. Sample products (seed_…) are only added or refreshed
 * while the store still has samples, so "Remove sample products" in Admin stays removed.
 */
function syncBuiltIns(current: Product[]): Product[] {
  const byId = new Map(current.map((p) => [p.id, p]));
  const keepSamples = current.some((p) => p.id.startsWith("seed_"));
  const out: Product[] = [];
  for (const p of seedProducts()) {
    const sample = p.id.startsWith("seed_");
    if (sample && !keepSamples) continue;
    const have = byId.get(p.id);
    if (!have) out.push(p);
    else if (sample && JSON.stringify(have.images) !== JSON.stringify(p.images)) out.push({ ...have, images: p.images, updatedAt: new Date().toISOString() });
  }
  return out;
}
