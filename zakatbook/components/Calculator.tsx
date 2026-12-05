"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { SECTIONS, computeZakat, type MetalPrices } from "@/lib/zakat";
import { applyPriceOverrides, type FxRates } from "@/lib/fx";
import { useStore } from "@/lib/store";
import { Nav } from "./Nav";
import { SectionCard } from "./SectionCard";
import { SummaryRail } from "./SummaryRail";
import { ChatFab, ChatPanel } from "./ChatPanel";
import { CheckIcon } from "./Icon";

interface Props {
  initialPrices: MetalPrices;
  initialFx: FxRates;
}

export function Calculator({ initialPrices, initialFx }: Props) {
  const { values, settings, prices, setPrices, fx, setFx, priceOverrides, hydrated } = useStore();
  const [chatOpen, setChatOpen] = useState(false);
  const [askingFieldId, setAskingFieldId] = useState<string | null>(null);
  const [activeSectionId, setActiveSectionId] = useState<string>(SECTIONS[0].id);

  // Track which section is currently under the sticky checklist bar, so the
  // matching button can be highlighted as the user scrolls (or right after
  // they click one — see scrollToSection below).
  useEffect(() => {
    const els = SECTIONS.map((s) => document.getElementById(`section-${s.id}`)).filter(
      (el): el is HTMLElement => el !== null,
    );
    if (els.length === 0) return;
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((e) => e.isIntersecting);
        if (visible.length === 0) return;
        const topMost = visible.reduce((a, b) =>
          a.boundingClientRect.top < b.boundingClientRect.top ? a : b,
        );
        setActiveSectionId(topMost.target.id.replace("section-", ""));
      },
      { rootMargin: "-96px 0px -70% 0px", threshold: 0 },
    );
    els.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  // Store the server-provided prices/fx in the client so recomputes are
  // cheap. Runs once on mount — setPrices/setFx below would otherwise
  // retrigger this effect forever if `prices`/`fx` stayed in the deps.
  const didInit = useRef(false);
  useEffect(() => {
    if (didInit.current) return;
    didInit.current = true;
    if (!prices || prices.fetchedAt === "fallback") {
      setPrices(initialPrices);
    }
    if (!fx || fx.fetchedAt === "fallback") {
      setFx(initialFx);
    }
    // Also refresh in background so a stale localStorage doesn't hang around.
    fetch("/api/prices")
      .then((r) => r.json())
      .then((p) => setPrices(p as MetalPrices))
      .catch(() => {});
    fetch("/api/fx")
      .then((r) => r.json())
      .then((f) => setFx(f as FxRates))
      .catch(() => {});
  }, [initialPrices, initialFx, prices, fx, setPrices, setFx]);

  const activePrices = prices ?? initialPrices;
  const activeFx = fx ?? initialFx;
  const effectivePrices = useMemo(
    () => applyPriceOverrides(activePrices, priceOverrides, activeFx, settings.currency),
    [activePrices, priceOverrides, activeFx, settings.currency],
  );

  const computation = useMemo(
    () => computeZakat(values, effectivePrices, activeFx, settings.currency, settings.nisabMethod),
    [values, effectivePrices, activeFx, settings.currency, settings.nisabMethod],
  );

  function askAboutField(fieldId: string) {
    setAskingFieldId(fieldId);
    setChatOpen(true);
  }
  function openChatGeneral() {
    setAskingFieldId(null);
    setChatOpen(true);
  }
  function scrollToSection(sectionId: string) {
    setActiveSectionId(sectionId);
    document
      .getElementById(`section-${sectionId}`)
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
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
          <h1 className="hero-h">The annual reckoning<span className="hero-year"> · {settings.hijriDate.replace(/^\d+\s\w+\s/, "")}</span></h1>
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
                <button
                  key={s.id}
                  type="button"
                  className={`${filled ? "done" : ""} ${activeSectionId === s.id ? "current" : ""}`.trim()}
                  onClick={() => scrollToSection(s.id)}
                >
                  {s.title}
                </button>
              );
            })}
          </div>

          {SECTIONS.map((section, i) => (
            <SectionCard
              key={section.id}
              section={section}
              active={i === 0}
              prices={effectivePrices}
              fx={activeFx}
              askingFieldId={askingFieldId}
              onAskGuide={askAboutField}
            />
          ))}

          {hydrated && (
            <p style={{ marginTop: 40, fontSize: 12, color: "var(--color-text-mute)" }}>
              Values priced at {settings.currencySymbol}
              {effectivePrices.goldPerGram.toFixed(2)} / g gold ·{" "}
              {settings.currencySymbol}
              {effectivePrices.silverPerGram.toFixed(2)} / g silver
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
