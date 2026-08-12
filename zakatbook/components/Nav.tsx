"use client";

import Link from "next/link";
import { useStore } from "@/lib/store";
import { CalendarIcon, DownloadIcon } from "./Icon";

interface NavProps {
  active: "calculator" | "guide" | "history" | "about";
}

const CURRENCIES: Array<{ code: string; symbol: string }> = [
  { code: "USD", symbol: "$" },
  { code: "EUR", symbol: "€" },
  { code: "GBP", symbol: "£" },
  { code: "PKR", symbol: "₨" },
  { code: "INR", symbol: "₹" },
  { code: "AED", symbol: "د.إ" },
  { code: "SAR", symbol: "﷼" },
  { code: "MYR", symbol: "RM" },
];

export function Nav({ active }: NavProps) {
  const { settings, updateSettings } = useStore();

  const onCurrencyChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const found = CURRENCIES.find((c) => c.code === e.target.value);
    if (found) updateSettings({ currency: found.code, currencySymbol: found.symbol });
  };

  return (
    <nav className="nav">
      <Link href="/" className="brand" style={{ textDecoration: "none", color: "inherit" }}>
        Zakat<em>·</em>book
      </Link>
      <div className="nav-links">
        <Link href="/" className={active === "calculator" ? "on" : undefined}>Calculator</Link>
        <Link href="/guide" className={active === "guide" ? "on" : undefined}>Guide</Link>
        <Link href="/history" className={active === "history" ? "on" : undefined}>History</Link>
        <Link href="/about" className={active === "about" ? "on" : undefined}>About zakat</Link>
      </div>
      <div style={{ flex: 1 }} />
      <div className="chip" title="Your zakat date">
        <CalendarIcon size={12} />
        <span>{settings.hijriDate}</span>
      </div>
      <label className="chip" style={{ padding: 0, overflow: "hidden" }}>
        <select
          value={settings.currency}
          onChange={onCurrencyChange}
          aria-label="Reporting currency"
          style={{
            border: 0,
            background: "transparent",
            padding: "5px 10px",
            font: "inherit",
            color: "inherit",
            cursor: "pointer",
            outline: "none",
          }}
        >
          {CURRENCIES.map((c) => (
            <option key={c.code} value={c.code}>
              {c.code} {c.symbol}
            </option>
          ))}
        </select>
      </label>
      <Link href="/results" className="action secondary" style={{ textDecoration: "none" }}>
        <DownloadIcon size={14} />
        Export
      </Link>
    </nav>
  );
}
