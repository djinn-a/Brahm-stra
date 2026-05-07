interface Env {
  NVAPI_KEY: string;
}

function extractVideoId(url: string): string | null {
  const patterns = [
    /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/|youtube\.com\/v\/|youtube\.com\/shorts\/)([a-zA-Z0-9_-]{11})/,
    /youtube\.com\/watch\?.*v=([a-zA-Z0-9_-]{11})/,
  ];
  for (const p of patterns) {
    const m = url.match(p);
    if (m) return m[1];
  }
  return null;
}

async function fetchTranscriptDirect(
  videoId: string,
): Promise<{
  fullText: string;
  segments: Array<{ text: string; start: number; duration: number }>;
} | null> {
  // Try to fetch the YouTube page and extract caption tracks
  const pageRes = await fetch(`https://www.youtube.com/watch?v=${videoId}`, {
    headers: {
      "User-Agent":
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
      "Accept-Language": "en-US,en;q=0.9",
    },
  });

  if (!pageRes.ok) return null;

  const html = await pageRes.text();

  // Extract ytInitialPlayerResponse
  const match = html.match(
    /ytInitialPlayerResponse\s*=\s*({.+?});\s*<\/script>/,
  );
  if (!match) return null;

  let playerResponse: any;
  try {
    playerResponse = JSON.parse(match[1]);
  } catch {
    return null;
  }

  const captionTracks = playerResponse?.captions?.captionTracks;
  if (!captionTracks || captionTracks.length === 0) return null;

  // Prefer English, fallback to first available
  const track =
    captionTracks.find((t: any) => t.languageCode === "en") || captionTracks[0];
  const captionUrl = track?.baseUrl;
  if (!captionUrl) return null;

  const captionRes = await fetch(captionUrl, {
    headers: {
      "User-Agent":
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
    },
  });

  if (!captionRes.ok) return null;

  const captionXml = await captionRes.text();

  // Parse XML
  const segments: Array<{ text: string; start: number; duration: number }> = [];
  const textRegex =
    /<text[^>]*start="([\d.]+)"[^>]*dur="([\d.]+)"[^>]*>([\s\S]*?)<\/text>/g;
  let m: RegExpExecArray | null;

  while ((m = textRegex.exec(captionXml)) !== null) {
    const start = parseFloat(m[1]);
    const duration = parseFloat(m[2]);
    const text = m[3]
      .replace(/&amp;/g, "&")
      .replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">")
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'")
      .replace(/&nbsp;/g, " ");

    segments.push({ text, start, duration });
  }

  if (segments.length === 0) return null;

  const fullText = segments.map((s) => s.text).join(" ");
  return { fullText, segments };
}

async function fetchTranscriptTubeText(
  videoId: string,
): Promise<{
  fullText: string;
  segments: Array<{ text: string; start: number; duration: number }>;
} | null> {
  try {
    const res = await fetch(
      `https://tubetext.vercel.app/youtube/transcript-with-timestamps?video_id=${videoId}`,
      {
        headers: {
          "User-Agent":
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
          Accept: "application/json",
        },
      },
    );

    if (!res.ok) return null;

    const json = (await res.json()) as any;
    if (!json?.success || !json?.data?.transcript) return null;

    const rawSegments = json.data.transcript;
    if (!Array.isArray(rawSegments) || rawSegments.length === 0) return null;

    const segments: Array<{ text: string; start: number; duration: number }> =
      [];
    for (const s of rawSegments) {
      const text = typeof s.text === "string" ? s.text : String(s.text || "");
      const start =
        typeof s.start === "number"
          ? s.start
          : parseFloat(s.start || s.offset || "0");
      const duration =
        typeof s.duration === "number"
          ? s.duration
          : parseFloat(s.duration || s.dur || "0");
      if (text) {
        segments.push({
          text,
          start: Number.isFinite(start) ? start : 0,
          duration: Number.isFinite(duration) ? duration : 0,
        });
      }
    }

    if (segments.length === 0) return null;

    const fullText = segments.map((s) => s.text).join(" ");
    return { fullText, segments };
  } catch {
    return null;
  }
}

async function fetchTranscript(
  videoId: string,
): Promise<{
  fullText: string;
  segments: Array<{ text: string; start: number; duration: number }>;
} | null> {
  const direct = await fetchTranscriptDirect(videoId);
  if (direct) return direct;

  console.log(
    `[extract-transcript] Direct scrape failed for ${videoId}, trying TubeText fallback...`,
  );
  return await fetchTranscriptTubeText(videoId);
}

export async function onRequestPost(context: { request: Request; env: Env }) {
  const { request } = context;

  try {
    const body = (await request.json()) as { youtubeUrl: string };
    const { youtubeUrl } = body;

    if (!youtubeUrl) {
      return new Response(JSON.stringify({ error: "Missing youtubeUrl" }), {
        status: 400,
        headers: { "Content-Type": "application/json" },
      });
    }

    const videoId = extractVideoId(youtubeUrl);
    if (!videoId) {
      return new Response(JSON.stringify({ error: "Invalid YouTube URL" }), {
        status: 400,
        headers: { "Content-Type": "application/json" },
      });
    }

    const transcript = await fetchTranscript(videoId);

    if (!transcript) {
      return new Response(
        JSON.stringify({
          error:
            "Could not extract transcript. The video may have no captions, be age-restricted, or region-blocked. Please paste the transcript manually.",
          needsManualPaste: true,
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    }

    return new Response(
      JSON.stringify({
        transcript: transcript.fullText,
        segments: transcript.segments,
        videoId,
      }),
      { status: 200, headers: { "Content-Type": "application/json" } },
    );
  } catch (err: any) {
    console.error("[extract-transcript] error:", err);
    return new Response(
      JSON.stringify({ error: err.message || "Internal server error" }),
      { status: 500, headers: { "Content-Type": "application/json" } },
    );
  }
}
