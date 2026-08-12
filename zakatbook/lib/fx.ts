/**
 * Live currency exchange rates, relative to USD.
 *
 * Primary source: open.er-api.com (no key required, JSON, updated daily).
 *   GET https://open.er-api.com/v6/latest/USD → { result, rates: { <code>: <units per 1 USD> } }
 *
 * Cached for 15 min, same window as lib/prices.ts, since gold/silver prices
 * (quoted in USD) are converted through these rates for display.
 *
 * ── HOW TO SWAP FX PROVIDERS ──────────────────────────────────────────────
 * Replace `fetchLive()` below with a call to your provider of choice.
 * Return { base: "USD", rates, fetchedAt } and the rest of the app is
 * unchanged.
 * ─────────────────────────────────────────────────────────────────────────
 */

import type { MetalPrices } from "./zakat";

export interface FxRates {
  base: "USD";
  /** Units of each currency code per 1 USD. Always includes USD: 1. */
  rates: Record<string, number>;
  /** ISO string, or "fallback" when the live feed was unreachable. */
  fetchedAt: string;
}

export interface PriceOverrides {
  goldPerGram: number | null;
  silverPerGram: number | null;
}

/** Sensible fallback if the FX API is temporarily unreachable. */
const FALLBACK: FxRates = {
  base: "USD",
  rates: {
    USD: 1,
    PKR: 278,
    INR: 84,
    EUR: 0.92,
    GBP: 0.79,
    AED: 3.67,
    SAR: 3.75,
    MYR: 4.45,
  },
  fetchedAt: "fallback",
};

async function fetchLive(): Promise<FxRates> {
  const res = await fetch("https://open.er-api.com/v6/latest/USD", {
    next: { revalidate: 900 },
  });
  if (!res.ok) throw new Error("fx fetch failed");
  const json = (await res.json()) as { result: string; rates?: Record<string, number> };
  if (json.result !== "success" || !json.rates) throw new Error("fx fetch bad payload");
  return { base: "USD", rates: json.rates, fetchedAt: new Date().toISOString() };
}

export async function getFxRates(): Promise<FxRates> {
  try {
    return await fetchLive();
  } catch (err) {
    console.warn("[fx] live fetch failed, using fallback", err);
    return FALLBACK;
  }
}

/** Converts an amount between two currency codes using USD-relative rates. */
export function convert(amount: number, from: string, to: string, fx: FxRates): number {
  if (!Number.isFinite(amount) || amount === 0) return 0;
  if (from === to) return amount;
  const fromRate = fx.rates[from] ?? 1;
  const toRate = fx.rates[to] ?? 1;
  return (amount / fromRate) * toRate;
}

/**
 * Resolves gold/silver price-per-gram in the app's base currency, honoring
 * any manual overrides the user has set. `livePrices` is always USD-quoted
 * (see lib/prices.ts); overrides are entered directly in `baseCurrency`.
 */
export function applyPriceOverrides(
  livePrices: MetalPrices,
  overrides: PriceOverrides,
  fx: FxRates,
  baseCurrency: string,
): MetalPrices {
  return {
    goldPerGram: overrides.goldPerGram ?? convert(livePrices.goldPerGram, "USD", baseCurrency, fx),
    silverPerGram:
      overrides.silverPerGram ?? convert(livePrices.silverPerGram, "USD", baseCurrency, fx),
    fetchedAt: livePrices.fetchedAt,
  };
}
