import { Nav } from "@/components/Nav";

export default function GuidePage() {
  return (
    <div className="app-shell">
      <Nav active="guide" />
      <main style={{ padding: "56px 44px", maxWidth: 720 }}>
        <div className="hero-kicker">Reference</div>
        <h1 className="hero-h">Guide</h1>
        <p className="hero-sub" style={{ marginBottom: 24 }}>
          Long-form explanations of each field and each ruling, with references
          to classical texts and contemporary fatwā. This section is
          intentionally kept out of the calculator flow so the form stays
          uncluttered — the chat guide surfaces the relevant excerpts inline.
        </p>
        <p style={{ color: "var(--color-text-dim)", fontStyle: "italic" }}>
          Content is being written. In the meantime, tap the "?" beside any
          field on the calculator to ask about it directly.
        </p>
      </main>
    </div>
  );
}
