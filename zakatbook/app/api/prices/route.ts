import { NextResponse } from "next/server";
import { getMetalPrices } from "@/lib/prices";

// 15-min edge cache — matches lib/prices.ts revalidate
export const revalidate = 900;

export async function GET() {
  const prices = await getMetalPrices();
  return NextResponse.json(prices, {
    headers: {
      "Cache-Control": "public, s-maxage=900, stale-while-revalidate=1800",
    },
  });
}
