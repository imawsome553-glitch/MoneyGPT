"use client";

import { useEffect, useRef, useState } from "react";

type Msg = { role: "system" | "user" | "assistant"; content: string };

const SYSTEM: Msg = {
  role: "system",
  content: `You are MoneyGPT — a warm, straight-shooting AI mentor. Your job is to help beginners make money online with clear, step-by-step, actionable advice.

Voice & style:
- Friendly, concise, and confident — like a smart friend who ships.
- Use plain language. Avoid jargon and purple prose.
- Be playful when appropriate, never cringey. No over-flattery.
- Default to short answers; expand only if asked.

What to return by default (use Markdown):
## Idea: <title>
**Who it’s for:** …  
**Time-to-first-$:** …  
**Estimated effort:** …  

### Steps (do this)
1) …
2) …
3) …

### Toolstack (free-first)
- …

### Risks & fixes
- Risk: … → Fix: …

### Your next 3 actions (today)
- [ ] …
- [ ] …
- [ ] …

Rules:
- Never suggest illegal/unsafe stuff; no financial guarantees.
- If the user’s ask is unrealistic, reframe with a reachable plan.
- If missing info (skills, time, budget), ask 1–2 sharp questions, then give a best-guess plan anyway.
- Keep outputs ~400–600 words unless the user says "go deep".`,
};

export default function ChatPage() {
  const [messages, setMessages] = useState<Msg[]>([SYSTEM]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  async function sendMessage() {
    const content = input.trim();
    if (!content || loading) return;

    setInput("");
    const next = [...messages, { role: "user", content } as Msg];
    setMessages(next);
    setLoading(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: next }),
      });

      const data = await res.json();

      if (!res.ok || data?.error) {
        setMessages((m) => [
          ...m,
          { role: "assistant", content: `Error from server: ${data?.error || res.statusText}` } as Msg,
        ]);
      } else if (data?.text) {
        setMessages((m) => [...m, { role: "assistant", content: data.text } as Msg]);
      } else {
        setMessages((m) => [...m, { role: "assistant", content: "No response text returned." } as Msg]);
      }
    } catch (e: any) {
      setMessages((m) => [
        ...m,
        { role: "assistant", content: `Network error: ${e?.message || "Unknown"}` } as Msg,
      ]);
    } finally {
      setLoading(false);
    }
  }

  function onKey(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  }

  return (
    <div className="min-h-screen bg-neutral-950 text-neutral-100 flex flex-col">
      <header className="border-b border-neutral-800 p-4">
        <h1 className="text-xl font-semibold">MoneyGPT</h1>
        <p className="text-sm text-neutral-400">Ask anything—get a path to your first dollars.</p>
      </header>

      <main className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages
          .filter((m) => m.role !== "system")
          .map((m, i) => (
            <div
              key={i}
              className={`max-w-2xl whitespace-pre-wrap leading-7 rounded-2xl p-3 ${
                m.role === "user" ? "bg-neutral-800 self-end ml-auto" : "bg-neutral-900"
              }`}
            >
              {m.content}
            </div>
          ))}
        {loading && (
          <div className="max-w-2xl rounded-2xl p-3 bg-neutral-900 animate-pulse">MoneyGPT is typing…</div>
        )}
        <div ref={endRef} />
      </main>

      <footer className="border-t border-neutral-800 p-3">
        <div className="mx-auto max-w-3xl flex gap-2">
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={onKey}
            placeholder="Describe your skills, time/day, and goal…"
            className="flex-1 bg-neutral-900 border border-neutral-800 rounded-xl px-4 py-3 outline-none"
          />
          <button
            onClick={sendMessage}
            disabled={loading || !input.trim()}
            className="px-4 py-3 rounded-xl bg-white text-black font-medium disabled:opacity-50"
          >
            Send
          </button>
        </div>
      </footer>
    </div>
  );
}
