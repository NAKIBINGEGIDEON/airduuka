"use client";
import { useEffect, useRef, useState } from "react";
import { adminPost } from "./admin";
import type { Grabbed } from "@/lib/grabber";

/** Keep photos sharp (long side ≤ max px, good JPEG) while staying under Vercel's 4.5 MB request limit. */
function shrink(file: File, max = 1400, quality = 0.86): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const k = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement("canvas");
      c.width = Math.round(img.width * k);
      c.height = Math.round(img.height * k);
      c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
      resolve(c.toDataURL("image/jpeg", quality));
      URL.revokeObjectURL(img.src);
    };
    img.onerror = reject;
    img.src = URL.createObjectURL(file);
  });
}

interface ReadResult {
  zhTitle: string;
  zhDescription: string;
  priceCNY: number | null;
  colours: string[];
  sizes: string[];
  weightKg: number | null;
  notes: string;
}

const EMPTY = { url: "", zhTitle: "", zhDescription: "", priceCNY: "", weightKg: "0.5", images: "", colours: "", sizes: "", category: "", featured: false, autopost: true };
type Form = typeof EMPTY;

const fileBtn = "mt-2 block w-full text-sm file:mr-3 file:rounded-full file:border-0 file:bg-ink-900 file:px-4 file:py-2 file:text-white";

