import type { OrderStatus, Shipment } from "./types";

/** The journey of an order, in order. Used by the tracking page, admin and emails. */
export const STATUS_FLOW: OrderStatus[] = ["pending_payment", "booked", "paid", "ordered_from_china", "at_china_warehouse", "in_transit", "customs", "arrived_kampala", "out_for_delivery", "delivered"];

/** Steps the customer sees on the tracking page (payment steps are merged into "Order confirmed"). */
export const TRACK_STEPS: { key: OrderStatus; icon: string }[] = [
  { key: "paid", icon: "✅" },
  { key: "ordered_from_china", icon: "🛍️" },
  { key: "at_china_warehouse", icon: "📦" },
  { key: "in_transit", icon: "✈️" },
  { key: "customs", icon: "🛃" },
  { key: "arrived_kampala", icon: "🏙️" },
  { key: "out_for_delivery", icon: "🛵" },
  { key: "delivered", icon: "🎉" },
];

export const STATUS_INFO: Record<OrderStatus, { label: string; customer: string }> = {
  pending_payment: { label: "Waiting for payment", customer: "We have your order. It will be confirmed as soon as your payment arrives." },
  booked: { label: "Booked (deposit paid)", customer: "Your deposit is in and your item is booked. We are placing the order with our supplier in China." },
  paid: { label: "Order confirmed", customer: "Your payment is in and your order is confirmed. We are placing it with our supplier in China." },
  ordered_from_china: { label: "Ordered from China", customer: "We have bought your item from the supplier in China. It is on its way to our China warehouse." },
  at_china_warehouse: { label: "At our China warehouse", customer: "Your item has reached our warehouse in Guangzhou. We have checked it and packed it for the next flight to Uganda." },
  in_transit: { label: "On the way to Uganda", customer: "Your item is on its way to Entebbe." },
  customs: { label: "Customs clearance", customer: "Your item has landed at Entebbe and is going through URA customs clearance." },
  arrived_kampala: { label: "Arrived in Kampala", customer: "Your item has arrived at our Kampala office. We will call you to arrange delivery or pickup." },
  out_for_delivery: { label: "Out for delivery", customer: "Your item is on its way to you today. Please keep your phone on." },
  delivered: { label: "Delivered", customer: "Your item has been delivered. Thank you for shopping with Airduuka! Please leave a review." },
  cancelled: { label: "Cancelled", customer: "This order has been cancelled. If you paid, we will contact you about your refund." },
};

export const STATUS_LABEL: Record<OrderStatus, string> = Object.fromEntries(Object.entries(STATUS_INFO).map(([k, v]) => [k, v.label])) as Record<OrderStatus, string>;

export const SHIPMENT_STATUSES: Shipment["status"][] = ["preparing", "at_china_warehouse", "in_transit", "customs", "arrived_kampala", "delivered"];
export const SHIPMENT_LABEL: Record<Shipment["status"], string> = {
  preparing: "Preparing (collecting orders)",
  at_china_warehouse: "Packed at China warehouse",
  in_transit: "In transit",
  customs: "Customs clearance",
  arrived_kampala: "Arrived in Kampala",
  delivered: "All delivered",
};

/** How far along the journey a status is (cancelled = -1). */
export const stage = (s: OrderStatus) => STATUS_FLOW.indexOf(s);
