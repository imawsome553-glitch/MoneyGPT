// app/api/chat/route.ts
import { NextRequest } from "next/server";
export const runtime = "edge";

const OPENAI_API_URL = "https://api.openai.com/v1/chat/completions";
const MODEL = "gpt-4o-mini"; // use a widely available model

export async function POST(req: NextRequest) {
  try {
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
      return new Response(JSON.stringify({ error: "Missing OPENAI_API_KEY. Create .env.local and restart dev server." }), { status: 500, headers: { "Content-Type": "application/json" } });
    }

    const { messages } = await req.json<{
      messages: Array<{ role: "system" | "user" | "assistant"; content: string }>;
    }>();

    if (!messages?.length) {
      return new Response(JSON.stringify({ error: "No messages provided" }), { status: 400, headers: { "Content-Type": "application/json" } });
    }

    const res = await fetch(OPENAI_API_URL, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: MODEL,
        messages,
        temperature: 0.7,
        max_tokens: 800,
      }),
    });

    // If OpenAI returns an error, bubble it up with details
    if (!res.ok) {
      const errText = await res.text().catch(() => "");
      return new Response(JSON.stringify({ error: `OpenAI ${res.status}: ${errText}` }), {
        status: res.status,
        headers: { "Content-Type": "application/json" },
      });
    }

    const data = await res.json();
    const text = data?.choices?.[0]?.message?.content ?? "";
    if (!text) {
      return new Response(JSON.stringify({ error: "No text in OpenAI response." }), { status: 500, headers: { "Content-Type": "application/json" } });
    }

    return new Response(JSON.stringify({ text }), { status: 200, headers: { "Content-Type": "application/json" } });
  } catch (e: any) {
    return new Response(JSON.stringify({ error: e?.message || "Unknown server error" }), { status: 500, headers: { "Content-Type": "application/json" } });
  }
}

