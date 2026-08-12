"use client";

import { useState } from "react";
import type { SectionSpec, MetalPrices } from "@/lib/zakat";
import { sectionSubtotal } from "@/lib/zakat";
import type { FxRates } from "@/lib/fx";
import { CURRENCIES } from "@/lib/currencies";
import { useStore } from "@/lib/store";
import { MoneyField, type PriceHint } from "./MoneyField";
import { ChevronRightIcon, PlusIcon, TrashIcon } from "./Icon";

interface Props {
  section: SectionSpec;
  active?: boolean;
  /** Gold/silver price per gram, already resolved to the base currency. */
  prices: MetalPrices;
  fx: FxRates;
  askingFieldId: string | null;
  onAskGuide: (fieldId: string) => void;
}

function formatMoney(n: number, symbol: string): string {
  return `${symbol}${n.toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function SectionCard({ section, active, prices, fx, askingFieldId, onAskGuide }: Props) {
  const {
    values,
    settings,
    setFieldValue,
    setFieldCurrency,
    addCustomRow,
    removeCustomRow,
    updateCustomRow,
    priceOverrides,
    setPriceOverride,
  } = useStore();
  const sv = values[section.id];
  const subtotal = sectionSubtotal(section, sv, prices, fx, settings.currency);
  const [collapsed, setCollapsed] = useState(false);

  const useThree = section.fields.length === 3 && section.id === "metals";

  return (
    <div className={`section ${active ? "" : ""}`} id={`section-${section.id}`}>
      <div
        className="sec-head"
        role="button"
        tabIndex={0}
        aria-expanded={!collapsed}
        onClick={() => setCollapsed((c) => !c)}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            setCollapsed((c) => !c);
          }
        }}
      >
        <div className="sec-title-row">
          <ChevronRightIcon size={14} className={`sec-chevron ${collapsed ? "" : "open"}`} />
          <span className="sec-no">{section.number}.</span>
          <h2 className={`sec-title ${active ? "active" : ""}`}>{section.title}</h2>
        </div>
        <div className="sec-sum">
          Subtotal <b>{formatMoney(subtotal, settings.currencySymbol)}</b>
        </div>
      </div>

      {!collapsed && (
      <>
      <div className={`fields ${useThree ? "three" : ""}`}>
        {section.fields.map((field) => {
          const metal = field.id === "gold-g" ? "gold" : field.id === "silver-g" ? "silver" : null;
          const priceHint: PriceHint | undefined = metal
            ? {
                value: metal === "gold" ? prices.goldPerGram : prices.silverPerGram,
                isOverride:
                  (metal === "gold" ? priceOverrides.goldPerGram : priceOverrides.silverPerGram) !=
                  null,
                symbol: settings.currencySymbol,
                onChange: (v) => setPriceOverride(metal, v),
                onReset: () => setPriceOverride(metal, null),
              }
            : undefined;

          return (
            <MoneyField
              key={field.id}
              field={field}
              value={sv.fields[field.id] ?? 0}
              currency={sv.fieldCurrency[field.id] ?? settings.currency}
              onChange={(v) => setFieldValue(section.id, field.id, v)}
              onCurrencyChange={(c) => setFieldCurrency(section.id, field.id, c)}
              onAskGuide={() => onAskGuide(field.id)}
              asking={askingFieldId === field.id}
              priceHint={priceHint}
            />
          );
        })}
      </div>

      {section.note && <p className="section-note">{section.note}</p>}

      {sv.custom.length > 0 && (
        <div style={{ marginTop: 14, display: "flex", flexDirection: "column", gap: 10 }}>
          {sv.custom.map((row) => (
            <div key={row.id} className="custom-row">
              <input
                type="text"
                className="label-in"
                value={row.label}
                placeholder="Label (e.g. Chase savings)"
                onChange={(e) =>
                  updateCustomRow(section.id, row.id, { label: e.target.value })
                }
              />
              <div className="money custom">
                <span className="sym">
                  <select
                    value={row.unit === "gram" ? "gram" : row.currency ?? settings.currency}
                    onChange={(e) => {
                      const v = e.target.value;
                      if (v === "gram") {
                        updateCustomRow(section.id, row.id, { unit: "gram" });
                      } else {
                        updateCustomRow(section.id, row.id, { unit: "currency", currency: v });
                      }
                    }}
                    aria-label="Unit"
                  >
                    {CURRENCIES.map((c) => (
                      <option key={c.code} value={c.code}>
                        {c.code}
                      </option>
                    ))}
                    <option value="gram">g (grams)</option>
                  </select>
                </span>
                <input
                  type="text"
                  inputMode="decimal"
                  value={row.value || ""}
                  placeholder="0.00"
                  onChange={(e) => {
                    const raw = e.target.value.replace(/[^0-9.]/g, "");
                    const num = parseFloat(raw);
                    updateCustomRow(section.id, row.id, {
                      value: Number.isFinite(num) ? num : 0,
                    });
                  }}
                />
              </div>
              <button
                type="button"
                className="rm-btn"
                aria-label={`Remove ${row.label || "row"}`}
                onClick={() => removeCustomRow(section.id, row.id)}
              >
                <TrashIcon size={14} />
              </button>
            </div>
          ))}
        </div>
      )}

      {section.addable && (
        <button
          type="button"
          className="row-add"
          onClick={() =>
            addCustomRow(section.id, {
              label: "",
              unit: "currency",
              value: 0,
            })
          }
        >
          <PlusIcon size={12} /> {section.addableLabel || "Add another row"}
        </button>
      )}
      </>
      )}
    </div>
  );
}

/**
 * A collapsed placeholder shown for sections the user hasn't opened yet in
 * the design. Kept for parity with the mockup; not used by default since
 * every section is expanded.
 */
export function SectionPlaceholder({ section }: { section: SectionSpec }) {
  return (
    <div className="section muted">
      <div className="sec-head">
        <div className="sec-title-row">
          <span className="sec-no">{section.number}.</span>
          <h2 className="sec-title">{section.title}</h2>
        </div>
        <div className="sec-sum">
          Not started · <span style={{ color: "var(--color-accent-700)" }}>Begin ▸</span>
        </div>
      </div>
    </div>
  );
}
