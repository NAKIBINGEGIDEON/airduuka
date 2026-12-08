// End-to-end test of "Add a product": the Send-to-Airduuka browser button on Pinduoduo- and Taobao-style pages,
// reading screenshots with Claude, share-text titles, per-colour prices and publishing.
// Claude is replaced by a local mock (ANTHROPIC_BASE_URL), so no API key or internet is needed.
// Run:  npm run build && node tests/quickadd.test.mjs
import { spawn } from "node:child_process";
import { createServer } from "node:http";
import { readFileSync, rmSync } from "node:fs";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright"); // pre-installed, or: npm i -D playwright

const APP = 3310, AI = 3311, SHOP = 3312;
const B = `http://localhost:${APP}`;
rmSync("data/db.json", { force: true });

// ---- mock Claude ----
const aiCalls = [];
createServer((req, res) => {
  let body = "";
  req.on("data", (c) => (body += c));
  req.on("end", () => {
    const j = JSON.parse(body);
    const content = j.messages[0].content;
    const text = typeof content === "string" ? content : content.find((c) => c.type === "text").text;
    const hasImage = Array.isArray(content) && content.some((c) => c.type === "image");
    aiCalls.push({ hasImage, text: text.slice(0, 80) });
    let out;
    if (/Translate this Chinese/.test(text)) out = { title: { en: "Insulated Straw Bottle 1.2L", lg: "Ccupa", sw: "Chupa" }, description: { en: "Keeps drinks cold.", lg: "", sw: "" }, category: "home", options: JSON.parse(text.match(/OPTIONS: (.*)$/m)?.[1] ?? "[]").map((o) => ({ 粉色: "Pink", 白色: "White" })[o] ?? o) };
    else if (/social media posts/.test(text)) out = { facebook: "fb", instagram: "ig", whatsapp: "wa", tiktok: "tt", hashtags: ["#Kampala"] };
    else if (hasImage) out = { zhTitle: "保温杯 吸管 1200ml", zhDescription: "304不锈钢", priceCNY: 29.9, colours: ["Pink", "White", "Black ¥35"], sizes: [], weightKg: 0.6, notes: "" };
    else out = { zhTitle: "", zhDescription: "纯棉", priceCNY: 39.9, colours: ["Red", "Blue"], sizes: ["M", "L"], weightKg: null, notes: "Page also shows a 2-pack price." };
    res.writeHead(200, { "content-type": "application/json" });
    res.end(JSON.stringify({ id: "msg_1", type: "message", role: "assistant", model: j.model, content: [{ type: "text", text: JSON.stringify(out) }], stop_reason: "end_turn", stop_sequence: null, usage: { input_tokens: 1, output_tokens: 1 } }));
  });
}).listen(AI);

// ---- fake marketplace pages ----
const PDD = `<!doctype html><title>拼多多</title><body><div>¥99 原价</div><script>window.rawData={store:{initDataObj:{goods:{goodsName:"大容量保温杯 吸管杯 1200ml",topGallery:["//img.pddpic.com/g1.jpeg?imageView2/2/w/400","//img.pddpic.com/g2.jpeg"],skus:[{groupPrice:32.5,thumbUrl:"//img.pddpic.com/pink.jpeg",specs:[{spec_key:"颜色",spec_value:"粉色"},{spec_key:"容量",spec_value:"1200ml"}]},{groupPrice:29.9,thumbUrl:"//img.pddpic.com/white.jpeg",specs:[{spec_key:"颜色",spec_value:"白色"},{spec_key:"容量",spec_value:"1200ml"}]}]}}}};</script></body>`;
const TAOBAO = `<!doctype html><title>夏季纯棉T恤-淘宝网</title><body>
<h1 class="mainTitle--abc">夏季纯棉短袖T恤 男女同款</h1>
<div class="priceWrap"><span class="originPrice--x">¥59</span><span class="Price--priceText">45.00</span></div>
<div class="picGallery"><img src="https://img.alicdn.com/bao/a1.jpg_60x60q90.jpg"><img src="https://img.alicdn.com/bao/a2.jpg_60x60q90.jpg"></div>
<div class="skuItem--1"><div class="ItemLabel--x">颜色分类</div><div class="valueItem--a" title="红色"><img src="https://img.alicdn.com/bao/red.jpg_40x40.jpg"><span class="valueItemText">红色</span></div><div class="valueItem--a" title="蓝色"><img src="https://img.alicdn.com/bao/blue.jpg_40x40.jpg"><span class="valueItemText">蓝色</span></div></div>
<div class="skuItem--2"><div class="ItemLabel--x">尺码</div><div class="valueItem--a"><span class="valueItemText">M</span></div><div class="valueItem--a"><span class="valueItemText">L</span></div></div>
</body>`;
createServer((req, res) => { res.writeHead(200, { "content-type": "text/html; charset=utf-8" }); res.end(req.url.includes("taobao") ? TAOBAO : PDD); }).listen(SHOP);

