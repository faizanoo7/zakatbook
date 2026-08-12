/**
 * ═════════════════════════════════════════════════════════════════════════
 *  LLM provider registry
 * ═════════════════════════════════════════════════════════════════════════
 *
 *  This is the ONE seam where the chat guide talks to a large-language-model.
 *  Nothing else in the app imports a vendor SDK — /api/chat calls `getLLM()`
 *  from here and that's it.
 *
 *  HOW TO SWAP PROVIDERS
 *  ─────────────────────
 *    1. Drop a new file in this folder that exports:
 *
 *         const provider: LLMProvider = {
 *           name: "myprovider",
 *           async chat({ system, messages }) { ... return { text }; }
 *         };
 *         export default provider;
 *
 *    2. Register it below in the `PROVIDERS` map.
 *    3. Set env var `LLM_PROVIDER=myprovider` in your environment
 *       (Vercel dashboard, or .env.local for dev).
 *
 *  That's the whole change. The frontend, the API route, and every other
 *  file stay identical whether you're pointed at Claude, OpenAI, a local
 *  Ollama, a self-hosted vLLM, or a canned mock for offline dev.
 *
 *  Current providers:
 *    · anthropic  → Anthropic Claude (default cloud provider)
 *    · mock       → hard-coded stub responses (no key, no network)
 *
 *  Planned/example (see files for stubs to fill in):
 *    · ollama     → local Ollama server (http://localhost:11434)
 *    · openai     → OpenAI-compatible endpoint
 * ─────────────────────────────────────────────────────────────────────────
 */

import anthropicProvider from "./anthropic";
import mockProvider from "./mock";

export interface LLMMessage {
  role: "user" | "assistant";
  content: string;
}

export interface LLMChatInput {
  system: string;
  messages: LLMMessage[];
}

export interface LLMChatOutput {
  text: string;
}

export interface LLMProvider {
  /** Short identifier used in the LLM_PROVIDER env var. */
  name: string;
  chat(input: LLMChatInput): Promise<LLMChatOutput>;
}

const PROVIDERS: Record<string, LLMProvider> = {
  anthropic: anthropicProvider,
  mock: mockProvider,
  // ollama: ollamaProvider,   // uncomment when you add lib/llm/ollama.ts
  // openai: openaiProvider,   // uncomment when you add lib/llm/openai.ts
};

/**
 * Return the active provider based on `LLM_PROVIDER`. Falls back safely:
 *   - if the env var is unset and ANTHROPIC_API_KEY is present → anthropic
 *   - otherwise → mock (so local dev without keys still works)
 */
export function getLLM(): LLMProvider {
  const requested = (process.env.LLM_PROVIDER || "").toLowerCase();
  if (requested && PROVIDERS[requested]) return PROVIDERS[requested];

  if (process.env.ANTHROPIC_API_KEY) return PROVIDERS.anthropic;
  return PROVIDERS.mock;
}

export function availableProviders(): string[] {
  return Object.keys(PROVIDERS);
}
