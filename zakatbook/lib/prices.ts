/**
 * Live gold & silver spot prices.
 *
 * Primary source: gold-api.com (no key required, JSON, updated frequently).
 * Endpoints:
 *   GET https://api.gold-api.com/price/XAU  → { price: <USD per troy oz> }
 *   GET https://api.gold-api.com/price/XAG  → { price: <USD per troy oz> }
 *
 * We convert USD/oz → USD/g (1 troy oz = 31.1034768 g) and cache for 15 min.
 *
 * ── HOW TO SWAP PRICE PROVIDERS ──────────────────────────────────────────
 * Replace `fetchLive()` below with a call to your provider of choice.
 * Return { goldPerGram, silverPerGram, fetchedAt } and the rest of the app
 * is unchanged.
 * ─────────────────────────────────────────────────────────────────────────
 */

import type { MetalPrices } from "./zakat";

const TROY_OZ_TO_GRAM = 31.1034768;

/** Sensible fallback if the price API is temporarily unreachable. */
const FALLBACK: MetalPrices = {
  goldPerGram: 90.0,   // ≈ USD 2,800 / oz — close to recent spot
  silverPerGram: 1.05, // ≈ USD 32.5 / oz
  fetchedAt: "fallback",
};

async function fetchLive(): Promise<MetalPrices> {
  const [xau, xag] = await Promise.all([
    fetch("https://api.gold-api.com/price/XAU", { next: { revalidate: 900 } }),
    fetch("https://api.gold-api.com/price/XAG", { next: { revalidate: 900 } }),
  ]);
  if (!xau.ok || !xag.ok) throw new Error(`price fetch failed`);
  const xauJson = (await xau.json()) as { price: number };
  const xagJson = (await xag.json()) as { price: number };
  return {
    goldPerGram: xauJson.price / TROY_OZ_TO_GRAM,
    silverPerGram: xagJson.price / TROY_OZ_TO_GRAM,
    fetchedAt: new Date().toISOString(),
  };
}

export async function getMetalPrices(): Promise<MetalPrices> {
  try {
    return await fetchLive();
  } catch (err) {
    console.warn("[prices] live fetch failed, using fallback", err);
    return FALLBACK;
  }
}
