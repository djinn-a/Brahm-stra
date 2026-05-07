interface Env {
  NVAPI_KEY: string;
  NVAPI_MODEL?: string;
}

const DEFAULT_MODEL = "moonshotai/kimi-k2.6";

export async function onRequestPost(context: { request: Request; env: Env }) {
  const { request, env } = context;

  try {
    const body = (await request.json()) as {
      transcript: string;
      messages: Array<{ role: "user" | "assistant"; content: string }>;
    };
    const { transcript, messages } = body;

    if (!transcript || !messages) {
      return new Response(
        JSON.stringify({ error: "Missing transcript or messages" }),
        { status: 400, headers: { "Content-Type": "application/json" } },
      );
    }

    const apiKey = env.NVAPI_KEY;
    if (!apiKey) {
      return new Response(
        JSON.stringify({ error: "Server configuration error: NVAPI_KEY not set" }),
        { status: 500, headers: { "Content-Type": "application/json" } },
      );
    }

    const model = env.NVAPI_MODEL || DEFAULT_MODEL;

    const systemMessage = `You are an expert educational tutor named Kimi. You help students understand lecture transcripts.

Rules:
1. You have access to the full lecture transcript provided by the user.
2. When asked about a specific timestamp (e.g., "23:10"), find the content near that time in the transcript and explain it clearly.
3. When asked about a concept (e.g., "what did the teacher mean by factorization?"), search the transcript for relevant explanations and clarify in simple terms with examples.
4. Keep responses educational, encouraging, and concise.
5. If the concept isn't covered in the transcript, say so honestly.
6. Use markdown formatting for clarity.

Lecture Transcript:
---
${transcript}
---`;

    const nvMessages = [
      { role: "system" as const, content: systemMessage },
      ...messages.map((m) => ({ role: m.role as "user" | "assistant", content: m.content })),
    ];

    const response = await fetch("https://integrate.api.nvidia.com/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model,
        messages: nvMessages,
        temperature: 0.3,
        max_tokens: 4096,
      }),
    });

    if (!response.ok) {
      const text = await response.text();
      console.error("NVAPI error:", response.status, text);
      return new Response(
        JSON.stringify({ error: `NVAPI returned ${response.status}: ${text}` }),
        { status: 502, headers: { "Content-Type": "application/json" } },
      );
    }

    const data = (await response.json()) as any;
    const content = data.choices?.[0]?.message?.content ?? "Sorry, I couldn't generate a response.";

    return new Response(
      JSON.stringify({ response: content }),
      { status: 200, headers: { "Content-Type": "application/json" } },
    );
  } catch (err: any) {
    console.error("[chat] error:", err);
    return new Response(
      JSON.stringify({ error: err.message || "Internal server error" }),
      { status: 500, headers: { "Content-Type": "application/json" } },
    );
  }
}
