"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { SECTIONS, computeZakat, type MetalPrices } from "@/lib/zakat";
import { useStore } from "@/lib/store";
import { Nav } from "./Nav";
import { SectionCard } from "./SectionCard";
import { SummaryRail } from "./SummaryRail";
import { ChatFab, ChatPanel } from "./ChatPanel";
import { CheckIcon } from "./Icon";

interface Props {
  initialPrices: MetalPrices;
}

export function Calculator({ initialPrices }: Props) {
  const { values, settings, prices, setPrices, hydrated } = useStore();
  const [chatOpen, setChatOpen] = useState(false);
  const [askingFieldId, setAskingFieldId] = useState<string | null>(null);

  // Store the server-provided prices in the client so recomputes are cheap.
  useEffect(() => {
    if (!prices || prices.fetchedAt === "fallback") {
      setPrices(initialPrices);
    }
    // Also refresh in background so a stale localStorage doesn't hang around.
    fetch("/api/prices")
      .then((r) => r.json())
      .then((p) => setPrices(p as MetalPrices))
      .catch(() => {});
  }, [initialPrices, prices, setPrices]);

  const activePrices = prices ?? initialPrices;

  const computation = useMemo(
    () => computeZakat(values, activePrices, settings.nisabMethod),
    [values, activePrices, settings.nisabMethod],
  );

  function askAboutField(fieldId: string) {
    setAskingFieldId(fieldId);
    setChatOpen(true);
  }
  function openChatGeneral() {
    setAskingFieldId(null);
    setChatOpen(true);
  }

  return (
    <div className="app-shell">
      <Nav active="calculator" />

      {/* Mobile-only running-total strip */}
      <div className="rail-mobile">
        <div className="row">
          <span>Running total</span>
          <span>
            {computation.filledSections} / {computation.totalSections} sections
          </span>
        </div>
        <div className="amt">
          {settings.currencySymbol}
          {computation.zakatableAssets.toLocaleString(undefined, {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
          })}
        </div>
        <div className="nisab-bar">
          <i
            style={{
              width: `${Math.min(
                100,
                Math.round((computation.zakatableAssets / (computation.nisabValue || 1)) * 100),
              )}%`,
            }}
          />
        </div>
        <div className={`nisab-line ${computation.aboveNisab ? "" : "below"}`}>
          {computation.aboveNisab && <CheckIcon size={12} />}
          {computation.aboveNisab
            ? "Above nisab · zakat due"
            : "Below nisab · no zakat due"}
          <b style={{ marginLeft: "auto" }}>
            {settings.currencySymbol}
            {computation.zakatDue.toLocaleString(undefined, {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            })}
          </b>
        </div>
      </div>

      <div className="page-grid">
        <main className="col-form">
          <div className="hero-kicker">Your zakat year · 1447 AH</div>
          <h1 className="hero-h">The annual reckoning.</h1>
          <p className="hero-sub">
            Enter everything you own on your zakat date. Skip whatever doesn't apply.
            Not sure why a field is here or how to value it? Tap the small question
            mark beside it — the guide will answer with that field in context.
          </p>

          <div className="steps">
            {SECTIONS.map((s) => {
              const sub = computation.perSection.find((p) => p.section === s.id);
              const filled = (sub?.subtotal || 0) > 0;
              return (
                <span key={s.id} className={filled ? "done" : ""}>
                  {s.title}
                </span>
              );
            })}
          </div>

          {SECTIONS.map((section, i) => (
            <SectionCard
              key={section.id}
              section={section}
              active={i === 0}
              prices={activePrices}
              askingFieldId={askingFieldId}
              onAskGuide={askAboutField}
            />
          ))}

          {hydrated && (
            <p style={{ marginTop: 40, fontSize: 12, color: "var(--color-text-mute)" }}>
              Values priced at {settings.currencySymbol}
              {activePrices.goldPerGram.toFixed(2)} / g gold ·{" "}
              {settings.currencySymbol}
              {activePrices.silverPerGram.toFixed(2)} / g silver
              {activePrices.fetchedAt !== "fallback" && (
                <> · fetched {new Date(activePrices.fetchedAt).toLocaleTimeString()}</>
              )}
              {activePrices.fetchedAt === "fallback" && (
                <> · <em>fallback price (live feed unavailable)</em></>
              )}
            </p>
          )}
        </main>

        <SummaryRail computation={computation} />
      </div>

      {/* Mobile footer */}
      <div className="foot-mobile">
        <div style={{ flex: 1 }}>
          <div style={{
            fontSize: 10.5,
            color: "var(--color-text-dim)",
            letterSpacing: "0.08em",
            textTransform: "uppercase",
          }}>
            Zakat due
          </div>
          <div style={{
            fontFamily: "var(--font-heading)",
            color: "var(--color-accent-700)",
            fontSize: 22,
            fontVariantNumeric: "tabular-nums",
          }}>
            {settings.currencySymbol}
            {computation.zakatDue.toLocaleString(undefined, {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            })}
          </div>
        </div>
        <Link
          href="/results"
          className="action solid"
          style={{ padding: "9px 14px", textDecoration: "none" }}
        >
          Review
        </Link>
      </div>

      <ChatFab onOpen={openChatGeneral} />
      <ChatPanel
        open={chatOpen}
        fieldId={askingFieldId}
        onClose={() => setChatOpen(false)}
        onClearContext={() => setAskingFieldId(null)}
      />
    </div>
  );
}