const env = { ...process.env, ADMIN_PASSWORD: "pw", ANTHROPIC_API_KEY: "test", ANTHROPIC_BASE_URL: `http://localhost:${AI}`, NO_PROXY: "localhost", no_proxy: "localhost" };
delete env.SUPABASE_URL; delete env.IMPORT_API_BASE;
const app = spawn("node", ["node_modules/next/dist/bin/next", "start", "-p", String(APP)], { env, stdio: "ignore", detached: true });
for (let i = 0; i < 40; i++) { try { await fetch(B + "/api/quote", { method: "POST", body: "{}" }); break; } catch { await new Promise((r) => setTimeout(r, 500)); } }

let passed = 0;
const results = [];
async function test(name, fn) {
  try { await fn(); passed++; results.push(`  ✓ ${name}`); } catch (e) { results.push(`  ✗ ${name}\n      ${e.message.split("\n").slice(0, 8).join("\n      ")}`); }
}
const db = () => JSON.parse(readFileSync("data/db.json", "utf8"));
const newest = () => db().products.filter((p) => p.id.startsWith("p_")).sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0];
const login = await fetch(B + "/api/admin/login", { method: "POST", body: JSON.stringify({ password: "pw" }) });
const cookie = login.headers.get("set-cookie").split(";")[0];
const admin = async (action, body, expect = 200) => {
  const r = await fetch(`${B}/api/admin/${action}`, { method: "POST", headers: { cookie }, body: JSON.stringify(body) });
  const j = await r.json(); assert.equal(r.status, expect, JSON.stringify(j)); return j;
};

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
await ctx.addCookies([{ name: cookie.split("=")[0], value: cookie.split("=")[1], url: B }]);
const importPage = await ctx.newPage();
await importPage.goto(B + "/admin/import");
const href = await importPage.locator("a", { hasText: "Send to Airduuka" }).getAttribute("href");
const code = decodeURIComponent(href.replace(/^javascript:/, ""));

async function clickButtonOn(url) {
  const shop = await ctx.newPage();
  await shop.goto(url);
  const [popup] = await Promise.all([ctx.waitForEvent("page"), shop.evaluate(code)]);
  await popup.waitForLoadState();
  return popup;
}
const val = (p, ph) => p.getByPlaceholder(ph).inputValue();

await test("Import page shows the browser button with this site's address", async () => {
  assert.match(href, /^javascript:/);
  assert.ok(code.includes(JSON.stringify(B)), "bookmarklet points at the site it was opened on");
});

await test("Pinduoduo page: button fills title, group price, colours, sizes, colour photos first", async () => {
  const p = await clickButtonOn(`http://localhost:${SHOP}/pdd`);
  await p.getByText("checked by Claude").waitFor({ timeout: 10000 });
  assert.equal(await val(p, "Title (Chinese is fine) 中文标题"), "大容量保温杯 吸管杯 1200ml");
  assert.equal(await val(p, "e.g. 39.9"), "29.9", "cheapest group price from the page data, not overwritten by Claude");
  assert.equal(await val(p, "Pink, White, Blue ¥45"), "粉色, 白色");
  assert.equal(await val(p, "S, M, L, XL or 38, 39, 40"), "1200ml");
  const imgs = await p.locator("form img").evaluateAll((els) => els.map((e) => e.getAttribute("src")));
  assert.deepEqual(imgs.slice(0, 2), ["https://img.pddpic.com/pink.jpeg", "https://img.pddpic.com/white.jpeg"]);
  assert.ok(imgs.includes("https://img.pddpic.com/g1.jpeg"), "thumbnail query removed");
  assert.equal(await p.evaluate(() => location.hash), "", "data removed from the address bar");
  await p.getByText(/Customers will see UGX/).waitFor();
  await p.getByRole("button", { name: "Publish product" }).click();
  await p.getByText("Published").waitFor({ timeout: 15000 });
  const prod = newest();
  assert.equal(prod.originPriceCNY, 29.9);
  assert.equal(prod.source.platform, "pinduoduo");
  assert.deepEqual(prod.variants.map((v) => v.image), ["https://img.pddpic.com/pink.jpeg", "https://img.pddpic.com/white.jpeg"]);
  assert.equal(prod.title.en, "Insulated Straw Bottle 1.2L");
  assert.deepEqual(prod.variants.map((v) => v.name), [{ en: "Pink", zh: "粉色" }, { en: "White", zh: "白色" }], "Chinese colour names translated");
  assert.deepEqual(prod.sizes, ["1200ml"]);
  await p.screenshot({ path: "/tmp/qa-pdd.png", fullPage: true });
});

