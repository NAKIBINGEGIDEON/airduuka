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
  stockQty?: number; // units already in the Kampala store (ready to deliver). Sold units are subtracted automatically.
  lowStockAt?: number; // warn on the dashboard when stockQty falls to this number (default 2)
}

export interface CartLine {
  productId: string;
  variantId?: string;
  size?: string;
  qty: number;
}

export type PaymentMethod = "mtn" | "airtel" | "card";
export type OrderStatus =
  | "pending_payment"
  | "booked"
  | "paid"
  | "ordered_from_china"
  | "at_china_warehouse"
  | "in_transit"
  | "customs"
  | "arrived_kampala"
  | "out_for_delivery"
  | "delivered"
  | "cancelled";

/** One step in an order's journey, shown to the customer on the tracking page. */
export interface TrackingEvent {
  status: OrderStatus;
  at: string;
  note?: string; // e.g. "Flight ET 607 to Entebbe" – visible to the customer
  emailed?: boolean;
}

export interface PaymentRecord {
  id: string;
  amountUGX: number;
  method: "flutterwave" | "demo" | "cash" | "mtn" | "airtel" | "bank" | "other";
  at: string;
  note?: string;
  txId?: string;
}

export interface OrderLine {
  productId: string;
  variantId?: string;
  size?: string;
  title: string;
  image: string;
  qty: number;
  unitPriceUGX: number;
  shippingUGX: number;
  unitCostUGX?: number; // what one unit cost on Taobao/Pinduoduo (in UGX) when ordered – used for profit reports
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
  payment?: { provider: "flutterwave" | "demo" | "manual"; txId?: string; link?: string; raw?: unknown };
  payments?: PaymentRecord[]; // every payment received (online and manual)
  timeline?: TrackingEvent[]; // tracking history, newest last
  shipmentId?: string; // the cargo batch this order travels in
  eta?: string; // expected arrival date (YYYY-MM-DD)
  supplier?: { orderNo?: string; costCNY?: number; chinaTracking?: string; purchasedAt?: string }; // back-office only
  adminNotes?: string; // back-office only, never shown to the customer
  createdAt: string;
  updatedAt: string;
}

/** A consolidated cargo batch: many orders packed together and flown/shipped from China to Uganda. */
export interface Shipment {
  id: string;
  code: string; // e.g. "AIR-2026-12-05"
  mode: "air" | "sea";
  status: "preparing" | "at_china_warehouse" | "in_transit" | "customs" | "arrived_kampala" | "delivered";
  carrier?: string; // cargo agent / airline
  trackingNo?: string; // air waybill (AWB) or bill of lading
  departedAt?: string;
  eta?: string; // YYYY-MM-DD
  weightKg?: number;
  costUGX?: number; // freight + clearance bill paid to the agent
  notes?: string;
  orderIds: string[];
  createdAt: string;
  updatedAt: string;
}

export interface Expense {
  id: string;
  date: string; // YYYY-MM-DD
  category: "freight" | "customs" | "advertising" | "delivery" | "packaging" | "rent" | "salaries" | "fees" | "other";
  amountUGX: number;
  note?: string;
  shipmentId?: string;
  createdAt: string;
}

/** Log of every email/alert the system sent (or would have sent in demo mode). */
export interface Notification {
  id: string;
  orderId?: string;
  channel: "email";
  to: string;
  subject: string;
  status: "sent" | "simulated" | "failed";
  error?: string;
  createdAt: string;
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
