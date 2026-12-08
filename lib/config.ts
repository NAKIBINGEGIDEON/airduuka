const num = (v: string | undefined, d: number) => (v && !isNaN(Number(v)) ? Number(v) : d);

export const config = {
  siteName: process.env.NEXT_PUBLIC_SITE_NAME || "Airduuka",
  siteUrl:
    process.env.NEXT_PUBLIC_SITE_URL ||
    (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000"),
  markupPercent: num(process.env.MARKUP_PERCENT, 50),
  shippingPerKgUGX: num(process.env.SHIPPING_UGX_PER_KG, 45000),
  shippingMinUGX: num(process.env.SHIPPING_MIN_UGX, 15000),
  // Uganda import duty + VAT + withholding + URA/agent fees, as % of (item cost + freight). Research put this at ~45-55%.
  clearancePercent: num(process.env.CLEARANCE_PERCENT, 50),
  bookingDepositPercent: num(process.env.BOOKING_DEPOSIT_PERCENT, 30),
  deliveryDays: "10–18 days",
  // Business contact (gideon, 2026-11-28). Override with env vars if they change.
  supportPhone: process.env.NEXT_PUBLIC_SUPPORT_PHONE || "+256 768 465 981",
  whatsapp: process.env.NEXT_PUBLIC_WHATSAPP || "256768465981",
  supportEmail: process.env.NEXT_PUBLIC_SUPPORT_EMAIL || "nakibingegideon7@gmail.com",
  // Social pages, shown in the footer and on /community. Leave one empty ("") to hide it.
  // To add Instagram/TikTok: paste the link here, or set the env var on Vercel and redeploy.
  social: {
    facebook: process.env.NEXT_PUBLIC_FACEBOOK_URL || "https://www.facebook.com/profile.php?id=61597363469719",
    instagram: process.env.NEXT_PUBLIC_INSTAGRAM_URL || "",
    tiktok: process.env.NEXT_PUBLIC_TIKTOK_URL || "",
  },
};

/** Social links that are set, in display order, with WhatsApp last. */
export const socialLinks = () =>
  [
    { name: "Facebook", url: config.social.facebook, cls: "bg-[#1877f2]" },
    { name: "Instagram", url: config.social.instagram, cls: "bg-gradient-to-r from-[#f58529] via-[#dd2a7b] to-[#8134af]" },
    { name: "TikTok", url: config.social.tiktok, cls: "bg-black" },
    { name: "WhatsApp", url: `https://wa.me/${config.whatsapp}`, cls: "bg-leaf-500" },
  ].filter((s) => s.url);

export const CURRENCIES = [
  { code: "UGX", label: "Uganda Shilling", flag: "🇺🇬", decimals: 0 },
  { code: "KES", label: "Kenya Shilling", flag: "🇰🇪", decimals: 0 },
  { code: "TZS", label: "Tanzania Shilling", flag: "🇹🇿", decimals: 0 },
  { code: "RWF", label: "Rwanda Franc", flag: "🇷🇼", decimals: 0 },
  { code: "SSP", label: "South Sudan Pound", flag: "🇸🇸", decimals: 0 },
  { code: "CDF", label: "Congo Franc", flag: "🇨🇩", decimals: 0 },
  { code: "USD", label: "US Dollar", flag: "🇺🇸", decimals: 2 },
  { code: "EUR", label: "Euro", flag: "🇪🇺", decimals: 2 },
  { code: "GBP", label: "British Pound", flag: "🇬🇧", decimals: 2 },
] as const;
export type CurrencyCode = (typeof CURRENCIES)[number]["code"];

export const COUNTRY_TO_CURRENCY: Record<string, CurrencyCode> = {
  UG: "UGX", KE: "KES", TZ: "TZS", RW: "RWF", SS: "SSP", CD: "CDF", US: "USD", GB: "GBP",
  DE: "EUR", FR: "EUR", IT: "EUR", NL: "EUR", ES: "EUR", BE: "EUR", IE: "EUR",
};

export const CATEGORIES = [
  { id: "phones", en: "Phones & Gadgets", lg: "Essimu n'ebyuma", sw: "Simu na Vifaa", icon: "📱" },
  { id: "fashion", en: "Fashion", lg: "Engoye", sw: "Mitindo", icon: "👗" },
  { id: "shoes", en: "Shoes & Bags", lg: "Engatto n'ensawo", sw: "Viatu na Mikoba", icon: "👟" },
  { id: "home", en: "Home & Kitchen", lg: "Awaka n'efumbiro", sw: "Nyumbani na Jikoni", icon: "🍳" },
  { id: "beauty", en: "Beauty", lg: "Obulungi", sw: "Urembo", icon: "💄" },
  { id: "electronics", en: "Electronics", lg: "Ebyuma by'amasannyalaze", sw: "Elektroniki", icon: "🔌" },
  { id: "kids", en: "Kids & Baby", lg: "Abaana", sw: "Watoto", icon: "🧸" },
  { id: "business", en: "Business Supplies", lg: "Eby'obusuubuzi", sw: "Vifaa vya Biashara", icon: "📦" },
];

export const DISTRICTS = ["Kampala", "Wakiso", "Mukono", "Entebbe", "Jinja", "Mbarara", "Gulu", "Mbale", "Masaka", "Fort Portal", "Lira", "Arua", "Hoima", "Kabale", "Soroti", "Other"];
