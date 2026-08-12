import { getMetalPrices } from "@/lib/prices";
import { Results } from "@/components/Results";

export const revalidate = 900;

export default async function ResultsPage() {
  const prices = await getMetalPrices();
  return <Results initialPrices={prices} />;
}
