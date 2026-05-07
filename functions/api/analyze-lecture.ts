interface Env {
  NVAPI_KEY: string;
  NVAPI_MODEL?: string;
}

const DEFAULT_MODEL = "moonshotai/kimi-k2.6";

const SYSTEM_INSTRUCTION = `You are an expert pedagogy and instructional quality analyst.

Your task: analyze a lecture transcript and evaluate its quality for an ed-tech company.

You MUST return a single valid JSON object. No markdown wrappers. No text outside JSON.

JSON schema:
{
  "concept_mastery_map": [
    {
      "concept": "Name of concept covered",
      "coverage_depth": 7,
      "clarity_score": 6
    }
  ],
  "weak_areas": ["Area where explanation was weak or missing"],
  "engagement_estimate": 7,
  "engagement_graph": [
    { "minute": 0, "score": 8.2 },
    { "minute": 5, "score": 7.5 }
  ],
  "pacing_analysis": "Brief analysis of lecture pacing — too fast, too slow, well-paced, etc.",
  "overall_rating": 7,
  "improvement_suggestions": [
    "Specific actionable suggestion to improve lecture quality"
  ],
  "summary": "2-3 sentence summary of the lecture and its pedagogical strengths/weaknesses."
}

Rules:
1. concept_mastery_map: list every major concept from the lecture with coverage_depth (1-10) and clarity_score (1-10).
2. weak_areas: specific topics where explanation was unclear, incomplete, or confusing.
3. engagement_estimate: overall estimated engagement 1-10.
4. engagement_graph: array of {minute, score} for every 5-minute interval of the lecture. Score is 1-10. Infer engagement from content density, examples, interactivity cues, topic shifts, etc.
5. pacing_analysis: brief text evaluation.
6. overall_rating: 1-10 composite score.
7. improvement_suggestions: 3-5 specific, actionable suggestions.
8. Strictly valid JSON — no trailing commas, no comments.`;

export async function onRequestPost(context: { request: Request; env: Env }) {
  const { request, env } = context;

  try {
    const body = (await request.json()) as { transcript: string };
    const { transcript } = body;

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

    const messages = [
      { role: "system" as const, content: SYSTEM_INSTRUCTION },
      {
        role: "user" as const,
        content: `Lecture Transcript:\n---\n${transcript}\n---\n\nAnalyze the lecture and return the JSON report.`,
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
    let rawContent: string = data.choices?.[0]?.message?.content ?? "Unable to generate analysis.";

    const jsonMatch = rawContent.match(/```(?:json)?\s*([\s\S]*?)\s*```/);
    if (jsonMatch) rawContent = jsonMatch[1];

    let parsed: any;
    try {
      parsed = JSON.parse(rawContent);
    } catch {
      return new Response(
        JSON.stringify({ error: "Failed to parse analysis. Please try again.", raw: rawContent }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    }

    return new Response(
      JSON.stringify(parsed),
      { status: 200, headers: { "Content-Type": "application/json" } },
    );
  } catch (err: any) {
    console.error("[analyze-lecture] error:", err);
    return new Response(
      JSON.stringify({ error: err.message || "Internal server error" }),
      { status: 500, headers: { "Content-Type": "application/json" } },
    );
  }
}
