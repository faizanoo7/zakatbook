"use client";

import { useEffect, useState } from "react";
import type { FieldSpec } from "@/lib/zakat";
import { CURRENCIES } from "@/lib/currencies";

export interface PriceHint {
  /** Effective price per gram, in the app's base currency. */
  value: number;
  /** True when the user has manually overridden the live price. */
  isOverride: boolean;
  /** Base currency symbol, e.g. "Rs". */
  symbol: string;
  onChange: (v: number) => void;
  onReset: () => void;
}

interface Props {
  field: FieldSpec;
  value: number;
  /** Currency code for this field; only meaningful when field.unit === "currency". */
  currency: string;
  onChange: (v: number) => void;
  onCurrencyChange?: (code: string) => void;
  onAskGuide: () => void;
  asking?: boolean;
  /** Editable live gold/silver price, shown under gram fields. */
  priceHint?: PriceHint;
}

/**
 * Money / gram field with an inline "?" that summons the guide with this
 * field's context. Uncontrolled text state for smooth typing, syncs to the
 * store as a number on every keystroke.
 */
export function MoneyField({
  field,
  value,
  currency,
  onChange,
  onCurrencyChange,
  onAskGuide,
  asking,
  priceHint,
}: Props) {
  const [text, setText] = useState<string>(value ? String(value) : "");

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value.replace(/[^0-9.]/g, "");
    setText(raw);
    const num = parseFloat(raw);
    onChange(Number.isFinite(num) ? num : 0);
  };

  return (
    <div className="field">
      <label>
        <span style={asking ? { color: "var(--color-accent-700)" } : undefined}>
          {field.label}
        </span>
        <button
          type="button"
          className={`q-btn ${asking ? "active" : ""}`}
          onClick={onAskGuide}
          aria-label={`Ask the guide about ${field.label}`}
          title="Ask the guide"
        >
          ?
        </button>
      </label>
      <div className={`money ${field.unit === "currency" ? "custom" : ""}`}>
        <span className="sym">
          {field.unit === "gram" ? (
            "g"
          ) : (
            <select
              value={currency}
              onChange={(e) => onCurrencyChange?.(e.target.value)}
              aria-label={`Currency for ${field.label}`}
            >
              {CURRENCIES.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.code}
                </option>
              ))}
            </select>
          )}
        </span>
        <input
          type="text"
          inputMode="decimal"
          value={text}
          placeholder={field.unit === "gram" ? "0.0" : "0.00"}
          onChange={handleChange}
        />
      </div>

      {priceHint && <GramPriceEditor {...priceHint} />}

      {asking && (
        <div style={{
          fontSize: 11,
          color: "var(--color-accent-700)",
          marginTop: 4,
          fontStyle: "italic",
        }}>
          Asking the guide about this field ↴
        </div>
      )}
    </div>
  );
}

function GramPriceEditor({ value, isOverride, symbol, onChange, onReset }: PriceHint) {
  const [text, setText] = useState<string>(value ? String(round2(value)) : "");

  // Track the live price as it updates (fetch resolves, currency changes),
  // but stop once the user has an active manual override.
  useEffect(() => {
    if (!isOverride) setText(value ? String(round2(value)) : "");
  }, [value, isOverride]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value.replace(/[^0-9.]/g, "");
    setText(raw);
    const num = parseFloat(raw);
    onChange(Number.isFinite(num) ? num : 0);
  };

  return (
    <div className="price-hint">
      <span className="price-hint-label">
        {isOverride ? "Your price" : "Live price"} · per gram
      </span>
      <div className="money price-money">
        <span className="sym">{symbol}</span>
        <input type="text" inputMode="decimal" value={text} onChange={handleChange} />
      </div>
      {isOverride && (
        <button type="button" className="price-reset" onClick={onReset}>
          Reset to live ↺
        </button>
      )}
    </div>
  );
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}
