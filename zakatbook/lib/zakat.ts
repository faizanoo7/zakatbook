/**
 * Zakat calculation model.
 *
 * Seven sections cover the standard asset categories in most contemporary
 * zakat guidance (AMJA, Fiqh Council of NA, IFA). Each section has fixed
 * "spec" fields matching the design, plus room for user-added "custom" rows.
 *
 * Nothing here talks to the network or the browser — this file is pure
 * arithmetic and shape, safe to import from server or client.
 */

import { convert } from "./fx";
import type { FxRates } from "./fx";

export type FieldUnit = "currency" | "gram";

export interface FieldSpec {
  /** stable id used as the key inside the section's values map */
  id: string;
  label: string;
  /** currency amounts and gram weights are treated differently by totals */
  unit: FieldUnit;
  /** short help text shown in the chat when the user asks about this field */
  help: string;
  /** if true, the value is subtracted from zakatable assets (debts) */
  deductible?: boolean;
}

export interface SectionSpec {
  id: SectionId;
  number: string; // "01", "02", ... — used for display in the design
  title: string;
  fields: FieldSpec[];
  /** allow the user to add their own rows in this section */
  addable?: boolean;
  addableLabel?: string;
  /** section-level note surfaced in the UI */
  note?: string;
}

export type SectionId =
  | "cash"
  | "metals"
  | "investments"
  | "business"
  | "loansGiven"
  | "debts"
  | "agri";

export const SECTIONS: SectionSpec[] = [
  {
    id: "cash",
    number: "01",
    title: "Cash & bank",
    addable: true,
    addableLabel: "Add another account",
    fields: [
      { id: "cash-hand", label: "Cash on hand", unit: "currency", help: "Physical currency you hold — wallet, safe, cash at home." },
      { id: "checking", label: "Checking accounts", unit: "currency", help: "Balances in current / checking accounts on your zakat date." },
      { id: "savings", label: "Savings accounts", unit: "currency", help: "Savings and fixed-deposit principal at current value. Interest is handled separately." },
      { id: "foreign", label: "Foreign currency held", unit: "currency", help: "Foreign currency converted to your reporting currency at today's rate." },
    ],
  },
  {
    id: "metals",
    number: "02",
    title: "Gold & silver",
    note: "Metals are valued at today's spot price on your zakat date.",
    fields: [
      { id: "gold-g", label: "Gold held for the year (grams)", unit: "gram", help: "Total grams of gold you own — bullion, coins, and jewelry beyond personal use." },
      { id: "silver-g", label: "Silver held for the year (grams)", unit: "gram", help: "Total grams of silver you own." },
      { id: "jewelry", label: "Jewelry (personal use, in currency)", unit: "currency", help: "Some scholars exempt personal-use jewelry; enter its market value if you count it." },
    ],
  },
  {
    id: "investments",
    number: "03",
    title: "Investments",
    addable: true,
    addableLabel: "Add another holding",
    fields: [
      { id: "stocks", label: "Stocks & ETFs (market value)", unit: "currency", help: "Market value on your zakat date, not the price you paid." },
      { id: "mutual", label: "Mutual funds", unit: "currency", help: "Current NAV of your holdings." },
      { id: "crypto", label: "Cryptocurrency", unit: "currency", help: "Fair market value of all coins in USD on your zakat date. Held long-term or for trading — both count." },
      { id: "retire", label: "Retirement (accessible portion)", unit: "currency", help: "The portion you can access if you chose to. Locked employer matches are treated separately." },
      { id: "rental", label: "Rental income received", unit: "currency", help: "Rental cash received during the year that you still hold on your zakat date." },
      { id: "pension", label: "Pension (vested, accessible)", unit: "currency", help: "Vested amounts you could withdraw." },
    ],
  },
  {
    id: "business",
    number: "04",
    title: "Business assets",
    addable: true,
    addableLabel: "Add a business line",
    fields: [
      { id: "inventory", label: "Inventory for sale (at cost)", unit: "currency", help: "Goods you own for resale, valued at their cost of acquisition." },
      { id: "receivables", label: "Trade receivables (recoverable)", unit: "currency", help: "Money owed by customers that you expect to recover." },
      { id: "cash-business", label: "Cash in business accounts", unit: "currency", help: "Bank balances held in the business's name." },
    ],
  },
  {
    id: "loansGiven",
    number: "05",
    title: "Loans given",
    fields: [
      { id: "loans-recoverable", label: "Loans you expect to recover", unit: "currency", help: "Loans to friends, family, or businesses that you are confident of getting back." },
      { id: "loans-doubtful", label: "Doubtful loans (only count when repaid)", unit: "currency", help: "Loans whose recovery is uncertain — many scholars advise counting them only when actually returned." },
    ],
  },
  {
    id: "debts",
    number: "06",
    title: "Debts owed",
    note: "These amounts are subtracted from your zakatable assets.",
    fields: [
      { id: "debts-immediate", label: "Immediate debts due within the year", unit: "currency", deductible: true, help: "Bills, rent, and any liability payable within your current zakat year." },
      { id: "debts-long", label: "Deductible portion of long-term debt", unit: "currency", deductible: true, help: "Only the portion payable within this year. Long-term mortgages, for example, only count for the current year's payments." },
    ],
  },
  {
    id: "agri",
    number: "07",
    title: "Agriculture & livestock",
    note: "Different rate rules apply — see the guide.",
    fields: [
      { id: "crops-rain", label: "Rain-fed crops (10% rate)", unit: "currency", help: "Produce watered naturally is zakat-able at 10% of yield, not 2.5%. Enter the value at harvest." },
      { id: "crops-irrigated", label: "Irrigated crops (5% rate)", unit: "currency", help: "Produce watered by artificial means is zakat-able at 5% of yield." },
      { id: "livestock", label: "Livestock (market value equivalent)", unit: "currency", help: "Traditional livestock rates use head-counts; enter the equivalent market value for a rough calculation." },
    ],
  },
];

