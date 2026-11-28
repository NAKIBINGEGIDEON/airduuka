import Link from "next/link";
import { ProductRow, RemoveSamples } from "@/components/admin";
import { list } from "@/lib/db";
import { getRates } from "@/lib/fx";
import { unitPriceUGX } from "@/lib/pricing";
import AdminNav from "../AdminNav";

export const dynamic = "force-dynamic";
export default async function Page() {
  const [products, rates] = await Promise.all([list("products"), getRates()]);
  return (
    <>
      <AdminNav active="/admin/products" />
      <div className="mx-auto max-w-7xl px-4 py-8">
        <div className="flex items-center justify-between"><h1 className="h2">Products & prices</h1><div className="flex gap-2"><RemoveSamples count={products.filter((p) => p.id.startsWith("seed_")).length} /><Link href="/admin/import" className="btn-primary">+ Import</Link></div></div>
        <p className="mt-1 text-sm text-ink-500">Prices update automatically from the exchange rate. Type a number in “Fixed price” to override.</p>
        <div className="card mt-6 overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-ink-100/50 text-left text-xs uppercase text-ink-500"><tr><th className="p-3">Product</th><th className="p-3">Cost</th><th className="p-3">Sell price</th><th className="p-3">Fixed price</th><th className="p-3">Stock</th><th className="p-3">Featured</th><th className="p-3"></th></tr></thead>
            <tbody>
              {products.map((p) => (
                <ProductRow key={p.id} p={{ id: p.id, slug: p.slug, title: p.title.en, image: p.images[0], cny: p.originPriceCNY, costUGX: Math.round(p.originPriceCNY * rates.cnyToUgx), priceUGX: unitPriceUGX(p, rates), override: p.priceOverrideUGX, featured: p.featured, stock: p.stock, posted: p.socialPostedAt }} />
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
