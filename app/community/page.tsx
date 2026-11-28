import Link from "next/link";
import { Composer, Like } from "@/components/CommunityComposer";
import { config } from "@/lib/config";
import { list } from "@/lib/db";

export const dynamic = "force-dynamic";
export const metadata = { title: "Community" };

const SOCIAL = [
  ["Facebook", "https://facebook.com/airduuka", "bg-[#1877f2]"],
  ["Instagram", "https://instagram.com/airduuka", "bg-gradient-to-r from-[#f58529] via-[#dd2a7b] to-[#8134af]"],
  ["TikTok", "https://tiktok.com/@airduuka", "bg-black"],
  ["WhatsApp", `https://wa.me/${config.whatsapp}`, "bg-leaf-500"],
];

export default async function Community() {
  // unverified "reviews" (old samples) are hidden; real reviews come from buyers' order pages
  const posts = (await list("community_posts")).filter((c) => c.kind !== "review" || c.verified);
  const products = await list("products");
  const byId = Object.fromEntries(products.map((p) => [p.id, p]));
  return (
    <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 md:grid-cols-3">
      <div className="space-y-4 md:col-span-2">
        <h1 className="h2">Airduuka Community</h1>
        <p className="text-sm text-ink-500">Real buyers across Uganda sharing reviews, unboxings and questions. New arrivals are posted here automatically.</p>
        <Composer />
        {posts.map((c) => {
          const p = c.productId ? byId[c.productId] : undefined;
          return (
            <article key={c.id} className="card p-5">
              <div className="flex items-center gap-3">
                <div className={`grid h-10 w-10 place-items-center rounded-full font-bold text-white ${c.kind === "new_arrival" ? "bg-brand-500" : "bg-ink-700"}`}>{c.kind === "new_arrival" ? "✈" : c.author[0]}</div>
                <div>
                  <div className="text-sm font-semibold">{c.author} {c.kind === "new_arrival" && <span className="ml-1 rounded-full bg-brand-100 px-2 py-0.5 text-[10px] font-bold uppercase text-brand-700">New arrival</span>}{c.kind === "question" && <span className="ml-1 rounded-full bg-ink-100 px-2 py-0.5 text-[10px] font-bold uppercase">Question</span>}</div>
                  <div className="text-xs text-ink-500">{c.district ? `${c.district} · ` : ""}{new Date(c.createdAt).toLocaleDateString("en-UG", { day: "numeric", month: "short" })}</div>
                </div>
              </div>
              {c.rating && <div className="mt-3 text-brand-500">{"★".repeat(c.rating)}</div>}
              <p className="mt-2 text-sm text-ink-700">{c.text}</p>
              {p && (
                <Link href={`/products/${p.slug}`} className="mt-3 flex items-center gap-3 rounded-xl bg-ink-100/60 p-2 text-sm hover:bg-ink-100">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={p.images[0]} alt="" className="h-12 w-12 rounded-lg object-cover" />
                  <span className="line-clamp-1 font-medium">{p.title.en}</span>
                </Link>
              )}
              <div className="mt-3 flex gap-4">
                <Like id={c.id} likes={c.likes} />
                {p && <a className="text-xs text-ink-500 hover:text-leaf-600" href={`https://wa.me/?text=${encodeURIComponent(`${p.title.en} on Airduuka: ${config.siteUrl}/products/${p.slug}`)}`}>Share on WhatsApp</a>}
              </div>
            </article>
          );
        })}
      </div>
      <aside className="space-y-4">
        <div className="card p-5">
          <h2 className="font-bold">Follow Airduuka</h2>
          <p className="mt-1 text-xs text-ink-500">Every new product is posted automatically on all our pages.</p>
          <div className="mt-4 grid gap-2">
            {SOCIAL.map(([n, u, c]) => (
              <a key={n} href={u} className={`rounded-xl px-4 py-3 text-sm font-semibold text-white ${c}`}>{n}</a>
            ))}
          </div>
        </div>
        <div className="card p-5">
          <h2 className="font-bold">Resell & earn 💰</h2>
          <p className="mt-1 text-sm text-ink-500">Shop owners and WhatsApp-status sellers: buy in bulk at better prices. Message us for the reseller price list.</p>
          <a href={`https://wa.me/${config.whatsapp}?text=${encodeURIComponent("Hello, I want to become an Airduuka reseller")}`} className="btn-dark mt-4 w-full">Become a reseller</a>
        </div>
      </aside>
    </div>
  );
}
