import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import Footer from "@/components/Footer";
import Header from "@/components/Header";
import InstallApp from "@/components/InstallApp";
import { ShopProvider } from "@/components/ShopProvider";
import Track from "@/components/Track";
import { config } from "@/lib/config";
import { getPrefs } from "@/lib/prefs";
import { christmasOn, christmasOrderDeadline } from "@/lib/season";

const font = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-sans", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(config.siteUrl),
  title: { default: `${config.siteName} – Shop China, pay with Mobile Money in Uganda`, template: `%s · ${config.siteName}` },
  description: "Phones, fashion, home and business goods from Taobao & Pinduoduo, delivered to Uganda in 10–18 days. Prices in UGX. Pay with MTN MoMo, Airtel Money or card.",
  openGraph: { siteName: config.siteName, type: "website", locale: "en_UG" },
  applicationName: config.siteName,
  appleWebApp: { capable: true, title: config.siteName, statusBarStyle: "default" },
  icons: { apple: "/icons/apple-touch-icon.png" },
};

export const viewport: Viewport = { themeColor: "#7c3aed" };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const { currency, locale, rates, d } = await getPrefs();
  const xmas = christmasOn();
  const cutoff = christmasOrderDeadline().toLocaleDateString("en-UG", { day: "numeric", month: "long", timeZone: "Africa/Kampala" });
  return (
    <html lang={locale} className={font.variable}>
      <body className="font-sans">
        <ShopProvider currency={currency} locale={locale} fromUgx={rates.fromUgx}>
          <Track type="visit" />
          <Header d={d} xmas={xmas ? (Date.now() > christmasOrderDeadline().getTime() ? "late" : cutoff) : undefined} />
          <main className="min-h-[60vh]">{children}</main>
          <Footer />
          <InstallApp />
          <a href={`https://wa.me/${config.whatsapp}`} className="wa-fab fixed bottom-5 right-5 z-40 grid transition-all h-14 w-14 place-items-center rounded-full bg-leaf-500 text-2xl text-white shadow-card hover:bg-leaf-600" aria-label="Chat on WhatsApp">💬</a>
        </ShopProvider>
      </body>
    </html>
  );
}
