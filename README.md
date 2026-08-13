# Coldsim

Paste a cold email. Claude role-plays the recipient and reports whether they opened it, how long they looked, what they thought line by line, and whether they would reply.

## Stack

Vite, React 18, TypeScript, Tailwind. Netlify Functions (Node 20). Supabase, Upstash Redis, Paddle.

## Local

```bash
cp .env.example .env
npm install
npm run dev
```

The app is at `http://localhost:5173`. Functions run on `:8888` and are proxied through Vite.

`ANTHROPIC_API_KEY` must stay in server env. Never prefix it with `VITE_`.

## Netlify

Set the same keys as `.env.example` (except the `VITE_` copies also need to exist for the browser: Supabase anon key and Paddle client token / price ids). Point the domain at the Netlify site. Apply `supabase/schema.sql` on a free-tier project. Magic link only.

Webhook URL: `/.netlify/functions/paddle-webhook`
OG image: `/.netlify/functions/og-image?id=`
