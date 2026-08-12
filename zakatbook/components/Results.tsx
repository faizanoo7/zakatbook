"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { computeZakat, type MetalPrices } from "@/lib/zakat";
import { applyPriceOverrides, type FxRates } from "@/lib/fx";
import { useStore } from "@/lib/store";
import { Nav } from "./Nav";
import { CheckIcon, DownloadIcon, ShareIcon } from "./Icon";

interface Props {
  initialPrices: MetalPrices;
  initialFx: FxRates;
}

function money(n: number, symbol: string): string {
  return `${symbol}${n.toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function Results({ initialPrices, initialFx }: Props) {
  const {
    values,
    settings,
    prices,
    fx,
    priceOverrides,
    history,
    saveToHistory,
    markHistoryPaid,
  } = useStore();
  const activePrices = prices ?? initialPrices;
  const activeFx = fx ?? initialFx;
  const effectivePrices = useMemo(
    () => applyPriceOverrides(activePrices, priceOverrides, activeFx, settings.currency),
    [activePrices, priceOverrides, activeFx, settings.currency],
  );
  const [savedId, setSavedId] = useState<string | null>(null);

  const computation = useMemo(
    () => computeZakat(values, effectivePrices, activeFx, settings.currency, settings.nisabMethod),
    [values, effectivePrices, activeFx, settings.currency, settings.nisabMethod],
  );

  const lastYear = history.find((h) => h.paidAt);
  const diff = lastYear ? computation.zakatDue - lastYear.zakatDue : null;

  const handleSave = () => {
    if (savedId) return;
    const rec = saveToHistory({
      year: settings.hijriDate.replace(" AH", "") + " AH",
      date: new Date().toISOString(),
      zakatDue: computation.zakatDue,
      zakatableAssets: computation.zakatableAssets,
      currency: settings.currency,
    });
    setSavedId(rec.id);
  };

  const handleMarkPaid = () => {
    let id = savedId;
    if (!id) {
      const rec = saveToHistory({
        year: settings.hijriDate.replace(" AH", "") + " AH",
        date: new Date().toISOString(),
        zakatDue: computation.zakatDue,
        zakatableAssets: computation.zakatableAssets,
        currency: settings.currency,
      });
      id = rec.id;
      setSavedId(id);
    }
    markHistoryPaid(id);
    alert("Marked as paid — may Allah accept it from you.");
  };

  const handlePrint = () => {
    if (typeof window !== "undefined") window.print();
  };

  const handleShare = async () => {
    const text = `My zakat for ${settings.hijriDate}: ${money(
      computation.zakatDue,
      settings.currencySymbol,
    )} (on ${money(computation.zakatableAssets, settings.currencySymbol)} at 2.5%).`;
    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({ title: "Zakatbook", text });
        return;
      } catch {
        // fall through to clipboard
      }
    }
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      await navigator.clipboard.writeText(text);
      alert("Copied to clipboard.");
    }
  };

  return (
    <div className="app-shell">
      <Nav active="history" />

      <div className="result-hero">
        {computation.aboveNisab ? (
          <div className="badge">
            <CheckIcon size={10} />
            Zakat is due — {settings.hijriDate.replace(" AH", "")} AH
          </div>
        ) : (
          <div className="badge below">
            Below nisab — no zakat due this year
          </div>
        )}
        <div className="result-num">{money(computation.zakatDue, settings.currencySymbol)}</div>
        <p
          style={{
            fontSize: 15,
            color: "var(--color-text-dim)",
            maxWidth: 560,
            margin: "0 auto",
            fontFamily: "var(--font-heading)",
          }}
        >
          Calculated on{" "}
          <b>{money(computation.zakatableAssets, settings.currencySymbol)}</b> of
          zakatable assets at 2.5%, {computation.aboveNisab ? "above" : "below"} the{" "}
          {computation.nisabMethod} nisab of {money(computation.nisabValue, settings.currencySymbol)}.
        </p>

        <div
          className="no-print"
          style={{
            display: "flex",
            gap: 10,
            justifyContent: "center",
            marginTop: 22,
            flexWrap: "wrap",
          }}
        >
          <button className="action primary" onClick={handlePrint}>
            <DownloadIcon size={14} />
            Export PDF
          </button>
          <button className="action secondary" onClick={handleShare}>
            <ShareIcon size={14} />
            Share
          </button>
          <button className="action secondary" onClick={handleSave} disabled={!!savedId}>
            {savedId ? "Saved to history ✓" : "Save to history"}
          </button>
        </div>
      </div>

      <div className="result-grid">
        <div className="result-break">
          <h3
            style={{
              fontSize: 12,
              letterSpacing: "0.14em",
              textTransform: "uppercase",
              color: "var(--color-text-dim)",
              fontWeight: 600,
              margin: "0 0 14px",
              fontFamily: "var(--font-mono)",
            }}
          >
            Breakdown
          </h3>

          {computation.perSection.map((row) => (
            <div className="break-row" key={row.section}>
              <span className="k">{row.title}</span>
              <span
                className="v"
                style={row.deductible ? { color: "var(--color-accent-700)" } : undefined}
              >
                {row.deductible && row.subtotal > 0 ? "−" : ""}
                {money(row.subtotal, settings.currencySymbol)}
              </span>
              <span className={`z ${row.zakat > 0 ? "" : "zero"}`}>
                {row.zakat > 0 ? money(row.zakat, settings.currencySymbol) : "—"}
              </span>
            </div>
          ))}

          <div className="total-box">
            <div>
              <div className="k">Total zakat due · 2.5%</div>
              <div className="v">{money(computation.zakatDue, settings.currencySymbol)}</div>
            </div>
            <button className="action primary no-print" onClick={handleMarkPaid}>
              Mark as paid
            </button>
          </div>

          <p style={{ marginTop: 24, fontSize: 12, color: "var(--color-text-mute)" }}>
            Priced at {money(effectivePrices.goldPerGram, settings.currencySymbol)} / g gold ·{" "}
            {money(effectivePrices.silverPerGram, settings.currencySymbol)} / g silver
            {activePrices.fetchedAt !== "fallback" && (
              <>
                {" "}· fetched {new Date(activePrices.fetchedAt).toLocaleString()}
              </>
            )}
          </p>
        </div>

        <aside className="result-side">
          <h4>Your zakat year</h4>
          <div style={{ fontSize: 12, color: "var(--color-text-dim)", marginBottom: 16 }}>
            A full lunar year has passed on the wealth held.
          </div>
          <div className="kv"><span>Zakat date</span><b>{settings.hijriDate}</b></div>
          <div className="kv"><span>Gregorian</span><b>{settings.gregorianDate}</b></div>
          <div className="kv"><span>Method</span><b style={{ textTransform: "capitalize" }}>{settings.nisabMethod} nisab</b></div>
          <div className="kv"><span>Currency</span><b>{settings.currency}</b></div>

          <hr className="hair" />

          <h4>Where to give</h4>
          <p style={{ fontSize: 12.5, color: "var(--color-text-dim)", lineHeight: 1.6, margin: "0 0 14px" }}>
            Zakat may be given to any of the eight categories named in Sūrat
            al-Tawbah (9:60). Verified charities honoring those categories are
            listed in the Guide.
          </p>
          <Link
            href="/guide"
            className="action secondary no-print"
            style={{ width: "100%", justifyContent: "space-between", textDecoration: "none" }}
          >
            Browse verified charities <span>▸</span>
          </Link>

          <hr className="hair" />

          <h4>Compare to last year</h4>
          {lastYear && diff !== null ? (
            <div style={{ fontSize: 13, color: "var(--color-text-dim)" }}>
              You gave{" "}
              <b style={{ color: "var(--color-text)" }}>
                {money(lastYear.zakatDue, settings.currencySymbol)}
              </b>{" "}
              in {lastYear.year}. This year is{" "}
              <b style={{ color: "var(--color-accent-700)" }}>
                {diff >= 0 ? "+" : "−"}
                {money(Math.abs(diff), settings.currencySymbol)}
              </b>
              .
            </div>
          ) : (
            <div style={{ fontSize: 13, color: "var(--color-text-dim)" }}>
              No prior year on record yet. Mark this one as paid to start your history.
            </div>
          )}
        </aside>
      </div>

      <div className="no-print" style={{ padding: "24px 44px 60px", textAlign: "center" }}>
        <Link href="/" className="action ghost" style={{ textDecoration: "none" }}>
          ◂ Back to the calculator
        </Link>
      </div>
    </div>
  );
}
