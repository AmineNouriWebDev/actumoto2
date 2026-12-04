export const PRICE_BUCKET_ORDER = [
  "Moins de 4 000 DT",
  "4 000 – 7 000 DT",
  "7 000 – 10 000 DT",
  "10 000 – 15 000 DT",
  "15 000 – 20 000 DT",
  "Plus de 20 000 DT",
] as const;

export const BUDGET_SLUG_TO_BUCKET: Record<string, string> = {
  "moins-de-4000": "Moins de 4 000 DT",
  "4000-7000": "4 000 – 7 000 DT",
  "7000-10000": "7 000 – 10 000 DT",
  "10000-15000": "10 000 – 15 000 DT",
  "15000-20000": "15 000 – 20 000 DT",
  "plus-de-20000": "Plus de 20 000 DT",
};

export function getPriceBucket(price?: number | null): string | null {
  if (typeof price !== "number" || !Number.isFinite(price) || price <= 0) {
    return null;
  }
  if (price < 4000) return "Moins de 4 000 DT";
  if (price <= 7000) return "4 000 – 7 000 DT";
  if (price <= 10000) return "7 000 – 10 000 DT";
  if (price <= 15000) return "10 000 – 15 000 DT";
  if (price <= 20000) return "15 000 – 20 000 DT";
  return "Plus de 20 000 DT";
}

export function detectDeviceType(userAgent: string): "mobile" | "tablet" | "desktop" {
  const ua = userAgent.toLowerCase();
  if (/ipad|tablet|playbook|silk|(android(?!.*mobile))/i.test(ua)) {
    return "tablet";
  }
  if (/mobile|iphone|ipod|android|blackberry|opera mini|iemobile/i.test(ua)) {
    return "mobile";
  }
  return "desktop";
}

export function isBotUserAgent(userAgent: string): boolean {
  return /bot|crawl|spider|slurp|bingpreview|lighthouse|gtmetrix|headless|curl|wget|python-requests/i.test(
    userAgent
  );
}
