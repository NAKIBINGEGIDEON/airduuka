import { headers } from "next/headers";
import { AddProductForm } from "@/components/AddProductForm";
import { aiEnabled } from "@/lib/ai";
import { config } from "@/lib/config";
import { getRates } from "@/lib/fx";
import { bookmarklet } from "@/lib/grabber";
import AdminNav from "../AdminNav";

export const dynamic = "force-dynamic";
export default async function Page() {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host");
  const site = host ? `${h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https")}://${host}` : config.siteUrl;
  const rates = await getRates();
  return (
    <>
      <AdminNav active="/admin/import" />
      <div className="mx-auto max-w-7xl px-4 py-6 sm:py-8">
        <h1 className="h2">Add a product</h1>
        <p className="mt-1 text-sm text-ink-500">Screenshots + photos from the Taobao / Pinduoduo / 1688 app, or one click from your browser. Airduuka reads the details, translates them, prices them in UGX (+{config.markupPercent}%), publishes and posts to your social pages.</p>
        <div className="mt-6">
          <AddProductForm
            providerReady={Boolean(process.env.IMPORT_API_BASE)}
            aiReady={aiEnabled || Boolean(process.env.GOOGLE_TRANSLATE_API_KEY)}
            readerReady={aiEnabled}
            cnyToUgx={rates.cnyToUgx}
            markupPercent={config.markupPercent}
            bookmarkletHref={bookmarklet(site)}
          />
        </div>
      </div>
    </>
  );
}
