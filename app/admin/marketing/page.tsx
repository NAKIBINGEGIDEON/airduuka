import { CampaignGenerator } from "@/components/admin";
import { aiEnabled } from "@/lib/ai";
import { list } from "@/lib/db";
import { socialStatus } from "@/lib/social";
import AdminNav from "../AdminNav";

export const dynamic = "force-dynamic";
export default async function Page() {
  const [posts, products] = await Promise.all([list("social_posts"), list("products")]);
  const name = Object.fromEntries(products.map((p) => [p.id, p.title.en]));
  return (
    <>
      <AdminNav active="/admin/marketing" />
      <div className="mx-auto max-w-7xl px-4 py-8">
        <h1 className="h2">AI marketing & social media</h1>
        <div className="mt-4 grid gap-4 md:grid-cols-3">
          <div className="card p-5 text-sm md:col-span-2">
            <h2 className="font-bold">What runs automatically</h2>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-ink-700">
              <li>Every imported product is posted to all connected channels with captions written by Claude for each platform.</li>
              <li>Every day at 6 PM Kampala time, a “Deal of the day” is re-posted from your featured products.</li>
              <li>Every morning, exchange rates and Taobao/Pinduoduo prices are refreshed so your UGX prices stay at +50%.</li>
              <li>New arrivals appear on the website&apos;s Community feed.</li>
            </ul>
          </div>
          <div className="card p-5 text-sm">
            <h2 className="font-bold">Channels</h2>
            <ul className="mt-2 space-y-1">{socialStatus().map((s) => <li key={s.channel} className="capitalize">{s.connected ? "🟢" : "⚪️"} {s.channel}</li>)}</ul>
          </div>
        </div>
        <section className="mt-8">
          <h2 className="text-lg font-bold">Campaign ideas for this month</h2>
          <p className="mb-4 text-sm text-ink-500">Claude looks at your catalogue and the Ugandan calendar (paydays, school terms, holidays, kwanjula season) and writes ready-to-post campaigns.</p>
          <CampaignGenerator aiReady={aiEnabled} />
        </section>
        <section className="mt-10">
          <h2 className="text-lg font-bold">Social post log</h2>
          <div className="card mt-3 overflow-x-auto">
            <table className="w-full text-sm">
              <tbody>
                {posts.slice(0, 60).map((p) => (
                  <tr key={p.id} className="border-t border-ink-100 align-top">
                    <td className="p-3 text-xs text-ink-500">{new Date(p.createdAt).toLocaleString("en-UG")}</td>
                    <td className="p-3 capitalize">{p.channel}</td>
                    <td className="p-3"><b className={p.status === "posted" ? "text-leaf-600" : p.status === "failed" ? "text-red-500" : "text-ink-500"}>{p.status}</b></td>
                    <td className="p-3 text-xs">{name[p.productId]}<p className="mt-1 line-clamp-2 text-ink-500">{p.message}</p>{p.error && <p className="text-red-500">{p.error}</p>}</td>
                  </tr>
                ))}
                {!posts.length && <tr><td className="p-6 text-center text-ink-500">No posts yet. Import a product to see the auto-posts here.</td></tr>}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </>
  );
}
