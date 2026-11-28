/** What one visitor is interested in. Kept in a small cookie ("ad_int") so the server can rank products on the first paint. */
export interface Interest {
  c: Record<string, number>; // category -> score
  v: string[]; // recently viewed product ids (newest first)
  q: string[]; // recent search words
  s?: string; // first traffic source
}

export const INTEREST_COOKIE = "ad_int";
export const emptyInterest = (): Interest => ({ c: {}, v: [], q: [] });

export function parseInterest(raw?: string): Interest {
  if (!raw) return emptyInterest();
  try {
    const j = JSON.parse(decodeURIComponent(raw));
    return { c: j.c ?? {}, v: Array.isArray(j.v) ? j.v : [], q: Array.isArray(j.q) ? j.q : [], s: j.s };
  } catch {
    return emptyInterest();
  }
}

export function hasInterest(i: Interest) {
  return Object.keys(i.c).length > 0 || i.v.length > 0 || i.q.length > 0;
}
