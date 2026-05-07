interface Env {
  NVAPI_KEY: string;
  NVAPI_MODEL?: string;
}

const DEFAULT_MODEL = "moonshotai/kimi-k2.6";

const SYSTEM_INSTRUCTION = `You are an expert educational evaluator.

Evaluate the student's test answers and produce a comprehensive report card.

You MUST return a single valid JSON object. No markdown wrappers. No text outside JSON.

JSON schema:
{
  "score": 7,
  "total": 10,
  "weakTopics": ["Topic the student struggled with"],
  "strongTopics": ["Topic the student excelled in"],
  "recommendations": ["Specific actionable advice for improvement"],
  "questionFeedback": [
    {
      "questionIndex": 0,
      "wasCorrect": true,
      "studentAnswer": "Option text",
      "correctAnswer": "Option text",
      "feedback": "Brief teaching note on this question"
    }
  ],
  "revisionSheet": "# Revision Sheet\\n\\n## Weak Areas\\n...\\n\\n## Key Concepts to Review\\n...",
  "flashCards": [
    { "front": "Question/prompt", "back": "Answer/explanation" }
  ]
}

Rules:
1. score = number of correct answers.
2. total = total number of questions.
3. weakTopics and strongTopics should be specific concept names from the lecture.
4. recommendations should be actionable and personalized.
5. revisionSheet is a markdown document summarizing weak areas with key points to review.
6. flashCards should cover weak areas with 6-10 concise Q&A pairs.
7. Strictly valid JSON — no trailing commas, no comments.`;

export async function onRequestPost(context: { request: Request; env: Env }) {
  const { request, env } = context;

  try {
    const body = (await request.json()) as {
      transcript: string;
      questions: Array<{
        question: string;
        options: string[];
        correctIndex: number;
        explanation: string;
      }>;
      answers: number[];
    };
    const { transcript, questions, answers } = body;

    if (!transcript || !questions || !answers) {
      return new Response(
        JSON.stringify({ error: "Missing transcript, questions, or answers" }),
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

    const answerDetails = questions.map((q, i) => ({
      questionIndex: i,
      question: q.question,
      studentAnswer: q.options[answers[i]] ?? "Not answered",
      correctAnswer: q.options[q.correctIndex],
      wasCorrect: answers[i] === q.correctIndex,
    }));

    const userContent = `Lecture Transcript:\n---\n${transcript}\n---\n\nTest Results:\n---\n${JSON.stringify(answerDetails, null, 2)}\n---\n\nEvaluate and generate the report card JSON.`;

    const messages = [
      { role: "system" as const, content: SYSTEM_INSTRUCTION },
      { role: "user" as const, content: userContent },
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
    let rawContent: string = data.choices?.[0]?.message?.content ?? "Unable to evaluate test.";

    const jsonMatch = rawContent.match(/```(?:json)?\s*([\s\S]*?)\s*```/);
    if (jsonMatch) rawContent = jsonMatch[1];

    let parsed: any;
    try {
      parsed = JSON.parse(rawContent);
    } catch {
      return new Response(
        JSON.stringify({ error: "Failed to parse evaluation. Please try again.", raw: rawContent }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    }

    return new Response(
      JSON.stringify(parsed),
      { status: 200, headers: { "Content-Type": "application/json" } },
    );
  } catch (err: any) {
    console.error("[submit-test] error:", err);
    return new Response(
      JSON.stringify({ error: err.message || "Internal server error" }),
      { status: 500, headers: { "Content-Type": "application/json" } },
    );
  }
}
