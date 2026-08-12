import { getMetalPrices } from "@/lib/prices";
import { getFxRates } from "@/lib/fx";
import { Results } from "@/components/Results";

export const revalidate = 900;

export default async function ResultsPage() {
  const [prices, fx] = await Promise.all([getMetalPrices(), getFxRates()]);
  return <Results initialPrices={prices} initialFx={fx} />;
}
