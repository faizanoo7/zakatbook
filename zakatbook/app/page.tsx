import { getMetalPrices } from "@/lib/prices";
import { getFxRates } from "@/lib/fx";
import { Calculator } from "@/components/Calculator";

export const revalidate = 900; // 15 min

export default async function HomePage() {
  const [prices, fx] = await Promise.all([getMetalPrices(), getFxRates()]);
  return <Calculator initialPrices={prices} initialFx={fx} />;
}
