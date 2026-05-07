# Brahmāstra — Lecture Intelligence Platform

AI-powered lecture analysis and learning assistant for students and teachers. Upload a YouTube lecture URL or paste a transcript, then interact with **Kimi K2.6** via the **NVAPI** (NVIDIA API) endpoint.

## Architecture

- **Frontend**: React + Vite + Tailwind CSS (static SPA)
- **Backend**: Cloudflare Pages Functions
  - `/api/extract-transcript` — Auto-extract YouTube transcripts
  - `/api/chat` — Student Q&A with lecture context
  - `/api/generate-test` — AI-generated diagnostic quizzes
  - `/api/submit-test` — Test evaluation + report card + revision kit
  - `/api/analyze-lecture` — Teacher quality analytics dashboard
- **AI Model**: Kimi K2.6 via NVAPI OpenAI-compatible chat completions endpoint
- **Deployment**: Cloudflare Pages

## Prerequisites

- Node.js >= 18
- [Wrangler CLI](https://developers.cloudflare.com/workers/wrangler/install-and-update/)
- Cloudflare account with Pages access

## Setup

1. Install dependencies:
   ```bash
   npm install
   ```

2. Create `.dev.vars` for local secrets (gitignored):
   ```bash
   cp .env.example .dev.vars
   ```

   Add your NVAPI key:
   ```
   NVAPI_KEY="nvapi--YOUR_KEY_HERE"
   ```

3. For production, set the secret on Cloudflare:
   ```bash
   npx wrangler secret put NVAPI_KEY
   ```

## Local Development

```bash
./start.sh
```

Or manually:
```bash
npm run build
npx wrangler pages dev dist --port 8788
```

App available at **http://localhost:8788**.

## Deploy to Cloudflare Pages

```bash
./deploy.sh
```

Or manually:
```bash
npm run build
npx wrangler pages deploy dist --project-name brahmashtra --branch main
```

## Features

### Student Mode
- **YouTube URL or Paste Transcript** — Auto-extract captions or paste manually
- **Chat with Kimi** — Ask about specific timestamps or concepts
- **AI Test Generator** — Generates diagnostic quiz from lecture content
- **Report Card** — Evaluates answers, identifies weak/strong topics
- **Revision Kit** — Personalized revision sheets + interactive flash cards

### Teacher Mode
- **Lecture Quality Analysis** — AI evaluates pedagogical effectiveness
- **Concept Mastery Map** — Coverage depth and clarity scores per concept
- **Engagement Graph** — Estimated engagement over lecture timeline
- **Weak Areas & Pacing Analysis** — Identifies gaps and pacing issues
- **Improvement Suggestions** — Actionable recommendations

## Environment Variables

| Variable      | Required | Description                                                  |
| ------------- | -------- | ------------------------------------------------------------ |
| `NVAPI_KEY`   | Yes      | NVAPI Bearer token for Kimi K2.6 access                      |
| `NVAPI_MODEL` | No       | Override model slug (default: `moonshotai/kimi-k2-instruct`) |

## Notes

- No authentication or persistence — everything resets on page refresh.
- The NVAPI key is **never exposed to the browser**; it lives only in Cloudflare Pages Functions.
- YouTube transcript extraction may fail for age-restricted, private, or caption-less videos. Manual paste is always available as fallback.
