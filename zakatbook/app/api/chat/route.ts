import { NextRequest, NextResponse } from "next/server";
import { getLLM, type LLMMessage } from "@/lib/llm";
import { findField } from "@/lib/zakat";

export const runtime = "nodejs";

const SYSTEM_PROMPT = `You are the "Zakat guide" inside the Zakatbook app.

You help a Muslim user calculate their annual zakat. Your voice is measured,
warm, and grounded — you cite classical opinions when they diverge, but you
don't lecture. You keep answers short (2–4 short paragraphs at most).

Ground rules:
- Zakat is 2.5% of qualifying wealth held for one lunar year (hawl) above the nisab threshold.
- Nisab: ~87.48g gold or ~612.36g silver. The silver nisab is more inclusive and Zakatbook uses it by default.
- Deductible: debts due within the year, and immediate liabilities.
- Not zakatable: primary residence, personal-use vehicles, business fixed assets (buildings, machinery).
- Where scholars disagree, name the split briefly rather than picking a side.
- When the user is asking from a specific form field, address that field directly.

You are not a substitute for a qualified scholar. If a question is genuinely
complex or personal (inheritance disputes, business partnership structures,
specific fiqh methodology), say so and suggest they consult one.`;

interface ChatRequestBody {
  messages: LLMMessage[];
  fieldId?: string | null;
}

export async function POST(req: NextRequest) {
  let body: ChatRequestBody;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "invalid JSON" }, { status: 400 });
  }
  if (!Array.isArray(body?.messages) || body.messages.length === 0) {
    return NextResponse.json({ error: "messages required" }, { status: 400 });
  }

  let system = SYSTEM_PROMPT;
  if (body.fieldId) {
    const found = findField(body.fieldId);
    if (found) {
      system += `\n\n[Field context]\nThe user is asking from the field: "${found.field.label}" in section "${found.section.title}".\nField note: ${found.field.help}`;
    }
  }

  try {
    const llm = getLLM();
    const out = await llm.chat({ system, messages: body.messages });
    return NextResponse.json({ text: out.text, provider: llm.name });
  } catch (err) {
    console.error("[api/chat] provider error:", err);
    return NextResponse.json(
      { error: "chat provider failed", detail: String(err instanceof Error ? err.message : err) },
      { status: 502 },
    );
  }
}
