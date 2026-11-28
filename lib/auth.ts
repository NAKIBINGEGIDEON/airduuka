export const ADMIN_COOKIE = "ad_admin";

export async function adminToken() {
  const pw = adminPassword() ?? "locked:" + Math.random();
  const data = new TextEncoder().encode("airduuka:" + pw);
  const hash = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(hash)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

/** In production the dashboard stays locked until ADMIN_PASSWORD is set. Locally the default is "airduuka-admin". */
export function adminPassword() {
  return process.env.ADMIN_PASSWORD || (process.env.NODE_ENV === "production" ? undefined : "airduuka-admin");
}
