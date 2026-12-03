import { list } from "./db";
import type { CommunityPost, OrderStatus } from "./types";

/** An order can be reviewed once the goods have reached the customer (or Kampala pickup). */
export const REVIEWABLE: OrderStatus[] = ["arrived_kampala", "out_for_delivery", "delivered"];

export async function verifiedReviews(): Promise<CommunityPost[]> {
  return (await list("community_posts")).filter((c) => c.kind === "review" && c.verified && c.productId);
}

export type RatingSummary = { avg: number; count: number };
export function summarize(reviews: CommunityPost[]): Record<string, RatingSummary> {
  const out: Record<string, RatingSummary> = {};
  for (const r of reviews) {
    const s = (out[r.productId!] ??= { avg: 0, count: 0 });
    s.avg = (s.avg * s.count + (r.rating ?? 0)) / (s.count + 1);
    s.count++;
  }
  return out;
}