export function AddProductForm({ providerReady, aiReady, readerReady, cnyToUgx, markupPercent, bookmarkletHref }: { providerReady: boolean; aiReady: boolean; readerReady: boolean; cnyToUgx: number; markupPercent: number; bookmarkletHref: string }) {
  const [f, setF] = useState<Form>(EMPTY);
  const [uploads, setUploads] = useState<string[]>([]);
  const [busy, setBusy] = useState("");
  const [info, setInfo] = useState<{ tone: "ok" | "warn" | "err"; text: string } | null>(null);
  const [res, setRes] = useState<{ product?: { slug: string; title: { en: string } }; social?: { captions: Record<string, string>; results: { channel: string; status: string; error?: string }[] } } | null>(null);
  const set = (k: keyof Form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => setF((x) => ({ ...x, [k]: e.target.value }));
  const links = f.images.split(/\s+/).filter((x) => /^https?:\/\//.test(x));

  /** Put what Claude read into the form. `only` = fill only the boxes that are still empty. */
  const apply = (r: ReadResult, only: boolean, keepPrice = false) =>
    setF((x) => {
      const pick = (cur: string, v: string) => (only && cur.trim() ? cur : v || cur);
      return {
        ...x,
        zhTitle: pick(x.zhTitle, r.zhTitle),
        zhDescription: pick(x.zhDescription, r.zhDescription),
        priceCNY: (keepPrice && x.priceCNY) || !r.priceCNY ? x.priceCNY : String(r.priceCNY), // Claude reads prices better than the page guess
        colours: pick(x.colours, r.colours.join(", ")),
        sizes: pick(x.sizes, r.sizes.join(", ")),
        weightKg: r.weightKg && (!only || x.weightKg === EMPTY.weightKg) ? String(r.weightKg) : x.weightKg,
      };
    });

  // Filled in by the "Send to Airduuka" browser button (data arrives in #grab=…)
  const once = useRef(false);
  useEffect(() => {
    if (once.current || !location.hash.startsWith("#grab=")) return;
    once.current = true;
    let g: Grabbed;
    try {
      g = JSON.parse(decodeURIComponent(location.hash.slice(6)));
    } catch {
      return;
    }
    history.replaceState(null, "", location.pathname + location.search);
    setF((x) => ({ ...x, url: g.url ?? "", zhTitle: g.title ?? "", priceCNY: g.price ?? "", images: (g.images ?? []).join("\n"), colours: (g.colours ?? []).join(", "), sizes: (g.sizes ?? []).join(", ") }));
    setInfo({ tone: "ok", text: "Filled in from the product page. Check the price and photos, then press Publish." });
    if (readerReady && g.text) {
      setBusy("Claude is double-checking the price and options…");
      adminPost("read-listing", { text: g.text })
        .then((r: ReadResult) => {
          apply(r, true, g.priceFrom === "data");
          setInfo({ tone: r.notes ? "warn" : "ok", text: `Filled in from the product page and checked by Claude. ${r.notes ? "Note: " + r.notes : "Check the photos, then press Publish."}` });
        })
        .catch(() => undefined)
        .finally(() => setBusy(""));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const readScreens = async (files: File[]) => {
    if (!files.length) return;
    setBusy("Reading your screenshots…");
    setInfo(null);
    try {
      const screens = await Promise.all(files.slice(0, 4).map((x) => shrink(x, 1600, 0.82)));
      const r: ReadResult = await adminPost("read-listing", { screens });
      apply(r, false);
      setInfo({ tone: r.notes ? "warn" : "ok", text: `Read from ${screens.length} screenshot${screens.length > 1 ? "s" : ""}. ${r.priceCNY ? "" : "I couldn't see a price, please type it. "}${r.notes ? "Note: " + r.notes : "Check everything below."}` });
    } catch (x) {
      setInfo({ tone: "err", text: (x as Error).message });
    }
    setBusy("");
  };

  const addPhotos = async (files: File[]) => {
    setBusy("Uploading photos…");
    const urls: string[] = [];
    for (const file of files.slice(0, 8 - uploads.length)) {
      try {
        const { url } = await adminPost("upload", { dataUrl: await shrink(file) });
        urls.push(url);
      } catch (x) {
        setInfo({ tone: "err", text: `Photo upload failed: ${(x as Error).message}` });
      }
    }
    setUploads((u) => [...u, ...urls].slice(0, 8));
    setBusy("");
  };

  const cny = Number(f.priceCNY);
  const sellUGX = cny > 0 ? Math.ceil((cny * cnyToUgx * (1 + markupPercent / 100)) / 500) * 500 : 0;
  const photos = [...uploads, ...links];

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
      <form
        className="card space-y-5 p-5 sm:p-6"
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy("Translating, pricing and publishing…");
          setRes(null);
          try {
            setRes(await adminPost("import", { ...f, uploads }));
            setInfo(null);
          } catch (x) {
            setInfo({ tone: "err", text: (x as Error).message });
          }
          setBusy("");
        }}
      >
        <section>
          <label className="text-sm font-semibold">1. Link or “Share” text (optional)</label>
          <input className="input mt-1" placeholder="Paste from Taobao / Pinduoduo / 1688 → Share → Copy link" value={f.url} onChange={set("url")} />
          <p className="mt-1 text-xs text-ink-500">Saved with the product so you know where to buy it when a customer orders.</p>
        </section>

        <section className="rounded-xl bg-brand-50 p-4">
          <label className="text-sm font-semibold text-brand-800">2. 📸 Screenshots of the product page</label>
          <p className="text-xs text-brand-800">Take 1–3 screenshots in the app showing the title, price and the colour/size options. {readerReady ? "Claude reads them and fills in the boxes below for you." : "Add ANTHROPIC_API_KEY on Vercel to have them read automatically; for now type the details below."}</p>
          <input type="file" accept="image/*" multiple disabled={!readerReady || Boolean(busy)} className={fileBtn} onChange={(e) => { const files = Array.from(e.target.files ?? []); e.target.value = ""; readScreens(files); }} />
        </section>

        {info && <p className={`rounded-lg p-3 text-sm ${info.tone === "err" ? "bg-red-50 text-red-700" : info.tone === "warn" ? "bg-amber-50 text-amber-800" : "bg-brand-50 text-brand-800"}`}>{info.text}</p>}

        <section className="space-y-3">
          <label className="text-sm font-semibold">3. Check the details</label>
          {!providerReady && !readerReady && <p className="text-xs text-ink-500">Chinese is fine. {aiReady ? "It will be translated into English, Luganda and Swahili." : "Add ANTHROPIC_API_KEY or GOOGLE_TRANSLATE_API_KEY to auto-translate."}</p>}
          <input className="input" placeholder="Title (Chinese is fine) 中文标题" value={f.zhTitle} onChange={set("zhTitle")} />
          <textarea className="input min-h-20" placeholder="Description / specs (Chinese is fine)" value={f.zhDescription} onChange={set("zhDescription")} />
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <label className="text-xs text-ink-500">Price you pay ¥<input className="input mt-1" inputMode="decimal" placeholder="e.g. 39.9" value={f.priceCNY} onChange={set("priceCNY")} /></label>
            <label className="text-xs text-ink-500">Weight kg<input className="input mt-1" inputMode="decimal" value={f.weightKg} onChange={set("weightKg")} /></label>
            <label className="col-span-2 text-xs text-ink-500 sm:col-span-1">Category
              <select className="input mt-1" value={f.category} onChange={set("category")}>
                <option value="">Auto</option>
                {["phones", "fashion", "shoes", "home", "beauty", "electronics", "kids", "business"].map((c) => <option key={c}>{c}</option>)}
              </select>
            </label>
          </div>
          {sellUGX > 0 && (
            <p className="rounded-lg bg-ink-100/60 p-3 text-sm">
              Customers will see <b>UGX {sellUGX.toLocaleString()}</b>
              <span className="block text-xs text-ink-500">¥{cny} × {Math.round(cnyToUgx)} UGX + {markupPercent}% markup. Shipping & clearance is added separately at checkout.</span>
            </p>
          )}
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="text-xs text-ink-500">Colours (add “¥45” if one costs more)<input className="input mt-1" placeholder="Pink, White, Blue ¥45" value={f.colours} onChange={set("colours")} /></label>
            <label className="text-xs text-ink-500">Sizes<input className="input mt-1" placeholder="S, M, L, XL or 38, 39, 40" value={f.sizes} onChange={set("sizes")} /></label>
          </div>
        </section>

        <section>
          <label className="text-sm font-semibold">4. Product photos</label>
          <p className="text-xs text-ink-500">Original photos saved from the app (long-press → 保存图片), not screenshots. Photo 1 shows for colour 1, photo 2 for colour 2, and so on.</p>
          <input type="file" accept="image/*" multiple disabled={Boolean(busy)} className={fileBtn} onChange={(e) => { const files = Array.from(e.target.files ?? []); e.target.value = ""; addPhotos(files); }} />
          {photos.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-2">
              {photos.map((u, i) => (
                <button
                  type="button"
                  key={u + i}
                  title="Remove"
                  className="relative"
                  onClick={() => (i < uploads.length ? setUploads(uploads.filter((_, j) => j !== i)) : setF((x) => ({ ...x, images: links.filter((l) => l !== u).join("\n") })))}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={u} alt="" referrerPolicy="no-referrer" className="h-16 w-16 rounded-lg bg-ink-100 object-cover" />
                  <span className="absolute bottom-0 left-0 rounded-tr-md bg-ink-900/80 px-1 text-[10px] text-white">{i + 1}</span>
                  <span className="absolute -right-1 -top-1 grid h-5 w-5 place-items-center rounded-full bg-red-500 text-[10px] text-white">✕</span>
                </button>
              ))}
            </div>
          )}
          <details className="mt-2 text-xs text-ink-500">
            <summary className="cursor-pointer">Or paste photo links</summary>
            <textarea className="input mt-2" placeholder="One link per line (right-click a photo → Copy image address)" value={f.images} onChange={set("images")} />
          </details>
        </section>

        <section className="space-y-2 text-sm">
          <label className="flex items-center gap-2"><input type="checkbox" checked={f.featured} onChange={(e) => setF({ ...f, featured: e.target.checked })} /> Feature on home page</label>
          <label className="flex items-center gap-2"><input type="checkbox" checked={f.autopost} onChange={(e) => setF({ ...f, autopost: e.target.checked })} /> Post automatically to Facebook, Instagram, WhatsApp, TikTok & Telegram</label>
        </section>
        <button disabled={Boolean(busy)} className="btn-primary w-full">{busy || "Publish product"}</button>
      </form>

      <div className="space-y-4">
        {res?.product && (
          <div className="card p-5 text-sm">
            <p>✅ Published <a className="font-semibold text-brand-600" href={`/products/${res.product.slug}`} target="_blank">{res.product.title.en}</a></p>
            <button className="btn-primary mt-3 w-full" onClick={() => { setF(EMPTY); setUploads([]); setRes(null); setInfo(null); scrollTo({ top: 0 }); }}>+ Add the next product</button>
            {res.social && (
              <>
                <h3 className="mt-4 font-bold">Social posts</h3>
                <ul className="mt-2 space-y-1">
                  {res.social.results.map((r) => (
                    <li key={r.channel} className="capitalize">{r.channel}: <b className={r.status === "posted" ? "text-leaf-600" : r.status === "failed" ? "text-red-500" : "text-ink-500"}>{r.status}</b> {r.error && <span className="text-xs text-red-500">{r.error}</span>}</li>
                  ))}
                </ul>
                <h3 className="mt-4 font-bold">AI captions</h3>
                {Object.entries(res.social.captions).filter(([k]) => k !== "hashtags").map(([k, v]) => (
                  <div key={k} className="mt-2 rounded-lg bg-ink-100/60 p-3"><div className="text-[11px] font-bold uppercase text-ink-500">{k}</div><p className="whitespace-pre-wrap">{v}</p></div>
                ))}
              </>
            )}
          </div>
        )}
        <BrowserButton href={bookmarkletHref} />
      </div>
    </div>
  );
}

/** Drag-to-bookmarks link. React refuses javascript: links in JSX, so the address is set after mounting. */
function BrowserButton({ href }: { href: string }) {
  const a = useRef<HTMLAnchorElement>(null);
  const [copied, setCopied] = useState(false);
  useEffect(() => a.current?.setAttribute("href", href), [href]);
  return (
    <div className="card p-5 text-sm">
      <h3 className="font-bold">⚡ Faster on a computer: one-click button</h3>
      <p className="mt-1 text-ink-500">Open a product on Taobao, Tmall, 1688 or Pinduoduo (mobile.yangkeduo.com) in your browser, click this button, and this page opens with the title, price, photos, colours and sizes already filled in.</p>
      <ol className="mt-3 list-decimal space-y-1 pl-5 text-ink-500">
        <li>Show your bookmarks bar (Ctrl+Shift+B, or ⌘+Shift+B on Mac).</li>
        <li>Drag this button onto the bar: <a ref={a} onClick={(e) => { e.preventDefault(); alert("Drag this button to your bookmarks bar, then click it while you're on a product page."); }} className="ml-1 inline-block cursor-grab rounded-full bg-brand-600 px-3 py-1 font-semibold text-white">➕ Send to Airduuka</a></li>
        <li>On any product page, click <b>Send to Airduuka</b>. Check the details here and press Publish.</li>
      </ol>
      <p className="mt-3 text-xs text-ink-500">Tip: highlight the product title on the page before clicking if the wrong title comes through. Phone browsers: copy the code, add any bookmark, edit it and paste the code as its address.</p>
      <button type="button" className="mt-2 text-xs font-semibold text-brand-600" onClick={() => navigator.clipboard.writeText(href).then(() => setCopied(true))}>{copied ? "Copied ✓" : "Copy button code"}</button>
    </div>
  );
}
