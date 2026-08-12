"use client";

import Link from "next/link";
import type { ZakatComputation } from "@/lib/zakat";
import { useStore } from "@/lib/store";
import { CheckIcon } from "./Icon";

interface Props {
  computation: ZakatComputation;
}

function fmt(n: number, symbol: string): { whole: string; cents: string } {
  const rounded = Math.round(n * 100) / 100;
  const whole = Math.floor(Math.abs(rounded)).toLocaleString();
  const cents = (Math.abs(rounded) - Math.floor(Math.abs(rounded)))
    .toFixed(2)
    .slice(1);
  return { whole: `${symbol}${rounded < 0 ? "-" : ""}${whole}`, cents };
}

export function SummaryRail({ computation }: Props) {
  const { settings, resetForm } = useStore();
  const sym = settings.currencySymbol;

  const { whole: assetsWhole, cents: assetsCents } = fmt(computation.zakatableAssets, sym);
  const nisabPercent = Math.min(
    100,
    Math.round((computation.zakatableAssets / (computation.nisabValue || 1)) * 100),
  );

  return (
    <aside className="col-rail" aria-label="Running zakat summary">
      <div className="rail-block">
        <div className="rail-kicker">Zakatable assets</div>
        <div className="rail-h tabular">
          {assetsWhole}
          <span className="cents">{assetsCents}</span>
        </div>
        <div className="rail-note">
          {computation.filledSections} of {computation.totalSections} sections in use
        </div>
      </div>

      <div className="rail-hr" />

      <div className="rail-block">
        <div className="rail-kicker">Nisab threshold</div>
        <div className="rail-line" style={{ marginTop: 6 }}>
          <span>
            {computation.nisabMethod === "silver" ? "Silver · 612.36g" : "Gold · 87.48g"}
          </span>
          <b>
            {sym}
            {computation.nisabValue.toLocaleString(undefined, { maximumFractionDigits: 0 })}
          </b>
        </div>
        <div className="nisab-bar">
          <i style={{ width: `${nisabPercent}%` }} />
        </div>
        {computation.aboveNisab ? (
          <div className="nisab-line">
            <CheckIcon size={12} />
            Above nisab · zakat is due
          </div>
        ) : (
          <div className="nisab-line below">Below nisab · no zakat due</div>
        )}
      </div>

      <div className="rail-hr" />

      <div className="rail-block">
        <div className="rail-kicker">Zakat due · 2.5%</div>
        <div className="zakat-num tabular">
          {sym}
          {computation.zakatDue.toLocaleString(undefined, {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
          })}
        </div>
        <div className="rail-note">Updated as you type</div>
      </div>

      <div className="rail-hr" />

      <div className="rail-block">
        <div className="rail-kicker">This session</div>
        <div className="kv"><span>Zakat date</span><b>{settings.hijriDate.replace(" AH", "")}</b></div>
        <div className="kv"><span>Gregorian</span><b>{settings.gregorianDate}</b></div>
        <div className="kv"><span>Currency</span><b>{settings.currency}</b></div>
        <div className="kv">
          <span>Method</span>
          <b style={{ textTransform: "capitalize" }}>{settings.nisabMethod} nisab</b>
        </div>
      </div>

      <div className="rail-actions">
        <Link
          href="/results"
          className="action solid"
          style={{ justifyContent: "center", textDecoration: "none" }}
        >
          Review &amp; finalize
        </Link>
        <button
          type="button"
          className="action secondary"
          style={{ justifyContent: "center" }}
          onClick={() => alert("Progress is already saved to your browser. Come back any time — the form will be as you left it.")}
        >
          Save for later
        </button>
        <button
          type="button"
          className="action ghost"
          style={{ justifyContent: "center", fontSize: 12 }}
          onClick={() => {
            if (confirm("Reset the whole form to zero? This can't be undone.")) resetForm();
          }}
        >
          Reset form
        </button>
      </div>
    </aside>
  );
}
