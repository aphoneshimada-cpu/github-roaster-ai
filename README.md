# 🔥 GitHub Roaster AI

Get any GitHub profile roasted by AI. Brutally funny, never cruel. Powered by **Xiaomi MiMo**.

**Live demo:** https://github-roaster-ai.vercel.app

![Powered by MiMo](https://img.shields.io/badge/Powered%20by-Xiaomi%20MiMo-ff5722)
![Vercel](https://img.shields.io/badge/Deploy-Vercel-black)
![License](https://img.shields.io/badge/License-MIT-blue)

---

## What it does

Drop a GitHub username → MiMo reads their public profile, repos, languages, and follower ratio → spits out a personalized roast targeting their dev habits.

- 🧠 **Smart**: roasts specifics (repo names, language choices, ratios) — not generic
- ⚡ **Fast**: 2-3 second response, single API call
- 😂 **Witty**: targets dev clichés, never personal traits
- 📤 **Shareable**: one-click copy + X/Twitter share

## How it works

```
User input → GitHub API → Profile + repos
                ↓
            MiMo LLM (system prompt: witty roaster)
                ↓
        Brutal personalized roast
```

1. Fetch GitHub profile + recent repos
2. Aggregate stats (top languages, total stars, repo names)
3. Send to MiMo with roaster persona prompt
4. Return + render

## Tech stack

- **Frontend**: vanilla HTML/CSS/JS (no framework, fast load)
- **Backend**: Vercel serverless functions (Node.js)
- **AI**: Xiaomi MiMo `mimo-chat`
- **Data**: GitHub REST API (no auth required, optional token for higher limits)

## Local dev

```bash
git clone https://github.com/aphoneshimada-cpu/github-roaster-ai
cd github-roaster-ai
npm install
cp .env.example .env
# Fill MIMO_API_KEY in .env
vercel dev
```

Open `http://localhost:3000`.

## Endpoints

### `GET /api/health`
Health check.
```json
{ "status": "ok", "service": "github-roaster-ai", "powered_by": "Xiaomi MiMo" }
```

### `POST /api/roast`
Roast a username.
```bash
curl -X POST https://github-roaster-ai.vercel.app/api/roast \
  -H 'Content-Type: application/json' \
  -d '{"username":"torvalds"}'
```
Response:
```json
{
  "username": "torvalds",
  "avatar": "https://...",
  "stats": { "repos": 7, "followers": 200000, "stars": 180000, "top_language": "C" },
  "roast": "Linus, my guy...",
  "mode": "mimo",
  "powered_by": "Xiaomi MiMo"
}
```

## Deploy your own

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https://github.com/aphoneshimada-cpu/github-roaster-ai)

Set env vars in Vercel dashboard:
- `MIMO_API_KEY` — your Xiaomi MiMo API key
- `MIMO_API_URL` — `https://api.xiaomimimo.com`
- `GITHUB_TOKEN` — *(optional)* GitHub PAT for higher rate limits

## License

MIT — fork it, roast harder.

## Credits

Built by [@aphoneshimada-cpu](https://github.com/aphoneshimada-cpu) for the [Xiaomi MiMo 100T](https://100t.xiaomimimo.com) program.
