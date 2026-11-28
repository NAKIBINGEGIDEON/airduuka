import { ImportForm } from "@/components/admin";
import { aiEnabled } from "@/lib/ai";
import AdminNav from "../AdminNav";

export const dynamic = "force-dynamic";
export default function Page() {
  return (
    <>
      <AdminNav active="/admin/import" />
      <div className="mx-auto max-w-7xl px-4 py-8">
        <h1 className="h2">Import from Taobao / Pinduoduo</h1>
        <p className="mt-1 text-sm text-ink-500">Paste a product link. Airduuka translates it, prices it in UGX (+ markup), publishes it and posts it to your social pages automatically.</p>
        <div className="mt-6"><ImportForm providerReady={Boolean(process.env.IMPORT_API_BASE)} aiReady={aiEnabled || Boolean(process.env.GOOGLE_TRANSLATE_API_KEY)} /></div>
      </div>
    </>
  );
}