/**
 * Nisab thresholds (as taught in most classical sources):
 *   silver: 612.36 grams
 *   gold:   87.48 grams
 * The silver nisab is more inclusive and is the default here.
 */
export const NISAB_GRAMS = { silver: 612.36, gold: 87.48 } as const;
export type NisabMethod = "silver" | "gold";

/** The standard zakat rate on wealth categories (2.5%). Crops use their own rates. */
export const ZAKAT_RATE = 0.025;

// ── Value maps ───────────────────────────────────────────────────────────

/**
 * A section's values are keyed by field id. Custom rows carry `label` and
 * `unit` on the row itself, so we don't need a global registry to display them.
 */
export interface CustomRow {
  id: string;      // uuid-ish, generated on add
  label: string;
  unit: FieldUnit;
  value: number;
  /** Currency code for `unit === "currency"` rows; defaults to the base currency when unset. */
  currency?: string;
}
export interface SectionValues {
  fields: Record<string, number>;   // keyed by FieldSpec.id
  /** Currency code per currency-unit field id; defaults to the base currency when unset. */
  fieldCurrency: Record<string, string>;
  custom: CustomRow[];
}
export type FormValues = Record<SectionId, SectionValues>;

export function emptyFormValues(): FormValues {
  const out = {} as FormValues;
  for (const s of SECTIONS) {
    const fields: Record<string, number> = {};
    for (const f of s.fields) fields[f.id] = 0;
    out[s.id] = { fields, fieldCurrency: {}, custom: [] };
  }
  return out;
}

// ── Prices (injected by the caller so this file stays pure) ──────────────

export interface MetalPrices {
  /** Currency per gram of gold. */
  goldPerGram: number;
  /** Currency per gram of silver. */
  silverPerGram: number;
  /** ISO string, when the prices were fetched. */
  fetchedAt: string;
}

// ── Section totals ───────────────────────────────────────────────────────

/**
 * Compute a section's currency subtotal, resolving gram weights to currency
 * via the passed-in prices (already expressed in `baseCurrency`) and
 * converting each currency-unit field from its own tagged currency via `fx`.
 * Debts return positive amounts here — the top-level calculation subtracts
 * them as a group.
 */
export function sectionSubtotal(
  section: SectionSpec,
  values: SectionValues,
  prices: MetalPrices,
  fx: FxRates,
  baseCurrency: string,
): number {
  let total = 0;

  for (const f of section.fields) {
    const raw = values.fields[f.id] ?? 0;
    const currency = values.fieldCurrency[f.id] ?? baseCurrency;
    total += valueInCurrency(raw, f.id, f.unit, currency, prices, fx, baseCurrency);
  }
  for (const row of values.custom) {
    const currency = row.currency ?? baseCurrency;
    total += valueInCurrency(row.value, row.id, row.unit, currency, prices, fx, baseCurrency);
  }
  return round2(total);
}

