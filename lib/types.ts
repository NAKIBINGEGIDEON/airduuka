export type Locale = "en" | "lg" | "sw";
export type Platform = "taobao" | "pinduoduo" | "1688" | "manual";

export interface LocalizedText {
  en: string;
  lg?: string;
  sw?: string;
  zh?: string; // original Chinese text from the source
}

export interface Variant {
  id: string;
  name: LocalizedText;
  originPriceCNY?: number; // overrides product price if set
  image?: string; // photo of this colour/option, shown when the customer picks it
}

export interface Product {
  id: string;
  slug: string;
  title: LocalizedText;
  description: LocalizedText;
  category: string;
  brand?: string;
  images: string[];
  originPriceCNY: number; // price on Taobao / Pinduoduo, before markup
  weightKg: number; // used for shipping estimate
  variants: Variant[];
  sizes?: string[]; // e.g. ["S","M","L"] or ["36","37",...] – customer must pick one
  source: { platform: Platform; url?: string; itemId?: string; lastSyncedAt?: string };
  stock: "in_stock" | "preorder" | "out_of_stock";
  featured?: boolean;
  priceOverrideUGX?: number; // admin can fix a price manually
  createdAt: string;
  updatedAt: string;
  socialPostedAt?: string;
  views?: number; // product page views (for "Trending now")
  carts?: number; // times added to cart
}

export interface CartLine {
  productId: string;
  variantId?: string;
  size?: string;
  qty: number;
}

export type PaymentMethod = "mtn" | "airtel" | "card";
export type OrderStatus = "pending_payment" | "booked" | "paid" | "ordered_from_china" | "in_transit" | "arrived_kampala" | "delivered" | "cancelled";

export interface OrderLine {
  productId: string;
  variantId?: string;
  size?: string;
  title: string;
  image: string;
  qty: number;
  unitPriceUGX: number;
  shippingUGX: number;
}

export interface Order {
  id: string;
  ref: string;
  customer: { name: string; phone: string; email?: string; district: string; address: string };
  lines: OrderLine[];
  subtotalUGX: number;
  shippingUGX: number;
  totalUGX: number;
  payMode: "full" | "booking";
  amountDueNowUGX: number;
  amountPaidUGX: number;
  txRef?: string; // reference of the current payment attempt (deposit uses ref, balance uses ref-BAL)
  paymentMethod: PaymentMethod;
  displayCurrency: string;
  status: OrderStatus;
  payment?: { provider: "flutterwave" | "demo"; txId?: string; link?: string; raw?: unknown };
  createdAt: string;
  updatedAt: string;
}

export interface SocialPost {
  id: string;
  productId: string;
  channel: "facebook" | "instagram" | "whatsapp" | "tiktok" | "telegram";
  status: "posted" | "simulated" | "failed" | "skipped";
  message: string;
  externalId?: string;
  error?: string;
  createdAt: string;
}

export interface CommunityPost {
  id: string;
  author: string;
  district?: string;
  text: string;
  productId?: string;
  rating?: number;
  likes: number;
  kind: "review" | "question" | "new_arrival";
  /** Reviews only: set by /api/reviews when the writer's order contains this product and has arrived. */
  verified?: boolean;
  orderId?: string;
  createdAt: string;
}

export interface Subscriber {
  id: string;
  channel: "whatsapp" | "email";
  contact: string; // phone in international format (2567...) or email
  createdAt: string;
}

export interface Event {
  id: string;
  type: "visit" | "view" | "search" | "cart";
  productId?: string;
  category?: string;
  q?: string;
  source?: string; // where the visitor came from: facebook, tiktok, whatsapp, google, direct…
  createdAt: string;
}
