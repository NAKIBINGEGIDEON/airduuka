import type { MetadataRoute } from "next";
import { config } from "@/lib/config";

// Web app manifest: lets customers install Airduuka on their phone home screen.
// The same manifest is what a Google Play (TWA / Bubblewrap / PWABuilder) wrapper reads later.
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: `${config.siteName} – Shop China, pay with Mobile Money`,
    short_name: config.siteName,
    description: "Phones, fashion, home and business goods from China, delivered to Uganda. Prices in UGX, pay with MTN MoMo, Airtel Money or card.",
    start_url: "/?source=app",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#ffffff",
    theme_color: "#7c3aed",
    lang: "en-UG",
    dir: "ltr",
    categories: ["shopping", "lifestyle"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/maskable-192.png", sizes: "192x192", type: "image/png", purpose: "maskable" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Deals", url: "/deals?source=app", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
      { name: "Track my order", url: "/track?source=app", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
      { name: "My cart", url: "/cart?source=app", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
    ],
  };
}
