# Zakatbook

A calm, book-like **zakat calculator** with a scholar's guide always within reach.

Users open the app on their zakat date, walk section by section through what they own, watch a live total in the rail, and finish with a results page they can export or mark as paid. Any time they get stuck on a field, the "?" beside it opens a chat guide already scoped to that field.

## Layout of this repo

```
zakatbook/     ← the Next.js application (build this / deploy this)
project/       ← the original Claude Design handoff bundle (HTML prototypes)
chats/         ← the design conversation transcripts
```

- **[`zakatbook/`](./zakatbook)** — the real app. Next.js 16, React 19, TypeScript. See its own [README](./zakatbook/README.md) for local dev, environment variables, and Vercel deployment.
- **[`project/`](./project)** — the source design bundle: four hi-fi mockup screens in the "Classical" design system (Cormorant Garamond + Lora, gold accent as stroke, hairline rules). The tokens and layout in the app are ported directly from here.
- **[`chats/`](./chats)** — the design brief in the user's own words.

## Highlights

- **Real zakat math.** Seven asset sections (cash, gold/silver, investments, business, loans given, debts, agriculture) with live subtotals, nisab comparison, and the correct rates per category.
- **Live gold/silver spot prices.** Server-side fetch, 15-minute edge cache, graceful fallback if the price provider is down.
- **Pluggable LLM chat guide.** One file (`lib/llm/index.ts`) is the seam — swap Claude for Ollama, OpenAI, self-hosted, or a canned mock without touching the frontend or the API route. See the [app README](./zakatbook/README.md#the-pluggable-llm-abstraction) for how.
- **Local-first persistence.** Form state, custom rows, and calculation history live in `localStorage`. No accounts, no server database.
- **Deployable to Vercel with zero config.** Static pages + on-demand functions; set two env vars and go.

## Deployment

```bash
cd zakatbook
npm install
npm run dev        # http://localhost:3000
```

For Vercel: import the repo, set `ANTHROPIC_API_KEY` (or `LLM_PROVIDER=mock` for a keyless demo), deploy.

## Design credits

The visual system is the **Classical** bundle from Claude Design — see `project/_ds/classical-*/readme.md` for the tokens and the direction it was written to.
