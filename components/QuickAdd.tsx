"use client";
import Link from "next/link";
import { useShop } from "./ShopProvider";
import { track } from "./Track";

/** "Add to cart" straight from a product card. Items with colours or sizes open the product page instead. */
export default function QuickAdd({ productId, slug, category, options, variantId, label = "Add to cart" }: { productId: string; variantId?: string; slug: string; category: string; options: boolean; label?: string }) {
  const { add } = useShop();
  const cls = "mt-2 block w-full rounded-full py-1.5 text-center text-[13px] font-semibold transition";
  if (options) return <Link href={`/products/${slug}`} className={`${cls} bg-white text-ink-900 ring-1 ring-ink-300 hover:bg-ink-100/60`}>See options</Link>;
  return (
    <button
      type="button"
      className={`${cls} bg-brand-500 text-white hover:bg-brand-600`}
      onClick={(e) => {
        e.preventDefault();
        track("cart", { productId, category });
        add({ productId, variantId, qty: 1 });
      }}
    >
      {label}
    </button>
  );
}
