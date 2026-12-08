/**
 * "Send to Airduuka" browser button (a bookmarklet).
 *
 * Our servers can't open Taobao / Pinduoduo / 1688 pages (login walls and anti-bot checks), but the seller's
 * own browser can, because they are logged in. This small script runs inside the product page the seller is
 * looking at, collects the title, price in ¥, photos, colours and sizes, and opens Airduuka's import page with
 * everything filled in. Nothing is sent anywhere else, and nothing is published until the seller presses Import.
 *
 * Data travels in the URL fragment (#grab=...), which browsers never send to a server, so it works with any
 * page security policy and the normal admin login cookie.
 */
/* Plain browser JavaScript kept as a string, so the build never rewrites it. */
const GRABBER = String.raw`function (SITE) {
  const w = window;
  const T = (e) => (e ? (e.innerText || e.textContent || "").replace(/\s+/g, " ").trim() : "");
  const meta = (n) => document.querySelector("meta[property=\"" + n + "\"],meta[name=\"" + n + "\"]")?.getAttribute("content") || "";
  const full = (u) => {
    let s = String(u || "").trim();
    if (s.indexOf("//") === 0) s = "https:" + s;
    if (!/^https?:/.test(s)) return "";
    // thumbnails -> full size: ".jpg_400x400q90.jpg_.webp" -> ".jpg", pddpic "?imageView2/..." -> original
    if (/alicdn|pddpic|yangkeduo|1688|tbcdn/.test(s)) s = s.replace(/\?.*$/, "").replace(/(\.(?:jpe?g|png|webp))_.*$/i, "$1");
    return s;
  };
  const isSize = (label) => /尺|码|size|身高|鞋|cm|规格|容量|ml/i.test(label) && !/颜色|色/.test(label);
  const out = { url: location.href, title: "", price: "", priceFrom: "", images: [], colours: [], sizes: [], text: "" };
  const colourImg = {};

  // 1) Pinduoduo's mobile web page keeps all product data in window.rawData
  try {
    const raw = w.rawData;
    const g = raw && raw.store && raw.store.initDataObj && raw.store.initDataObj.goods;
    if (g) {
      out.title = String(g.goodsName || "");
      for (const x of [...(g.topGallery || []), ...(g.viewImageData || [])]) out.images.push(full(typeof x === "string" ? x : x?.url || x?.imgUrl));
      let min = 0, firstKey = "";
      for (const s of g.skus || []) {
        const p = Number(s.groupPrice || s.normalPrice || 0);
        if (p > 0 && (!min || p < min)) min = p;
        for (const sp of s.specs || []) {
          const k = String(sp.spec_key || sp.specKey || ""), v = String(sp.spec_value || sp.specValue || "");
          if (!v) continue;
          if (!firstKey) firstKey = k;
          const isColour = /色|款|图案|colou?r|style/i.test(k) || (k === firstKey && !isSize(k));
          if (!isColour) { if (out.sizes.indexOf(v) < 0) out.sizes.push(v); }
          else if (out.colours.indexOf(v) < 0) { out.colours.push(v); if (s.thumbUrl) colourImg[v] = full(s.thumbUrl); }
        }
      }
      if (min) { out.price = String(min); out.priceFrom = "data"; }
    }
  } catch { /* fall through to reading the page */ }

  // 2) Anything else: read what is on the page
  const sel = String(window.getSelection?.() || "").trim();
  if (sel.length > 3 && sel.length < 200) out.title = sel; // seller highlighted the title
  if (!out.title) out.title = T(document.querySelector('[class*="mainTitle"],[class*="ItemTitle"],[class*="title--"],.tb-main-title,.d-title,h1')) || meta("og:title") || document.title.replace(/[-_|–].*$/, "");
  if (!out.price) {
    for (const el of Array.from(document.querySelectorAll('[class*="rice"]'))) {
      if (/origin|old|line|del|prev|was/i.test(String(el.className))) continue;
      const m = T(el).match(/(\d+(?:\.\d{1,2})?)/);
      if (m && Number(m[1]) > 0) { out.price = m[1]; out.priceFrom = "page"; break; }
    }
    if (!out.price) { const m = (document.body.innerText || "").match(/[¥￥]\s*(\d+(?:\.\d{1,2})?)/); if (m) { out.price = m[1]; out.priceFrom = "page"; } }
  }
  // Taobao / Tmall / 1688 option groups (colour, size)
  if (!out.colours.length && !out.sizes.length) {
    for (const grp of Array.from(document.querySelectorAll('[class*="skuItem"],[class*="SkuItem"],.J_Prop,.tb-prop,[class*="sku-prop"],[class*="prop-item"]'))) {
      const label = T(grp.querySelector('[class*="abel"],[class*="title"],dt'));
      const vals = [];
      for (const v of Array.from(grp.querySelectorAll('[class*="valueItem"],[class*="value-item"],li,[class*="sku-item"]'))) {
        const name = (v.getAttribute("title") || T(v.querySelector('[class*="Text"],[class*="text"],span')) || T(v)).slice(0, 40);
        if (name && vals.indexOf(name) < 0) vals.push(name);
        const img = v.querySelector("img");
        if (name && img) colourImg[name] = full(img.getAttribute("src") || img.getAttribute("data-src"));
      }
      if (!vals.length) continue;
      if (isSize(label)) out.sizes = out.sizes.concat(vals);
      else if (!out.colours.length) out.colours = vals;
    }
  }
  // Photos: gallery first, then other big product photos on the page
  const og = meta("og:image");
  if (og) out.images.push(full(og));
  for (const img of Array.from(document.images)) {
    const src = img.getAttribute("data-src") || img.getAttribute("data-ks-lazyload") || img.currentSrc || img.src;
    if (!/alicdn|pddpic|yangkeduo|1688|tbcdn/.test(src)) continue;
    const inGallery = Boolean(img.closest('[class*="allery"],[class*="thumb"],[class*="Thumb"],[class*="mainPic"],[class*="swiper"],[class*="carousel"],#J_UlThumb'));
    if (inGallery || img.naturalWidth >= 400) out.images.push(full(src));
  }
  out.images = out.images.filter((x, i, a) => x && a.indexOf(x) === i);
  // If every colour has its own picture, put those first so "photo N = colour N" on Airduuka
  if (out.colours.length && out.colours.every((c) => colourImg[c])) {
    const firsts = out.colours.map((c) => colourImg[c]);
    out.images = firsts.concat(out.images.filter((x) => firsts.indexOf(x) < 0));
  }
  out.images = out.images.slice(0, 12);
  out.colours = out.colours.slice(0, 20);
  out.sizes = out.sizes.filter((x, i, a) => a.indexOf(x) === i).slice(0, 20);
  out.text = (document.body.innerText || "").replace(/\s+/g, " ").slice(0, 3000); // lets Claude double-check price & options

  const target = SITE + "/admin/import#grab=" + encodeURIComponent(JSON.stringify(out));
  if (!window.open(target, "_blank")) location.href = target;
}`;

/** The bookmarklet as a "javascript:" link for the given Airduuka address. */
export function bookmarklet(site: string) {
  const code = "(" + GRABBER + ")(" + JSON.stringify(site.replace(/\/$/, "")) + ")";
  return "javascript:" + encodeURIComponent(code);
}

export interface Grabbed {
  url?: string;
  title?: string;
  price?: string;
  priceFrom?: "data" | "page" | "";
  images?: string[];
  colours?: string[];
  sizes?: string[];
  text?: string;
}
