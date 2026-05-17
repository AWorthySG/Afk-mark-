# AFK Mark

Standalone AI-powered marker. Drop in a `.docx`, `.pdf`, or photo of student work
and get a rubric-based grade in seconds. Uses the same grading engine as the
[A Worthy LMS](https://github.com/aworthysg/lmsaworthy) — pre-built rubrics for
Singapore Cambridge GP / O-Level English / H1 & H2 Economics, with full override.

## Run locally

```bash
npm install
npm run dev
# Open http://localhost:5173
```

The grading endpoint runs on `/api/grade` as a Vercel serverless function. For
local dev you'll want the [Vercel CLI](https://vercel.com/docs/cli):

```bash
npx vercel dev
```

## Configure

Set `ANTHROPIC_API_KEY` in your Vercel project (or `.env.local` for local dev):

```
ANTHROPIC_API_KEY=sk-ant-...
# Optional override; defaults to claude-sonnet-4-6:
ANTHROPIC_GRADING_MODEL=claude-opus-4-7
```

Get an API key from [console.anthropic.com](https://console.anthropic.com).

## What it can mark

- **GP Paper 1 essays** — Cambridge band descriptors, evidence/argument/language
- **GP Paper 2 SAQ** — comprehension, inference, summary, AQ
- **O-Level English** — comprehension, summary, narrative, argumentative, situational
- **H1 / H2 Economics** — essays + case studies with L1/L2/L3 + Evaluation
- **Generic** — falls back to a content/reasoning/structure/language rubric

Submissions can be a typed `.docx`, a typed PDF, a scanned PDF (rendered to
images), or a phone photo of handwritten work — Claude's vision reads the
handwriting directly. No separate OCR step.

## Deploy

```bash
npx vercel
```

Then add `ANTHROPIC_API_KEY` in the Vercel dashboard.
