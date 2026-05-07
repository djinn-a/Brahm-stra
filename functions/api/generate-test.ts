interface Env {
  NVAPI_KEY: string;
  NVAPI_MODEL?: string;
}

const DEFAULT_MODEL = "moonshotai/kimi-k2.6";

const SYSTEM_INSTRUCTION = `You are an expert educational assessment designer.

Your task: analyze the provided lecture transcript and chat history to generate a diagnostic quiz that tests the student's understanding.

You MUST return your output as a single valid JSON object. Do not wrap it in markdown code blocks. No text outside the JSON.

JSON schema:
{
  "questions": [
    {
      "question": "Clear question text",
      "options": ["Option A", "Option B", "Option C", "Option D"],
      "correctIndex": 0,
      "explanation": "Why this answer is correct and why others are wrong"
    }
  ]
}

Rules:
1. Generate 8-12 questions covering key concepts from the lecture.
2. Mix of conceptual understanding, application, and recall questions.
3. If chat history reveals pain points, prioritize questions on those weak areas.
4. Options should be plausible but clearly distinguishable.
5. correctIndex is 0-based index of the correct option.
6. Explanations should teach, not just state the answer.
7. Strictly valid JSON — no trailing commas, no comments.`;

export async function onRequestPost(context: { request: Request; env: Env }) {
  const { request, env } = context;

  try {
    const body = (await request.json()) as {
      transcript: string;
      chatHistory?: Array<{ role: string; content: string }>;
    };
    const { transcript, chatHistory = [] } = body;

    if (!transcript) {
      return new Response(
        JSON.stringify({ error: "Missing transcript" }),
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

    let chatContext = "";
    if (chatHistory.length > 0) {
      chatContext = "\n\nStudent Chat History (shows pain points to test):\n---\n" +
        chatHistory.map((m) => `${m.role}: ${m.content}`).join("\n") +
        "\n---";
    }

    const messages = [
      { role: "system" as const, content: SYSTEM_INSTRUCTION },
      {
        role: "user" as const,
        content: `Lecture Transcript:\n---\n${transcript}\n---${chatContext}\n\nGenerate the diagnostic quiz as JSON.`,
      },
    ];

    const response = await fetch("https://integrate.api.nvidia.com/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model,
        messages,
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
    let rawContent: string = data.choices?.[0]?.message?.content ?? "Unable to generate test.";

    const jsonMatch = rawContent.match(/```(?:json)?\s*([\s\S]*?)\s*```/);
    if (jsonMatch) rawContent = jsonMatch[1];

    let parsed: any;
    try {
      parsed = JSON.parse(rawContent);
    } catch {
      return new Response(
        JSON.stringify({ error: "Failed to parse generated test. Please try again.", raw: rawContent }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    }

    return new Response(
      JSON.stringify({ questions: parsed.questions || [] }),
      { status: 200, headers: { "Content-Type": "application/json" } },
    );
  } catch (err: any) {
    console.error("[generate-test] error:", err);
    return new Response(
      JSON.stringify({ error: err.message || "Internal server error" }),
      { status: 500, headers: { "Content-Type": "application/json" } },
    );
  }
}
