#!/usr/bin/env node
/*
 * Tiny zero-dependency server for the prototype.
 *  - Serves ./app as static files.
 *  - POST /api/explain : asks an LLM to phrase an answer from facts the engine already computed.
 *    The LLM never receives raw transactions, and PII is masked before sending (PDPA).
 *
 * Config (env or .env file):
 *   LLM_API_KEY   required to enable AI explanations (works with any OpenAI-compatible API, default Groq)
 *   LLM_BASE_URL  default https://api.groq.com/openai/v1
 *   LLM_MODEL     default openai/gpt-oss-120b
 *   PORT          default 3000
 */
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');
const { maskPII } = require('./app/engine.js');

// minimal .env loader
try {
  for (const line of fs.readFileSync(path.join(__dirname, '.env'), 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z_][A-Z0-9_]*)\s*=\s*(.*)\s*$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
} catch (e) { /* no .env */ }

const PORT = Number(process.env.PORT) || 3000;
const KEY = process.env.LLM_API_KEY || process.env.GROQ_API_KEY || '';
const BASE = (process.env.LLM_BASE_URL || 'https://api.groq.com/openai/v1').replace(/\/$/, '');
const MODEL = process.env.LLM_MODEL || 'openai/gpt-oss-120b';
const ROOT = path.join(__dirname, 'app');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.svg': 'image/svg+xml', '.ico': 'image/x-icon' };

const SYSTEM_PROMPT = [
  'You are the explanation layer of a Thai bank app feature called Finance Brain.',
  'Answer in natural, friendly Thai, at most 3 short sentences, polite male particle "ครับ".',
  'Use ONLY the numbers in FACTS. Never calculate new numbers, never invent numbers, never give investment advice.',
  'If the DRAFT answer is correct, you may simply rephrase it more naturally. Keep every number exactly as in FACTS/DRAFT, formatted with ฿ and thousands separators.',
  'If the question is about scams, remind the user that real jobs never ask workers to pay, and that they can call 1441.',
].join(' ');

const SYSTEM_PROMPT_EN = SYSTEM_PROMPT.replace('Answer in natural, friendly Thai, at most 3 short sentences, polite male particle "ครับ".', 'Answer in natural, friendly English, at most 3 short sentences.');

function send(res, code, body, type = 'application/json; charset=utf-8') {
  res.writeHead(code, { 'Content-Type': type, 'Cache-Control': 'no-store' });
  res.end(typeof body === 'string' || Buffer.isBuffer(body) ? body : JSON.stringify(body));
}

function readBody(req, limit = 20000) {
  return new Promise((resolve, reject) => {
    let data = '';
    req.on('data', (c) => { data += c; if (data.length > limit) { reject(new Error('too large')); req.destroy(); } });
    req.on('end', () => resolve(data));
    req.on('error', reject);
  });
}

async function explain(req, res) {
  if (!KEY) return send(res, 503, { error: 'LLM not configured' });
  let body;
  try { body = JSON.parse(await readBody(req)); } catch (e) { return send(res, 400, { error: 'bad json' }); }
  const question = maskPII(String(body.question || '').slice(0, 500));
  const facts = maskPII(JSON.stringify(body.facts || {}).slice(0, 4000));
  const draft = maskPII(String(body.draft || '').slice(0, 1500));
  try {
    const r = await fetch(`${BASE}/chat/completions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${KEY}` },
      body: JSON.stringify({
        model: MODEL, temperature: 0.2, max_tokens: 1200,
        messages: [
          { role: 'system', content: body.lang === 'en' ? SYSTEM_PROMPT_EN : SYSTEM_PROMPT },
          { role: 'user', content: `QUESTION: ${question}\nFACTS: ${facts}\nDRAFT: ${draft}` },
        ],
      }),
      signal: AbortSignal.timeout(15000),
    });
    const j = await r.json();
    const text = j?.choices?.[0]?.message?.content?.trim();
    if (!r.ok || !text) return send(res, 502, { error: j?.error?.message || 'LLM error' });
    send(res, 200, { text });
  } catch (e) {
    send(res, 502, { error: e.message });
  }
}

function serveStatic(req, res) {
  const urlPath = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  const file = path.normalize(path.join(ROOT, urlPath === '/' ? 'index.html' : urlPath));
  if (!file.startsWith(ROOT)) return send(res, 403, 'forbidden', 'text/plain');
  fs.readFile(file, (err, buf) => {
    if (err) return send(res, 404, 'not found', 'text/plain');
    send(res, 200, buf, TYPES[path.extname(file)] || 'application/octet-stream');
  });
}

const server = http.createServer((req, res) => {
  if (req.method === 'GET' && req.url === '/api/health') return send(res, 200, { ok: true, llm: !!KEY, model: KEY ? MODEL : null });
  if (req.method === 'POST' && req.url === '/api/explain') return explain(req, res);
  if (req.method === 'GET') return serveStatic(req, res);
  send(res, 405, { error: 'method not allowed' });
});

if (require.main === module) {
  server.on('error', (e) => {
    if (e.code !== 'EADDRINUSE') throw e;
    console.error(`Port ${PORT} is already in use. Stop the other server or set PORT in .env.`);
    process.exit(1);
  });
  server.listen(PORT, () => {
    console.log(`Finance Brain prototype → http://localhost:${PORT}`);
    for (const n of Object.values(os.networkInterfaces()).flat()) {
      if (n.family === 'IPv4' && !n.internal) console.log(`On the same Wi-Fi   → http://${n.address}:${PORT}`);
    }
    console.log(KEY ? `SI explanations: ON (${MODEL})` : 'SI explanations: OFF (set LLM_API_KEY in .env to enable)');
  });
}
module.exports = server;
