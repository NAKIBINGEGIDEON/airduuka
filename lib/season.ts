/**
 * Seasonal theme. "auto" shows Christmas from 20 Nov to 6 Jan (Kampala time) and switches off by itself.
 * Override with the env var SEASON=christmas (always on) or SEASON=off (always off).
 */
export function christmasOn(now = new Date()) {
  const mode = (process.env.SEASON || "auto").toLowerCase();
  if (mode === "off") return false;
  if (mode === "christmas") return true;
  const kla = new Date(now.getTime() + 3 * 3600_000); // UTC+3
  const m = kla.getUTCMonth() + 1;
  const d = kla.getUTCDate();
  return (m === 11 && d >= 20) || m === 12 || (m === 1 && d <= 6);
}

/** Last day to order so air cargo (max 18 days) lands before 25 Dec. */
export function christmasOrderDeadline(now = new Date()) {
  const year = now.getUTCMonth() === 0 ? now.getUTCFullYear() - 1 : now.getUTCFullYear();
  return new Date(Date.UTC(year, 11, 7, 20, 59)); // 7 Dec, 23:59 Kampala
}
