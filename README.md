# OutNow AI

Outbound campaign agent — ChatGPT-style UI + real API backend.

## Quick start

```bash
cp .env.example .env   # optional: add OPENAI_API_KEY / ANTHROPIC_API_KEY
npm install
npm run dev
```

- Web: http://localhost:5173  
- API: http://localhost:8787  

Without LLM keys the agent still runs (local synthesizer + live DuckDuckGo/Wikipedia research). Add keys for full model replies.

## What is real now

| Feature | Behavior |
|---|---|
| Auth | SQLite users + JWT (email/password; Google/Apple create provider sessions) |
| Chat / campaigns | Persisted threads & messages |
| Research | Live web search + LLM/local synthesis (5 credits) |
| Leads | ICP matcher, or Apollo if `APOLLO_API_KEY` (10 credits) |
| Humanize | LLM rewrite (Pro+) |
| n8n | POSTs to `N8N_WEBHOOK_URL` when set |
| Closely | Live sync when API key set; otherwise simulated connect |
| Credits / plans | Server-enforced ledger (Stripe hook ready) |

## Env vars

See `.env.example`.

## Demo

1. Register → **Yes — set up campaign**
2. Submit ICP → watch research + workflow
3. Upgrade to Pro → Connect Closely → type **launch**
