# OutNow AI

Outbound campaign agent with a ChatGPT-style interface.

## Features

- **Auth portal** — create account, login, Google & Apple continue
- **Dark chat UI** — sidebar, threads, composer (ChatGPT-like layout)
- **Campaign agent** — ICP intake → web research → n8n workflow nodes → AI model calls (ChatGPT 5.6 / Claude 4.7) → lead discovery → Closely sync → QuillBot humanization
- **Plans** — Free / Pro / Enterprise with different channels & limits
- **Credits** — buy packs, get-leads checkbox, upgrade path
- **Helpline** — customer service contact for tech issues

## Run

```bash
npm install
npm run dev
```

Build:

```bash
npm run build
npm run preview
```

## Demo flow

1. Register or continue with Google/Apple
2. Click **Yes — set up campaign**
3. Fill ICP and run research
4. Watch workflow nodes connect; select leads
5. Connect Closely (Pro+) and buy credits from the sidebar
