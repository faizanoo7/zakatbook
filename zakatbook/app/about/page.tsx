import { Nav } from "@/components/Nav";

export default function AboutPage() {
  return (
    <div className="app-shell">
      <Nav active="about" />
      <main style={{ padding: "56px 44px", maxWidth: 640 }}>
        <div className="hero-kicker">About zakat</div>
        <h1 className="hero-h">A pillar, once a year.</h1>
        <p className="hero-sub" style={{ marginBottom: 20 }}>
          Zakat is the third pillar of Islam — a yearly duty on wealth held
          above a threshold (the <em>nisab</em>) for a full lunar year (the{" "}
          <em>hawl</em>). The standard rate is 2.5% of qualifying assets,
          minus deductible liabilities.
        </p>
        <p style={{ color: "var(--color-text-dim)", lineHeight: 1.7 }}>
          Zakatbook is an aid to that calculation, not a replacement for
          personal responsibility. Where scholarly opinions differ — on
          jewelry, retirement accounts, crypto, or business structures — this
          app names the split rather than deciding for you. When your
          situation is complex, please consult a qualified scholar.
        </p>
      </main>
    </div>
  );
}
