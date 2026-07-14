# SENTINEL — Cybersecurity Q&A Console

A 3D-styled chat UI (React + Vite) backed by a small Express proxy server that
calls the Claude API. The proxy exists so your Anthropic API key stays on the
server and never ships to the browser.

```
sentinel-app/
├── client/     React + Vite frontend (the chat UI)
└── server/     Express backend (holds the API key, proxies to Anthropic)
```

## 1. Get an API key

Create a key at https://console.anthropic.com (Settings → API Keys).

## 2. Set up the backend

```bash
cd server
npm install
cp .env.example .env
# edit .env and paste your key into ANTHROPIC_API_KEY=
npm start
```

The server runs at `http://localhost:3001`.

## 3. Set up the frontend

Open a **second terminal**:

```bash
cd client
npm install
npm run dev
```

Vite will print a local URL, typically `http://localhost:5173`. Open it in
your browser — the frontend automatically proxies `/api/*` requests to the
backend (configured in `client/vite.config.js`).

## Running on another device

- **Same Wi-Fi network:** run `npm run dev -- --host` in `client/` instead of
  `npm run dev`. Vite will print a network URL (e.g. `http://192.168.1.x:5173`)
  you can open from your phone or another computer on the same network.
- **Anywhere on the internet:** deploy the two pieces separately:
  - `server/` → any Node host (Render, Railway, Fly.io, a VPS). Set the
    `ANTHROPIC_API_KEY` environment variable there — never commit `.env`.
  - `client/` → run `npm run build` in `client/`, then deploy the resulting
    `dist/` folder to any static host (Vercel, Netlify, Cloudflare Pages).
    Update the proxy target (or add an environment-based API base URL) so the
    deployed frontend points at your deployed backend's `/api/chat` endpoint
    instead of `localhost:3001`.

## Notes

- The assistant is scoped to cybersecurity education (network security,
  crypto, threat modeling, certs, etc.) and is instructed not to produce
  exploit code or attack instructions — see the `SYSTEM_PROMPT` in
  `server/index.js`.
- Model used: `claude-sonnet-4-6`. Change it in `server/index.js` if you want
  a different model.
- Never put your API key directly in frontend code or commit `.env` to
  version control.
