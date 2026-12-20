# Personal Finance Brain — prototype

Team project for **Cybersecurity Tech Camp 2026** (Day 3 hackathon, 20 Dec 2026).
Track: **SI to Protect People** · Problem: **#2 fake online jobs** (bonus: #3 mule accounts) · Target: first jobbers aged **21–30**.

A working prototype of a bank-app feature that:
1. Checks **every transfer** against the user's own behaviour + a (mock) Central Fraud Registry and responds with **tiered autonomy**: allow → warn → hold with cooling-off and questions → block until verified.
2. Warns when the account starts behaving like a **mule account**.
3. Keeps an **audit log** of every decision with reasons.
4. Answers scam questions in the **ถาม Brain** tab, with optional AI phrasing (see below).

## Run it

```bash
# Development — server + tests together, both re-run when files change
npm run dev          # → http://localhost:3000

# Option A — with the small server (recommended; enables optional AI explanations)
npm start            # → http://localhost:3000

# Option B — no server: just open app/index.html in a browser (rules engine only)

# Tests
npm test
```

Requires Node 18.13+. No dependencies to install.

To turn on AI explanations (the ถาม Brain tab): `cp .env.example .env` and set `LLM_API_KEY` (Groq by default, any OpenAI-compatible API works). The AI only receives the risk result the engine already computed, with PII masked. The score and the decision never come from the AI.

To open it on a phone on the same Wi-Fi: run `npm start`, then visit `http://<your-mac-ip>:3000`.

## Demo
Use the left panel (or the **เดโม** button on mobile):
- **Fake job:** ฿150 bait → ฿500 (warn) → ฿1,800 (hold) → ฿30,000 at 02:10 to a CFR-flagged account (block).
- **Mule:** ฿8,000 from a stranger → forward ฿7,500.
- **Normal:** ฿450 to a friend passes silently.

Full script: `docs/08-pitch-outline.md`. Reset data in the profile screen (tap the avatar) or the left panel.

## Structure
```
app/engine.js   pure logic: risk scoring, mule check, scam guide, PII masking
app/data.js     synthetic persona + mock CFR list + demo scenarios
app/app.js      UI
server.js       static server + /api/explain (LLM phrasing only)
scripts/dev.js  npm run dev: server + tests in watch mode
tests/          node:test unit tests for the engine
docs/           everything we decided and researched
```

All data is synthetic and stays in the browser's localStorage.
