"use client";
import Link from "next/link";
import { useState } from "react";
import { Logo } from "./Header";
import { config, socialLinks } from "@/lib/config";

export default function Footer() {
  const [phone, setPhone] = useState("");
  const [done, setDone] = useState(false);
  return (
    <footer className="bg-ink-900 text-ink-300">
      <a href="#top" onClick={(e) => { e.preventDefault(); window.scrollTo({ top: 0, behavior: "smooth" }); }} className="block bg-ink-800 py-3.5 text-center text-[13px] font-medium text-white hover:bg-ink-700">Back to top</a>
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 md:grid-cols-4">
        <div className="md:col-span-2">
          <Logo light />
          <p className="mt-4 max-w-md text-sm leading-relaxed">
            Airduuka buys directly from trusted sellers on Taobao, Pinduoduo and 1688 in China, ships by air to Kampala, and delivers anywhere in Uganda. Prices in Shillings, payment with Mobile Money.
          </p>
          <form
            className="mt-6 flex max-w-md overflow-hidden rounded-full bg-ink-800"
            onSubmit={async (e) => {
              e.preventDefault();
              const r = await fetch("/api/subscribe", { method: "POST", body: JSON.stringify({ channel: "whatsapp", contact: phone }) });
              if (r.ok) setDone(true);
            }}
          >
            <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="WhatsApp number e.g. 0772 123456" className="flex-1 bg-transparent px-5 py-3 text-sm text-white outline-none placeholder:text-ink-500" />
            <button className="bg-leaf-500 px-5 text-sm font-semibold text-white hover:bg-leaf-600">{done ? "Subscribed ✓" : "Get new arrivals"}</button>
          </form>
          <div className="mt-5 flex flex-wrap gap-2">
            {socialLinks().map((s) => (
              <a key={s.name} href={s.url} target="_blank" rel="noopener noreferrer" className="rounded-full bg-ink-800 px-4 py-2 text-xs font-semibold text-white hover:bg-ink-700">{s.name}</a>
            ))}
          </div>
        </div>
        <div>
          <h4 className="font-semibold text-white">Shop</h4>
          <ul className="mt-3 space-y-2 text-sm">
            <li><Link href="/products">All products</Link></li>
            <li><Link href="/products?cat=phones">Phones & gadgets</Link></li>
            <li><Link href="/products?cat=fashion">Fashion</Link></li>
            <li><Link href="/community">Community</Link></li>
          </ul>
        </div>
        <div>
          <h4 className="font-semibold text-white">Help</h4>
          <ul className="mt-3 space-y-2 text-sm">
            <li><Link href="/track">Track my order</Link></li>
            <li><Link href="/get-app">📲 Get the Airduuka app</Link></li>
            <li><Link href="/#how">How it works</Link></li>
            <li><a href={`https://wa.me/${config.whatsapp}`}>WhatsApp {config.supportPhone}</a></li>
            <li><a href={`tel:+${config.whatsapp}`}>Call us</a></li>
            <li><a href={`mailto:${config.supportEmail}`} className="break-all">{config.supportEmail}</a></li>
            <li><Link href="/admin">Seller login</Link></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-ink-800 py-5 text-center text-xs">© {new Date().getFullYear()} Airduuka · Kampala, Uganda · MTN MoMo · Airtel Money · Visa · Mastercard · Sample photos: Pexels</div>
    </footer>
  );
}
