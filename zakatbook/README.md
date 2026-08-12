# Zakatbook

A calm, book-like zakat calculator with a scholar's guide always within reach.

Users open the app on their zakat date, walk section by section through what they own, watch a live total in the rail, and finish with a results page they can export or mark as paid. Any time they get stuck on a field, the "?" beside it opens a chat guide already scoped to that field.

---

## Stack

- **Next.js 16** (App Router) + **React 19** + **TypeScript**
- **Classical** design system (ported from the Claude Design handoff — Cormorant Garamond + Lora, gold accent, hairline rules)
- **localStorage** for form state and calculation history — no accounts, no server DB
- **Serverless API routes** on Vercel:
  - `/api/prices` — server-side fetch of live gold/silver spot prices (15-min cache, graceful fallback)
  - `/api/chat` — chat guide backed by a **pluggable LLM provider**

---

## The pluggable LLM abstraction

**Every LLM call in the app goes through one file: `lib/llm/index.ts`.** No frontend, no route handler, no other business logic imports a vendor SDK. This means you can swap Claude for a local Ollama, a self-hosted vLLM, OpenAI, or a canned mock — without touching the app.

### Providers shipped by default

| Provider     | When it's picked                                       | What it needs                       |
| ------------ | ------------------------------------------------------ | ----------------------------------- |
| `anthropic`  | `LLM_PROVIDER=anthropic` or `ANTHROPIC_API_KEY` is set | `ANTHROPIC_API_KEY` in the env      |
| `mock`       | `LLM_PROVIDER=mock`, or no key present                 | Nothing — canned answers, offline   |

### How to swap providers

1. Create a new file in `lib/llm/`, e.g. `lib/llm/ollama.ts`, that exports:

   ```ts
   import type { LLMProvider } from "./index";

   const provider: LLMProvider = {
     name: "ollama",
     async chat({ system, messages }) {
       // POST to your Ollama server, return { text }
       return { text: "..." };
     },
   };
   export default provider;
   ```

2. Register it in `lib/llm/index.ts`:

   ```ts
   import ollamaProvider from "./ollama";

   const PROVIDERS = {
     anthropic: anthropicProvider,
     mock: mockProvider,
     ollama: ollamaProvider,   // ← add this line
   };
   ```

3. Set the env var: `LLM_PROVIDER=ollama` (locally in `.env.local`, or in Vercel project settings).

That's it. The chat route, the chat panel, and the rest of the app are unchanged.

---

## Local development

Requires Node 22+.

```bash
npm install
cp .env.example .env.local     # then fill in what you need
npm run dev
```

- With `LLM_PROVIDER=mock` or no key, the chat guide returns canned answers matching the design.
- With `ANTHROPIC_API_KEY` set, chat answers come from Claude in real time.

Open http://localhost:3000 to try it.

---

## Deploying to Vercel

1. Push this repo to GitHub.
2. In Vercel, "Add New Project" → import the repo. It's a stock Next.js app; no build config needed.
3. In **Project → Settings → Environment Variables**, add whatever you set locally:
   - `LLM_PROVIDER` (e.g. `anthropic`)
   - `ANTHROPIC_API_KEY`
4. Deploy.

The `/api/prices` route uses `revalidate: 900` — Vercel handles the caching automatically.

---

## Layout

```
app/
  page.tsx              — main calculator (server-fetches prices, hydrates client)
  results/page.tsx      — results, breakdown, export
  guide/page.tsx        — placeholder reference page
  history/page.tsx      — client-only browser history
  about/page.tsx        — about zakat
  api/
    prices/route.ts     — live gold/silver, 15-min cached
    chat/route.ts       — delegates to the LLM provider registry
  layout.tsx            — wraps everything in <StoreProvider>
  globals.css           — Classical design tokens + component styles

components/
  Calculator.tsx        — form + rail + FAB, main screen orchestration
  Nav.tsx               — brand, links, currency & date chips, Export
  SectionCard.tsx       — one section of fields + add-custom-row
  MoneyField.tsx        — labeled input with inline "?" that opens the guide
  SummaryRail.tsx       — sticky right rail: totals, nisab, zakat due, actions
  ChatPanel.tsx         — floating chat popover / mobile sheet + FAB
  Results.tsx           — hero total, breakdown, side notes, actions
  Icon.tsx              — inline stroke SVG icons (Lucide-style)

lib/
  zakat.ts              — pure data model: sections, fields, nisab, computation
  prices.ts             — server-side spot-price fetch + fallback
  store.tsx             — React Context + localStorage persistence
  llm/
    index.ts            — provider registry + getLLM() (the swap seam)
    anthropic.ts        — Anthropic Claude provider
    mock.ts             — canned-answer provider for keyless dev
```

---

## Design credits

The visual system is the **Classical** bundle from Claude Design (Cormorant Garamond + Lora, gold accent applied as stroke, hairline rules, editorial book-like feel). The original design handoff lives in `../project/` at the repo root.

## Zakat guidance

This app is an aid to calculation, not a fatwā. Where scholars disagree — jewelry, retirement, crypto, business structures — the app names the split rather than deciding for you. For personal or complex situations, please consult a qualified scholar.
