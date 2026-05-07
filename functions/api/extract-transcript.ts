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

// Innertube API client for YouTube
async function fetchInnertubeTranscript(videoId: string): Promise<{
  fullText: string;
  segments: Array<{ text: string; start: number; duration: number }>;
} | null> {
  try {
    // YouTube Innertube API endpoint for getting transcript
    const apiKey = "AIzaSyAO_FJ2SlqU8Q4STEHLGCilw_Y9_11qcW8"; // Public Innertube API key
    const context = {
      client: {
        hl: "en",
        gl: "US",
        clientName: "WEB",
        clientVersion: "2.20240701.00.00",
        userAgent:
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36",
        timeZone: "America/New_York",
        utcOffsetMinutes: -240,
      },
    };

    // First, get video details to find available caption tracks
    const playerRes = await fetch(
      `https://www.youtube.com/youtubei/v1/player?key=${apiKey}`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-YouTube-Client-Name": "1",
          "X-YouTube-Client-Version": "2.20240701.00.00",
          "User-Agent": context.client.userAgent,
        },
        body: JSON.stringify({
          context,
          videoId,
          params: "8AEB",
        }),
      },
    );

    if (!playerRes.ok) {
      console.log(`[innertube] Player API failed: ${playerRes.status}`);
      return null;
    }

    const playerData = await playerRes.json();
    const captionTracks =
      playerData?.captions?.captionTracks ||
      playerData?.captions?.playerCaptionsTracklistRenderer?.captionTracks;

    if (!captionTracks || captionTracks.length === 0) {
      console.log("[innertube] No caption tracks found");
      return null;
    }

    // Prefer English, fallback to first available
    const track =
      captionTracks.find((t: any) => t.languageCode === "en") ||
      captionTracks[0];

    if (!track?.baseUrl) {
      console.log("[innertube] No caption URL found");
      return null;
    }

    // Fetch the transcript XML
    const captionRes = await fetch(track.baseUrl, {
      headers: {
        "User-Agent": context.client.userAgent,
      },
    });

    if (!captionRes.ok) {
      console.log(`[innertube] Caption fetch failed: ${captionRes.status}`);
      return null;
    }

    const captionXml = await captionRes.text();

    // Parse XML transcript
    const segments: Array<{ text: string; start: number; duration: number }> =
      [];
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
        .replace(/&nbsp;/g, " ")
        .replace(/<[^>]+>/g, ""); // Remove any remaining HTML tags

      if (text.trim()) {
        segments.push({ text: text.trim(), start, duration });
      }
    }

    if (segments.length === 0) {
      console.log("[innertube] No segments parsed from XML");
      return null;
    }

    const fullText = segments.map((s) => s.text).join(" ");
    console.log(
      `[innertube] Successfully fetched ${segments.length} segments for ${videoId}`,
    );
    return { fullText, segments };
  } catch (err: any) {
    console.error(`[innertube] Error: ${err.message}`);
    return null;
  }
}

// Legacy page scraping method (may fail due to bot detection)
async function fetchTranscriptDirect(videoId: string): Promise<{
  fullText: string;
  segments: Array<{ text: string; start: number; duration: number }>;
} | null> {
  try {
    const pageRes = await fetch(`https://www.youtube.com/watch?v=${videoId}`, {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36",
        "Accept-Language": "en-US,en;q=0.9",
        Accept:
          "text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8",
        "Accept-Encoding": "gzip, deflate, br",
        Connection: "keep-alive",
        "Upgrade-Insecure-Requests": "1",
      },
    });

    if (!pageRes.ok) {
      console.log(`[direct] Page fetch failed: ${pageRes.status}`);
      return null;
    }

    const html = await pageRes.text();

    // Try multiple patterns for ytInitialPlayerResponse
    const patterns = [
      /ytInitialPlayerResponse\s*=\s*({.+?});\s*<\/script>/,
      /var\s+ytInitialPlayerResponse\s*=\s*({.+?});/,
      /window\["ytInitialPlayerResponse"\]\s*=\s*({.+?});/,
    ];

    let playerResponse: any = null;
    for (const pattern of patterns) {
      const match = html.match(pattern);
      if (match) {
        try {
          playerResponse = JSON.parse(match[1]);
          break;
        } catch {
          continue;
        }
      }
    }

    if (!playerResponse) {
      console.log("[direct] Could not extract player response");
      return null;
    }

    const captionTracks = playerResponse?.captions?.captionTracks;
    if (!captionTracks || captionTracks.length === 0) {
      console.log("[direct] No caption tracks found");
      return null;
    }

    const track =
      captionTracks.find((t: any) => t.languageCode === "en") ||
      captionTracks[0];
    const captionUrl = track?.baseUrl;
    if (!captionUrl) {
      console.log("[direct] No caption URL found");
      return null;
    }

    const captionRes = await fetch(captionUrl, {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
      },
    });

    if (!captionRes.ok) {
      console.log(`[direct] Caption fetch failed: ${captionRes.status}`);
      return null;
    }

    const captionXml = await captionRes.text();

    const segments: Array<{ text: string; start: number; duration: number }> =
      [];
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
        .replace(/&nbsp;/g, " ")
        .replace(/<[^>]+>/g, "");

      if (text.trim()) {
        segments.push({ text: text.trim(), start, duration });
      }
    }

    if (segments.length === 0) {
      console.log("[direct] No segments parsed");
      return null;
    }

    const fullText = segments.map((s) => s.text).join(" ");
    console.log(
      `[direct] Successfully fetched ${segments.length} segments for ${videoId}`,
    );
    return { fullText, segments };
  } catch (err: any) {
    console.error(`[direct] Error: ${err.message}`);
    return null;
  }
}

