import { getMetalPrices } from "@/lib/prices";
import { Calculator } from "@/components/Calculator";

export const revalidate = 900; // 15 min

export default async function HomePage() {
  const prices = await getMetalPrices();
  return <Calculator initialPrices={prices} />;
}
