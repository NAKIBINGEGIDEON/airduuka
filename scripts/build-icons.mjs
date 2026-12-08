// Renders the Airduuka app icons (PWA manifest, iPhone home screen, Google Play) from the brand logo.
// Run: node scripts/build-icons.mjs   (uses the Playwright/Chromium already installed on the machine)
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
import { mkdirSync } from "node:fs";

const out = new URL("../public/icons/", import.meta.url).pathname;
mkdirSync(out, { recursive: true });

const plane = `<path d="M14 36l36-14-10 26-7-9-9 5 3-8z" fill="#fff"/>`;
const grad = `<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#9f6ffc"/><stop offset="1" stop-color="#5a21b5"/></linearGradient></defs>`;
// "any": rounded tile, like the site logo. "full": full-bleed square with the plane inside the 80% safe zone
// (Android maskable icons, iPhone home screen and Google Play crop the corners themselves).
const svg = {
  any: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">${grad}<rect width="64" height="64" rx="14" fill="url(#g)"/>${plane}</svg>`,
  full: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">${grad}<rect width="64" height="64" fill="url(#g)"/><g transform="translate(32 34) scale(.72) translate(-32 -35)">${plane}</g></svg>`,
};
const jobs = [
  ["icon-192.png", "any", 192],
  ["icon-512.png", "any", 512],
  ["maskable-192.png", "full", 192],
  ["maskable-512.png", "full", 512],
  ["apple-touch-icon.png", "full", 180],
  ["play-store-512.png", "full", 512],
];

const browser = await chromium.launch();
const page = await browser.newPage();
for (const [name, kind, size] of jobs) {
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(`<html><body style="margin:0;background:transparent">${svg[kind].replace("<svg ", `<svg width="${size}" height="${size}" `)}</body></html>`);
  await page.screenshot({ path: out + name, omitBackground: true, clip: { x: 0, y: 0, width: size, height: size } });
  console.log("wrote", name);
}
await browser.close();