// Third-party API fallback
async function fetchTranscriptThirdParty(videoId: string): Promise<{
  fullText: string;
  segments: Array<{ text: string; start: number; duration: number }>;
} | null> {
  // Try multiple third-party services
  const services = [
    {
      name: "yt.lemueldls",
      url: `https://yt.lemueldls.com/transcript/${videoId}`,
      extract: (json: any) => {
        if (!Array.isArray(json) || json.length === 0) return null;
        return json
          .filter((s: any) => s.text)
          .map((s: any) => ({
            text: String(s.text).trim(),
            start:
              typeof s.start === "number"
                ? s.start
                : parseFloat(s.start || "0"),
            duration:
              typeof s.duration === "number"
                ? s.duration
                : parseFloat(s.duration || s.dur || "0"),
          }));
      },
    },
    {
      name: "tubetext",
      url: `https://tubetext.vercel.app/youtube/transcript-with-timestamps?video_id=${videoId}`,
      extract: (json: any) => {
        if (!json?.success || !json?.data?.transcript) return null;
        const rawSegments = json.data.transcript;
        if (!Array.isArray(rawSegments) || rawSegments.length === 0)
          return null;
        return rawSegments
          .filter((s: any) => s.text)
          .map((s: any) => ({
            text: String(s.text).trim(),
            start:
              typeof s.start === "number"
                ? s.start
                : parseFloat(s.start || s.offset || "0"),
            duration:
              typeof s.duration === "number"
                ? s.duration
                : parseFloat(s.duration || s.dur || "0"),
          }));
      },
    },
    {
      name: "youtubetranscript",
      url: `https://youtubetranscript.com/?server=1&v=${videoId}`,
      extract: (json: any) => {
        if (
          !json?.transcripts ||
          !Array.isArray(json.transcripts) ||
          json.transcripts.length === 0
        ) {
          // Try alternative response format
          if (Array.isArray(json) && json.length > 0 && json[0].text) {
            return json
              .filter((s: any) => s.text)
              .map((s: any) => ({
                text: String(s.text).trim(),
                start:
                  typeof s.start === "number"
                    ? s.start
                    : parseFloat(s.start || "0"),
                duration:
                  typeof s.duration === "number"
                    ? s.duration
                    : parseFloat(s.duration || s.dur || "0"),
              }));
          }
          return null;
        }
        // Return first available transcript
        const transcript = json.transcripts[0];
        if (!transcript?.lines || !Array.isArray(transcript.lines)) return null;
        return transcript.lines
          .filter((s: any) => s.text || s.line)
          .map((s: any) => ({
            text: String(s.text || s.line || "").trim(),
            start:
              typeof s.start === "number"
                ? s.start
                : parseFloat(s.start || s.offset || "0"),
            duration:
              typeof s.duration === "number"
                ? s.duration
                : parseFloat(s.duration || s.dur || "4"),
          }));
      },
    },
  ];

  for (const service of services) {
    try {
      console.log(`[thirdparty] Trying ${service.name}...`);
      const res = await fetch(service.url, {
        headers: {
          "User-Agent":
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
          Accept: "application/json",
        },
      });

      if (!res.ok) {
        console.log(`[thirdparty] ${service.name} failed: ${res.status}`);
        continue;
      }

      const json = await res.json();
      const segments = service.extract(json);

      if (!segments || segments.length === 0) {
        console.log(`[thirdparty] ${service.name} returned no segments`);
        continue;
      }

      const fullText = segments.map((s) => s.text).join(" ");
      console.log(
        `[thirdparty] ${service.name} returned ${segments.length} segments`,
      );
      return { fullText, segments };
    } catch (err: any) {
      console.error(`[thirdparty] ${service.name} error: ${err.message}`);
    }
  }

  return null;
}

async function fetchTranscript(videoId: string): Promise<{
  fullText: string;
  segments: Array<{ text: string; start: number; duration: number }>;
} | null> {
  console.log(`[extract-transcript] Starting extraction for ${videoId}`);

  // Try Innertube API first (most reliable)
  console.log(`[extract-transcript] Trying Innertube API...`);
  const innertube = await fetchInnertubeTranscript(videoId);
  if (innertube) {
    console.log(`[extract-transcript] Innertube API succeeded`);
    return innertube;
  }

  // Try direct scraping as fallback
  console.log(`[extract-transcript] Trying direct scraping...`);
  const direct = await fetchTranscriptDirect(videoId);
  if (direct) {
    console.log(`[extract-transcript] Direct scraping succeeded`);
    return direct;
  }

  // Try third-party services as last resort
  console.log(`[extract-transcript] Trying third-party services...`);
  const thirdParty = await fetchTranscriptThirdParty(videoId);
  if (thirdParty) {
    console.log(`[extract-transcript] Third-party service succeeded`);
    return thirdParty;
  }

  console.log(`[extract-transcript] All methods failed for ${videoId}`);
  return null;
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
            "Could not extract transcript from this video. This can happen when:\n\n• The video has no captions/subtitles\n• The video is age-restricted\n• The video is region-blocked\n• The video is private or unlisted\n• YouTube's anti-bot measures blocked the request\n\nPlease paste the transcript manually using the 'Paste Text' tab.",
          needsManualPaste: true,
          videoId,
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
