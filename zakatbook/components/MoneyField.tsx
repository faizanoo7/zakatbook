"use client";

import { useState } from "react";
import type { FieldSpec } from "@/lib/zakat";
import { useStore } from "@/lib/store";

interface Props {
  field: FieldSpec;
  value: number;
  onChange: (v: number) => void;
  onAskGuide: () => void;
  asking?: boolean;
}

/**
 * Money / gram field with an inline "?" that summons the guide with this
 * field's context. Uncontrolled text state for smooth typing, syncs to the
 * store as a number on every keystroke.
 */
export function MoneyField({ field, value, onChange, onAskGuide, asking }: Props) {
  const { settings } = useStore();
  const [text, setText] = useState<string>(value ? String(value) : "");

  const sym = field.unit === "gram" ? "g" : settings.currencySymbol;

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
      <div className="money">
        <span className="sym">{sym}</span>
        <input
          type="text"
          inputMode="decimal"
          value={text}
          placeholder={field.unit === "gram" ? "0.0" : "0.00"}
          onChange={handleChange}
        />
      </div>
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
