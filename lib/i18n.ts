import type { Locale } from "./types";

// Luganda & Swahili UI strings – have a native speaker review before launch.
const dict = {
  en: {
    search: "Search phones, shoes, dresses…", shopNow: "Shop now", cart: "Cart", addToCart: "Add to cart", bookNow: "Book with deposit",
    community: "Community", allProducts: "All products", categories: "Categories", newArrivals: "New arrivals", trending: "Trending in Uganda",
    shippingNote: "+ shipping & clearance", deliveredIn: "Delivered to Uganda in", checkout: "Checkout", total: "Total", track: "Track order",
    heroTitle: "Shop China. Pay in Shillings. Delivered to your door.", heroSub: "Thousands of products from Taobao & Pinduoduo — translated, priced in UGX, paid with Mobile Money.",
    howItWorks: "How it works", preorder: "Pre-order",
  },
  lg: {
    search: "Noonya essimu, engatto, engoye…", shopNow: "Gula kati", cart: "Akasero", addToCart: "Teeka mu kasero", bookNow: "Kwata ekintu (deposit)",
    community: "Abantu baffe", allProducts: "Ebintu byonna", categories: "Ebika", newArrivals: "Ebipya", trending: "Ebisinga okugulwa mu Uganda",
    shippingNote: "+ okusindika n'emisolo", deliveredIn: "Kituuka mu Uganda mu", checkout: "Sasula", total: "Omugatte", track: "Laba order yo",
    heroTitle: "Gula okuva e China. Sasula mu Shillingi. Tukuleetera ewaka.", heroSub: "Ebintu nkumi na nkumi okuva ku Taobao ne Pinduoduo — mu Luganda, mu UGX, osasule ne Mobile Money.",
    howItWorks: "Bwe kikola", preorder: "Bookinga",
  },
  sw: {
    search: "Tafuta simu, viatu, magauni…", shopNow: "Nunua sasa", cart: "Kikapu", addToCart: "Weka kikapuni", bookNow: "Weka oda kwa amana",
    community: "Jumuiya", allProducts: "Bidhaa zote", categories: "Makundi", newArrivals: "Bidhaa mpya", trending: "Zinazovuma Uganda",
    shippingNote: "+ usafirishaji na ushuru", deliveredIn: "Inafika Uganda ndani ya", checkout: "Lipa", total: "Jumla", track: "Fuatilia oda",
    heroTitle: "Nunua kutoka China. Lipa kwa Shilingi. Tunaleta mlangoni.", heroSub: "Maelfu ya bidhaa kutoka Taobao na Pinduoduo — zimetafsiriwa, bei kwa UGX, lipa kwa Mobile Money.",
    howItWorks: "Inavyofanya kazi", preorder: "Oda mapema",
  },
} satisfies Record<Locale, Record<string, string>>;

export type Dict = (typeof dict)["en"];
export const getDict = (l: string): Dict => dict[(l as Locale) in dict ? (l as Locale) : "en"];
export const LOCALES: { code: Locale; label: string }[] = [
  { code: "en", label: "English" },
  { code: "lg", label: "Luganda" },
  { code: "sw", label: "Kiswahili" },
];
