import { config } from "./config";
import type { FxRates } from "./fx";
import type { Product } from "./types";

const roundUp = (n: number, step: number) => Math.ceil(n / step) * step;

const originCNY = (p: Product, variantId?: string) =>
  (variantId ? p.variants.find((x) => x.id === variantId)?.originPriceCNY : undefined) ?? p.originPriceCNY;

/**
 * Item price in UGX = origin price (CNY) x exchange rate x (1 + markup).
 * Shipping & clearance is NOT included and NOT marked up – it is charged separately.
 */
export function unitPriceUGX(p: Product, rates: FxRates, variantId?: string) {
  if (p.priceOverrideUGX) return p.priceOverrideUGX;
  return roundUp(originCNY(p, variantId) * rates.cnyToUgx * (1 + config.markupPercent / 100), 500);
}

/**
 * "Shipping & clearance" fee, charged at cost so orders never lose money:
 *   freight  = max(minimum, weight x qty x rate per kg)
 *   clearance = CLEARANCE_PERCENT x (origin cost + freight)   (Uganda duty, VAT, URA/agent fees)
 */
export function shippingBreakdown(p: Product, rates: FxRates, qty = 1, variantId?: string) {
  const originUGX = originCNY(p, variantId) * rates.cnyToUgx * qty;
  const freight = Math.max(config.shippingMinUGX, p.weightKg * qty * config.shippingPerKgUGX);
  const clearance = (originUGX + freight) * (config.clearancePercent / 100);
  return { freightUGX: roundUp(freight, 500), clearanceUGX: roundUp(clearance, 500), totalUGX: roundUp(freight + clearance, 500) };
}

export function shippingUGX(p: Product, rates: FxRates, qty = 1, variantId?: string) {
  return shippingBreakdown(p, rates, qty, variantId).totalUGX;
}

export function priceBreakdown(p: Product, rates: FxRates, variantId?: string) {
  const cny = originCNY(p, variantId);
  return { cny, originUGX: Math.round(cny * rates.cnyToUgx), sellUGX: unitPriceUGX(p, rates, variantId), ship: shippingBreakdown(p, rates, 1, variantId) };
}
