import { NextResponse } from "next/server";
import { getFxRates } from "@/lib/fx";

// 15-min edge cache — matches lib/fx.ts revalidate
export const revalidate = 900;

export async function GET() {
  const fx = await getFxRates();
  return NextResponse.json(fx, {
    headers: {
      "Cache-Control": "public, s-maxage=900, stale-while-revalidate=1800",
    },
  });
}
