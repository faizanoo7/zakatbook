"use client";

import { useEffect, useRef, useState } from "react";
import { findField } from "@/lib/zakat";
import { SendIcon, XIcon, MessageIcon } from "./Icon";

interface Message {
  role: "user" | "assistant";
  content: string;
  cite?: string;
}

interface Props {
  open: boolean;
  fieldId: string | null;
  onClose: () => void;
  onClearContext: () => void;
}

function greetingFor(fieldId: string | null): { greeting: string; quickReplies: string[] } {
  if (!fieldId) {
    return {
      greeting:
        "Assalamu alaikum. I'm the Zakat guide. Ask me anything about what counts, how to value it, or where you're stuck.",
      quickReplies: [
        "What counts as zakatable?",
        "How is nisab set?",
        "How does the hawl work?",
      ],
    };
  }
  const found = findField(fieldId);
  if (!found) {
    return { greeting: "How can I help with this field?", quickReplies: [] };
  }
  return {
    greeting: `Assalamu alaikum. You're asking about **${found.field.label}**. What would you like to know?`,
    quickReplies: quickRepliesFor(fieldId),
  };
}

function quickRepliesFor(fieldId: string): string[] {
  const map: Record<string, string[]> = {
    crypto: ["Is crypto zakatable?", "How do I value it?", "What about staking rewards?"],
    savings: ["Do fixed deposits count?", "Interest earned?", "Joint accounts?"],
    stocks: ["Full price or Shariah screen?", "Held for trading vs long?"],
    "gold-g": ["Personal-use jewelry?", "What price do I use?"],
    "silver-g": ["What price do I use?"],
    "retire": ["Locked employer match?", "Only accessible portion?"],
  };
  return map[fieldId] || ["Does this count?", "How do I value it?", "Anything special?"];
}

export function ChatPanel({ open, fieldId, onClose, onClearContext }: Props) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const bodyRef = useRef<HTMLDivElement>(null);

  // Reset conversation when context changes.
  useEffect(() => {
    setMessages([]);
    setInput("");
  }, [fieldId, open]);

  useEffect(() => {
    if (bodyRef.current) {
      bodyRef.current.scrollTop = bodyRef.current.scrollHeight;
    }
  }, [messages, sending]);

  const { greeting, quickReplies } = greetingFor(fieldId);
  const found = fieldId ? findField(fieldId) : null;

  async function send(text: string) {
    if (!text.trim() || sending) return;
    const newMessages: Message[] = [...messages, { role: "user", content: text.trim() }];
    setMessages(newMessages);
    setInput("");
    setSending(true);
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          messages: newMessages.map((m) => ({ role: m.role, content: m.content })),
          fieldId,
        }),
      });
      const data = (await res.json()) as { text?: string; error?: string };
      if (!res.ok || !data.text) {
        setMessages([
          ...newMessages,
          {
            role: "assistant",
            content:
              "The guide is unavailable right now. Please try again in a moment.",
          },
        ]);
      } else {
        setMessages([...newMessages, { role: "assistant", content: data.text }]);
      }
    } catch {
      setMessages([
        ...newMessages,
        {
          role: "assistant",
          content: "Couldn't reach the guide — check your connection and try again.",
        },
      ]);
    } finally {
      setSending(false);
    }
  }

  if (!open) return null;

  return (
    <>
      <div className="chat-backdrop" onClick={onClose} aria-hidden="true" />
      <div className="chat-panel" role="dialog" aria-label="Zakat guide chat">
        <div className="chat-head">
          <span className="dot" />
          <h5>Zakat guide</h5>
          <span style={{ fontSize: 11, color: "var(--color-text-dim)", marginLeft: 8 }}>
            Online
          </span>
          <button className="close" onClick={onClose} aria-label="Close chat">
            <XIcon size={14} />
          </button>
        </div>

        {found && (
          <div className="chat-context">
            <span>
              Asking about · <b>{found.field.label}</b>
            </span>
            <button onClick={onClearContext} style={{ background: "none", border: 0 }}>
              Clear context
            </button>
          </div>
        )}

        <div className="chat-body" ref={bodyRef}>
          <div
            className="msg"
            dangerouslySetInnerHTML={{
              __html: greeting.replace(
                /\*\*(.+?)\*\*/g,
                "<b>$1</b>",
              ),
            }}
          />
          {messages.length === 0 && quickReplies.length > 0 && (
            <div className="quick">
              {quickReplies.map((q) => (
                <button key={q} className="pill" onClick={() => send(q)}>
                  {q}
                </button>
              ))}
            </div>
          )}

          {messages.map((m, i) => (
            <div key={i} className={`msg ${m.role === "user" ? "me" : ""}`}>
              {m.content}
              {m.cite && <div className="cite">{m.cite}</div>}
            </div>
          ))}

          {sending && (
            <div className="msg typing">
              <span className="typing-dot" />
              <span className="typing-dot" />
              <span className="typing-dot" />
              Guide is typing…
            </div>
          )}
        </div>

        <form
          className="chat-input"
          onSubmit={(e) => {
            e.preventDefault();
            send(input);
          }}
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={
              found
                ? `Ask a follow-up about ${found.field.label.toLowerCase()}…`
                : "Ask about zakat…"
            }
            aria-label="Message"
          />
          <button className="send" type="submit" disabled={sending || !input.trim()}>
            <SendIcon size={14} />
          </button>
        </form>
      </div>
    </>
  );
}

interface FabProps {
  onOpen: () => void;
  pinging?: boolean;
}

export function ChatFab({ onOpen, pinging = true }: FabProps) {
  const [showTip, setShowTip] = useState(true);
  useEffect(() => {
    const t = setTimeout(() => setShowTip(false), 5000);
    return () => clearTimeout(t);
  }, []);
  return (
    <div className="fab-wrap">
      {showTip && <div className="fab-tip">Ask about zakat</div>}
      <button className="fab" onClick={onOpen} aria-label="Open the zakat guide">
        <MessageIcon size={24} />
        {pinging && <span className="ping" />}
      </button>
    </div>
  );
}