await test("Taobao page: button reads DOM title/options; Claude's price replaces the page guess and its note is shown", async () => {
  const p = await clickButtonOn(`http://localhost:${SHOP}/taobao`);
  await p.getByText("Note: Page also shows a 2-pack price.").waitFor({ timeout: 10000 });
  assert.equal(await val(p, "Title (Chinese is fine) 中文标题"), "夏季纯棉短袖T恤 男女同款");
  assert.equal(await val(p, "e.g. 39.9"), "39.9");
  assert.equal(await val(p, "Pink, White, Blue ¥45"), "红色, 蓝色");
  assert.equal(await val(p, "S, M, L, XL or 38, 39, 40"), "M, L");
  const imgs = await p.locator("form img").evaluateAll((els) => els.map((e) => e.getAttribute("src")));
  assert.deepEqual(imgs.slice(0, 2), ["https://img.alicdn.com/bao/red.jpg", "https://img.alicdn.com/bao/blue.jpg"]);
  assert.ok(imgs.includes("https://img.alicdn.com/bao/a1.jpg"), "gallery thumbnail upgraded to full size");
  await p.screenshot({ path: "/tmp/qa-taobao.png", fullPage: true });
});

await test("Phone screenshots are read by Claude into the form, then published with a dearer colour", async () => {
  const p = await ctx.newPage();
  await p.setViewportSize({ width: 390, height: 844 });
  await p.goto(B + "/admin/import");
  const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==", "base64");
  await p.locator('input[type=file]').first().setInputFiles({ name: "shot.png", mimeType: "image/png", buffer: png });
  await p.getByText("Read from 1 screenshot").waitFor({ timeout: 10000 });
  assert.equal(await val(p, "e.g. 39.9"), "29.9");
  assert.equal(await val(p, "Pink, White, Blue ¥45"), "Pink, White, Black ¥35");
  assert.ok(aiCalls.some((c) => c.hasImage), "screenshot sent to Claude as an image");
  await p.screenshot({ path: "/tmp/qa-mobile.png", fullPage: true });
  await p.getByRole("button", { name: "Publish product" }).click();
  await p.getByText("Published").waitFor({ timeout: 15000 });
  const v = newest().variants;
  assert.deepEqual(v.map((x) => [x.name.en, x.originPriceCNY]), [["Pink", 29.9], ["White", 29.9], ["Black", 35]]);
});

await test("Pasted share text: title taken from 「…」 when the title box is empty", async () => {
  const { product } = await admin("import", { url: "【淘宝】限时特惠 https://m.tb.cn/h.5abcDEF?tk=xyz CZ0001 「韩版宽松卫衣女秋冬加绒」", priceCNY: "50", autopost: false });
  assert.equal(product.title.zh, "韩版宽松卫衣女秋冬加绒");
  assert.equal(product.source.platform, "taobao");
  assert.equal(product.source.url, "https://m.tb.cn/h.5abcDEF?tk=xyz");
});

await test("read-listing rejects empty input", async () => {
  await admin("read-listing", { screens: [] }, 400);
});

await test("Logged-out button click: login sends you back to the filled-in form", async () => {
  const c2 = await browser.newContext();
  const p = await c2.newPage();
  await p.goto(B + "/admin/import#grab=" + encodeURIComponent(JSON.stringify({ title: "测试标题", price: "12" })));
  assert.match(p.url(), /\/admin\/login\?next=%2Fadmin%2Fimport#grab=/);
  await p.getByPlaceholder("Admin password").fill("pw");
  await p.getByRole("button", { name: "Log in" }).click();
  await p.waitForURL(/\/admin\/import/);
  await p.getByPlaceholder("Title (Chinese is fine) 中文标题").waitFor();
  assert.equal(await val(p, "Title (Chinese is fine) 中文标题"), "测试标题");
  await c2.close();
});

await browser.close();
process.kill(-app.pid);
console.log(results.join("\n"));
console.log(`\n${passed}/${results.length} passed`);
process.exit(passed === results.length ? 0 : 1);
