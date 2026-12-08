// Digital Asset Links for a future Google Play app (Trusted Web Activity).
// When the Play app exists, set in Vercel:
//   TWA_PACKAGE_NAME=com.airduuka.app
//   TWA_SHA256_FINGERPRINTS=AB:CD:...   (from Play Console → App integrity → App signing; comma-separate several)
// Then the Play app opens full screen without a browser bar.
export const dynamic = "force-dynamic";

export function GET() {
  const pkg = process.env.TWA_PACKAGE_NAME;
  const prints = (process.env.TWA_SHA256_FINGERPRINTS || "").split(",").map((s) => s.trim()).filter(Boolean);
  const body = pkg && prints.length
    ? [{ relation: ["delegate_permission/common.handle_all_urls"], target: { namespace: "android_app", package_name: pkg, sha256_cert_fingerprints: prints } }]
    : [];
  return Response.json(body, { headers: { "Cache-Control": "public, max-age=3600" } });
}