function valueInCurrency(
  raw: number,
  fieldId: string,
  unit: FieldUnit,
  currency: string,
  prices: MetalPrices,
  fx: FxRates,
  baseCurrency: string,
): number {
  if (!Number.isFinite(raw) || raw <= 0) return 0;
  if (unit === "currency") return convert(raw, currency, baseCurrency, fx);
  // gram: only "gold-g" and "silver-g" have meaningful conversion in the spec,
  // but any custom gram row is treated as silver by default (rare case).
  // `prices` is already expressed in baseCurrency, so no further fx step here.
  if (fieldId === "gold-g") return raw * prices.goldPerGram;
  return raw * prices.silverPerGram; // silver default for grams
}

// ── Full computation ─────────────────────────────────────────────────────

export interface ZakatBreakdown {
  section: SectionId;
  title: string;
  subtotal: number;   // in currency, positive; deductible sections still return positive
  zakat: number;      // rate applied per section (0 for debts — they only deduct)
  deductible: boolean;
}

export interface ZakatComputation {
  perSection: ZakatBreakdown[];
  totalAssets: number;
  totalDeductions: number;
  zakatableAssets: number;
  nisabMethod: NisabMethod;
  nisabValue: number;
  aboveNisab: boolean;
  zakatDue: number;
  filledSections: number;
  totalSections: number;
  prices: MetalPrices;
}

export function computeZakat(
  values: FormValues,
  prices: MetalPrices,
  fx: FxRates,
  baseCurrency: string,
  nisabMethod: NisabMethod = "silver",
): ZakatComputation {
  let totalAssets = 0;
  let totalDeductions = 0;
  let filled = 0;
  const perSection: ZakatBreakdown[] = [];

  for (const section of SECTIONS) {
    const sv = values[section.id];
    const subtotal = sectionSubtotal(section, sv, prices, fx, baseCurrency);
    if (subtotal > 0) filled++;

    // Debts are subtracted from the pot; they aren't zakatable themselves.
    const isDeductible = section.id === "debts";
    if (isDeductible) {
      totalDeductions += subtotal;
    } else {
      totalAssets += subtotal;
    }

    // Agriculture has its own rates and is handled specially — we treat crop
    // fields at their listed rates and livestock at the standard 2.5%.
    let sectionZakat = 0;
    if (section.id === "agri") {
      sectionZakat = agriZakat(sv, fx, baseCurrency);
    } else if (!isDeductible) {
      sectionZakat = round2(subtotal * ZAKAT_RATE);
    }

    perSection.push({
      section: section.id,
      title: section.title,
      subtotal,
      zakat: sectionZakat,
      deductible: isDeductible,
    });
  }

  const zakatableAssets = Math.max(0, round2(totalAssets - totalDeductions));
  const nisabValue = round2(
    NISAB_GRAMS[nisabMethod] *
      (nisabMethod === "silver" ? prices.silverPerGram : prices.goldPerGram),
  );
  const aboveNisab = zakatableAssets >= nisabValue;

  // Zakat due: standard wealth rate on (assets − deductions), plus the
  // separately-rated agri section (which is not further reduced by debts).
  const wealthZakat = aboveNisab ? round2(zakatableAssets * ZAKAT_RATE) : 0;
  const agriSectionZakat =
    perSection.find((s) => s.section === "agri")?.zakat ?? 0;
  const zakatDue = round2(wealthZakat + agriSectionZakat);

  return {
    perSection,
    totalAssets: round2(totalAssets),
    totalDeductions: round2(totalDeductions),
    zakatableAssets,
    nisabMethod,
    nisabValue,
    aboveNisab,
    zakatDue,
    filledSections: filled,
    totalSections: SECTIONS.length,
    prices,
  };
}

function agriZakat(sv: SectionValues, fx: FxRates, baseCurrency: string): number {
  const toBase = (fieldId: string, raw: number) =>
    convert(raw, sv.fieldCurrency[fieldId] ?? baseCurrency, baseCurrency, fx);
  const rain = toBase("crops-rain", sv.fields["crops-rain"] ?? 0);
  const irrig = toBase("crops-irrigated", sv.fields["crops-irrigated"] ?? 0);
  const stock = toBase("livestock", sv.fields["livestock"] ?? 0);
  // Custom rows in the agri section are treated at 2.5% as a safe default.
  const custom = sv.custom.reduce(
    (s, r) => s + convert(r.value || 0, r.currency ?? baseCurrency, baseCurrency, fx),
    0,
  );
  return round2(rain * 0.10 + irrig * 0.05 + (stock + custom) * ZAKAT_RATE);
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

// ── Convenience: find a field's spec by id ───────────────────────────────

export function findField(fieldId: string):
  | { section: SectionSpec; field: FieldSpec }
  | undefined {
  for (const section of SECTIONS) {
    const field = section.fields.find((f) => f.id === fieldId);
    if (field) return { section, field };
  }
  return undefined;
}
