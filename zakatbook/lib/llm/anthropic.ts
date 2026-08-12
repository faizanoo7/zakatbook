/**
 * Anthropic Claude provider — the default cloud LLM.
 *
 * Env vars:
 *   ANTHROPIC_API_KEY   required
 *   ANTHROPIC_MODEL     optional, defaults to a current Sonnet model
 */

import Anthropic from "@anthropic-ai/sdk";
import type { LLMProvider } from "./index";

const DEFAULT_MODEL = "claude-sonnet-5";

let client: Anthropic | null = null;
function getClient() {
  if (client) return client;
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) throw new Error("ANTHROPIC_API_KEY is not set");
  client = new Anthropic({ apiKey });
  return client;
}

const provider: LLMProvider = {
  name: "anthropic",
  async chat({ system, messages }) {
    const model = process.env.ANTHROPIC_MODEL || DEFAULT_MODEL;
    const res = await getClient().messages.create({
      model,
      max_tokens: 1024,
      system,
      messages: messages.map((m) => ({ role: m.role, content: m.content })),
    });
    const text = res.content
      .map((block) => (block.type === "text" ? block.text : ""))
      .join("")
      .trim();
    return { text };
  },
};

export default provider;
