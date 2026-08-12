/**
 * Mock provider — deterministic, keyless. Useful for:
 *   - local dev without any API keys
 *   - CI and preview deploys
 *   - screenshots and demos where the same answer should reproduce
 *
 * The responses mirror the tone of the design's mocked chat: measured,
 * grounded in classical opinion, and honest about limits.
 */

import type { LLMProvider } from "./index";

const CANNED = {
  crypto:
    "Yes — the majority contemporary view treats cryptocurrency as a zakatable asset because it functions as a store of value and medium of exchange.\n\nEnter its fair market value in your reporting currency on your zakat date, not what you paid for it. Coins held long-term and coins held for trading are both counted at current value.\n\n(Sources: AMJA resolution 2019, Fiqh Council of North America.)",
  savings:
    "The principal in a savings account is zakatable at its current value on your zakat date, even if it's locked in a fixed deposit.\n\nInterest earned on it is treated separately — the majority view is to give it away in charity, but not to count it as your zakat.",
  loans:
    "A loan you expect to recover is zakatable — count its current outstanding value each year. Doubtful loans are commonly counted only when actually repaid.",
  jewelry:
    "Personal-use jewelry has a scholarly disagreement. The Hanafi view counts all gold and silver jewelry; the Maliki, Shafi'i, and Hanbali views generally exempt jewelry in reasonable personal use.",
  retirement:
    "Only the portion you could actually access on your zakat date is counted. Locked employer matches and unvested amounts are typically excluded until they vest and become accessible.",
  business:
    "Business inventory is zakatable at its cost of acquisition (not sale price). Trade receivables count when you expect them to be recovered. Fixed assets used in the business (machinery, buildings) are not zakatable.",
  default:
    "Zakat is due once each lunar year on wealth that has been held above the nisab threshold for that year. The standard rate is 2.5%. Debts due within the year, and expenses like immediate rent or bills, are typically deducted from your total before applying the rate.",
};

function pick(text: string): string {
  const t = text.toLowerCase();
  if (t.includes("crypto")) return CANNED.crypto;
  if (t.includes("saving") || t.includes("deposit") || t.includes("interest")) return CANNED.savings;
  if (t.includes("loan")) return CANNED.loans;
  if (t.includes("jewel") || t.includes("gold") || t.includes("silver")) return CANNED.jewelry;
  if (t.includes("retire") || t.includes("pension") || t.includes("401")) return CANNED.retirement;
  if (t.includes("business") || t.includes("inventor")) return CANNED.business;
  return CANNED.default;
}

const provider: LLMProvider = {
  name: "mock",
  async chat({ messages }) {
    const lastUser = [...messages].reverse().find((m) => m.role === "user");
    const text = pick(lastUser?.content || "");
    // Simulate a bit of latency so the "typing…" state is visible.
    await new Promise((r) => setTimeout(r, 350));
    return { text };
  },
};

export default provider;
