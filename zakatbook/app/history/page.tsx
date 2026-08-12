"use client";

import { Nav } from "@/components/Nav";
import { useStore } from "@/lib/store";

export default function HistoryPage() {
  const { history, settings } = useStore();
  return (
    <div className="app-shell">
      <Nav active="history" />
      <main style={{ padding: "56px 44px", maxWidth: 720 }}>
        <div className="hero-kicker">Your record</div>
        <h1 className="hero-h">History</h1>
        <p className="hero-sub">
          A private, browser-only record of the zakat years you've completed.
          Nothing here leaves your device.
        </p>

        {history.length === 0 ? (
          <p style={{ marginTop: 32, color: "var(--color-text-dim)", fontStyle: "italic" }}>
            No entries yet. Complete your reckoning and choose "Save to history"
            or "Mark as paid" on the results screen.
          </p>
        ) : (
          <div style={{ marginTop: 24 }}>
            {history.map((h) => (
              <div
                key={h.id}
                style={{
                  padding: "16px 0",
                  borderBottom: "1px solid var(--color-divider)",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "baseline",
                  gap: 20,
                }}
              >
                <div>
                  <div style={{ fontFamily: "var(--font-heading)", fontSize: 18 }}>
                    {h.year}
                  </div>
                  <div style={{ fontSize: 12, color: "var(--color-text-dim)" }}>
                    {new Date(h.date).toLocaleDateString()} · {h.currency}
                    {h.paidAt ? (
                      <>
                        {" "}·{" "}
                        <span style={{ color: "var(--color-accent-700)" }}>
                          Paid {new Date(h.paidAt).toLocaleDateString()}
                        </span>
                      </>
                    ) : (
                      <>
                        {" "}· <em>Saved, not yet paid</em>
                      </>
                    )}
                  </div>
                </div>
                <div
                  style={{
                    fontFamily: "var(--font-heading)",
                    fontSize: 22,
                    color: "var(--color-accent-700)",
                    fontVariantNumeric: "tabular-nums",
                  }}
                >
                  {settings.currencySymbol}
                  {h.zakatDue.toLocaleString(undefined, {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
